# Handoff: open work and how to continue

Read `AGENTS.md` first (owner rules, build, orientation). This file lists what is done and what is still open.

## How to build and publish
    git clone https://github.com/rasamjob-hub/apartment && cd apartment
    npm install
    npm run build
    cp dist/index.html index.html
    git add -A && git commit -m "<what changed in the apartment>" && git push origin main
Page: https://rasamjob-hub.github.io/apartment/ (the former Plan B; Plan A was retired on 2026-12-29, and /plan-b/ redirects here). Notes below that mention Plan A are history.

The "Floor plan" button (top bar) draws a dimensioned 2D plan from the live model (`src/floorplan.js`), so it updates by itself. After big changes, also refresh the PNG copy `floor-plan.png` (open the page, Floor plan, Download PNG, and commit the file).

## Done (on main)
- Lift lobby outside the main door (both plans): twin walnut doors with brass jaali. The left one is the real door with a safety door and the name plate "Mrs. Prerana Rasam" at eye height. The right one is a dummy: it is the shoe cabinet, built into flat 01's original door opening (0.2 m) plus the 0.15 m casing. Its leaf swings open as you walk up; a "Open / Close shoe cabinet" button shows in the lobby. Toran, bell, lift, plant, ceiling light.
- Plan B: walk-in closet behind the master wardrobe, then (latest) the bath/closet SWAP:
  - Master bath in the old passage column: 9'2" x 4'3", door on the wardrobe line (door id `mbath2`). Vanity and WC on the shaft wall, shower at the far end.
  - Walk-in closet in the old master bath: 7'0" x 4'0" (saree + luggage wardrobe, shoe rack, mirror, peg rail).
  - Powder room behind it: 5'0" x 4'3" (stacked washer-dryer + basin, WC). The partition sits at Plan A's position.
- Plan B: fridge niche widened (partition beside the fridge removed), fridge 0.31 m further from the guest door.
- Floor plan tab in both plans, with Download PNG.
- Bedroom nook (both plans): 2-tier oak platform matching the reference photo — flush 1'7½" × 2'7½" (11" high) left landing step beside the arched mirror, raised 4'3" × 2'7½" daybed with 3×2 open cubbies flush below, sheer linen curtain resting on the step, desk props, brass sconce, oak AC cover.
- Master wardrobe & bath/walk-in doors (both plans): Plan B walk-in pocket door (`doorWIC`), Plan A master bath door (`mbath`) + matching overhead cane loft (`loftA`), and Plan B master bath door (`mbath2`) all match the walnut-and-cane wardrobe design as one continuous unit.
- Plan B walk-in: walnut-and-cane pocket door that slides into the wardrobe end; the 5" wall end between door and wardrobe is removed (owner to confirm it is blockwork, not RCC).
- Kitchen (both plans): one 7'1" counter, oven removed (converted to 3 deep storage drawers under the hob), symmetrical fluted-glass upper cabinets, countertop microwave on the dry end of the sink platform.
- Plan B: jhula centered in the 9'0" living hall.
- Living room (2026-12-29): 10'6" sofa on the front-door wall under the walnut feature wall with the round art; TV and floating console on the linen arch wall beside the bedroom door; 2 ft coffee table.
- Aquarium partition (`P.tankWall`, item id `unit`): 3'11" see-through tank with open shelves above, between the front door and the dining table. It replaced the bar + aquarium tower; the entrance console is back.
- Master bath restyle (both plans): sand-terrazzo walls, floating oak vanity with stone vessel basin, oval backlit mirror, brass walk-in shower with long lit niche, round jute rug, rattan pendant, wall-hung WC with brass flush plate only (`ni1` and `olive1` removed).
- Guest bedroom (both plans): low corner minimal-wood cream plaster platform daybed (`6'10½" × 3'4"`, top flush at `1'5¾"` with the window sill) tucked into the south-east corner with a pull-out trundle guest bed below (`6'3" × 3'0"`), soft sage-green throw, block-print Roman blind, side tables and old wooden headboard removed.

## Open work
1. Site checks (owner): confirm the 5" wall end removed beside the Plan B walk-in door is blockwork (not RCC), and confirm flat 01's old door opening exists on site for the dummy-door shoe cabinet.
2. Vastu points the owner checks: the master bath now sits nearer the centre and north of the flat (Plan B); the stove makes the cook face south.

## Checks before each push
Build with no errors, open the page, console clean, look at each room you changed (room buttons), check an iPhone-sized viewport.
