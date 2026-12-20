# Apartment walkthrough

The live walkthrough is `index.html`, served by GitHub Pages. It is one self-contained file and works offline.

After a change: `npm run build`, then copy `dist/index.html` to `index.html` and push.

## Change the code
    npm install
    npm run dev      # http://localhost:5178, rebuilds on refresh
    npm run build    # writes dist/index.html

| File | What it holds |
|---|---|
| `src/architecture.js` | Walls, openings, doors, rooms, in metres (`WALLS`, `OPENINGS`, `DOORS`) |
| `src/furniture.js` | Every piece, its position (`LIST`), the Add catalogue (`CATALOG`) and tap styles |
| `src/presets.js` | Palettes, swatches and lighting moods |
| `src/textures.js`, `src/kit.js` | Painted textures, materials, geometry helpers |
| `src/views.js` | Sea and city panoramas |
| `src/main.js`, `src/ui.js` | Rendering, movement, editing, panel |

Room sizes come from the builder's plan for flats 01 + 02 (`src/layout.js`); the layout follows the newer plan with the walls removed.
Designs are saved in the browser you use, on that device only.

## Design 2 (from the reference photos)

- Kitchen: two designs, "Sage arches" and "Oak & cream" (`KITCHENS` in `src/presets.js`); wall tiles are in `TILES` in `src/textures.js`.
- Living: linen-panelled TV wall (`P.linenWall`) with the master door set flush in it (`flush: true` in `DOORS`), floating console and curved shelf column.
- Dining: ceramic wall dishes (`P.dishes`). Master: window seat, swept curtain, rattan pendant, cane wardrobe.
- Balconies: egg swing on the sea side (`swingParts`), bench nook on the city side (`P.cityNook`).

## Bathrooms

- Master: ribbed limestone, fluted walnut floating vanity with oval vessel and wall-set brass tap, arched backlit mirror, lit shelf niche, black-framed glass shower with niche (`P.vanity`, `P.bathMirror`, `P.bathNiche`, `P.shower`).
- Guest: tadelakt walls, rough stone shower walls with pebble floor, oak drawer vanity with stone bowl and black tap, round halo mirror, oak slat ceiling, jute rug.
- Wall finishes are `BATHS` in `src/textures.js` (Surfaces tab); materials are `bathTile`, `bathTile2`, `bathRock`, `pebble` in `src/kit.js`.
