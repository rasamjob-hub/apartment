# Apartment walkthrough: notes for coding agents

An interactive 3D walkthrough of a real apartment (21st floor, Mumbai area), built with three.js and bundled by esbuild into ONE self-contained HTML file. GitHub Pages serves `index.html` from the root of `main`:
https://rasamjob-hub.github.io/apartment/

## Build and publish
    npm install
    npm run dev       # http://localhost:5178, rebuilds on every refresh
    npm run build     # writes dist/index.html
    cp dist/index.html index.html   # REQUIRED: Pages serves the root index.html, not dist/
Commit both the `src/` change and the new root `index.html`, then push to `main`. Pages redeploys in 1 to 2 minutes.

## The floor plan
- There is one published plan: the former "Plan B", at the main link. The wall facing the main door is RCC, so the master is entered through the builder's own doorway off the living room. Plan A was retired on 2026-12-29 and is not built or published.
- `plan-b/index.html` is only a redirect to the main link, so links shared earlier keep working. Do not copy a build into it.
- In `src/`, `PLAN_B` is now always true. New work goes in the `PLAN_B` branches (furniture moves are in the `if (PLAN_B)` block after `LIST` in `src/furniture.js`).
- Saved designs use the localStorage key `apartment-walkthrough-planb-v1`. Do not rename it.
- Thick grey walls on the builder's plan are RCC: never cut new openings in them.

## Rules from the owner (do not break)
- No structural changes. Walls, window positions and sizes, door openings and removed walls stay as they are (`WALLS`, `OPENINGS`, `DOORS` in `src/architecture.js`). Change furniture, finishes and lighting only, unless the owner asks.
- Keep the page fully offline: no CDN scripts, no remote images, no fonts from the web. Every texture is painted on a canvas in `src/textures.js`. The one photo is embedded as a data URI in `src/statue.js`.
- It must keep working on iPhone Safari. Phones get lighter rendering (`PHONE` in `src/main.js`). Do not raise texture or shadow sizes on phones. Test at an iPhone-sized viewport.
- Keep about 60 fps on a laptop. Merge geometry with the `Kit` class (one mesh per material); do not add many separate meshes or extra real-time lights.
- Designs are saved in each viewer's localStorage under `apartment-walkthrough-planb-v1`. Do not rename existing item ids in `LIST`, or saved designs lose their changes.
- The design should look elegant, warm and lived-in, like a home, not a hotel.

## Orientation and facts
- Model axes: +x = north, +z = east (north is to the right on the plan). The sea balcony is WEST (low z), the city balcony EAST (high z).
- Sea and mangroves on the west (sofa) side; city on the east side. Ceiling height 2.8 m (estimate).
- The owner checks Vastu. Known open points: the stove now makes the cook face south (Vastu prefers facing east); the guest mirror reflects the sofa cum bed when it is opened as a bed.

## Where things are
| File | What it holds |
|---|---|
| `src/architecture.js` | Walls, openings, doors, ceiling lights (traced plan units; `layout.js` converts to metres) |
| `src/furniture.js` | Every piece: builders `P.<type>`, placements `LIST` (id, name, type, x, z, rotation, w, d, options in metres), Add catalogue `CATALOG` |
| `src/presets.js` | Style palettes (`STYLES`), kitchen designs, colour swatches, lighting moods |
| `src/textures.js`, `src/kit.js` | Canvas-painted textures, materials (`M`), geometry helper `Kit` |
| `src/views.js` | Painted sea and city panoramas outside the windows |
| `src/main.js`, `src/ui.js` | Rendering, movement, editing, the Customize panel, room presets |

Local frame for every piece: front faces +z, back at -z, floor at y = 0. Rotation L = -90, R = 90 degrees. Option `flip: 1` mirrors a module left to right.

## Before you push
1. `npm run build` with no errors, and copy `dist/index.html` to `index.html`.
2. Open the page, check the browser console has no errors, and look at every room you changed (the room buttons at the bottom jump to each view).
3. Check an iPhone-sized viewport.
4. Write a short commit message that says what changed in the apartment.
