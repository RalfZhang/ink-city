#!/usr/bin/env -S npx tsx
// Verifies the Threads poster's pure parts (scripts/threads/day.ts and post.ts):
//   • which day a run posts, for runs on time, late, and a minute early;
//   • weekends drawn as Mondrian posters, weekdays in ink;
//   • the map drawn with roads only, whatever the defaults say;
//   • the post's words: the website's question and address, a first line that a
//     result copied from the website opens with, and within Threads' limits.
// Exits non-zero (printing every violation) on failure, so it can gate CI.
//
//   pnpm threads-test

import { DEFAULT_COLORS, WEBSITE_URL, type GameSnapshot, type StyleVariant } from "@inkcity/core";
import en from "../packages/ui/src/i18n/en.json";
import { shareText } from "../packages/ui/src/game/share";
import { postDay, postMarker, variantFor } from "./threads/day";
import { caption, postStyle } from "./threads/post";

let checks = 0;
let failures = 0;

function check(ok: boolean, msg: string, detail?: unknown): void {
  checks++;
  if (!ok) {
    failures++;
    console.error(`✗ ${msg}`, detail === undefined ? "" : detail);
  }
}

// 12:00 UTC on the 11th is midnight on the 12th in UTC+12: the 12th goes up.
for (const [at, want] of [
  ["2026-12-11T12:00:00Z", "2026-12-12"],
  ["2026-12-11T12:30:00Z", "2026-12-12"],
  ["2026-12-11T13:00:00Z", "2026-12-12"],
  ["2026-12-11T23:59:00Z", "2026-12-12"],
  ["2026-12-11T11:59:00Z", "2026-12-12"],
  ["2026-12-31T12:00:00Z", "2027-01-01"],
] as const) {
  const got = postDay(new Date(at));
  check(got === want, `a run at ${at} posts ${want}`, got);
}

for (const [day, want] of [
  ["2026-12-11", "ink"], // Friday
  ["2026-12-12", "mondrian"], // Saturday
  ["2026-12-13", "mondrian"], // Sunday
  ["2026-12-14", "ink"], // Monday
] as const) {
  check(variantFor(day) === want, `${day} is drawn ${want}`, variantFor(day));
}

for (const variant of ["ink", "mondrian"] as const satisfies readonly StyleVariant[]) {
  const s = postStyle(variant);
  check(
    s.showWater === false && s.showAirports === false && s.railwayStyle === "off" && s.showAerialways === false,
    `the ${variant} map is roads only`,
    s,
  );
  check(s.variant === variant && s.theme === "light", `the ${variant} map is ${variant}, light`, s);
  check(s.background === DEFAULT_COLORS.light.background && s.foreground === DEFAULT_COLORS.light.foreground, `the ${variant} map starts from the light colors`, s);
}

{
  const day = "2026-12-12";
  const { text, altText } = caption(day, variantFor(day));
  const lines = text.split("\n");
  check(lines[0] === postMarker(day), "the post opens on its day's marker", lines[0]);
  check(lines[1] === en.intro.question, "and asks the website's question", lines[1]);
  check(lines[2] === `Play at ${WEBSITE_URL}`, "then gives the website's address", lines[2]);
  check(lines[3] === "Share your result in the replies." && lines.length === 4, "and asks for results in the replies", lines);
  // Threads counts an emoji as its UTF-8 bytes, so bytes are the safe measure of its 500.
  check(new TextEncoder().encode(text).length <= 500, "the text fits Threads' 500", text.length);
  check(altText.length > 0 && altText.length <= 1000, "the alt text fits Threads' 1,000", altText.length);
  check(caption(day, "ink").altText !== caption(day, "mondrian").altText, "each style has its own alt text");

  const result: GameSnapshot = {
    state: "won",
    guesses: [{ code: "BG", km: 0, dir: "n", tier: 5, correct: true }],
    answer: "BG",
    stats: { played: 1, wins: 1, currentStreak: 1, maxStreak: 1, distribution: [1, 0, 0, 0, 0, 0] },
    showCityInfo: false,
    resumesTomorrow: false,
  };
  const shared = shareText(result, day, "en", WEBSITE_URL).split("\n")[0];
  check(shared.startsWith(`${lines[0]} `), "a result copied from the website opens with the post's first line", shared);
}

if (failures > 0) {
  console.error(`✗ ${failures}/${checks} Threads checks failed`);
  process.exit(1);
}
console.log(`✓ threads: ${checks} checks (posting day, style per weekday, roads only, words)`);
