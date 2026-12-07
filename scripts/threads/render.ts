#!/usr/bin/env -S npx tsx
// Draws the InkCity Threads account's next posts. For each day, two files:
//   • <date>.png — the day's map as a 3:4 portrait, roads only, nothing written on it;
//   • <date>.json — { date, text, altText }, the words to post it with (./post.ts).
// .github/workflows/threads.yml publishes them to the `threads` branch, where the
// poster (./worker.ts) picks each day up when it's due.
//
// The day comes the way the website gets it (apps/web/src/map/load.ts) — the
// published `osm-v2/data/<date>.json[.gz]` from each CDN host in turn — and never
// from Overpass: a day that isn't published fails here instead.
//
// Every day is drawn before anything is written, and any failure exits non-zero
// with nothing written, so the workflow keeps the branch's last good set.
//
// Usage:
//   pnpm threads-render [--from YYYY-MM-DD] [--days N] [-o dir]
//
// --from defaults to the day due nearest now (./day.ts); --days to 4, enough ahead
// that the branch outlasts a few missed precache runs, which are what start this
// one on GitHub; -o to threads-out.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { createCanvas } from "canvas";

import { bboxForScreen, drawScene, MAX_HALF_KM } from "@inkcity/core";
import { shiftStamp } from "@inkcity/core/schedule";
import { noDayCache } from "../../apps/web/src/map/cache";
import { loadDay } from "../../apps/web/src/map/load";
import { postDay, variantFor } from "./day";
import { caption, postStyle } from "./post";

/**
 * 4:3 standing up: 15 km of the day's 20 km square across, all 20 km of it down.
 * 1440 wide, the widest Threads posts as it is: it scales a wider image down, which
 * blurs the thinnest roads.
 */
const WIDTH = 1440;
const HEIGHT = 1920;
/** The largest image Threads takes: 8 MB, counted in decimal. */
const MAX_BYTES = 8_000_000;
const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;

function fail(msg: string): never {
  console.error(`error: ${msg}\nusage: pnpm threads-render [--from YYYY-MM-DD] [--days N] [-o dir]`);
  process.exit(1);
}

// pnpm hands a habitual `--` on to the script; parseArgs would read everything after it as positionals.
const argv = process.argv.slice(2).filter((a, i) => !(i === 0 && a === "--"));
const { values } = parseArgs({
  args: argv,
  options: {
    from: { type: "string" },
    days: { type: "string", default: "4" },
    out: { type: "string", short: "o", default: "threads-out" },
  },
});
const from = values.from ?? postDay(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) fail(`--from must be YYYY-MM-DD, got "${from}"`);
const days = Number(values.days);
if (!Number.isInteger(days) || days < 1) fail(`--days must be a whole number above 0, got "${values.days}"`);

const posts: { day: string; png: Buffer; json: string }[] = [];
for (let i = 0; i < days; i++) {
  const day = shiftStamp(from, i);
  const { manifest } = await loadDay(day, {
    fetch,
    cache: noDayCache,
    reconstruct: async () => {
      throw new Error(`${day} isn't on the CDN — the posts are drawn from published days only`);
    },
  });
  const variant = variantFor(day);
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  const counts = drawScene(ctx, {
    bbox: bboxForScreen(manifest.city.lat, manifest.city.lon, MAX_HALF_KM, WIDTH / HEIGHT),
    width: WIDTH,
    height: HEIGHT,
    // Roads only, so no `waterShapes`; no `label`, so nothing written on the map.
    style: postStyle(variant),
    osm: manifest,
  });
  const png = canvas.toBuffer("image/png");
  if (png.length > MAX_BYTES) fail(`${day}.png is ${megabytes(png.length)}, over Threads' 8 MB`);
  const json = JSON.stringify({ date: day, ...caption(day, variant) }, null, 2) + "\n";
  posts.push({ day, png, json });
  // No city in the log: the workflow's logs are public, and the account's owner may play too.
  console.log(`[threads] ${day} ${variant}: ${counts.roads} roads, ${counts.blocks} blocks, ${megabytes(png.length)}`);
}

mkdirSync(values.out, { recursive: true });
for (const { day, png, json } of posts) {
  writeFileSync(join(values.out, `${day}.png`), png);
  writeFileSync(join(values.out, `${day}.json`), json);
}
console.log(`[threads] ${posts.length} day(s) → ${values.out}`);
