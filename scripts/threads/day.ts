// Which day the InkCity Threads account posts when, and how that day is drawn —
// one definition for both ends: the renderer on GitHub (./render.ts) and the poster
// on Cloudflare (./worker.ts). Pure, with no Node or Workers API in it, so it
// bundles into the Worker as it is.
//
// A day goes up at its first midnight in UTC+12, 12:00 UTC the day before: by the
// time anyone has played their own local day, however far west, its post is on
// the account to be found.

import { dateStamp } from "../../packages/core/src/city";
import type { StyleVariant } from "../../packages/core/src/types";

const HOUR_MS = 3_600_000;

/** The zone a day's post goes up in, at its midnight. */
export const POST_UTC_OFFSET_HOURS = 12;

/**
 * The day whose post is due nearest `now`: the UTC+12 date of the midnight closest
 * to it. A run up to 12 hours late (a retry, a slow trigger) still lands on its day.
 * So does one up to 12 hours early, which then posts that day early: only the
 * cron's own runs should publish (a test run by hand is a dry run, README step 5).
 */
export function postDay(now: Date): string {
  return dateStamp(new Date(now.getTime() + (POST_UTC_OFFSET_HOURS + 12) * HOUR_MS));
}

/** Saturdays and Sundays are Mondrian posters; the other days are inked as the website draws them. */
export function variantFor(day: string): StyleVariant {
  const [y, m, d] = day.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return weekday === 0 || weekday === 6 ? "mondrian" : "ink";
}

/**
 * A day's post's first line — the one a result copied from the website opens with
 * (`InkCity 2026-12-12 3/6`, packages/ui/src/game/share.ts), so a player finds their
 * day's post by it, and the poster finds out whether the day is up already.
 */
export function postMarker(day: string): string {
  return `InkCity ${day}`;
}
