# 洪柏彥的書店街

An interactive self-introduction: a bookshop clerk with a backpack walks a road that is my career. Each theme is a shop, and each experience is a book on its shelf, telling what I did there and what I learned. Design handoff and the approved prototype are in [`reference/bookstreet-handoff/`](reference/bookstreet-handoff/DESIGN.md).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/
```

`dist/` is static and uses relative paths, so it can go straight to GitHub Pages (any sub-path or a custom domain).

Two pages are built:

- `index.html` — the 3D street.
- `catalog.html` — the whole portfolio as a plain page (for recruiters short on time, for sharing a link, and as the fallback when WebGL is missing). Its links deep-link into the street: `?shop=<themeId>&i=<book>` opens a shop, `?goto=<themeId>` walks to it.

## Editing content

All text lives in [`src/content/portfolio.json`](src/content/portfolio.json) (data model: DESIGN.md §9.1). Every visible string is a pair, `{ "zh": "…", "en": "…" }`; names, URLs and the email stay plain strings. Experiences marked `"draft": true` show a 「草稿」 / "Draft" badge, and an empty string in either language shows 【待補】 / [To do], so unconfirmed or untranslated copy never passes for final. In English copy, use straight quotes (`"`, `'`): curly ones fall back to full-width CJK glyphs.

The open content questions are in [`docs/content-checklist.md`](docs/content-checklist.md).

## Background music

Each character has its own background track, which loops and cross-fades when the visitor switches character. Put the files in `src/content/music/`, named after the character: `book`, `coffee`, `dance` or `gear` (for example `dance.mp3`). Supported formats are mp3, m4a, ogg, opus, webm and wav. A character without a file keeps its synthesized loop.

- Use only music you have the right to publish (your own, or royalty-free with a licence that allows it). Tracks from Spotify playlists cannot be used.
- Keep each file under about 5 MB: 128–192 kbps mp3 or m4a, ideally 1–3 minutes that loop cleanly.
- Optional `src/content/music/music.json` (UTF-8) shows a title and credit under the character and lets the dancer lock on the beat:

```json
{
  "dance": { "title": { "zh": "曲名", "en": "Title" }, "credit": "Artist (CC BY 4.0)", "bpm": 112, "offset": 0.05 }
}
```

`bpm` is the track's tempo and `offset` the seconds before the first beat; both are only used by the dance character.

Diagrams and photos for each experience go in `src/content/media/<stationId>/` (a `media.json` plus the files) and appear in that shop's work area automatically; click to view full screen. The format, style and safety rules are in [`docs/media-spec.md`](docs/media-spec.md), with a sample in [`docs/media-example/`](docs/media-example/).

## Languages

Chinese and English. The language is picked once per page load: `?lang=zh|en`, else the visitor's last choice (localStorage), else the browser language. The 中文 / EN button reloads in the other language and keeps an open shop open; links from the catalogue carry `lang`. Interface strings sit next to their use as `T('中文', 'English')` (`src/i18n.ts`); `portfolio.json` is resolved to one language when it loads, so the rest of the code reads plain strings.

The phone number is intentionally blank: anything in this file ships in the public bundle.

## Structure

```
src/
  content/       portfolio.json + derived themes/chapters; fixed design constants
  engine/        three.js world (imperative, one canvas)
    index.ts       renderer, main loop, camera, input, labels, mini-map
    world.ts       road, gates, shops, kiosks, procedural scenery chunks
    character.ts   GLB rigs, props on bone anchors, Locking choreography
    hero.ts        the four characters and their space-bar abilities
    movement.ts    second-order walking dynamics (fixed 120 Hz)
    nav.ts         click-to-go: grid A* + string pulling + waypoint tracking
    actions.ts     what the UI can ask for: open panels, travel, guided tour
  demo/hoverSim.ts autotune demo simulation (pure, fixed 240 Hz)
  audio/music.ts   background music: recorded tracks from src/content/music/, synthesized loops as fallback
  ui/            React panels: HUD, select screen, prompts, shop/catalogue/contact/backpack
  store.ts       UI state shared by engine and React (zustand)
public/models/   the four characters (Kenney Mini Characters, CC0), skin colour already unified
scripts/extract-models.mjs   regenerates public/models from the prototype's character.js
```

The engine writes to the store only when something visible changes; per-frame data (positions, labels, mini-map) never goes through React.

## Changes from the prototype

Behaviour is a straight port; these are the deliberate technical changes:

- **three.js r128 → 0.187.** Colour management is turned off and output kept linear, with light intensities × π, to reproduce the approved look exactly (`engine/colorspace.ts`).
- **No GPU memory leak in the fog.** Scenery shares cached geometries and materials, so dropping a chunk frees nothing and leaks nothing; fog colours are quantised.
- **Real path planning.** Click-to-go plans with A* around every known obstacle and re-plans as scenery streams in. The prototype's local repulsion could stall behind a shop.
- **Four distinct walking modes.** Damping ζ = 0.22 / 0.5 / 0.8 / 1.0 per chapter (the prototype had 0.22 then 1.0 for the rest).
- **Frame-rate independent simulation.** Walking runs at a fixed 120 Hz and the autotune demo at 240 Hz, sampling its trace and identification log on simulation time, so it behaves the same on a 30 fps phone and a 144 Hz monitor.
- **GLBs loaded as files** (no base64), skin UV fix baked in.
- **Removed** the box-man fallback character and unused code (`KM.cup`).
- **Phone layout.** On narrow or short screens the HUD collapses to brand + mini-map on top and the ability + a menu drawer at the bottom (`ui/Hud.tsx`). Two-finger pinch zooms, portrait widens the camera to 60°, a landscape phone shows the character beside the class panel, and the resolution is capped at 1.5× on touch devices.

## Open items

From DESIGN.md §9.2 / §11, still to decide or build:

- Copy marked `draft` and the English translation, both waiting for review; empty interest stories, `contact.closing`, `contact.github`, and no media for any experience yet (see `docs/media-spec.md`). See [`docs/content-checklist.md`](docs/content-checklist.md).
- Testing on real phones: layouts were checked in headless Chrome at 390×844 and 844×390, but frame rate, touch feel and audio on actual devices are unverified.
- Visible book-trading moment, leadership shown in the world, interests on the road, opening fly-over, collapsible HUD.
- Pre-rendering `catalog.html` to static HTML for search engines (today it renders client-side).
