// What a day's Threads post is: the map's style, and the words that go with it.
// Pure; ./render.ts draws the map and writes the words next to it, and the poster
// (./worker.ts) posts them as they are.

import { DEFAULT_COLORS, DEFAULT_STYLE, WEBSITE_URL, type Style, type StyleVariant } from "@inkcity/core";
import en from "../../packages/ui/src/i18n/en.json";
import { postMarker } from "./day";

/**
 * The post's map: a fresh install's light map — what the website draws on a light
 * page — in `variant`, with roads only. Every optional layer is switched off here
 * rather than left to the defaults, so a default that turns one on someday doesn't
 * reach the posts.
 */
export function postStyle(variant: StyleVariant): Style {
  return {
    ...DEFAULT_COLORS.light,
    ...DEFAULT_STYLE,
    showWater: false,
    showAirports: false,
    railwayStyle: "off",
    showAerialways: false,
    theme: "light",
    variant,
  };
}

export type PostWords = { text: string; altText: string };

/** What the image shows, for anyone who can't see it — anything but where it is. */
const ALT_TEXT: Record<StyleVariant, string> = {
  ink: "A city's streets, drawn in dark ink on cream paper.",
  mondrian: "A city's streets in black lines on white paper, with some blocks filled red, blue and yellow.",
};

/**
 * `day`'s post text and alt text. The text opens on the day's marker (./day.ts) and
 * asks the website's own question; the answer is left to the replies, where a
 * result copied from the website gives each guess's warmth, distance and direction
 * but no country's name.
 */
export function caption(day: string, variant: StyleVariant): PostWords {
  return {
    text: [postMarker(day), en.intro.question, `Play at ${WEBSITE_URL}`, "Share your result in the replies."].join("\n"),
    altText: ALT_TEXT[variant],
  };
}
