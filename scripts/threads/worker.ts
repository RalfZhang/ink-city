// The InkCity Threads account's poster: a Cloudflare Worker that Cron Triggers wake
// at 12:00 and 12:30 UTC (./wrangler.jsonc) — 00:00 and 00:30 in UTC+12, where a
// day's post goes up (./day.ts). GitHub's own schedule can't do it: this repo's
// scheduled runs there start hours late, when they start at all.
//
// Each run posts the day due unless the account has it already, so the 12:30 run
// is the 12:00 one's retry. The image and the words come ready-made from the
// `threads` branch (./render.ts, published by .github/workflows/threads.yml), so a
// change of wording needs no deploy here. The access token lives in KV and is
// refreshed weekly: a long-lived Threads token lasts 60 days from its last refresh.
// Setup, and what to do if the token lapses: ./README.md.

import cdn from "../../packages/core/src/cdn.json";
import { postDay, postMarker } from "./day";

const API = "https://graph.threads.net/v1.0";
/** Where ./render.ts's files are served — the branch Meta fetches the image from too. */
const FILES = `https://raw.githubusercontent.com/${cdn.repo}/threads`;
const REFRESH_EVERY_MS = 7 * 24 * 3_600_000;
/** How often a new post's container is asked whether it's ready, and for how long at most (Meta's advice: five minutes). */
const POLL_MS = 15_000;
const POLL_FOR_MS = 5 * 60_000;

// The little of the Workers runtime this uses, declared here rather than taken from
// @cloudflare/workers-types, which nothing else in the repo needs.
interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}
interface Env {
  /** `token` — the long-lived access token; `refreshedAt` — when it was last refreshed, in ms since the epoch. */
  THREADS: KV;
  /** Set to anything to stop short of publishing: the container is made, so Meta fetches the image, and nothing goes up. */
  DRY_RUN?: string;
}
type Controller = { scheduledTime: number };

type Post = { date: string; text: string; altText: string };

/** The JSON at `url`, or an error naming `what` — never the URL, which may carry the token. */
async function call<T>(what: string, url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok || body.error) {
    throw new Error(`${what}: HTTP ${res.status}${body.error?.message ? ` — ${body.error.message}` : ""}`);
  }
  return body;
}

function graph<T>(method: "GET" | "POST", path: string, token: string, params: Record<string, string> = {}): Promise<T> {
  const query = new URLSearchParams({ ...params, access_token: token });
  return method === "GET"
    ? call<T>(`GET ${path}`, `${API}${path}?${query}`)
    : call<T>(`POST ${path}`, `${API}${path}`, { method: "POST", body: query });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether one of the account's latest posts is `day`'s. */
async function posted(token: string, day: string): Promise<boolean> {
  const { data } = await graph<{ data: { text?: string }[] }>("GET", "/me/threads", token, { fields: "text", limit: "5" });
  return data.some((p) => p.text?.split("\n")[0] === postMarker(day));
}

/** Waits until Meta has fetched and processed the container's image. */
async function ready(token: string, id: string): Promise<void> {
  for (let waited = 0; waited < POLL_FOR_MS; waited += POLL_MS) {
    await sleep(POLL_MS);
    const { status, error_message } = await graph<{ status: string; error_message?: string }>("GET", `/${id}`, token, {
      fields: "status,error_message",
    });
    if (status === "FINISHED") return;
    if (status !== "IN_PROGRESS") throw new Error(`container ${id}: ${status}${error_message ? ` — ${error_message}` : ""}`);
  }
  throw new Error(`container ${id}: still not ready after ${POLL_FOR_MS / 60_000} minutes`);
}

/**
 * Refreshes the token once it's a week past its last refresh. A token with no
 * `refreshedAt` beside it starts the clock instead: Meta refreshes only a token at
 * least a day old, and a fresh one may be younger.
 */
async function refreshIfDue(env: Env, token: string, now: Date): Promise<void> {
  const last = Number(await env.THREADS.get("refreshedAt"));
  if (!last) {
    await env.THREADS.put("refreshedAt", String(now.getTime()));
    return;
  }
  if (now.getTime() - last < REFRESH_EVERY_MS) return;
  const query = new URLSearchParams({ grant_type: "th_refresh_token", access_token: token });
  const fresh = await call<{ access_token: string; expires_in: number }>(
    "refresh the token",
    `https://graph.threads.net/refresh_access_token?${query}`,
  );
  await env.THREADS.put("token", fresh.access_token);
  await env.THREADS.put("refreshedAt", String(now.getTime()));
  console.log(`token refreshed, good for ${Math.round(fresh.expires_in / 86_400)} days`);
}

async function run(env: Env, now: Date): Promise<void> {
  const day = postDay(now);
  const token = await env.THREADS.get("token");
  if (!token) throw new Error("no token in KV (THREADS, key `token`) — see scripts/threads/README.md");

  if (await posted(token, day)) {
    console.log(`${day}: posted already`);
  } else {
    const post = await call<Post>(`GET ${day}.json`, `${FILES}/${day}.json`);
    if (post.date !== day) throw new Error(`${day}.json is for ${post.date}`);
    const { id } = await graph<{ id: string }>("POST", "/me/threads", token, {
      media_type: "IMAGE",
      image_url: `${FILES}/${day}.png`,
      text: post.text,
      alt_text: post.altText,
    });
    await ready(token, id);
    if (env.DRY_RUN) {
      console.log(`${day}: container ${id} is ready — DRY_RUN, so not published`);
    } else {
      const media = await graph<{ id: string }>("POST", "/me/threads_publish", token, { creation_id: id });
      console.log(`${day}: posted ${media.id}`);
    }
  }
  // After the post, so a failed refresh never holds one up; it's tried again next run.
  // Never on a dry run: a token refreshed into `wrangler dev`'s local KV isn't the one deployed.
  if (!env.DRY_RUN) await refreshIfDue(env, token, now);
}

export default {
  // Awaited, not handed to waitUntil, so a run that throws shows as failed in the
  // Worker's Past Cron Events.
  async scheduled(controller: Controller, env: Env): Promise<void> {
    await run(env, new Date(controller.scheduledTime));
  },
};
