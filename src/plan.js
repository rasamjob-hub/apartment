// The apartment's floor plan. The wall facing the main door is RCC, so the master is entered through the builder's own
// doorway off the living room, and the living room is planned round it. This was "Plan B"; it became the only published
// plan on 2026-12-29. The retired Plan A (master entered from the entrance hall) is what the PLAN_B = false branches draw.
export const PLAN = typeof __PLAN__ === 'string' ? __PLAN__ : 'b';
export const PLAN_B = PLAN === 'b';
// Plan B doorway in the spine wall, traced plan units (layout.js) and true metres on the living-room side
export const B_DOOR = { t0: 2.706, t1: 3.608, z0: 2.3802, z1: 3.2596 };
