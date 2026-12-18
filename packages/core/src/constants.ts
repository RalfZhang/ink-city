import cdn from "./cdn.json";

// Opacity of the water fill/lines, composited over the background as a tint of
// the foreground "ink" color (see mixColor in core/render.ts). Kept here so the
// renderer and the Lab-tab water UI share one source of truth.
export const WATER_ALPHA = 0.3;

// Opacity of the airport layer (runways + taxiways), baked into an opaque color
// the same way as WATER_ALPHA (see mixColor). One alpha covers the whole layer:
// runways and taxiways differ only in stroke width, and area-mapped ones are
// filled in the same tint — as in openstreetmap-carto, where a single
// `@aeroway-fill` serves both the line and the polygon rules.
export const RUNWAY_ALPHA = 0.6;

// (The railway layer has no alpha here on purpose: it has three drawing modes and
// each keeps its own opacity next to its own weights — `RAILWAY_MODES` in render.ts.)

// Schema version stamped on the OSM payload
// (`{ v, elements, water, airports, railways, aerialways }`), whether precached to
// the `data` branch or fetched live via the sidecar (both go through
// fetch-city.ts). Absent ⇒ pre-water data (roads only).
//
// Bump on ANY change to what the payload carries — an additive new layer as much
// as a non-additive reshape. The additive case is the one that looks skippable and
// isn't: precache CI (scripts/osm-cli.ts) discards and re-fetches a cached payload
// whose `v` differs, so without a bump a newly added layer never backfills into
// already-cached cities. Clients only strictly need the bump for a reshape, since
// they ignore unknown keys and read a missing layer as "off".
//
// One number can cover more than one payload change, so don't infer a payload's
// layers from `v` — read its keys. Version 5 is such a case: it adds aerialways
// *and* drops `service=*` from railways (why: osm/railways.ts). Aerialways shipped
// while this constant still read 4 and so invalidated nothing; the railway change
// bumped it, and that one bump backfills both.
//
// Version 6 splits airport features into centerlines and areas (why:
// osm/airports.ts). A v5 payload isn't wrong, just lossy — a closed runway way in
// it was recorded as a `line` and draws as a fat outlined ring — so the bump is
// what makes already-cached cities re-fetch and pick the areas up.
//
// Version 7 drops area-mapped highways (pedestrian squares, service areas, …)
// from `elements` (why: osm/roads.ts). A v6 payload still carries them and
// strokes each one's outline, so again the bump is what re-fetches cached cities.
//
// Version 8 keeps, on each `elements` way, the tags openstreetmap-carto reads to
// place a road within its class — service, leisure, access, foot, bicycle, horse,
// construction (why: osm/roads.ts). Additive inside the element: clients up to v7
// read only `tags.highway` and ignore the rest, and a newer client reads a missing
// tag as untagged. So, as with an additive layer, the bump is only what backfills
// the tags into already-cached cities.
//
// Version 8 also stops `water` from filling relations that aren't areas — a
// `type=waterway` relation tagged natural=water had its centerline filled as a
// wedge of land — and multipolygons whose rings don't close (why: osm/water.ts).
// That one does change what clients draw, so the bump is what clears it from
// already-cached cities; it rides on 8 because 8 hadn't shipped yet.
//
// Version 9 keeps waterways in tunnels (`tunnel=yes`, dropped until now while
// culverts stayed) and marks each named water line `named` (why: osm/water.ts),
// which the generalizer draws whole. The mark is additive inside the feature:
// older clients ignore it, and a newer one reads a missing mark as unnamed.
// It also keeps the unnamed drains and ditches, in a key of their own (`minorWater`)
// that only the generalizer reads, to link water standing alone; older clients
// ignore the key, and both rode on 9 because 9 hadn't shipped yet.
export const OSM_SCHEMA_VERSION = 9;

/** The repo on GitHub — the same one ./cdn.json serves the published data from. */
export const GITHUB_REPO = `https://github.com/${cdn.repo}`;
export const GITHUB_ISSUES = `${GITHUB_REPO}/issues`;

/** The website, which plays the same daily game: what the desktop links to, and what its shared results point at. */
export const WEBSITE_URL = "https://inkcity.ralfz.com/";

export const DEVELOPER_URL = "https://ralfz.com/";

export const WIKIPEDIA_BASE = "https://en.wikipedia.org/wiki/";

export function wikipediaUrl(cityName: string): string {
  return WIKIPEDIA_BASE + encodeURIComponent(cityName.replace(/ /g, "_"));
}

const MAP_ZOOM = 13;

/**
 * `id` doubles as the persisted value, so these must match the serde names of
 * `MapProvider` in apps/desktop/src-tauri/src/config.rs. `osm` is the default: it's the data
 * the wallpaper is drawn from, and unlike Google Maps it's reachable everywhere
 * InkCity ships.
 */
export const MAP_PROVIDERS = [
  {
    id: "osm",
    labelKey: "general.mapOsm",
    url: (lat: number, lon: number) =>
      `https://www.openstreetmap.org/#map=${MAP_ZOOM}/${lat}/${lon}`,
  },
  {
    id: "here",
    labelKey: "general.mapHere",
    url: (lat: number, lon: number) =>
      `https://wego.here.com/?map=${lat},${lon},${MAP_ZOOM},normal`,
  },
  {
    id: "google",
    labelKey: "general.mapGoogle",
    url: (lat: number, lon: number) => `https://www.google.com/maps/@${lat},${lon},${MAP_ZOOM}z`,
  },
] as const;

export type MapProvider = (typeof MAP_PROVIDERS)[number]["id"];

export function mapUrl(provider: MapProvider, lat: number, lon: number): string {
  // Falls back to OpenStreetMap so a hand-edited config still opens a map.
  const entry = MAP_PROVIDERS.find((p) => p.id === provider) ?? MAP_PROVIDERS[0];
  return entry.url(lat, lon);
}

// Data-source attribution (legal obligation; also used by the website). Road
// geometry is OpenStreetMap under ODbL; the city list is GeoNames under CC BY 4.0.
export const OSM_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";
export const ODBL_URL = "https://opendatacommons.org/licenses/odbl/";
export const GEONAMES_URL = "https://www.geonames.org/";
export const CC_BY_URL = "https://creativecommons.org/licenses/by/4.0/";

// Credits (voluntary thanks, kept separate from the attribution above, which is
// a licence obligation). Names are interpolated into the localized string rather
// than written into it: a personal name isn't translated, so holding it in one
// place keeps it identical across all 20 locales and makes a correction — or a
// second contributor — a one-line edit instead of 20.
//
// One person, both visual surfaces: the app icon and the look of the rendered
// map (palettes, line weights, the ink-on-paper feel). Credited on one line
// rather than two, so the person reads as a contributor rather than as two
// unrelated line items.
export const VISUAL_DESIGNER = "Jie Xu";
