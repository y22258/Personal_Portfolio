# 洪柏彥的書店街

An interactive self-introduction: a bookshop clerk with a backpack walks a road that is my career, trading books at every stop. Design handoff and the approved prototype are in [`reference/bookstreet-handoff/`](reference/bookstreet-handoff/DESIGN.md).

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

All text lives in [`src/content/portfolio.json`](src/content/portfolio.json) (data model: DESIGN.md §9.1). Experiences marked `"draft": true` show a 「草稿」 badge, and empty fields show 【待補】, so unconfirmed copy never passes for final.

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
  audio/music.ts   synthesized background loops (Web Audio)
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

- Copy marked `draft`, especially every 「換回的書」; empty interest stories; tagline still mentions a book cart; `contact.github`, `contact.closing`.
- Testing on real phones: layouts were checked in headless Chrome at 390×844 and 844×390, but frame rate, touch feel and audio on actual devices are unverified.
- Visible book-trading moment, leadership shown in the world, interests on the road, opening fly-over, collapsible HUD.
- Pre-rendering `catalog.html` to static HTML for search engines (today it renders client-side).
