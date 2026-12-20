// The shell, as traced from the plan photo; layout.js converts these to true metres.
// +x = plan right (north on the pen compass), +z = plan down (east). Origin = outer top-left corner.
import * as THREE from 'three';
import { Kit, M, H, metricUV } from './kit.js';
import { X, Z, box, at, W, L0, L1 } from './layout.js';
import { PLAN_B, B_DOOR } from './plan.js';

// Solid walls: [x0, z0, x1, z1]
export const WALLS = [
  // outer south (plan left)
  [0, 0, .22, 12.17],
  // west wall, master bedroom
  [.22, 0, .78, .22], [2.77, 0, 4.03, .22], [4.97, 0, 5.76, .22],
  // spine between the bedrooms/kitchen and the living/dining hall
  ...(PLAN_B ? [[5.76, -.08, 5.98, B_DOOR.t0], [5.76, B_DOOR.t1, 5.98, 8.58]] : [[5.76, -.08, 5.98, 5.54], [5.76, 6.66, 5.98, 8.58]]), [5.76, 9.56, 5.98, 12.4],
  // outer north (plan right), gap = main entrance
  [8.83, -.08, 9.05, 4.88], [8.83, 5.94, 9.05, 6.16], [8.83, 7.26, 9.05, 12.4], // 4.88-5.94: flat 01's own front door opening, now the shoe cabinet behind the dummy door
  // balcony door returns
  [5.98, 1.2, 6.3, 1.38], [8.55, 1.2, 8.83, 1.38], [5.98, 11.02, 6.3, 11.2], [8.55, 11.02, 8.83, 11.2],
  // east wall, guest + kitchen
  [.22, 11.96, .8, 12.17], [2.78, 11.96, 4.08, 12.17], [5.02, 11.96, 5.76, 12.17],
  // baths
  [.22, 3.46, .72, 3.62], [1.62, PLAN_B ? 3.62 : 3.46, 1.77, 8.6], // Plan B: the 5" wall end beside the walk-in door is taken out (only if it is blockwork) so the door can slide into the wardrobe [.22, 5.94, 1.62, 6.12], [.22, 8.42, .76, 8.6],
  // shaft
  [1.77, 4.14, 4.47, 4.28], [1.77, 7.82, 4.29, 7.98], [3.33, 7.98, 3.48, 8.6],
  // Plan B breaks the wall between the fridge niche and the powder room for a wider fridge; a thin new partition closes the powder room
  ...(PLAN_B ? [[4.29, 4.28, 4.47, 7.98], [4.47, 7.92, 4.95, 7.98], [4.905, 7.98, 4.95, 8.6]] : [[4.29, 4.28, 4.47, 8.6]]), // Plan B: the fridge niche runs on to the powder room door, so the fridge sits clear of the guest bedroom door
  // corridor end, utility, guest/kitchen partition
  // Plan B: the passage is no longer the way into the master, so the washer/dryer room takes its far end and becomes a powder room
  [4.47, 6.66, 5.76, 6.8], ...(PLAN_B ? [[4.47, 3.46, 4.98, 3.62], [5.73, 3.46, 5.76, 3.62]] : []), // Plan B: the master bath takes the old passage, with its door on the wardrobe line ...(PLAN_B ? [] : [[4.47, 8.46, 4.95, 8.6]]), [3.33, 9.56, 3.48, 11.96],
].map(box);
// Openings: lintel above `head`, sill wall below `sill`
const OPENINGS = [
  { b: [.78, 0, 2.77, .22], sill: .42, head: 2.45, win: 'x' },
  { b: [4.03, 0, 4.97, .22], sill: 1.08, head: 2.3, win: 'x' },
  { b: [.8, 11.96, 2.78, 12.17], sill: .42, head: 2.45, win: 'x' },
  { b: [4.08, 11.96, 5.02, 12.17], sill: 1.08, head: 2.3, win: 'x' },
  { b: [6.3, 1.2, 8.55, 1.38], sill: 0, head: 2.6, slide: true },
  { b: [6.3, 11.02, 8.55, 11.2], sill: 0, head: 2.6, slide: true },
  { b: PLAN_B ? [5.76, B_DOOR.t0, 5.98, B_DOOR.t1] : [5.76, 5.54, 5.98, 6.66], head: 2.28, arch: true }, { b: [5.76, 8.58, 5.98, 9.56], head: 2.28, arch: true },
  { b: [8.83, 6.16, 9.05, 7.26], head: 2.3 }, { b: [8.83, 4.88, 9.05, 5.94], head: 2.2, sill: .002 }, // the old doorway, filled by the shoe cabinet (the sill keeps it solid to walk into)
  { b: [.72, 3.46, 1.62, 3.62], head: 2.28 }, ...(PLAN_B ? [{ b: [1.62, 3.46, 1.77, 3.62], head: 2.28 }] : []), { b: [.76, 8.42, 1.62, 8.6], head: 2.28 },
  { b: [4.95, 8.46, 5.76, 8.6], head: 2.28 }, { b: [3.33, 8.6, 3.48, 9.56], head: 2.28 },
  { b: [3.48, 7.98, PLAN_B ? 4.905 : 4.29, 8.6], head: 2.3 }, ...(PLAN_B ? [{ b: [4.98, 3.46, 5.73, 3.62], head: 2.28 }] : []), // soffit over the fridge niche
].map((o) => ({ ...o, b: box(o.b) }));
export const ROOMS = [
  { name: 'Master bedroom', b: [.22, .22, 5.76, 3.5] }, { name: 'Living room', b: [5.98, 1.3, 8.83, 6.16] },
  { name: 'Entrance', b: [5.98, 6.16, 8.83, 7.5] }, { name: 'Dining', b: [5.98, 7.5, 8.83, 11.1] },
  { name: PLAN_B ? 'Walk-in closet' : 'Master bath', b: [.22, 3.5, 1.7, 6.03] }, { name: 'Guest bath', b: [.22, 6.03, 1.7, 8.5] },
  ...(PLAN_B ? [{ name: 'Master bath', b: [4.47, 3.5, 5.87, 6.73] }, { name: 'Powder room', b: [4.47, 6.73, 5.87, 8.53] }] : [{ name: 'Passage', b: [4.47, 3.5, 5.87, 6.73] }, { name: 'Utility', b: [4.47, 6.73, 5.87, 8.53] }]),
  { name: 'Guest bedroom', b: [.22, 8.5, 3.4, 12] }, { name: 'Kitchen', b: [3.4, 7.98, 5.87, 12] },
  { name: 'West balcony', b: [5.98, -.1, 8.83, 1.3] }, { name: 'East balcony', b: [5.98, 11.1, 8.83, 12.4] },
].map((r) => ({ ...r, b: box(r.b) }));

