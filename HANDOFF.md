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
- Bedroom nook (both plans), from the owner's prompt and image: 2-tier oak platform. Upper seat 1.7 x 0.8 m, top 0.56 m plus 0.15 m mattress (stays under the 1.08 m sill). One wide 0.28 m step along the front left, 0.85 x 0.5 m. Six cubbies with books and ceramics. Desk props (laptop, brass lamp, mug, notebook), brass wall sconce, oak AC cover. The arched door keeps the shared house door finish.
- Plan B walk-in: walnut pocket door that slides into the wardrobe end; the 5" wall end between door and wardrobe is removed (owner to confirm it is blockwork, not RCC).
- Kitchen (both plans): one 7'1" counter, oven under the hob, microwave in an upper cabinet.
- Plan B jhula moved clear of the aquarium (about 2'4" gap).
- Kitchen (both plans): oven under the hob, microwave in an upper cabinet, tall unit removed, so the hob wall is one 7'1" counter.
- Plan B: jhula moved 0.65 m toward the sofa wall so the aquarium has about 2'4" clear in front for cleaning.

## Open work
1. Master bath restyle (owner's spa image), first pass pushed, both plans: sand-terrazzo walls (new 'sandstone' in BATHS, default for bath1), floating oak vanity with thick stone top and vessel basin (vanity mode 'float'), oval backlit mirror ('oval'), brass walk-in shower with long lit niche (shower v.brass, v.long), round jute rug (bathMat v.round), rattan pendant 'pend1', olive tree 'olive1' (P.oliveTree), cove light now follows the Plan B bath. To do: view 'mbath' preset and Plan A bath; the olive tree looks sparse and blocks the shower view, so make it fuller or move it to the corner beside the WC; consider dropping the lit shelf niche 'ni1' above the WC (the image has only a brass flush plate); iPhone check.
2. Guest bedroom (owner's image, not started): replace the sofa cum bed with a window-level platform daybed (top at the guest window sill), with a pull-out bed below. Use as little wood as possible. Remove the side tables. The guest window size and position stay fixed.
3. Vastu points the owner checks: the master bath now sits nearer the centre and north of the flat (Plan B); the stove makes the cook face south.

## Checks before each push
Build with no errors, open both pages, console clean, look at each room you changed (room buttons), check an iPhone-sized viewport.
