# Handoff: open work and how to continue

Read `AGENTS.md` first (owner rules, build, orientation). This file lists what is done and what is still open.

## How to build and publish
    git clone https://github.com/rasamjob-hub/apartment && cd apartment
    npm install
    npm run build
    cp dist/index.html index.html
    cp dist/plan-b/index.html plan-b/index.html
    git add -A && git commit -m "<what changed in the apartment>" && git push origin main
Pages: Plan A https://rasamjob-hub.github.io/apartment/ , Plan B https://rasamjob-hub.github.io/apartment/plan-b/

The "Floor plan" button (top bar) draws a dimensioned 2D plan from the live model (`src/floorplan.js`), so it updates by itself. After big changes, also refresh the PNG copies `floor-plan.png` and `plan-b/floor-plan.png` (open the page, Floor plan, Download PNG, and commit the file).

## Done (on main)
- Lift lobby outside the main door (both plans): twin walnut doors with brass jaali. The left one is the real door with a safety door and the name plate "Mrs. Prerana Rasam" at eye height. The right one is a dummy: it is the shoe cabinet, built into flat 01's original door opening (0.2 m) plus the 0.15 m casing. Its leaf swings open as you walk up; a "Open / Close shoe cabinet" button shows in the lobby. Toran, bell, lift, plant, ceiling light.
- Plan B: walk-in closet behind the master wardrobe, then (latest) the bath/closet SWAP:
  - Master bath in the old passage column: 9'2" x 4'3", door on the wardrobe line (door id `mbath2`). Vanity and WC on the shaft wall, shower at the far end.
  - Walk-in closet in the old master bath: 7'0" x 4'0" (saree + luggage wardrobe, shoe rack, mirror, peg rail).
  - Powder room behind it: 5'0" x 4'3" (stacked washer-dryer + basin, WC). The partition sits at Plan A's position.
- Plan B: fridge niche widened (partition beside the fridge removed), fridge 0.31 m further from the guest door.
- Floor plan tab in both plans, with Download PNG.

## Open work
1. **Bedroom nook (both plans), owner's reference image:** raise the window daybed (about 0.6 to 0.7 m seat height) on a walnut base with open cubby shelves facing the room, add ONE wide step in front, keep the desk running on from the daybed in an L, the arched niche with shelves beside it, a floating shelf with LED strip over the desk, the slatted AC cover above, a bamboo roman blind and sheer curtain at the window, and the arched floor mirror. The nook window's position and size must NOT change. Items: `seat` (nookDaybed), `desk`, `nookSh`, `nookArch`, `blindM`, `curtM2`, `acCover` in `src/furniture.js`; Plan B moves some of them in the `if (PLAN_B)` block.
2. **Kitchen (waiting for the owner to choose Plan A, Plan B or both):** more flat counter around the hob. Moving the tall oven/microwave unit to the other end only mirrors the layout. Proposal: oven under the hob, microwave in an upper cabinet, tall unit removed, so the whole 7'1" run is counter. Item `hob` (type `hob`, builder `P.hob`).
3. Vastu points the owner checks: the master bath now sits nearer the centre and north of the flat (Plan B); the stove makes the cook face south.

## Checks before each push
Build with no errors, open both pages, console clean, look at each room you changed (room buttons), check an iPhone-sized viewport.
