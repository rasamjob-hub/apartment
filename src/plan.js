// Which floor plan this build shows. Plan A: master bedroom entered from the entrance hall (the original design).
// Plan B: the wall facing the main door is RCC, so the master is entered through the builder's own doorway
// off the living room, and the living room is re-planned round it. build.mjs sets __PLAN__ for each page.
export const PLAN = typeof __PLAN__ === 'string' ? __PLAN__ : 'a';
export const PLAN_B = PLAN === 'b';
// Plan B doorway in the spine wall, traced plan units (layout.js) and true metres on the living-room side
export const B_DOOR = { t0: 2.706, t1: 3.608, z0: 2.3802, z1: 3.2596 };