const DOORS = [
  { id: 'main', axis: 'z', c: [8.94, 6.16], w: 1.1, t: .22, hinge: 'min', swing: 1, leaf: true }, // opens: the lift lobby outside is built too
  { id: 'master', axis: 'z', c: PLAN_B ? [5.87, B_DOOR.t0] : [5.87, 5.54], w: PLAN_B ? B_DOOR.t1 - B_DOOR.t0 : 1.12, t: .22, hinge: PLAN_B ? 'min' : 'max', swing: 1, ang: 1.52, flush: true }, // Plan B: hinged on the desk side so the open door leaves the walk-in clear,
  { id: 'guest', axis: 'z', c: [3.405, 8.6], w: .96, t: .15, hinge: 'min', swing: -1, ang: 1.5 },
  ...(PLAN_B ? [] : [{ id: 'mbath', axis: 'x', c: [.72, 3.54], w: .9, t: .16, hinge: 'min', swing: -1, ang: 1.4, cane: true }]), // Plan B: the walk-in has a pocket door instead (furniture.js 'doorWIC')
  ...(PLAN_B ? [{ id: 'mbath2', axis: 'x', c: [4.98, 3.54], w: .75, t: .16, hinge: 'max', swing: 1, ang: 1.4, cane: true }] : []), // Plan B: the master bath's door
  { id: 'gbath', axis: 'x', c: [.76, 8.51], w: .86, t: .18, hinge: 'min', swing: 1, ang: 1.4 },
  { id: 'utility', axis: 'x', c: [4.95, 8.53], w: .81, t: .14, hinge: PLAN_B ? 'max' : 'min', swing: PLAN_B ? -1 : 1, ang: 1.4 },
].map((d) => { const [x, z] = d.c, c = at(x, z), e = d.axis === 'z' ? Z(z + d.w, x) - c[1] : X(x + d.w) - c[0]; return { ...d, c, w: +e.toFixed(4) }; });

// The lift lobby outside the main door (builder plan: 2.15 m wide, ending at the flat's two original doors). True metres.
export const LOBBY = { x0: 8.463, x1: 12.9, z0: 4.44, z1: 6.8 };
// wall above an arched opening: the lintel block minus a semicircular head (opening runs along x, width along z)
const archFill = ([x0, z0, x1, z1], head) => {
  const r = (z1 - z0) / 2, spr = head - r, s = new THREE.Shape(); s.moveTo(z0, spr); s.lineTo(z0, H); s.lineTo(z1, H); s.lineTo(z1, spr); s.absarc((z0 + z1) / 2, spr, r, 0, Math.PI, false);
  return new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 40 }).rotateY(-Math.PI / 2).translate(x1, 0, 0);
};
export function buildArchitecture(scene) {
  const k = new Kit(), cap = new Kit(), glass = new Kit(), colliders = [];
  const block = ([x0, z0, x1, z1], y0, y1, mat = M.wall) => k.box(x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, y0, (z0 + z1) / 2);
  const capOn = ([x0, z0, x1, z1]) => cap.box(x1 - x0, .012, z1 - z0, M.cap, (x0 + x1) / 2, H, (z0 + z1) / 2);
  const col = (b) => colliders.push({ x0: b[0], z0: b[1], x1: b[2], z1: b[3] });

  M.cap = new THREE.MeshBasicMaterial({ color: '#4a423b' }); M.cap.name = 'cap'; M.cap.userData.noShadow = true;
  for (const b of WALLS) { block(b, 0, H); capOn(b); col(b); }
  for (const o of OPENINGS) {
    const [x0, z0, x1, z1] = o.b; if (o.arch) k.add(archFill(o.b, o.head), M.wall, 0, 0, 0); else block(o.b, o.head, H); capOn(o.b);
    if (o.sill) { block(o.b, 0, o.sill); col(o.b); }
    const w = x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = o.head - (o.sill || 0);
    if (o.win) {
      k.box(w, .03, .28, M.stone, cx, o.sill, cz);
      frame(cx, o.sill + .03, cz, w, h - .03, 2);
    }
    if (o.slide) { // three panels; the one nearest the spine is slid open so you can step outside
      k.box(w, .05, .12, M.black, cx, o.head - .05, cz); k.box(w, .012, .12, M.black, cx, 0, cz);
      for (const s of [-1, 1]) k.box(.05, o.head, .12, M.black, cx + s * (w / 2 - .025), 0, cz);
      const pw = w / 3;
      for (const [i, dz] of [[1, -.03], [1, .03], [2, 0]]) panel(x0 + pw * (i + .5), .012, cz + dz, pw, o.head - .06);
      col([x0 + pw, z0, x1, z1]);
    }
  }
  function panel(x, y, z, w, h) {
    k.box(w, .05, .035, M.black, x, y, z).box(w, .05, .035, M.black, x, y + h - .05, z);
    for (const s of [-1, 1]) k.box(.045, h, .035, M.black, x + s * (w / 2 - .022), y, z);
    glass.box(w - .06, h - .1, .01, M.glass, x, y + .05, z);
  }
  function frame(x, y, z, w, h, n) { for (let i = 0; i < n; i++) panel(x - w / 2 + (w / n) * (i + .5), y, z + (i ? .02 : -.02), w / n, h); }

  // balcony parapets
  const hx = (X(5.98) + X(8.83)) / 2, hw = X(8.83) - X(5.98);
  for (const z of [Z(-.02, 7), Z(12.34, 7)]) {
    k.box(hw, .12, .1, M.wall, hx, 0, z).box(hw, .04, .06, M.black, hx, 1.06, z);
    glass.box(hw, .94, .012, M.glass, hx, .12, z); col([X(5.98), z - .06, X(8.83), z + .06]);
  }
  // bathroom stone cladding (thin skins over the plaster)
  const skin = (x0, z0, x1, z1, m = M.bathTile) => k.box(Math.max(.012, x1 - x0), H - .005, Math.max(.012, z1 - z0), m, (x0 + x1) / 2, 0, (z0 + z1) / 2);
  const b0 = X(.22), b1 = X(1.62), zb = [3.62, 5.94, 6.12, 8.42].map((z) => Z(z));
  // master bath: ribbed limestone on three walls
  const mb = PLAN_B ? [X(4.47), Z(3.62), X(5.76), Z(6.66)] : [b0, zb[0], b1, zb[1]]; // Plan B: the master bath moved to the old passage
  skin(mb[0], mb[1], mb[0] + .012, mb[3]); skin(mb[2] - .012, mb[1], mb[2], mb[3]); skin(mb[0], mb[3] - .012, mb[2], mb[3]);
  // guest bath: the same calm stone as the master
  skin(b0, zb[2], b0 + .012, zb[3], M.bathTile2); skin(b1 - .012, zb[2], b1, zb[3], M.bathTile2); skin(b0, zb[2], b1, zb[2] + .012, M.bathTile2);

  // ceiling
  const ceil = new Kit();
  const xs = X(5.98), zr = Z(12.17), z0 = Z(1.2, 7), z1 = Z(11.2, 7);
  ceil.box(xs, .16, zr, M.ceiling, xs / 2, H, zr / 2).box(W - xs, .16, z1 - z0, M.ceiling, (W + xs) / 2, H, (z0 + z1) / 2);
  for (const [a, b] of [[L0, z0], [z1, L1]]) { ceil.box(W - xs, .16, b - a, M.ceiling, (W + xs) / 2, H, (a + b) / 2); for (const x of [6.3, 7.5]) ceil.cyl(.042, .042, .014, M.spot, x, H - .013, (a + b) / 2, { seg: 20 }); }
  // a light cove washes the stone in both baths, and the master bedroom's headwall
  {     for (const [a, b, x0] of [PLAN_B ? [mb[1], mb[3], mb[0]] : [zb[0], zb[1], b0], [zb[2], zb[3], b0], [.22, zb[0] - .17, b0]]) { const n = (b - a) - .1, c = (a + b) / 2; ceil.box(.014, .014, n, M.led, x0 + .03, H - .045, c).plane(n, .55, M.glowDown, x0 + .0135, H - .045 - .275, c, { ry: Math.PI / 2 }); } }
  // recessed downlights
  const spots = [[7.4, 2.2], [7.4, 3.6], [7.4, 5], [7.4, 6.7], [7.4, 8.1], [7.4, 9.7], [4.6, 9.1], [4.6, 10.2], [4.6, 11.3], [5.3, 4.6], [5.3, 5.9], [5.3, 7.9],
    [1, 1.2], [1, 2.8], [3.4, 2.7], [4.9, 1], [1, 9], [2.6, 9], [2.6, 11.4], [.9, 4.6], [.9, 7.3], [3.885, 8.3]];
  for (const [tx, tz] of spots) {
    const [x, z] = at(tx, tz), y = tx === 3.885 ? 2.3 : H;
    ceil.cyl(.055, .055, .012, M.black, x, y - .01, z, { seg: 20 }).cyl(.042, .042, .014, M.spot, x, y - .013, z, { seg: 20 });
  }
  { const px = X(5.76), pz0 = Z(PLAN_B ? 3.62 : 3.5), pz1 = Z(PLAN_B ? 6.66 : 6.73), n = pz1 - pz0 - .1, c = (pz0 + pz1) / 2; // wash the passage's far wall so the narrower corridor feels bright
    ceil.box(.014, .014, n, M.led, px - .03, H - .045, c).plane(n, .6, M.glowDown, px - .0135, H - .045 - .3, c, { ry: -Math.PI / 2 }); }
  // curtain coves
  for (const [x, z, w] of [[1.55, .22, 2.6], [4.07, .22, 1.1], [1.61, 10.955, 2.6], [hx, Z(1.38, 7) + .02, 2.7], [hx, Z(11.02, 7) - .02, 2.7]]) ceil.box(w, .012, .012, M.led, x, H - .02, z);

  // ground slab, shaft and balcony floors
  const len = L1 - L0, mid = (L0 + L1) / 2, pad = ([a, b, c, d], m) => k.box(c - a, .006, d - b, m, (a + c) / 2, 0, (b + d) / 2);
  k.box(W, .2, len, M.cap, W / 2, -.215, mid); pad(box([1.77, 4.28, 4.29, 7.82]), M.gap); pad(mb, M.bathTile); pad([b0, zb[2], b1, zb[3]], M.bathTile2);
  for (const b of [box([5.98, -.02, 8.83, 1.2]), box([5.98, 11.2, 8.83, 12.34])]) for (let i = 0, n = 10, h = (b[3] - b[1]) / n; i < n; i++) k.box(b[2] - b[0], .012, h - .006, M.deck, (b[0] + b[2]) / 2, 0, b[1] + h * (i + .5), { swap: true });
  const fg = metricUV(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2).translate(W / 2, 0, mid));
  const floor = new THREE.Mesh(fg, M.floor); floor.receiveShadow = true;

  { // lift lobby: floor, side walls, far wall, ceiling with two lights, the electrical duct shutter and the stair door
    const { x0, x1, z0, z1 } = LOBBY, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = .2;
    k.box(x1 - x0 + t, .2, z1 - z0 + 2 * t, M.cap, cx + t / 2, -.215, cz).box(x1 - x0, .006, z1 - z0, M.lobbyFloor, cx, 0, cz);
    for (const b of [[x0, z0 - t, x1 + t, z0], [x0, z1, x1 + t, z1 + t], [x1, z0, x1 + t, z1]]) { block(b, 0, H, M.lobbyWall); capOn(b); col(b); }
    ceil.box(x1 - x0, .16, z1 - z0, M.ceiling, cx, H, cz); for (const x of [9.3, 11.4]) ceil.cyl(.17, .17, .03, M.porcelain, x, H - .03, cz, { seg: 32 }).cyl(.15, .15, .004, M.led, x, H - .034, cz, { seg: 32 });
    k.box(.7, 2.1, .03, M.liftSteel, 11.3, 0, z0 + .015).box(.03, .2, .01, M.black, 11.55, 1.05, z0 + .035); // E.D./T.D. duct shutter
    k.box(.03, 2.15, 1.0, M.liftSteel, x1 - .015, 0, cz).box(.012, .03, .25, M.black, x1 - .035, 1.05, cz + .3); // fire door to the stairs
  }
  // doors
  const doors = DOORS.map((d) => {
    const g = new THREE.Group(), f = new Kit(), z = d.axis === 'z', head = OPENINGS.find((o) => z ? o.b[1] === d.c[1] && o.b[0] < d.c[0] && o.b[2] > d.c[0] : o.b[0] === d.c[0] && o.b[1] < d.c[1] && o.b[3] > d.c[1]).head;
    for (const x of [.03, d.w - .03]) f.box(.06, head, d.t + .03, M.door, x, 0, 0);
    f.box(d.w, .06, d.t + .03, M.door, d.w / 2, head - .06, 0, { swap: true });
    const fr = f.done(); fr.position.set(d.c[0], 0, d.c[1]); if (z) fr.rotation.y = -Math.PI / 2; g.add(fr);
    const lw = d.flush ? d.w - .012 : d.w - .13, lh = d.flush ? head - .008 : head - .075, l = new Kit();
    if (d.flush) { // concealed door: same linen as the wall it sits in, only a shadow gap and a slim edge pull
      g.remove(fr); { const r = lw / 2, sp = lh - r, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(lw, 0); s.lineTo(lw, sp); s.absarc(r, sp, r, 0, Math.PI, false); s.closePath(); l.add(new THREE.ExtrudeGeometry(s, { depth: .034, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -.034), M.linen, 0, .006, 0); } l.box(.012, .34, .006, M.brass, lw - .035, .9, .0015).box(.012, .34, .006, M.brass, lw - .035, .9, -.0355);
    } else if (d.leaf) {
      l.box(lw, lh, .045, M.door, lw / 2, .01, 0);
      l.plane(lw, lh, M.leafDoor, lw / 2, .01 + lh / 2, .024, { ry: 0 }).plane(lw, lh, M.leafDoor, lw / 2, .01 + lh / 2, -.024, { ry: Math.PI });
      for (const s of [-1, 1]) l.box(.05, .26, .012, M.black, lw - .07, .95, s * .03).box(.15, .02, .02, M.black, lw - .12, 1.09, s * .075).box(.02, .02, .06, M.black, lw - .06, 1.09, s * .05);
    } else if (d.cane) { // matches master wardrobe walnut + woven-cane shutter design seamlessly
      const cw = lw / 2;
      for (let i = 0; i < 2; i++) {
        const cx = cw * (i + .5), W = cw - .005;
        l.box(W - .05, lh - .08, .018, M.cane, cx, .05, 0);
        for (const s of [-1, 1]) l.box(.048, lh - .02, .036, M.wood, cx + s * (W / 2 - .024), .02, 0);
        for (const q of [.02, 1.08, lh - .048]) l.box(W - .096, .048, .036, M.wood, cx, q, 0, { swap: true });
      }
      for (const s of [-1, 1]) l.box(.012, .16, .02, M.brass, lw - .04, 1.02, s * .026);
    } else {
      l.box(lw, lh, .04, M.door, lw / 2, .01, 0).box(lw, .1, .046, M.black, lw / 2, .95, 0).box(.006, .93, .043, M.black, lw - .14, .01, 0);
      for (const s of [-1, 1]) l.cyl(.026, .026, .02, M.black, lw - .07, .99, s * .03, { rx: Math.PI / 2, seg: 16 }).box(.14, .02, .016, M.black, lw - .12, .99, s * .065).cyl(.02, .02, .012, M.black, lw - .07, .89, s * .026, { rx: Math.PI / 2, seg: 16 });
    }
    const pivot = l.done(), off = d.flush ? (d.hinge === 'min' ? .006 : d.w - .006) : d.hinge === 'min' ? .065 : d.w - .065;
    pivot.position.set(d.flush ? X(5.98) + .037 : d.c[0] + (z ? 0 : off), 0, d.c[1] + (z ? off : 0));
    const base = z ? (d.hinge === 'min' ? -Math.PI / 2 : Math.PI / 2) : (d.hinge === 'min' ? 0 : Math.PI);
    pivot.rotation.y = base; g.add(pivot); scene.add(g);
    if (d.locked) col(box([8.83, 6.16, 9.05, 7.26]));
    return { ...d, pivot, base, open: 0, cx: d.c[0] + (z ? 0 : d.w / 2), cz: d.c[1] + (z ? d.w / 2 : 0) };
  });

  const shell = k.done(), capG = cap.done(), ceilG = ceil.done(), glassG = glass.done();
  scene.add(shell, capG, ceilG, glassG, floor); capG.visible = false;
  return { shell, cap: capG, ceiling: ceilG, floor, doors, colliders };
}
