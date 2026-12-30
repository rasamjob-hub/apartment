// Furniture. Local frame for every piece: front faces +z, back at -z, floor at y = 0.
import * as THREE from 'three';
import { Kit, M, H } from './kit.js';
import { rnd, reseed, ARTS } from './textures.js';
import { artMaterial } from './kit.js';
import { PLAN_B, B_DOOR } from './plan.js';

const PI = Math.PI, rr = (a, b) => a + (b - a) * rnd();

/* ---------- soft-goods geometry ---------- */
function pillow(w, h, t) {
  const g = new THREE.BoxGeometry(w, h, t, 14, 14, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2), s = Math.sign(p.getZ(i));
    const b = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), .55);
    p.setXYZ(i, p.getX(i) * (1 - .07 * (1 - v * v)), p.getY(i) * (1 - .07 * (1 - u * u)), s * (t / 2) * (b + .03));
  }
  g.computeVertexNormals(); return g;
}
// Cloth lying on a w x l box, hanging over three sides
function drapeOver(w, l, over, drop, wr = .012) {
  const W = w + 2 * over, L = l + over, g = new THREE.PlaneGeometry(W, L, 70, 70).rotateX(-PI / 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + over / 2; uv.setXY(i, x, z);
    const ex = Math.max(0, Math.abs(x) - w / 2) / over, ez = Math.max(0, z - l / 2) / over, e = Math.min(1, Math.max(ex, ez));
    const wave = Math.sin(x * 9 + z * 5) * .6 + Math.sin(z * 14 - x * 6) * .4 + Math.sin(x * 23 + z * 17) * .25;
    const flare = .035 * e + Math.sin((ex > ez ? z : x) * 21) * .016 * e;
    const nx = Math.sign(x) * (Math.min(Math.abs(x), w / 2) + (ex > 0 ? flare : 0)), nz = Math.min(z, l / 2) + (ez > 0 ? flare : 0);
    p.setXYZ(i, nx, -drop * Math.pow(e, 1.25) + wave * wr * (1 - e), nz);
  }
  g.computeVertexNormals(); return g;
}
function curtain(w, h, folds, amp) {
  const g = new THREE.PlaneGeometry(w, h, folds * 10, 5), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), t = (x / w + .5) * folds * 2 * PI; uv.setXY(i, x * 1.5, y);
    p.setZ(i, Math.sin(t) * amp * (.75 + .25 * (.5 - y / h)) + Math.sin(t * .37) * amp * .5); p.setX(i, x + Math.cos(t) * amp * .25);
  }
  g.computeVertexNormals(); return g;
}
function leafGeo(len, wid, droop, seg = 7) {
  const g = new THREE.PlaneGeometry(1, 1, 2, seg), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + .5, s = Math.pow(Math.sin(PI * Math.min(1, t * .93 + .05)), .75);
    const a = t * droop;
    p.setXYZ(i, u * wid / 2 * s, droop ? len * Math.sin(a) / droop : len * t, (droop ? len * (1 - Math.cos(a)) / droop : 0) + Math.abs(u) * wid * .16 * s);
  }
  g.computeVertexNormals(); return g;
}
// Partial ring of upholstery: curved chair backs
function shell(k, r, t, h, y, arc, mat, rake = .03) {
  const o = [[r - t / 2, 0], [r, -.012], [r + t / 2, 0], [r + t / 2 + rake, h * .5], [r + t / 2 + rake, h - .02], [r + rake, h], [r - t / 2 + rake, h - .02], [r - t / 2 + rake * .5, h * .5], [r - t / 2, 0]];
  const g = new THREE.LatheGeometry(o.map((p) => new THREE.Vector2(...p)), 26, PI - arc, arc * 2);
  k.add(g, mat, 0, y, 0);
  for (const s of [-1, 1]) k.box(t + .01, h, .03, mat, Math.sin(PI + s * arc) * (r + rake * .6), y - .005, Math.cos(PI + s * arc) * (r + rake * .6), { ry: PI + s * arc, r: .014 });
}

/* ---------- decor ---------- */
const VASES = {
  tall: [[0, 0], [.05, 0], [.075, .04], [.08, .13], [.06, .2], [.03, .235], [.028, .27], [.036, .28]],
  round: [[0, 0], [.04, 0], [.085, .05], [.09, .09], [.06, .14], [.03, .155], [.035, .17]],
  slim: [[0, 0], [.04, 0], [.045, .05], [.028, .14], [.02, .22], [.026, .24]],
  bowl: [[0, 0], [.04, 0], [.1, .035], [.13, .08], [.122, .08], [.09, .04], [0, .02]],
};
const vase = (k, type, x, y, z, s = 1, mat = M.ceramic) => k.lathe(VASES[type].map(([a, b]) => [a * s, b * s]), mat, x, y, z);
function sprig(k, x, y, z, h, n = 5, mat = M.leafSoft, spread = .5) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + rr(-.4, .4), s = rr(.4, 1) * spread, top = h * rr(.7, 1);
    const at = (t) => [x + Math.cos(a) * s * h * t * t, y + top * t, z + Math.sin(a) * s * h * t * t];
    k.tube([at(0), at(.35), at(.7), at(1)], .0028, M.twig, { seg: 6, rs: 4 });
    for (let j = 3; j <= 10; j++) { const p = at(j / 10); k.add(leafGeo(h * .13, h * .06, .5, 3), mat, ...p, { ry: a + (j % 2 ? 1.1 : -1.1) + PI / 2, rx: .9 + rr(-.3, .3) }); }
  }
}
function plant(k, h, n, pot = M.ceramic) {
  k.lathe([[0, 0], [.13, 0], [.19, .12], [.2, .26], [.165, .42], [.15, .43], [.15, .39], [0, .39]], pot, 0, 0, 0);
  k.cyl(.15, .15, .01, M.soil, 0, .385, 0);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rr(-.2, .2), t = rr(.45, 1), top = .42 + (h - .95) * t, r = rr(.05, .14);
    k.tube([[0, .38, 0], [Math.cos(a) * r * .5, (.38 + top) / 2, Math.sin(a) * r * .5], [Math.cos(a) * r, top, Math.sin(a) * r]], .009, M.leaf, { seg: 8, rs: 5 });
    k.add(leafGeo(rr(.42, .58), rr(.17, .23), rr(.8, 1.4), 9), M.leaf, Math.cos(a) * r, top, Math.sin(a) * r, { ry: PI / 2 - a, rx: rr(.15, .45) });
  }
}
function books(k, x, y, z, n, flat, w = .2) {
  if (flat) { for (let i = 0; i < n; i++) k.box(w * rr(.85, 1.1), .025, w * .72, i % 2 ? M.booksDark : M.books, x, y + i * .026, z, { ry: rr(-.15, .15) }); return; }
  for (let i = 0, px = x; i < n; i++) { const t = rr(.018, .04), h = rr(.17, .24); k.box(t, h, .15, [M.books, M.booksDark, M.sage, M.terracotta][Math.floor(rnd() * 3.5)], px + t / 2, y, z); px += t + .002; }
}
function figurine(k, x, y, z, s = 1) { k.ball(.035 * s, M.ceramic, x, y + .05 * s, z, { s: [1.5, 1, 1] }).ball(.022 * s, M.ceramic, x + .045 * s, y + .085 * s, z).cyl(.01 * s, .012 * s, .04 * s, M.ceramic, x - .03 * s, y, z, { seg: 8 }).cyl(.01 * s, .012 * s, .04 * s, M.ceramic, x + .03 * s, y, z, { seg: 8 }); }
// Cabinet fronts with shadow gaps, over a dark carcass
function fronts(k, x0, y0, cols, rows, z, mat, d = .02) {
  let x = x0; const g = .005;
  cols.forEach((w, i) => { let y = y0; for (const h of (Array.isArray(rows[0]) ? rows[i] : rows)) { k.box(w - g, h - g, d, mat, x + w / 2, y + g / 2, z); y += h; } x += w; });
}

const knob = (k, x, y, z) => k.ball(.0135, M.brass, x, y, z + .018, { seg: 14 }).cyl(.006, .008, .016, M.brass, x, y - .008, z + .006, { rx: PI / 2, seg: 10 });
function shaker(k, x0, y0, cols, rows, z, mat) { // framed doors and drawers with brass knobs
  let x = x0; const r = .052, g = .004;
  cols.forEach((w, i) => {
    let y = y0; const cx = x + w / 2, W = w - g;
    for (const h0 of rows[i]) {
      const h = h0 - g, yy = y + g / 2; k.box(W, h, .014, mat, cx, yy, z);
      for (const s of [-1, 1]) k.box(r, h, .01, mat, cx + s * (W - r) / 2, yy, z + .012); for (const q of [yy, yy + h - r]) k.box(W - 2 * r, r, .01, mat, cx, q, z + .012);
      knob(k, rows[i].length > 1 ? cx : cx + (i % 2 ? -1 : 1) * (W / 2 - r / 2), rows[i].length > 1 ? yy + h - r / 2 : yy + h - .09, z + .014); y += h0;
    }
    x += w;
  });
}
function glassUpper(k, x, y, w, h, zb, d, oak, flip = 1) { // fluted-glass wall unit: arched cream door, or a square oak frame
  const zf = zb + d; k.box(w, h, .012, M.litBack, x, y, zb + .006); for (const s of [-1, 1]) k.box(.016, h, d, M.cabinet, x + s * (w / 2 - .008), y, zb + d / 2); for (const q of [y, y + h - .016]) k.box(w, .016, d, M.cabinet, x, q, zb + d / 2);
  for (const t of [.36, .66]) { const sy = y + h * t; k.box(w - .03, .018, d - .04, M.wood, x, sy, zb + d / 2 - .015, { swap: true }).box(w - .06, .006, .01, M.led, x, sy - .007, zb + .03); }
  [.02, h * .36 + .02, h * .66 + .02].forEach((q, i) => { vase(k, 'bowl', x - w * .16, y + q, zb + d * .55, .62, i % 2 ? M.clay : M.ceramic); for (let n = 0; n < 3; n++) k.cyl(.055, .05, .012, M.ceramic, x + w * .17, y + q + n * .014, zb + d * .55, { seg: 18 }); });
  k.plane(w - .06, h - .06, M.flute, x, y + h / 2, zf - .006);
  if (oak) { for (const s of [-1, 1]) k.box(.03, h, .022, M.wood, x + s * (w / 2 - .015), y, zf + .008); for (const q of [y, y + h - .03]) k.box(w, .03, .022, M.wood, x, q, zf + .008, { swap: true }); return; }
  const W = w - .004, m = .062, r = W / 2 - m, sh = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, h], [-W / 2, h]].map((q) => new THREE.Vector2(...q))), o = new THREE.Path();
  o.moveTo(-r, m + .01); o.lineTo(-r, h - m - r); o.absarc(0, h - m - r, r, PI, 0, true); o.lineTo(r, m + .01); o.closePath(); sh.holes.push(o);
  k.add(new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: false, curveSegments: 28 }), M.cabinet, x, y, zf); knob(k, x + flip * (W / 2 - m / 2), y + .075, zf + .02);
}
// Trailing vine plant; origin is the pot rim
function trailing(k, x, y, z, len, n, pot = M.terracotta, s = 1) {
  k.lathe([[0, -.13], [.055, -.13], [.08, -.06], [.085, 0], [.075, 0], [0, -.015]].map(([a, b]) => [a * s, b * s]), pot, x, y, z);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rr(-.3, .3), r = rr(.09, .15) * s, L = len * rr(.4, 1), w = rr(-.06, .06), at = (t) => [x + Math.cos(a) * (r * Math.min(1, t * 4) + w * t), y + .05 * Math.sin(Math.min(1, t * 4) * PI) - L * Math.max(0, t - .12), z + Math.sin(a) * (r * Math.min(1, t * 4) + w * t * .6)];
    k.tube([at(0), at(.12), at(.3), at(.65), at(1)], .0022, M.leafSoft, { seg: 10, rs: 4 });
    const m = Math.round(5 + L * 17); for (let j = 1; j <= m; j++) { const q = at(j / m), e = rr(.045, .075) * s; k.add(leafGeo(e, e * .8, .5, 3), rnd() < .5 ? M.leaf : M.leafSoft, q[0], q[1], q[2], { ry: a + rr(-1.7, 1.7) + PI / 2, rx: rr(1.5, 2.7) }); }
  }
}
function lantern(k, x, z, s = 1) {
  const w = .15 * s, h = .25 * s; k.box(w, .014, w, M.black, x, 0, z).box(w, .014, w, M.black, x, h, z).lathe([[w * .62, 0], [w * .25, .05 * s], [.012, .065 * s], [0, .07 * s]], M.black, x, h + .012, z, { seg: 4, ry: PI / 4 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.009, h, .009, M.black, x + a * (w / 2 - .005), 0, z + b * (w / 2 - .005)); k.add(new THREE.TorusGeometry(.028 * s, .003, 6, 20), M.black, x, h + .1 * s, z);
  k.cyl(.03 * s, .03 * s, .1 * s, M.ceramic, x, .014, z, { seg: 16 }).ball(.011 * s, M.flame, x, .014 + .118 * s, z, { s: [.8, 1.9, .8], seg: 10 });
}

/* ---------- catalogue ---------- */
const P = {};
P.feature = (k, v = {}) => { // walnut wall with circular recess
  const hw = (v.w || 3.62) / 2, gx = Math.min(1.12, hw - .45);
  const s = new THREE.Shape([[-hw, 0], [hw, 0], [hw, H], [-hw, H]].map((p) => new THREE.Vector2(...p))), hole = new THREE.Path();
  hole.absarc(0, 1.62, .88, 0, PI * 2, true); s.holes.push(hole);
  k.add(new THREE.ExtrudeGeometry(s, { depth: .09, bevelEnabled: false, curveSegments: 72 }), M.wood, 0, 0, -.06);
  k.add(new THREE.CircleGeometry(.9, 64), M.mural, 0, 1.62, -.045, { keepUV: true });
  k.add(new THREE.TorusGeometry(.885, .016, 10, 90), M.wood, 0, 1.62, .03);
  k.add(new THREE.TorusGeometry(.87, .006, 6, 90), M.led, 0, 1.62, -.03);
  for (const x of [-gx, gx]) k.box(.006, H, .004, M.gap, x, 0, .031);
  for (const x of [-gx + .07, gx + .07]) k.box(.022, .8, .006, M.gap, x, .6, .031);
  k.tube([[.36, .76, .02], [.28, 1, .05], [.12, 1.22, .04], [.1, 1.45, .05], [-.03, 1.68, .03]], .008, M.twig).tube([[.28, 1, .05], [.36, 1.2, .05], [.34, 1.4, .06]], .005, M.twig)
    .tube([[.12, 1.22, .04], [-.06, 1.34, .06], [-.12, 1.5, .05]], .005, M.twig).tube([[.1, 1.45, .05], [.2, 1.56, .04]], .004, M.twig);
};
P.sofa = (k, v = {}) => {
  const w = v.w || 3.3, arm = .24, mod = (w - 2 * arm) / 3, n = 5, e = w / 3.3; // a shorter sofa keeps three modules; cushions move in
  k.box(w - .12, .07, .8, M.gap, 0, 0, 0);
  for (let m = 0; m < 3; m++) for (let i = 0; i < n; i++) {
    const cw = mod / n, x = -w / 2 + arm + m * mod + cw * (i + .5);
    k.box(cw + .004, .35, .78, M.sofa, x, .07, .1, { r: .055 }); k.box(cw + .004, .5, .25, M.sofa, x, .27, -.36, { r: .08, rx: -.09 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box(arm, .54, .172, M.sofa, s * (w / 2 - arm / 2), .05, -.41 + i * .164, { r: .065 });
  const pl = (x, z, s, mat, rz, ry = 0) => k.add(pillow(s, s, .17), mat, x, .42 + s / 2, z, { rx: -.3, rz, ry });
  pl(-1.12 * e, -.16, .5, M.cushion2, .06, .2); pl(-.8 * e, -.04, .46, M.cushion, -.08, .1); pl(.35 * e, -.12, .46, M.cushion, .1, -.1);
  k.add(drapeOver(.42, .62, .2, .33, .016), M.throw, 1.15 * e, .445, .18); // throw
};
P.coffee = (k, v = {}) => { // travertine drum table; v.r makes a smaller drum
  const r = v.r || .43, e = r / .43;
  k.cyl(r, r, .07, M.travertine, 0, .3, 0, { seg: 64 }).add(new THREE.TorusGeometry(r, .0345, 14, 64), M.travertine, 0, .335, 0, { rx: PI / 2 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; k.cyl(.095 * e, .095 * e, .3, M.travertine, Math.cos(a) * .25 * e, 0, Math.sin(a) * .25 * e, { seg: 36 }); }
  books(k, .2 * e, .37, .1 * e, 2, true, .22); k.ball(.038, M.brass, .17 * e, .46, .1 * e).ball(.03, M.brass, .235 * e, .452, .13 * e); if (e > .9) books(k, -.2, .37, .13, 2, true, .24);
  k.lathe([[0, 0], [.05, 0], [.055, .06], [.05, .15], [.056, .16]], M.amberGlass, -.02 * e, .37, -.14 * e); sprig(k, -.02 * e, .38, -.14 * e, .36, 8, M.leafSoft, .5);
};
P.rug = (k, v) => {
  const s = v.shape || 'oval';
  if (s === 'rect') k.box(1.95, .014, 2.7, M.rugFlat, 0, .001, 0, { r: .006 });
  else { const g = new THREE.CylinderGeometry(1, 1, .016, 72).translate(0, .009, 0); g.scale(s === 'round' ? 1.05 : .98, 1, s === 'round' ? 1.05 : 1.42); k.add(g, M.rug, 0, 0, 0, { keepUV: true }); }
};
P.armchair = (k) => {
  k.cyl(.33, .31, .2, M.accent, 0, .2, .02, { seg: 40 }).ball(.33, M.accent, 0, .4, .02, { s: [1, .2, 1] }); shell(k, .34, .12, .46, .24, 1.75, M.accent, .02);
  for (const [x, z] of [[-.22, .22], [.22, .22], [-.22, -.22], [.22, -.22]]) k.cyl(.018, .012, .22, M.wood, x, 0, z, { seg: 12 });
  k.add(pillow(.36, .3, .13), M.cushion2, 0, .57, -.18, { rx: -.25 });
};
// Linen-panelled wall. Runs from the window column, over the flush door, to just past it.
P.linenWall = (k, v) => { // TV wall in linen. mode: 'moulded' (framed panels with sweeping quarter arcs) or 'panels' (the original seamed panels)
  const mode = v.mode === 'panels' ? 'panels' : 'moulded', Z0 = 3.87, pane = (a, b, y0, y1) => k.box(b - a - .005, y1 - y0 - .003, .034, M.linen, Z0 - (a + b) / 2, y0, .018);
  const [dA, dB] = v.door || [5.137, 6.168], end = v.end || 6.44, [m0, m1, mn] = v.mould || [2.16, 5.1, 4];
  if (v.door) { for (const [a, b] of [[1.8, dA], [dB, end]]) { k.box(b - a, H, .006, M.gap, Z0 - (a + b) / 2, 0, .003); if (mode === 'moulded') pane(a, b, 0, H); else for (let n = Math.ceil((b - a) / .95), i = 0; i < n; i++) pane(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, 0, H); } }
  else if (mode === 'panels') { k.box(3.35, H, .006, M.gap, Z0 - 3.475, 0, .003).box(.3, H, .006, M.gap, Z0 - 6.29, 0, .003); for (const [a, b] of [[1.8, 2.5], [2.5, 3.4], [3.4, 4.3], [4.3, 5.137], [6.168, 6.44]]) pane(a, b, 0, H); }
  else for (const [a, b] of [[1.8, 5.137], [6.168, 6.44]]) pane(a, b, 0, H);
  { const xa = Z0 - dB + .0025, xb = Z0 - dA - .0025, r = (xb - xa) / 2, spr = 2.28 - r, s = new THREE.Shape(); s.moveTo(xa, spr); s.lineTo(xa, H); s.lineTo(xb, H); s.lineTo(xb, spr); s.absarc((xa + xb) / 2, spr, r, 0, PI, false); k.add(new THREE.ExtrudeGeometry(s, { depth: .034, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, .001), M.linen, 0, 0, 0); } // arched head over the bedroom door
  if (mode === 'moulded') {
    const z = .035, yb = .16, yt = 2.62, ext = (sh, d) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 48 });
    // a bead is a stepped profile, w wide, in the wall's own linen over a soft contact shadow
    const bead = (shape) => { k.add(new THREE.ShapeGeometry(shape(.026), 48), M.mouldShade, 0, 0, z + .0015).add(new THREE.ShapeGeometry(shape(.018), 48), M.mouldShade, 0, 0, z + .0025).add(ext(shape(.011), .006), M.linen, 0, 0, z).add(ext(shape(.004), .014), M.linen, 0, 0, z); };
    const x0 = Z0 - m1, n = mn, pw = (m1 - m0) / n;
    for (let q = 0; q < n; q++) {
      const a = x0 + q * pw + .045, b = x0 + (q + 1) * pw - .045, up = q % 2 === 0, rx = b - a, ry = 1.05, cy = up ? 1.42 : 1.5, dir = up ? 1 : -1;
      bead((t) => { const o = new THREE.Shape(), h = new THREE.Path(); o.moveTo(a - t, yb - t); o.lineTo(b + t, yb - t); o.lineTo(b + t, yt + t); o.lineTo(a - t, yt + t); o.closePath(); h.moveTo(a + t, yb + t); h.lineTo(a + t, yt - t); h.lineTo(b - t, yt - t); h.lineTo(b - t, yb + t); h.closePath(); o.holes.push(h); return o; });
      bead((t) => { const o = new THREE.Shape(), N = 56, pt = (i, d) => { const u = i / N * PI / 2; return [b - (rx + d) * Math.cos(u), cy + dir * (ry + d) * Math.sin(u)]; }; // quarter ellipse: leaves the left rail mid-height, meets the right rail square
        for (let i = 0; i <= N; i++) { const c = pt(i, t); i ? o.lineTo(...c) : o.moveTo(...c); } for (let i = N; i >= 0; i--) o.lineTo(...pt(i, -t)); o.closePath(); return o; });
    }
  }
  k.plane(2.6, 1.7, M.glowDisc, Z0 - (v.glow || 3), 1.35, mode === 'panels' ? .037 : .056);
};
P.mediaWall = (k, v) => { // fluted walnut panel behind a wall-hung TV, with a soft wash from a top LED line
  const w = v.w || 2.4; k.box(w, H, .03, M.wood, 0, 0, .015); flutes(k, -w / 2, w / 2, 0, H, .035, M.wood, .05);
  k.box(w - .1, .012, .02, M.led, 0, H - .06, .05).plane(w, 1.2, M.glowDown, 0, H - .66, .049);
};
P.barSconce = (k) => { // slim brass bar on a round plate, light grazing the wall either side
  k.cyl(.055, .055, .016, M.brass, 0, -.008, .008, { rx: PI / 2, seg: 36 }).cyl(.008, .008, .05, M.brass, 0, -.025, .035, { rx: PI / 2, seg: 14 });
  k.box(.016, .74, .012, M.brass, 0, -.37, .064, { r: .004 }); for (const y of [-.36, .07]) k.box(.009, .29, .005, M.led, 0, y, .055);
  for (const y of [-.2, .2]) k.plane(.34, .62, M.glowDisc, 0, y, .003).plane(.2, .46, M.glowDisc, 0, y, .004);
};
P.tv = (k) => { // floating console + screen
  k.box(2.38, .2, .34, M.linen, 0, .17, 0, { r: .012 }).box(2.4, .022, .36, M.bathOak, 0, .37, 0, { swap: true }).box(2.2, .008, .02, M.led, 0, .162, -.1); for (const x of [-.625, 0, .625]) k.box(.004, .18, .004, M.gap, x, .18, .171);
  k.box(1.46, .84, .035, M.black, .3, .88, -.11).plane(1.44, .82, M.screen, .3, 1.3, -.091);
  vase(k, 'round', -1.05, .392, 0, 1, M.bisque); books(k, 1, .392, .02, 2, true, .24); vase(k, 'bowl', 1, .444, .02, .55, M.glazeGreen);
};
P.niche = (k) => { // curved column sweeping into lit shelves
  const s = new THREE.Shape(); s.moveTo(-.415, .15); s.lineTo(-.065, .15); s.lineTo(-.065, -.15); s.lineTo(-.175, -.15); s.quadraticCurveTo(-.415, -.15, -.415, .1); s.closePath();
  k.add(new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 24 }).rotateX(-PI / 2), M.linen, 0, 0, 0);
  const x = .175, w = .48; k.box(w, H, .014, M.litBack, x, 0, -.14); for (const q of [-1, 1]) k.box(.018, H, .3, M.linen, x + q * (w / 2 - .009), 0, 0);
  [.03, .56, 1.02, 1.48, 1.94, 2.4, H - .025].forEach((y, i) => { k.box(w - .03, .025, .28, M.bathOak, x, y, 0, { swap: true }); if (i) k.box(w - .08, .006, .01, M.led, x, y - .007, -.1).plane(w - .04, .42, M.glowDown, x, y - .22, -.129); });
  k.box(w - .03, .5, .02, M.linen, x, .055, .13); books(k, x - .09, .585, 0, 3, true, .22); k.ball(.042, M.gloss, x - .09, .705, 0); books(k, x - .18, 1.045, 0, 5); books(k, x + .1, 1.045, 0, 2, true, .16);
  vase(k, 'bowl', x, 1.505, 0, .95, M.bisque); trailing(k, x, 2.1, .04, .5, 9, M.glazeGreen, 1); vase(k, 'tall', x - .05, 2.425, 0, .95, M.clay);
};
P.tankWall = (k, v) => { // see-through partition: fluted base with storage, aquarium at eye height, open display frame to the ceiling. +z = dining, -z = entrance
  const w = v.w || 1.2, d = .36, top = .84, tk = .6, y1 = top + .03 + tk; // tank from y .87 to 1.47
  k.box(w - .04, .06, d - .06, M.black, 0, 0, 0).box(w, top - .06, d - .04, M.wood, 0, .06, 0);
  fronts(k, -w / 2 + .01, .07, [(w - .02) / 3, (w - .02) / 3, (w - .02) / 3], [top - .08], -d / 2 + .012, M.cabinet); // cupboards on the entrance side, clear of the dining bench
  for (const i of [-1, 0, 1]) k.box(.09, .012, .012, M.brass, i * (w - .02) / 3, top - .06, -d / 2 - .004);
  for (let i = 0, n = Math.round(w / .034); i < n; i++) k.cyl(.0145, .0145, top - .07, M.wood, -w / 2 + (i + .5) * w / n, .06, d / 2 - .02, { seg: 10 }); // fluted face towards the dining table
  for (let i = 0; i < 10; i++) k.cyl(.0145, .0145, top - .07, M.wood, -w / 2 + .004, .06, (i - 4.5) * .033, { seg: 10 }); // fluted free end
  k.box(w + .03, .03, d + .02, M.wood, 0, top, 0, { r: .008, swap: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(.022, H - top - .03, .022, M.black, sx * (w / 2 - .011), top + .03, sz * (d / 2 - .03));
  const sh = (y) => k.box(w, .026, d - .03, M.wood, 0, y, 0, { swap: true });
  if (v.aquarium !== false) {
    k.box(w - .03, .012, d - .05, M.black, 0, top + .03, 0).box(w - .05, .045, d - .08, M.ceramic, 0, top + .042, 0);
    for (const s of [-1, 1]) k.box(w - .03, tk - .06, .006, M.water, 0, top + .04, s * (d / 2 - .032)).box(.006, tk - .06, d - .07, M.water, s * (w / 2 - .024), top + .04, 0);
    k.box(w - .06, tk - .11, .1, M.tankWater, 0, top + .085, 0);
    for (let i = 0; i < 44; i++) { const x = (rnd() < .5 ? -1 : 1) * rr(.1, w / 2 - .08), h = rr(.12, .4); k.add(leafGeo(h, .032, rr(-.4, .4) || .1, 4), M.leaf, x, top + .08, rr(-.09, .09), { ry: rnd() * 6 }); }
    for (let i = 0; i < 8; i++) k.ball(rr(.03, .06), M.clay, rr(-w / 2 + .12, w / 2 - .12), top + .09, rr(-.06, .06), { s: [1.2, .8, 1], seg: 10 });
    k.box(w, .05, d - .03, M.black, 0, y1 - .02, 0).box(w - .1, .008, .1, M.led, 0, y1 - .03, 0);
    for (const s of [-1, 1]) k.plane(w + .5, 1.1, M.glowTank, 0, top + .32, s * (d / 2 + .012), { ry: s > 0 ? 0 : PI });
  } else { sh(y1 - .02); vase(k, 'round', -.3, top + .03, 0, 1.2, M.bisque); books(k, .25, top + .03, 0, 3, true, .24); }
  const s1 = y1 + .03, s2 = 2.03; sh(s1); sh(s2); k.box(w, .03, d - .03, M.wood, 0, H - .03, 0, { swap: true });
  k.box(w - .08, .006, .012, M.led, 0, s2 - .008, 0).box(w - .08, .006, .012, M.led, 0, H - .038, 0);
  for (let i = 0; i < 3; i++) k.cyl(.032, .032, .17, M.amberGlass, w / 2 - .14 - i * .085, s1 + .026, 0, { seg: 18 }).cyl(.011, .014, .07, M.black, w / 2 - .14 - i * .085, s1 + .196, 0, { seg: 12 });
  vase(k, 'tall', -.02, s1 + .026, 0, .8, M.clay); vase(k, 'bowl', -.34, s1 + .026, 0, .8, M.glazeGreen);
  vase(k, 'round', .3, s2 + .026, 0, .95, M.bisque); vase(k, 'slim', .1, s2 + .026, 0, .9); trailing(k, -w / 2 + .2, s2 + .026, 0, .42, 8, M.ceramic, .9);
};
P.unit = (k, v) => { // bar + aquarium tower
  const w = .96, d = .46;
  for (const s of [-1, 1]) k.box(.02, H, d + .005, M.wood, s * (w / 2 + .011), 0, 0);
  k.box(w - .01, .95, d - .02, M.gap, 0, 0, -.01).box(w, .03, d + .01, M.black, 0, .95, 0); fronts(k, -w / 2, .03, [.32, .32, .32], [.31, .31, .3], d / 2 - .005, M.cabinet);
  const y = 1.62, sh = H - y; // display shelves
  k.box(w, sh, .02, M.litBack, 0, y, -d / 2 + .02); const D = d - .06;
  for (let i = 0; i <= 3; i++) { const X = -w / 2 + .012 + i * (w - .024) / 3, Y = y + i * (sh - .024) / 3; k.box(.022, sh, D, M.wood, X, y, -.01).box(w, .022, D, M.wood, 0, Y, -.01, { swap: true }).box(.026, sh, .02, M.black, X, y, D / 2).box(w, .026, .02, M.black, 0, Y, D / 2); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const cx = (c - 1) * .312, cy = y + .024 + r * (sh - .024) / 3; k.box(.27, .006, .012, M.led, cx, cy + .355, -d / 2 + .05);
    if (r === 2 && c === 0) { vase(k, 'round', cx, cy, .05, .8); sprig(k, cx, cy + .12, .05, .22, 9, M.leaf, .7); }
    else if (r === 0 && c === 0) { k.box(.2, .13, .012, M.ceramic, cx, cy, 0, { rx: -.12 }); }
    else if (r === 0) for (let i = -1; i < 2; i++) k.cyl(.02, .02, .1, M.amberGlass, cx + i * .07, cy, .04, { seg: 14 });
    else if (r === 1 && c === 0) for (let i = -1; i < 2; i++) { k.cyl(.032, .032, .17, M.amberGlass, cx + i * .08, cy, .03, { seg: 18 }).cyl(.011, .014, .07, M.black, cx + i * .08, cy + .17, .03, { seg: 12 }); }
    else { vase(k, c === 1 ? 'tall' : 'round', cx - .05, cy, .04, .75); vase(k, 'slim', cx + .07, cy, .06, .8, M.clay); }
  }
  if (v.aquarium !== false) {
    k.box(w, .02, d, M.black, 0, .98, 0).box(w, .045, d, M.black, 0, 1.575, 0).plane(w - .03, .58, M.tankBack, 0, 1.285, -d / 2 + .03);
    k.box(w - .02, .05, d - .04, M.ceramic, 0, 1, 0).box(w - .08, .008, .1, M.led, 0, 1.568, .05);
    for (let i = 0; i < 34; i++) { const x = (rnd() < .5 ? -1 : 1) * rr(.12, .43), h = rr(.14, .42); k.add(leafGeo(h, .035, rr(-.5, .5) || .1, 4), M.leaf, x, 1.04, rr(-.14, .12), { ry: rnd() * 6 }); }
    for (let i = 0; i < 6; i++) k.ball(rr(.03, .06), M.clay, rr(-.3, .3), 1.05, rr(-.08, .1), { s: [1.2, .8, 1], seg: 10 });
    k.box(w - .02, .55, .006, M.water, 0, 1.02, d / 2 - .01);
    for (const s of [-1, 1]) k.box(.012, .6, d - .02, M.black, s * (w / 2 - .006), .98, 0);
    k.plane(1.8, 1.5, M.glowTank, 0, 1.3, d / 2 + .02);
  } else { // dry bar
    k.box(w, .64, .02, M.wood, 0, .98, -d / 2 + .02).box(w - .1, .008, .015, M.led, 0, 1.6, -.1);
    for (const s of [-1, 1]) k.box(.024, .64, d - .06, M.black, s * (w / 2 - .012), .98, 0);
    k.plane(.9, .6, M.glowDown, 0, 1.3, -d / 2 + .035);
    for (let i = 0; i < 5; i++) k.cyl(.034, .036, .2, i % 2 ? M.amberGlass : M.gloss, -.36 + i * .1, .98, -.08, { seg: 18 }).cyl(.012, .016, .08, M.brass, -.36 + i * .1, 1.18, -.08, { seg: 12 });
    k.box(.34, .02, .24, M.wood, .24, .98, .04, { r: .008 }); for (let i = 0; i < 4; i++) k.cyl(.034, .03, .09, M.glass, .15 + (i % 2) * .14, 1, -.01 + Math.floor(i / 2) * .1, { seg: 18 });
  }
};
P.plant = (k, v) => plant(k, v.h || 1.45, v.n || 8, v.pot ? M[v.pot] : M.ceramic);
P.table = (k, v = {}) => { // Option 1 creative folding drop-leaf & wall-sliding dining console (+z faces north wall, -z faces room)
  const st = v.state || 'wall', L = 1.92, th = .038, topY = .75, botY = topY - th;
  const slat = (x, z, w, d, n = 6) => { // fluted semicircular walnut end pedestal on brass plinth
    k.box(w, botY - .05, d, M.tableWood, x, .04, z, { r: .014 });
    for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * (w - .025); k.cyl(.014, .014, botY - .06, M.tableWood, x + u, .04, z + d / 2, { seg: 10 }).cyl(.014, .014, botY - .06, M.tableWood, x + u, .04, z - d / 2, { seg: 10 }); }
    k.box(w + .035, .03, d + .04, M.brass, x, .012, z, { r: .006 }).box(w + .02, .012, d + .02, M.black, x, 0, z);
  };
  const hinge = (x, z) => k.box(.085, .005, .032, M.brass, x, topY - .002, z).cyl(.006, .006, .09, M.brass, x - .045, topY - .004, z, { rz: PI / 2, seg: 10 });
  const gateLeg = (x, z0, z1) => { // swing-out walnut gateleg with brass foot ferrule & discrete floor glide
    const d = Math.abs(z1 - z0), cz = (z0 + z1) / 2;
    k.box(.042, .042, d, M.tableWood, x, botY - .056, cz, { r: .006 }).box(.042, .032, d * .85, M.tableWood, x, .18, cz, { r: .005 });
    k.cyl(.021, .017, botY - .09, M.tableWood, x, .085, z1, { seg: 14 }).cyl(.018, .016, .055, M.brass, x, .03, z1, { seg: 14 });
    k.cyl(.016, .016, .016, M.black, x, 0, z1, { rz: PI / 2, seg: 12 }).cyl(.008, .008, .06, M.brass, x, botY - .06, z0, { seg: 10 });
  };
  const stowedChairs = (rz) => { // 3 slim walnut & woven-cane folding chairs hung side-by-side inside the rear console bay
    k.cyl(.008, .008, 1.56, M.brass, 0, .66 - 1.56 / 2, rz + .005, { rz: PI / 2, seg: 12 }); // upper satin-brass hanger bar
    k.box(1.56, .02, .055, M.tableWood, 0, .03, rz, { swap: true }); // recessed lower timber rest rail
    for (const cx of [-.5, 0, .5]) {
      const cw = .43, ch = .64, y0 = .05;
      // folded flat walnut X-stiles & crossbars (just 4.5 cm thick!)
      for (const s of [-1, 1]) {
        k.box(.028, ch, .026, M.tableWood, cx + s * (cw / 2 - .014), y0, rz, { r: .005 });
        k.cyl(.009, .009, .036, M.brass, cx + s * (cw / 2 - .014), y0 + .28, rz, { rx: PI / 2, seg: 10 }); // brass folding pivot bolt
      }
      k.box(cw, .028, .028, M.tableWood, cx, y0 + ch - .028, rz, { r: .005, swap: true }); // top rail
      k.box(cw - .04, .024, .026, M.tableWood, cx, y0 + .35, rz, { swap: true }); // mid rail
      k.box(cw - .06, .24, .012, M.cane, cx, y0 + .38, rz); // woven cane backrest panel clearly visible!
      k.box(cw - .05, .28, .032, M.chair, cx, y0 + .06, rz - .012, { r: .012 }); // folded upholstered seat pad
      for (const s of [-1, 1]) k.cyl(.006, .006, .024, M.brass, cx + s * .12, .675, rz + .004, { rx: PI / 2, seg: 8 }); // hanger hooks
    }
  };
  const styling = (cz) => { // stays undisturbed on the fixed core plank across all three modes
    k.box(.26, .005, 1.38, M.cushion2, -.02, topY, cz, { ry: PI / 2, r: .002 }).box(.265, .0055, .018, M.throw, -.66, topY, cz, { ry: PI / 2 }).box(.265, .0055, .018, M.throw, .62, topY, cz, { ry: PI / 2 });
    k.box(.34, .018, .2, M.wood, -.44, topY + .005, cz, { r: .006, swap: true });
    k.lathe([[0, 0], [.038, 0], [.046, .06], [.038, .15], [.024, .19], [.028, .22]], M.amberGlass, -.53, topY + .023, cz - .015, { seg: 20 });
    for (let i = 0; i < 3; i++) k.lathe([[0, 0], [.024, .002], [.026, .072], [.022, .072], [.02, .008]], M.glass, -.36 + (i % 2) * .065, topY + .023, cz - .04 + Math.floor(i / 2) * .06, { seg: 16 });
    vase(k, 'round', .24, topY + .005, cz - .01, 1.05, M.ceramic); sprig(k, .24, topY + .16, cz - .01, .44, 8, M.leafSoft, .58);
    vase(k, 'bowl', .46, topY + .005, cz + .025, .55, M.clay);
    for (const [cx, cy, h] of [[.04, cz - .045, .15], [-.06, cz + .035, .1]]) {
      k.cyl(.026, .029, .012, M.brass, cx, topY + .005, cy, { seg: 16 }).cyl(.006, .006, h, M.brass, cx, topY + .017, cy, { seg: 10 }).cyl(.01, .01, .09, M.cushion2, cx, topY + .017 + h, cy, { seg: 12 }).ball(.008, M.flame, cx, topY + .12 + h, cy, { s: [.7, 1.8, .7], seg: 8 });
    }
  };

  if (st === 'full') { // full 1.92 × 0.94 m hosted dining table pulled out: back drop-leaf raised onto gatelegs, bench on wall side + 3 unfolded cane chairs on room side
    const coreD = .46, leafD = .48, coreZ = -.24, seamZ = -.01, leafZ = .23;
    k.box(L, th, coreD, M.tableWood, 0, botY, coreZ, { r: .012, swap: true });
    k.box(L, th, leafD, M.tableWood, 0, botY, leafZ, { r: .012, swap: true });
    k.box(L - .02, .004, .006, M.brass, 0, topY - .002, seamZ);
    for (const hx of [-.72, -.24, .24, .72]) hinge(hx, seamZ);
    for (const sx of [-.6, 0, .6]) k.box(.032, .016, leafD - .08, M.brass, sx, botY - .016, leafZ, { r: .003 });
    k.box(1.56, .052, .042, M.tableWood, 0, botY - .052, coreZ + .14, { swap: true });
    for (const s of [-1, 1]) { slat(s * .83, coreZ, .11, .34, 6); gateLeg(s * .83, coreZ + .08, leafZ + .14); }
    for (const s of [-1, 1]) k.tube([[s * .38, .58, seamZ - .02], [s * .38, botY - .01, leafZ + .08]], .007, M.brass, { rs: 6 });
    styling(coreZ - .01);
  } else { // wall console (DEFAULT) or half-folded everyday mode: wall-side leaf folded vertically against back, 3 folded cane chairs stowed inside rear bay, front open for tuck-under bench!
    const coreD = .46, coreZ = 0, leafD = .48, seamZ = .22;
    k.box(L, th, coreD, M.tableWood, 0, botY, coreZ, { r: .012, swap: true });
    k.box(L - .02, .004, .006, M.brass, 0, topY - .002, seamZ);
    for (const hx of [-.72, -.24, .24, .72]) hinge(hx, seamZ);
    // folded drop-leaf hangs vertically flush against the wall side (+z)
    k.box(L, leafD, th * .9, M.tableWood, 0, botY - leafD, seamZ + .018, { r: .012, swap: true });
    for (const sx of [-.6, 0, .6]) k.box(.03, leafD - .08, .014, M.brass, sx, botY - leafD + .04, seamZ - .004);
    k.box(1.56, .045, .04, M.tableWood, 0, botY - .045, .14, { swap: true });
    for (const s of [-1, 1]) slat(s * .83, coreZ, .11, .36, 6);
    stowedChairs(.145); // 3 walnut & cane folding chairs neatly stowed behind the tucked bench!
    styling(coreZ - .02);
  }
};
P.diningBench = (k) => { // 1.48 m × 0.34 m sculpted 3-seat walnut & bouclé bench that tucks completely beneath the dining console
  const w = 1.48, d = .34, sy = .37;
  k.box(w, .036, d, M.tableWood, 0, sy - .036, 0, { r: .01, swap: true });
  k.box(w - .02, .078, d - .02, M.chair, 0, sy, 0, { r: .035 }); // plush rounded bouclé bench cushion
  for (const cx of [-.49, 0, .49]) k.box(.008, .012, d - .04, M.cushion2, cx, sy + .074, 0); // subtle 3-seat stitched seams
  k.box(w - .24, .028, .032, M.tableWood, 0, .14, 0, { swap: true }); // slim lower stretcher
  for (const s of [-1, 1]) for (const sz of [-1, 1]) {
    k.cyl(.018, .013, sy - .078, M.tableWood, s * (w / 2 - .1), .045, sz * (d / 2 - .055), { seg: 12, rx: sz * .07, rz: -s * .06 });
    k.cyl(.0135, .011, .045, M.brass, s * (w / 2 - .096), 0, sz * (d / 2 - .052), { seg: 12, rx: sz * .07, rz: -s * .06 });
  }
};
P.foldChair = (k) => { // sleek Scandinavian/Indian modern walnut & woven-cane folding dining chair (matches stowed chairs inside console!)
  const w = .46, d = .46, sy = .45;
  // sculpted solid-walnut X-scissor folding legs with satin-brass pivot bolts & ferrule feet
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .018);
    k.tube([[x, .04, -.21], [x, .32, .01], [x, .45, .21]], .016, M.tableWood, { seg: 10, rs: 8 }); // back-to-front leg
    k.tube([[x, .04, .2], [x, .32, .01], [x, .82, -.22]], .016, M.tableWood, { seg: 12, rs: 8 }); // front-to-backrest stile
    k.cyl(.015, .012, .045, M.brass, x, 0, -.21, { seg: 12 }).cyl(.015, .012, .045, M.brass, x, 0, .2, { seg: 12 }); // brass foot ferrules
    k.cyl(.011, .011, .042, M.brass, x, .31, .01, { rz: PI / 2, seg: 12 }); // signature brass folding pivot rivet
  }
  k.box(w - .03, .026, .026, M.tableWood, 0, .18, -.1, { swap: true }).box(w - .03, .026, .026, M.tableWood, 0, .435, .17, { swap: true });
  // tailored upholstered seat pad on slim walnut frame
  k.box(w - .02, .028, d - .04, M.tableWood, 0, sy - .022, .01, { r: .008, swap: true });
  k.box(w - .04, .055, d - .06, M.chair, 0, sy, .015, { r: .026 });
  // curved walnut & woven-cane backrest
  k.box(w - .01, .036, .028, M.tableWood, 0, .795, -.215, { r: .01, rx: -.22, swap: true });
  k.box(w - .02, .028, .026, M.tableWood, 0, .55, -.145, { r: .008, rx: -.22, swap: true });
  k.box(w - .07, .23, .014, M.cane, 0, .57, -.175, { rx: -.24 });
};
P.tableRail = (k) => { // slim wall-mounted walnut & brass docking cleat where the dining table parks when slid back
  const w = 1.96;
  k.box(w, .055, .026, M.wood, 0, .71, .013, { r: .006, swap: true });
  k.box(w - .04, .014, .012, M.brass, 0, .752, .026);
  for (const s of [-.78, -.26, .26, .78]) k.box(.028, .048, .024, M.brass, s, .668, .012);
  k.box(w - .08, .006, .008, M.led, 0, .705, .012).plane(w + .15, .42, M.glowDown, 0, .49, .004);
};
P.chair = (k) => {
  k.box(.5, .085, .48, M.chair, 0, .42, .02, { r: .042 }); shell(k, .255, .052, .29, .5, 1.38, M.chair, .025);
  // curved walnut wrap-around backrest rail echoing organic mid-century joinery
  k.add(new THREE.LatheGeometry([[.282, 0], [.298, .008], [.298, .044], [.282, .052], [.282, 0]].map((p) => new THREE.Vector2(...p)), 24, PI - 1.35, 2.7), M.tableWood, 0, .61, 0);
  for (const [x, z] of [[-.21, .21], [.21, .21], [-.2, -.2], [.2, -.2]]) {
    k.cyl(.017, .012, .4, M.tableWood, x * 1.04, .055, z, { seg: 12, rx: z > 0 ? -.05 : .07, rz: x > 0 ? .04 : -.04 });
    k.cyl(.012, .01, .055, M.brass, x * 1.04, 0, z, { seg: 12, rx: z > 0 ? -.05 : .07, rz: x > 0 ? .04 : -.04 });
  }
  for (const s of [-1, 1]) k.cyl(.013, .013, .25, M.tableWood, s * .25, .42, -.06, { seg: 10 });
};
P.sconce = (k) => {
  k.box(1.9, .05, .045, M.tableWood, 0, 0, .02, { swap: true }).box(1.84, .006, .03, M.led, 0, -.006, .01);
  k.plane(2.2, .95, M.glowDown, 0, -.47, .004).plane(2.2, .6, M.glowDown, 0, .34, .004, { rz: PI });
};
P.mandir = (k) => {
  const w = .62, d = .42;
  k.box(w, .75, d, M.wood, 0, 0, 0); fronts(k, -w / 2, .04, [.31, .31], [.68], d / 2 + .005, M.wood);
  for (const s of [-1, 1]) k.ball(.012, M.brass, s * .03, .42, d / 2 + .025);
  k.box(w + .03, .04, d + .03, M.stone, 0, .75, 0).box(w, 1.25, .02, M.litBack, 0, .79, -d / 2 + .012).plane(w - .04, 1.2, M.jaali, 0, 1.39, -d / 2 + .05);
  for (const s of [-1, 1]) k.cyl(.022, .026, 1.16, M.wood, s * (w / 2 - .03), .79, d / 2 - .05, { seg: 16 }).box(.07, .04, .07, M.brass, s * (w / 2 - .03), .79, d / 2 - .05);
  k.box(w + .04, .06, d + .04, M.wood, 0, 1.95, 0, { swap: true }).lathe([[.26, 0], [.24, .07], [.14, .17], [.05, .24], [.02, .3], [.012, .36], [0, .38]], M.wood, 0, 2.01, 0).ball(.018, M.brass, 0, 2.41, 0);
  k.box(.3, .06, .2, M.stone, 0, .79, -.06).lathe([[0, 0], [.07, 0], [.075, .03], [.05, .06], [.045, .14], [.055, .2], [.03, .25], [.036, .3], [.02, .35], [0, .37]], M.brass, 0, .85, -.07);
  k.add(new THREE.TorusGeometry(.13, .008, 8, 40), M.brass, 0, 1.12, -.12);
  for (const s of [-1, 1]) { k.lathe([[0, 0], [.035, 0], [.01, .02], [.01, .07], [.04, .09], [.034, .09], [0, .075]], M.brass, s * .2, .79, .08).ball(.011, M.flame, s * .2, .9, .08, { s: [.8, 1.8, .8] }); k.tube([[s * .12, 1.95, .1], [s * .12, 1.78, .1]], .002, M.brass).lathe([[.04, 0], [.03, .03], [.022, .06], [0, .075]], M.brass, s * .12, 1.71, .1); }
};
P.frames = (k) => { for (const s of [-1, 1]) k.box(.5, .7, .02, M.black, s * .31, -.35, 0).plane(.47, .67, M.abstract, s * .31, 0, .0115); };

/* kitchen */
P.hob = (k, v) => { // one long 7'1" counter: deep storage drawers under the hob, symmetrical upper cabinets flanking the hood
  const oak = v.front === 'profile', z = .28, w = 2.4, x0 = -w / 2, cx = 0;
  k.box(w - .03, .84, .55, M.gap, cx, 0, -.02).box(w + .02, .04, .62, M.stone, cx, .86, 0);
  const cols = [.45, .45, .6, .45, .45], rows = [[.78], [.26, .26, .26], [.26, .26, .26], [.26, .26, .26], [.78]];
  if (oak) { fronts(k, x0, .08, cols, rows, z, M.baseCab); for (const y of [.34, .6, .845]) k.box(w, .014, .012, M.wood, cx, y, z + .008, { swap: true }); } else shaker(k, x0, .08, cols, rows, z, M.baseCab);
  k.box(w, H - .9, .012, M.tile, cx, .9, -.294).box(.6, .008, .46, M.gloss, cx, .9, .02);
  for (const [a, b] of [[-.15, -.08], [.15, -.08], [-.15, .13], [.15, .13]]) k.add(new THREE.TorusGeometry(.075, .0015, 4, 36), M.steel, cx + a, .909, b, { rx: PI / 2 });
  // symmetrical fluted-glass upper cabinets on both sides of the hood (microwave sits on the sink platform opposite)
  const ux = .8, uw = .8;
  glassUpper(k, -ux, 1.46, uw, .84, -.288, .32, oak, -1);
  glassUpper(k, ux, 1.46, uw, .84, -.288, .32, oak, 1);
  for (const s of [-1, 1]) k.box(uw, .495, .32, M.cabinet, s * ux, 2.303, -.128).box(uw - .1, .008, .014, M.led, s * ux, 1.452, -.2).plane(uw, .5, M.glowDown, s * ux, 1.2, -.283);
  k.box(.74, .055, .46, M.black, cx, 1.6, -.06).box(.74, .012, .47, M.gloss, cx, 1.588, -.055).box(.3, H - 1.655, .26, M.black, cx, 1.655, -.16).box(.3, .004, .02, M.led, cx, 1.583, .06);
  vase(k, 'tall', x0 + .16, .9, -.12, 1.05, M.ceramic); sprig(k, x0 + .16, 1.16, -.12, .3, 8, M.leafSoft, .6); vase(k, 'bowl', x0 + .36, .9, .04, .8, M.wood); for (let i = 0; i < 4; i++) k.ball(.026, M.lime, x0 + .33 + (i % 2) * .05, .95, .015 + Math.floor(i / 2) * .05, { seg: 12 });
  k.cyl(.13, .13, .018, M.wood, x0 + w - .24, 1.02, -.245, { rx: PI / 2 - .15 }).box(.045, .12, .018, M.wood, x0 + w - .24, 1.14, -.265, { rx: -.15 }).cyl(.026, .028, .17, M.gloss, x0 + w - .34, .9, -.13, { seg: 16 }).cyl(.009, .012, .06, M.brass, x0 + w - .34, 1.07, -.13, { seg: 10 }).cyl(.045, .045, .12, M.clay, x0 + w - .12, .9, -.1).cyl(.047, .047, .015, M.wood, x0 + w - .12, 1.02, -.1);
  k.lathe([[0, 0], [.075, 0], [.085, .03], [.07, .09], [.035, .12], [0, .125]], M.enamel, cx + .15, .909, -.08).ball(.01, M.black, cx + .15, 1.045, -.08).tube([[cx + .08, 1, -.08], [cx + .09, 1.1, -.08], [cx + .21, 1.1, -.08], [cx + .22, 1, -.08]], .007, M.black).tube([[cx + .08, .95, -.08], [cx + .04, .99, -.08], [cx + .025, 1.02, -.08]], .009, M.enamel);
};
const TAP = {
  square: (k, x, m) => k.cyl(.013, .013, .3, m, x, .9, -.23, { seg: 14 }).box(.024, .024, .2, m, x, 1.19, -.14).box(.024, .07, .024, m, x, 1.13, -.05),
  arc: (k, x, m) => k.cyl(.02, .022, .05, m, x, .9, -.23).tube([[x, .93, -.23], [x, 1.18, -.23], [x, 1.29, -.17], [x, 1.29, -.1], [x, 1.2, -.05], [x, 1.14, -.05]], .012, m, { seg: 40, rs: 12 }).cyl(.016, .014, .04, m, x, 1.1, -.05, { seg: 16 }),
  spring: (k, x, m) => {
    k.cyl(.018, .022, .3, m, x, .9, -.23); const pts = []; for (let i = 0; i <= 150; i++) { const t = i / 150, a = t * Math.PI, w = t * 2 * Math.PI * 18; pts.push([x + Math.cos(w) * .017, 1.2 + Math.sin(a) * .2 + Math.sin(w) * .012 * (1 - Math.sin(a)), -.14 - Math.cos(a) * .09 + Math.sin(w) * .017 * Math.sin(a)]); }
    k.tube(pts, .0035, m, { seg: 420, rs: 5 }).cyl(.02, .016, .12, m, x, 1.08, -.05, { seg: 18 }).box(.014, .012, .18, m, x, 1.15, -.14);
  },
  bridge: (k, x, m) => { for (const s of [-1, 1]) k.cyl(.013, .018, .09, m, x + s * .09, .9, -.23).box(.055, .012, .012, m, x + s * .11, .99, -.23); k.cyl(.01, .01, .18, m, x, .865, -.23, { rz: PI / 2 }).tube([[x, .95, -.23], [x, 1.14, -.23], [x, 1.2, -.17], [x, 1.18, -.08], [x, 1.12, -.05]], .011, m, { seg: 30, rs: 12 }); },
};
export const TAPS = { square: 'Square', arc: 'Gooseneck', spring: 'Pull-down', bridge: 'Bridge' }, TAP_FINISH = { black: 'Matte black', brass: 'Brass', chrome: 'Chrome', steel: 'Steel' };
P.sink = (k, v) => {
  const w = 2.3, z = .28, l = -w / 2, oak = v.front === 'profile', cols = [.66, .56, .54, .54], rows = [[.78], [.26, .26, .26], [.78], [.78]];
  k.box(w - .03, .84, .55, M.gap, 0, 0, -.02); if (oak) { fronts(k, l, .08, cols, rows, z, M.baseCab); k.box(w, .014, .012, M.wood, 0, .845, z + .008, { swap: true }); } else shaker(k, l, .08, cols, rows, z, M.baseCab);
  const sx = l + .42, sw = .5; k.box(sx - sw / 2 - l, .04, .62, M.stone, (l + sx - sw / 2) / 2, .86, 0).box(w / 2 - sx - sw / 2, .04, .62, M.stone, (w / 2 + sx + sw / 2) / 2, .86, 0);
  for (const s of [-1, 1]) k.box(sw, .04, .12, M.stone, sx, .86, s * .25);
  k.box(sw, .01, .38, M.enamel, sx, .72, 0); for (const s of [-1, 1]) k.box(sw, .165, .012, M.enamel, sx, .72, s * .185).box(.012, .165, .38, M.enamel, sx + s * (sw / 2 - .006), .72, 0);
  const tm = M[v.tapFinish || 'black']; TAP[v.tap || 'square'](k, sx, tm); if (v.tap !== 'bridge') k.box(.06, .014, .014, tm, sx + .04, .96, -.23);
  k.box(w, .56, .012, M.tile, 0, .9, -.294); for (let i = 0; i < 5; i++) glassUpper(k, l + .46 * (i + .5), 1.46, .46, .84, -.3, .32, oak, i % 2 ? -1 : 1);
  k.box(w, .498, .32, M.gap, 0, 2.302, -.142); fronts(k, l, 2.302, [.46, .46, .46, .46, .46], [.495], .028, M.cabinet);
  k.box(w - .06, .008, .014, M.led, 0, 1.452, -.2).plane(w, .56, M.glowDown, 0, 1.17, -.283);
  k.cyl(.032, .032, .14, M.gloss, sx + .36, .9, -.14, { seg: 18 }).cyl(.008, .008, .05, M.brass, sx + .36, 1.04, -.14, { seg: 8 });
  vase(k, 'round', .1, .9, -.12, 1.15, M.clay); sprig(k, .1, 1.09, -.12, .28, 8, M.leafSoft, .65);
  // countertop microwave on the dry end of the sink platform (1'8½" × 1'0½" × 1'3", well clear of the basin & upper cabinets)
  const mx = .76, mz = -.06, mw = .52, mh = .31, md = .38;
  for (const a of [-.21, .21]) for (const b of [-.14, .14]) k.cyl(.014, .014, .012, M.black, mx + a, .9, mz + b, { seg: 10 });
  k.box(mw, mh, md, M.black, mx, .912, mz, { r: .012 }).box(mw - .02, mh - .02, .012, M.gloss, mx, .922, mz + md / 2 + .002, { r: .006 });
  k.box(.32, .2, .004, M.screen, mx - .06, .97, mz + md / 2 + .01).box(.012, .18, .018, M.brass, mx + .125, .98, mz + md / 2 + .016, { r: .003 });
  k.box(.08, .22, .004, M.black, mx + .19, .96, mz + md / 2 + .01).box(.055, .022, .004, M.led, mx + .19, 1.14, mz + md / 2 + .013);
  k.cyl(.016, .016, .014, M.steel, mx + .19, 1.02, mz + md / 2 + .015, { rx: PI / 2, seg: 14 });
  k.box(.17, .3, .018, M.wood, .78, .9, -.25, { rx: -.12, r: .006 }).box(.13, .22, .018, M.wood, .92, .9, -.21, { rx: -.14, r: .006 });
  vase(k, 'bowl', .62, .9, .02, 1.05, M.wood); for (const [a, b, c] of [[-.04, 0, 0], [.04, .01, .02], [0, .03, -.04], [.01, .05, .01]]) k.ball(.034, M.lime, .62 + a, .965 + b, .02 + c, { s: [1.1, 1, 1], seg: 14 });
  for (let i = 0; i < 2; i++) k.cyl(.035, .028, .06, M.terracotta, l + .1 + i * .085, .9, -.23 + .0 * i, { seg: 16 });
};
P.fridgeWide = (k) => { // side-by-side fridge for the widened niche (Plan B)
  k.box(.9, 1.78, .62, M.black, 0, .02, -.03, { r: .01 });
  for (const s of [-1, 1]) { k.box(.445, 1.74, .045, M.steel, s * .2245, .04, .28, { r: .01 }).box(.02, .7, .03, M.black, -s * .02, .75, .32, { r: .008 }); }
  k.box(.004, 1.74, .046, M.gap, 0, .04, .281).box(.16, .22, .006, M.gloss, -.22, 1.05, .305).box(.012, .008, .004, M.led, -.22, 1.3, .306);
  k.plane(1, .6, M.glowDown, 0, 2, -.33);
};
P.fridge = (k) => {
  k.box(.68, 1.72, .56, M.black, 0, .03, -.03); k.box(.69, .55, .05, M.steel, 0, .05, .275, { r: .012 }).box(.69, 1.12, .05, M.steel, 0, .62, .275, { r: .012 });
  k.box(.07, 1.1, .006, M.gloss, -.29, .63, .302).box(.03, .5, .03, M.black, -.25, .72, .31, { r: .012 }).box(.42, .02, .02, M.gap, 0, .545, .298).box(.012, .008, .004, M.led, -.29, 1.6, .306);
  k.plane(.8, .6, M.glowDown, 0, 2, -.3);
};
P.laundry = (k) => { // stacked washer + dryer on one side, a small hand-wash basin on the other
  const sx = -.33, bx = .33, unit = (y, dryer) => {
    k.box(.6, .84, .58, M.gap, sx, y, 0).box(.6, .84, .03, M.porcelain, sx, y, .29, { r: .012 }).add(new THREE.TorusGeometry(.19, .022, 10, 44), M.steel, sx, y + .4, .31).cyl(.18, .18, .01, M.gloss, sx, y + .395, .305, { rx: PI / 2 }).box(.5, .06, .006, M.black, sx, y + .74, .306);
    if (dryer) k.box(.1, .012, .004, M.led, sx + .18, y + .66, .308);
  };
  unit(.02, false); k.box(.62, .02, .58, M.black, sx, .86, 0); unit(.88, true);
  k.box(.64, .84, .6, M.gap, bx, 0, 0).box(.6, .72, .02, M.cabinet, bx, .06, .3, { r: .006 }).box(.1, .012, .012, M.brass, bx, .7, .315).box(.66, .03, .62, M.stone, bx, .84, 0, { r: .006 });
  k.lathe([[.001, 0], [.09, .008], [.15, .06], [.165, .12], [.15, .12], [.14, .05], [.001, .02]], M.porcelain, bx, .87, .02, { seg: 40 }).cyl(.012, .012, .012, M.black, bx, .878, .02, { seg: 16 });
  k.tube([[bx, 1.12, -.3], [bx, 1.12, -.2], [bx, 1.07, -.08], [bx, 1.0, -.02]], .009, M.brass, { seg: 24, rs: 8 }).cyl(.026, .026, .03, M.brass, bx, 1.1, -.3, { rx: PI / 2 }).box(.05, .012, .012, M.brass, bx + .02, 1.17, -.265);
  k.add(new THREE.CircleGeometry(.2, 48), M.mirrorBath, bx, 1.5, -.292, { keepUV: true }).add(new THREE.TorusGeometry(.205, .01, 8, 48), M.brass, bx, 1.5, -.29, { keepUV: true }).plane(.7, .7, M.glowDisc, bx, 1.5, -.296);
  k.cyl(.028, .028, .11, M.bottle, bx + .24, .87, -.12, { seg: 16 }).cyl(.008, .008, .03, M.brass, bx + .24, .98, -.12, { seg: 8 });
  k.box(1.28, .58, .36, M.gap, 0, 1.84, -.12); fronts(k, -.64, 1.84, [.43, .43, .42], [.58], .07, M.cabinet);
  k.box(1.2, .008, .014, M.led, 0, 1.83, .02).plane(1.2, .5, M.glowDown, 0, 1.59, -.28); vase(k, 'bowl', sx, 1.72, 0, .7, M.clay);
};
P.luggageCloset = (k, v = {}) => { // floor-to-ceiling closet for big suitcases and travel bags, flush doors with slim brass pulls, lit edges
  const cols = Array(v.cols || 4).fill(.575), w = .575 * cols.length, d = .5;
  k.box(w, H - .02, d - .02, M.gap, 0, 0, 0).box(w - .04, .06, d - .08, M.black, 0, 0, -.01);
  fronts(k, -w / 2, .06, cols, [1.05, .95, .7], d / 2 - .01, M.cabinet);
  cols.forEach((cw, i) => { const x = -w / 2 + cw * i + cw - .07; k.box(.012, .3, .012, M.brass, x, .62, d / 2 + .004).box(.012, .3, .012, M.brass, x, 1.2, d / 2 + .004); });
  k.box(w - .1, .008, .012, M.led, 0, .058, d / 2 - .015);
  for (const s of [-1, 1]) k.box(.008, 2.5, .008, M.led, s * (w / 2 - .004), .12, d / 2 + .001);
};
function hangRack(k, w, d, top) { // carcass for an open closet run: back, side boards, loft deck and loft
  k.box(w, H - .02, .018, M.wood, 0, 0, -d / 2 + .009, { swap: true }).box(w, .03, d - .02, M.wood, 0, top - .03, -.01, { swap: true }).box(w, H - .02 - top, d - .03, M.gap, 0, top, -.015);
  for (const s of [-1, 1]) k.box(.025, top, d - .02, M.wood, s * (w / 2 - .0125), 0, -.01, { swap: true }).box(.008, top - .1, .008, M.led, s * (w / 2 - .03), .05, d / 2 - .03);
  fronts(k, -w / 2, top, [w / 2, w / 2], [H - .02 - top], d / 2 - .01, M.cabinet);
  k.box(w - .06, .006, .012, M.led, 0, top - .036, d / 2 - .06).plane(w - .06, .6, M.glowDown, 0, top - .33, -d / 2 + .022);
}
function sareeRail(k, x0, x1, Y, n) { // slim black hangers with folded sarees, a zari border at the fold
  const L = x1 - x0, pal = [M.sareePink, M.sareePlum, M.sareeTeal, M.sareeMustard, M.sareeRed, M.sareeBlue, M.nookPeach, M.olive, M.terracotta, M.nookSage];
  k.cyl(.01, .01, L, M.brass, (x0 + x1) / 2, Y - L / 2, 0, { rz: PI / 2, seg: 12 });
  for (let i = 0; i < n; i++) {
    const px = x0 + (i + .5) * L / n, h = rr(.46, .56), m = pal[Math.floor(rnd() * pal.length)];
    k.box(.005, .03, .004, M.black, px, Y - .028, 0).box(.012, .02, .36, M.black, px, Y - .06, 0, { r: .006 });
    k.box(.016, h, .34, m, px, Y - .06 - h, 0, { r: .006 }).box(.019, .035, .345, rnd() < .6 ? M.brass : M.booksDark, px, Y - .06 - h + .02, 0);
  }
}
function suitcase(k, x, z, h, t, dp, m) { // upright hard-shell case: ribbed shell, wheels, side and top handles
  k.box(t, h - .07, dp, m, x, .06, z, { r: .03 });
  for (const q of [-.12, .12]) k.box(t + .006, h - .16, .012, m, x, .1, z + q * dp * 2.2, { r: .004 });
  k.box(.12, .025, .025, M.black, x, h - .02, z, { r: .01 }).box(.02, .03, .1, M.black, x, h * .55, z + dp / 2 + .012, { r: .008 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(.025, .025, .02, M.black, x + a * (t / 2 - .04), .015, z + b * (dp / 2 - .05), { rz: PI / 2, seg: 12 });
}
P.sareeWardrobe = (k, v = {}) => { // walk-in run: two saree rails over a bay for three 23 kg check-in cases and a cabin bag
  const w = v.w || 1.26, d = .6, top = 2.22, iw = w - .05;
  hangRack(k, w, d, top);
  k.box(w - .05, .03, d - .02, M.wood, 0, .86, -.01, { swap: true }).box(w - .1, .006, .012, M.led, 0, .85, d / 2 - .04);
  const cases = [[.29, .76, M.terracotta], [.29, .76, M.booksDark], [.29, .76, M.olive], [.21, .56, M.linen]];
  let x = -iw / 2 + .03; for (const [t, h, m] of cases) { suitcase(k, x + t / 2, .02, h, t, .48, m); x += t + .035; }
  sareeRail(k, -iw / 2 + .02, iw / 2 - .02, 2.08, 24); sareeRail(k, -iw / 2 + .02, iw / 2 - .02, 1.47, 22);
  k.box(.02, .7, .02, M.brass, 0, 1.4, 0); // centre drop for the long rails
};
function shoePair(k, x, y, z, m) { for (const s of [-1, 1]) { const px = x + s * .048; k.box(.082, .014, .25, M.booksDark, px, y, z, { r: .006 }).box(.078, .07, .11, m, px, y + .012, z - .065, { r: .014 }).box(.074, .042, .14, m, px, y + .012, z + .05, { r: .018 }); } }
P.shoeRack = (k, v = {}) => { // end of the walk-in: lit shoe shelves, a shelf for clutches, loft
  const w = v.w || .69, d = v.d || .32, top = 2.22, pal = [M.booksDark, M.throw, M.linen, M.terracotta, M.olive, M.seat, M.nookPeach];
  hangRack(k, w, d, top);
  for (const [i, y] of [.06, .34, .62, .9, 1.18, 1.46, 1.74].entries()) {
    k.box(w - .05, .02, d - .04, M.wood, 0, y, -.01, { swap: true }); if (i % 2) k.box(w - .08, .005, .01, M.led, 0, y + .24, d / 2 - .04);
    for (const q of [-.17, .02, .2]) if (rnd() < .9) shoePair(k, q, y + .02, 0, pal[Math.floor(rnd() * pal.length)]);
  }
  k.box(w - .05, .02, d - .04, M.wood, 0, 2.0, -.01, { swap: true }); k.box(.22, .14, .06, M.nookPeach, -.15, 2.02, 0, { r: .02 }).box(.2, .12, .06, M.sareeTeal, .14, 2.02, 0, { r: .02 });
};
P.closetLight = (k) => { k.cyl(.1, .1, .02, M.porcelain, 0, -.02, 0, { seg: 32 }).cyl(.085, .085, .004, M.led, 0, -.024, 0, { seg: 32 }).plane(1.4, 1.4, M.glowDisc, 0, -2.74, 0, { rx: -PI / 2 }); };
function slideLeaf(W) { // one sliding leaf in the wardrobe's cane style, centred on x = 0
  const l = new Kit(), h = 2.19, y = .06;
  l.box(W - .1, h - .06, .012, M.cane, 0, y + .03, 0);
  for (const s of [-1, 1]) l.box(.055, h, .026, M.wood, s * (W / 2 - .0275), y, .006);
  for (const q of [y, y + h - .055, y + 1.02]) l.box(W - .11, .055, .026, M.wood, 0, q, .006, { swap: true });
  for (const s of [-1, 1]) l.box(.012, .34, .012, M.brass, s * (W / 2 - .03), .85, .024);
  return l.done();
}
P.caneDoor = (k, v = {}) => { // walk-in front: fixed loft panels over a top track for two sliding cane leaves
  const w = v.w || 1.39, n = Math.round(w / .465), cw = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + cw * (i + .5), W = cw - .006, y = 2.262, h = .525;
    k.box(W - .06, h - .06, .012, M.cane, x, y + .03, .276); for (const s of [-1, 1]) k.box(.055, h, .022, M.wood, x + s * (W / 2 - .0275), y, .285);
    for (const q of [y, y + h - .055]) k.box(W - .11, .055, .022, M.wood, x, q, .285, { swap: true });
  }
  k.box(w, .02, .1, M.wood, 0, 2.24, .29).box(w, .012, .006, M.black, 0, .0, .29);
};
/* front door, seen from the lift lobby: the flat's two original doors, one real (behind a safety door) and one a shoe cabinet made to match */
function safetyLeaf(k, cx, cz, w, h, solid, pull) { // walnut frame, two brass jaali panels; solid = a carved panel right behind (the shoe cabinet), else fly mesh
  const st = .085, y0 = .02, mid = 1.0;
  for (const s of [-1, 1]) k.box(st, h, .045, M.wood, cx + s * (w / 2 - st / 2), y0, cz);
  for (const [y, hh] of [[y0, .15], [y0 + mid, .1], [y0 + h - st, st]]) k.box(w - 2 * st, hh, .045, M.wood, cx, y, cz, { swap: true });
  const iw = w - 2 * st;
  for (const [y0b, y1b] of [[y0 + .15, y0 + mid], [y0 + mid + .1, y0 + h - st]]) {
    k.add(new THREE.PlaneGeometry(iw, y1b - y0b), M.doorJaali, cx, (y0b + y1b) / 2, cz + .006);
    if (!solid) k.plane(iw, y1b - y0b, M.flyMesh, cx, (y0b + y1b) / 2, cz - .012);
  }
  if (solid) k.plane(w - .02, h - .02, M.leafDoor, cx, y0 + h / 2, cz - .02);
  if (!solid) k.box(.56, .15, .016, M.black, cx, 1.47, cz + .03).plane(.52, .125, M.namePlate, cx, 1.545, cz + .0385); // name plate on the working door, at eye height
  const px = cx + pull * (w / 2 - .045);
  k.box(.018, .42, .018, M.brass, px, .8, cz + .06); for (const y of [.84, 1.18]) k.box(.012, .012, .04, M.brass, px, y, cz + .035);
  k.box(.05, .14, .01, M.brass, px, 1.3, cz + .027).cyl(.007, .007, .012, M.black, px, 1.36, cz + .03, { rx: PI / 2, seg: 10 });
}
P.doorPortal = (k) => { // the end wall of the lobby: walnut casing for both doors, the shoe cabinet behind the dummy door (its leaf opens: see rebuild), bell, light under the band
  const D = .15, hd = 2.2, top = 2.62, MAIN = [-1.12, -.089], DUM = [.11, 1.12], c = (a) => (a[0] + a[1]) / 2;
  for (const s of [-1, 1]) k.box(.06, top, D, M.wood, s * 1.15, 0, D / 2);
  k.box(.199, hd, D, M.wood, .0105, 0, D / 2).box(2.36, top - hd, D, M.wood, 0, hd, D / 2, { swap: true });
  k.box(MAIN[1] - MAIN[0], .025, D + .24, M.stone, c(MAIN), 0, D / 2 - .12); // granite threshold through the wall
  { // shoe cabinet behind the dummy door: it fills flat 01's old doorway (0.2 m) plus the casing (0.15 m)
    const w = DUM[1] - DUM[0] - .02, x = c(DUM), z0 = -.2, z1 = D - .06, d = z1 - z0, t = .018, pal = [M.booksDark, M.throw, M.linen, M.terracotta, M.olive, M.seat, M.nookPeach, M.sareeRed];
    k.box(w, hd - .02, t, M.wood, x, .01, z0 + t / 2).plane(w + .02, hd, M.wall, x, hd / 2, z0 - .001, { ry: PI }); // back, painted on the flat's side
    for (const s of [-1, 1]) k.box(t, hd - .02, d, M.wood, x + s * (w / 2 - t / 2), .01, (z0 + z1) / 2);
    k.box(w, t, d, M.wood, x, .01, (z0 + z1) / 2, { swap: true }).box(w, t, d, M.wood, x, hd - .03, (z0 + z1) / 2, { swap: true });
    k.box(w - .06, .005, .012, M.led, x, hd - .04, z1 - .03);
    [.03, .33, .63, .93, 1.23, 1.53, 1.83].forEach((y, i) => { if (i) k.box(w - 2 * t, .016, d - .02, M.wood, x, y, (z0 + z1) / 2, { swap: true });
      for (const q of [-.3, -.1, .1, .3]) if (rnd() < .92) shoePair(k, x + q, y + .02, (z0 + z1) / 2 + .02, pal[Math.floor(rnd() * pal.length)]); });
  }
  k.box(.075, .12, .01, M.brass, .0105, 1.32, D + .005).cyl(.014, .014, .012, M.black, .0105, 1.374, D + .012, { rx: PI / 2, seg: 16 });
  k.box(2.24, .006, .014, M.led, 0, hd - .008, D - .02).plane(2.24, .7, M.glowDown, 0, hd - .36, D + .03);
};
const wardPanel = (k, x, y, w, h, z, back = false) => { // single walnut + woven-cane shutter matching P.wardrobe identically
  const W = w - .006;
  k.box(W - .06, h - .06, .014, M.cane, x, y + .03, z);
  for (const s of [-1, 1]) k.box(.052, h, .026, M.wood, x + s * (W / 2 - .026), y, z);
  for (const q of [y, y + h - .052, ...(h > 1 ? [y + 1.02] : [])]) k.box(W - .104, .052, .026, M.wood, x, q, z, { swap: true });
  if (back) k.box(W - .06, h - .06, .004, M.cane, x, y + .03, z + .009);
};
P.pocketDoor = (k, v = {}) => { // fixed upper loft fascia matching P.wardrobe's cane + walnut loft shutters seamlessly
  const w = v.w || .94, n = 2, cw = w / n;
  k.box(w, .53, .06, M.gap, 0, 2.26, .035);
  for (let i = 0; i < n; i++) wardPanel(k, -w / 2 + cw * (i + .5), 2.262, cw, .525, 0);
};
P.safetyDoor = (k) => { k.box(.02, .02, .02, M.wood, -.51, 2.18, 0); }; // the leaf is built in rebuild() so it can swing
P.toran = (k, v = {}) => { // marigold and mango-leaf toran along the top of the door casing
  const w = v.w || 2.3, y = v.y || 2.6, n = Math.round(w / .06);
  k.box(w, .012, .012, M.wood, 0, y, 0);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; k.ball(.022, i % 2 ? M.marigold : M.marigold2, x, y - .012, .012, { seg: 12 }); if (i % 3 === 1) k.box(.034, .085, .004, M.leaf, x, y - .115, .022, { r: .016 }); }
  for (const x of [-w / 2, w / 2]) for (let j = 1; j <= 3; j++) k.ball(.02, j % 2 ? M.marigold : M.marigold2, x, y - .012 - j * .042, .014, { seg: 10 });
};
P.liftDoor = (k) => { // brushed steel lift doors, floor display and call button
  k.box(1.1, 2.32, .06, M.liftSteel, 0, 0, .03).box(.9, 2.15, .02, M.black, 0, 0, .065);
  for (const s of [-1, 1]) k.box(.448, 2.14, .02, M.liftSteel, s * .226, .005, .075);
  k.box(.3, .12, .03, M.black, 0, 2.38, .03).plane(.26, .1, M.liftDisplay, 0, 2.44, .047);
  k.box(.09, .2, .015, M.liftSteel, .75, 1.0, .008).cyl(.018, .018, .012, M.porcelain, .75, 1.09, .02, { rx: PI / 2, seg: 16 }).cyl(.018, .018, .012, M.porcelain, .75, 1.04, .02, { rx: PI / 2, seg: 16 });
};
P.slimMirror = (k) => { k.box(.48, 1.72, .025, M.wood, 0, .3, 0).plane(.44, 1.68, M.mirror, 0, 1.16, .014); };
P.hookRail = (k) => { // oak peg rail with a tote and a scarf
  k.box(.62, .07, .02, M.wood, 0, 1.62, .01); for (const x of [-.22, -.075, .075, .22]) k.cyl(.012, .012, .06, M.wood, x, 1.625, .05, { rx: PI / 2, seg: 10 });
  k.box(.3, .34, .08, M.jute || M.throw, -.15, 1.12, .07, { r: .02 }).tube([[-.24, 1.46, .07], [-.22, 1.66, .08], [-.075, 1.66, .08], [-.06, 1.46, .07]], .006, M.wood, { seg: 16, rs: 6 });
  k.box(.06, .7, .02, M.nookPeach, .2, .94, .05, { r: .01 }).box(.06, .55, .02, M.nookPeach, .245, 1.08, .045, { r: .01 });
};
P.picLight = (k) => { k.box(.3, .022, .05, M.brass, 0, 0, .045).box(.012, .012, .045, M.brass, 0, .005, .02).box(.26, .006, .012, M.led, 0, -.004, .066).plane(.55, .7, M.glowDown, 0, -.36, .008); };
P.display = (k) => { // storage & decor wall
  const w = 2.3, d = .36, y0 = .72;
  k.box(w, .68, d - .03, M.gap, 0, .04, -.015); fronts(k, -w / 2, .05, [.575, .575, .575, .575], [.64], d / 2 - .01, M.cabinet); k.box(w, .035, d, M.wood, 0, y0 - .03, 0, { swap: true });
  k.box(w, 1.6, .02, M.wood, 0, y0, -d / 2 + .02).box(w, .4, d - .03, M.gap, 0, 2.36, -.015); fronts(k, -w / 2, 2.36, [.575, .575, .575, .575], [.42], d / 2 - .01, M.cabinet);
  for (const x of [-w / 2 + .015, 0, w / 2 - .015]) k.box(.026, 1.64, d - .04, M.black, x, y0, 0);
  for (const y of [1.25, 1.8]) { k.box(w, .026, d - .06, M.wood, 0, y, 0, { swap: true }); }
  for (const y of [1.24, 1.79, 2.35]) { k.box(w - .08, .006, .012, M.led, 0, y, -.1); k.plane(w - .06, .5, M.glowDown, 0, y - .25, -d / 2 + .034); }
  vase(k, 'tall', -.9, y0, 0, 1.2); sprig(k, -.9, y0 + .32, 0, .16, 5); books(k, -.6, y0, 0, 9); figurine(k, .3, y0, .02, 1.8); books(k, .7, y0, 0, 4, true); vase(k, 'bowl', .95, y0, .02, .9, M.clay);
  books(k, -1, 1.276, 0, 7); vase(k, 'round', -.35, 1.276, 0, 1.2, M.terracotta); vase(k, 'slim', .25, 1.276, 0, 1.3); vase(k, 'slim', .38, 1.276, .03, 1, M.clay); books(k, .65, 1.276, 0, 10);
  vase(k, 'round', -.8, 1.826, 0, 1.4, M.clay); figurine(k, -.3, 1.826, 0, 1.6); vase(k, 'tall', .4, 1.826, 0, 1.2); vase(k, 'bowl', .85, 1.826, 0, 1.1);
};

/* bedrooms */
function bed(k, w, l, accent) {
  k.box(w - .06, .04, l - .1, M.wood, 0, .15, 0).box(w, .2, l, M.bedBase, 0, .19, 0, { r: .04 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.cyl(.026, .016, .16, M.wood, s * (w / 2 - .12), 0, z * (l / 2 - .14), { seg: 12 });
  k.box(w - .06, .22, l - .06, M.cushion2, 0, .37, 0, { r: .07 });
  k.add(drapeOver(w - .02, l * .66, .17, .27), M.bedding, 0, .605, l * .17 - .02, { keepUV: true });
  k.box(w + .03, .05, .24, M.bedding, 0, .6, -l * .15, { r: .025 }); // folded edge
  k.add(drapeOver(w + .06, .5, .12, .28, .008), M.throw, 0, .632, l * .17, { keepUV: true });
  k.box(w, .72, .09, M.bedBase, 0, .4, -l / 2 - .02, { r: .04 });
  for (const s of [-1, 1]) { k.add(pillow(w * .43, .46, .2), M.bedding, s * w * .235, .79, -l / 2 + .19, { rx: -.42 }); k.add(pillow(w * .38, .42, .18), M.cushion2, s * w * .225, .76, -l / 2 + .36, { rx: -.55 }); }
  k.add(pillow(.46, .42, .17), M[accent], .1, .75, -l / 2 + .53, { rx: -.6, rz: .06 });
}
P.bedMaster = (k) => { bed(k, 1.9, 2.15, 'cushion'); k.plane(2.9, 3.2, M.glowRing, 0, .005, 0, { rx: -PI / 2 }); }; P.bedGuest = (k) => bed(k, 1.65, 2.1, 'accentPillow');
P.sofaBed = (k, v = {}) => { // Corner window-level cream platform daybed (Concept 1): touches both south wall & east window wall, top flush at 1'5¾" sill, pull-out trundle below
  // Local frame (rot = 180°): -z = east window wall (z = 10.975), +z = into room, +x = south wall (x = 0.20), -x = north end (toward consoleG)
  const L = 2.1, D = 1.02, f = D / 2, open = v.state === 'bed';
  const platH = .265, topY = .45, mw = 1.94, md = .96, mx = L / 2 - mw / 2 - .015; // mattress pushed tight into the SE corner (+x = south wall, -z = east window wall)
  // 1. Minimal-wood warm matte cream plaster corner platform + whisper-thin pale oak top edge trim
  k.box(L - .04, .025, D - .04, M.gap, 0, 0, -.01);
  k.box(L, platH - .04, D, M.archPlaster, 0, .025, 0, { r: .006 });
  k.box(L + .01, .018, D + .01, M.tableWood, 0, platH - .018, 0, { r: .004, swap: true }); // whisper-thin pale oak edge bevel
  // concealed pull-out trundle drawer front & tiny woven sage pull tabs along front riser (+z)
  if (!open) {
    k.box(mw - .06, .18, .012, M.archPlaster, mx, .04, f + .004, { r: .004 });
    k.box(mw - .04, .005, .006, M.gap, mx, .225, f + .003);
    for (const sx of [-.48, .48]) k.box(.065, .012, .016, M.nookSage, mx + sx, .135, f + .012, { r: .004 });
  }
  // 2. Plush crisp white/cream mattress — top sits dead-level at y = 0.45 m (1'5¾", flush with guest window sill!)
  k.box(mw, topY - platH, md, M.cushion2, mx, platH, -.02, { r: .048 });
  k.box(mw - .08, .005, .005, M.bedding, mx, topY - .002, -.02 + md / 2 - .025);
  // small built-in cream ledge at the north end (-x) holding books & ceramic mug (no side tables needed!)
  books(k, -L / 2 + .075, platH, .18, 2, true, .13);
  k.cyl(.032, .026, .068, M.ceramic, -L / 2 + .075, platH + .055, .18, { seg: 16 });

  // 3. Calm corner cushions tucked against BOTH the south wall & east window wall + soft sage-green throw
  const pl = (x, z, sz, mat, ry, rz) => k.add(pillow(sz, sz * .92, .16), mat, x, topY + sz * .4, z, { rx: -.22, ry, rz });
  pl(mx + mw / 2 - .19, -.25, .46, M.cushion2, -PI / 2 + .18, .05);
  pl(mx + mw / 2 - .19, .19, .44, M.bedding, -PI / 2 - .16, -.04);
  pl(mx + mw / 2 - .31, -.03, .38, M.nookSage, -PI / 2 + .05, .07);
  pl(mx + mw / 2 - .41, .21, .34, M.block, -PI / 2 - .28, -.05);
  // extra corner lounge cushion along the window-wall edge (-z)
  k.add(pillow(.44, .4, .15), M.cushion2, mx + .35, topY + .17, -.31, { rx: -.24, ry: .12 });
  // soft sage-green linen throw draped cleanly over the front edge of the cream mattress
  k.add(drapeOver(.62, .58, .12, .145, .004), M.nookSage, mx - .36, topY + .018, .21, { keepUV: true });

  // 4. Pull-out guest trundle bed below (rolls straight out toward +z = west into the room onto the jute rug!)
  if (open) {
    const tL = mw - .04, tD = .9, tz = f + tD / 2 + .04, tTop = .32;
    k.box(tL - .08, .025, tD - .08, M.gap, mx, 0, tz); // hidden casters
    k.box(tL, .135, tD, M.bedBase, mx, .025, tz, { r: .016 }); // upholstered cream trundle frame
    k.box(tL - .02, tTop - .16, tD - .02, M.cushion2, mx, .16, tz, { r: .048 }); // plush cream trundle mattress
    k.add(drapeOver(.56, tD - .08, .12, .15, .005), M.nookSage, mx - .44, tTop + .016, tz, { keepUV: true });
    k.add(pillow(.5, .36, .14), M.cushion2, mx + tL / 2 - .28, tTop + .08, tz - .2, { ry: -PI / 2, rx: -1.3 });
    k.add(pillow(.5, .36, .14), M.bedding, mx + tL / 2 - .28, tTop + .08, tz + .2, { ry: -PI / 2, rx: -1.3 });
  }
};
P.nightstand = (k, v) => {
  if (v.float) { // wall-hung walnut drawer with a light underneath
    const o = .17; k.box(.46, .22, .4, M.wood, 0, .4, 0, { r: .01 }).box(.4, .2, .01, M.gap, 0, .41, .2).box(.4, .12, .012, M.wood, 0, .44, .204, { swap: true }).box(.1, .012, .012, M.brass, 0, .5, .214).box(.4, .008, .34, M.led, 0, .395, 0).plane(.55, .5, M.glowDown, 0, .15, -.19);
    books(k, -.05, .62, .02, 2, true, .21);
    if (v.v) { vase(k, 'tall', .12, .62, -.05, .9); sprig(k, .12, .86, -.05, .55, 4, M.leaf, .6); } else { vase(k, 'slim', .13, .62, -.02, .9); figurine(k, -.05, .672, .02, 1.1); }
    return;
  }
  k.box(.46, .34, .4, M.wood, 0, .06, 0).box(.4, .05, .34, M.gap, 0, 0, 0).box(.4, .13, .01, M.gap, 0, .25, .198).box(.44, .16, .015, M.wood, 0, .08, .205, { swap: true }).box(.1, .012, .012, M.black, 0, .17, .217).box(.48, .07, .42, M.stone, 0, .4, 0, { r: .008 });
  books(k, -.05, .47, .02, 2, true, .21);
  if (v.v) { vase(k, 'tall', .12, .47, -.05, .9); sprig(k, .12, .71, -.05, .55, 4, M.leaf, .6); } else { vase(k, 'slim', .13, .47, -.02, .9); figurine(k, -.05, .522, .02, 1.1); }
};
// Arched headwall: fluted walnut or plain linen with two canvases, edged with a glowing line. Back at z = 0, floor at y = 0.
P.archHead = (k, v) => {
  const w = 2.3, r = w / 2, h = 2.42, sp = h - r, topAt = (x) => sp + Math.sqrt(Math.max(0, r * r - x * x));
  if (v.mode === 'halo') { // big smooth plaster arch haloed in light, soft cream headboard and two sand-toned canvases
    const hr = 1.35, hs = 1.3, hh = hs + hr;
    k.add(new THREE.ExtrudeGeometry(archShape(hr, hh), { depth: .016, bevelEnabled: false, curveSegments: 56 }), M.archPlaster, 0, 0, 0);
    const e = hr + .012, pts = [[-e, .02, .018], [-e, hs, .018]]; for (let i = 1; i < 56; i++) { const a = PI - (i / 56) * PI; pts.push([Math.cos(a) * e, hs + Math.sin(a) * e, .018]); } pts.push([e, hs, .018], [e, .02, .018]);
    k.tube(pts, .007, M.led, { seg: 160, rs: 6 }).plane(3.9, 3.0, M.glowHalo, 0, 1.4, .024);
    k.box(2.3, 1.0, .08, M.bedBase, 0, .42, .05, { r: .04 });
    const a1 = artMaterial({ art: 'dunes' }), a2 = artMaterial({ art: 'dunes2' });
    [[-.41, a1], [.41, a2]].forEach(([x, m]) => k.box(.74, .74, .035, M.linen, x, 1.62, .03).plane(.74, .74, m, x, 1.99, .0485));
    return;
  }
  if (v.mode === 'floral') { // painted arch above a walnut headboard band, glowing along its base
    const fr = 1.25, fh = 1.5, y0 = 1.2, sp2 = fh - fr;
    k.box(2.5, .76, .035, M.wood, 0, .44, .0175, { swap: true }).box(2.5, .012, .02, M.brass, 0, 1.2, .04);
    k.add((() => { const g = new THREE.ShapeGeometry(archShape(fr, fh), 40), q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / (2 * fr) + .5, q.getY(i) / fh); return g; })(), M.floral, 0, y0, .02, { keepUV: true });
    const e = fr - .012, pts = [[-e, y0 + .02, .03], [-e, y0 + sp2, .03]]; for (let i = 1; i < 40; i++) { const a = PI - (i / 40) * PI; pts.push([Math.cos(a) * e, y0 + sp2 + Math.sin(a) * e, .03]); } pts.push([e, y0 + sp2, .03], [e, y0 + .02, .03]);
    k.tube(pts, .006, M.led, { seg: 120, rs: 6 }).box(2.4, .012, .02, M.led, 0, 1.205, .03).plane(2.5, .6, M.glowDown, 0, 1.2 + .3, .036, { rz: PI });
    return;
  }
  if (v.mode === 'linen') {
    k.add(new THREE.ExtrudeGeometry(archShape(r, h), { depth: .03, bevelEnabled: false, curveSegments: 40 }), M.linen, 0, 0, 0, { keepUV: false });
    const art = artMaterial({ art: 'abstract' }); for (const s of [-1, 1]) k.box(.7, .7, .022, M.cabinet, s * .4, 1.38, .03).plane(.66, .66, art, s * .4, 1.73, .043);
  } else {
    k.add(new THREE.ExtrudeGeometry(archShape(r, h), { depth: .012, bevelEnabled: false, curveSegments: 40 }), M.gap, 0, 0, 0);
    const n = Math.floor((w - .05) / .05); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .05, hh = topAt(Math.abs(x) + .017) - .035; k.box(.034, hh, .03, M.wood, x, 0, .015); }
  }
  const e = r + .022, pts = [[-e, 0, .03], [-e, sp, .03]]; for (let i = 1; i < 40; i++) { const a = PI - (i / 40) * PI; pts.push([Math.cos(a) * e, sp + Math.sin(a) * e, .03]); } pts.push([e, sp, .03], [e, 0, .03]);
  k.tube(pts, .007, M.led, { seg: 120, rs: 6 }).plane(w + 1, h + .5, M.glowArch, 0, (h + .5) / 2 - .1, .033);
};
P.slatWall = (k) => {
  const w = 3.1, n = 62; k.box(w, H, .015, M.gap, 0, 0, -.02); for (let i = 0; i < n; i++) k.box(.033, H, .03, M.wood, -w / 2 + (i + .5) * w / n, 0, 0);
  k.box(w, .05, .05, M.wood, 0, 1.2, .01, { swap: true }).box(w, .008, .02, M.led, 0, 1.25, .005).plane(w, 1.3, M.glowDown, 0, 1.9, .022, { rz: PI });
};
P.caneWall = (k) => {
  const w = 3.2, n = 5, h = 1.12; k.box(w, h, .02, M.cane, 0, .04, -.01).box(w, .045, .05, M.wood, 0, h, 0, { swap: true }).box(w, .04, .05, M.wood, 0, .02, 0, { swap: true });
  for (let i = 0; i <= n; i++) k.box(.04, h, .045, M.wood, -w / 2 + .02 + i * (w - .04) / n, .02, 0);
};
P.halo = (k) => { k.add(new THREE.CircleGeometry(.4, 56), M.wall, 0, 0, .012).add(new THREE.TorusGeometry(.4, .011, 8, 72), M.led, 0, 0, .012).plane(1.15, 1.15, M.glowRing, 0, 0, .022); };
P.cinemaBeam = (k, v) => { // the ceiling beam across the master bedroom, with a roll-down projector screen housed in its underside. Front (+z) faces the bed.
  const L = 3.04, bb = 2.48, st = v.state || 'up';
  k.box(L, .32, .34, M.ceiling, 0, bb, 0).box(2.92, .06, .1, M.wood, 0, bb - .05, .09, { swap: true }).box(2.9, .008, .012, M.led, 0, bb - .052, .13).plane(2.9, .5, M.glowDown, 0, bb - .3, .171, { rz: 0 });
  k.cyl(.055, .055, .012, M.black, .79, bb - .012, 0, { seg: 20 }).cyl(.042, .042, .014, M.spot, .79, bb - .016, 0, { seg: 20 });
  if (st === 'up') return;
  const sw = 2.64, sh = 1.485, top = bb - .08, cy = top - sh / 2;
  k.box(sw + .1, sh + .05, .006, M.black, 0, top - sh - .03, .058).plane(sw, sh, st === 'movie' ? M.projMovie : M.projScreen, 0, cy, .0615).plane(sw, sh, M.projScreen, 0, cy, .054, { ry: PI }).box(sw + .14, .05, .05, M.wood, 0, top - sh - .075, .055, { swap: true });
  for (const s of [-1, 1]) k.box(.03, .05, .06, M.black, s * (sw / 2 + .08), top - sh - .075, .055);
};
P.projector = (k) => { // ceiling-recessed projector bay over the headwall, with only a brass-framed lens showing
  k.box(1.3, .18, .34, M.ceiling, 0, 2.62, .17).box(1.2, .008, .012, M.led, 0, 2.612, .33).box(.3, .15, .008, M.brass, 0, 2.635, .343).box(.27, .12, .012, M.black, 0, 2.65, .345, { r: .006 }).cyl(.036, .036, .02, M.mirrorBath, 0, 2.656, .352, { rx: PI / 2, seg: 24 });
  k.box(.5, .008, .2, M.wood, .55, 2.617, .14, { swap: true }).box(.5, .008, .2, M.wood, -.55, 2.617, .14, { swap: true }); // vent slats
};
P.wallLampSoft = (k) => { // small brass arm with a linen drum shade, a home bedside lamp rather than a hotel sconce
  k.cyl(.05, .05, .014, M.brass, 0, 0, 0, { rx: PI / 2, seg: 24 }).tube([[0, 0, .01], [0, 0, .1], [0, .03, .15]], .007, M.brass).cyl(.085, .105, .17, M.linenShade, 0, .03, .19, { seg: 32 }).ball(.03, M.bulb, 0, .1, .19).plane(.6, .6, M.glowDisc, 0, .08, .004);
};
P.archMirror = (k) => { // full-height arched mirror, brass edge and a soft glow
  const r = .42, h = 2.2, ex = (rr_, hh, dd) => new THREE.ExtrudeGeometry(archShape(rr_, hh), { depth: dd, bevelEnabled: false, curveSegments: 32 });
  k.add(ex(r + .02, h + .02, .008), M.led, 0, .06, .004).add(ex(r + .008, h + .008, .022), M.brass, 0, .062, .01);
  k.add((() => { const g = new THREE.ShapeGeometry(archShape(r, h), 40), q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / (2 * r) + .5, q.getY(i) / h); return g; })(), M.mirrorBath, 0, .07, .0325, { keepUV: true });
};
P.wallLamp = (k) => { k.cyl(.045, .045, .02, M.black, 0, 0, 0, { rx: PI / 2 }).tube([[0, .01, 0], [0, .01, .11], [0, -.02, .13]], .007, M.black).lathe([[.012, .1], [.05, .09], [.055, 0], [.05, 0]], M.black, 0, -.1, .13).ball(.036, M.bulb, 0, -.1, .13).plane(.9, .9, M.glowDisc, 0, -.16, -.005); };
P.pendant = (k) => {
  k.cyl(.05, .05, .015, M.black, 0, H - .015, 0).cyl(.004, .004, 1.25, M.black, 0, 1.55, 0, { seg: 6 }).cyl(.05, .05, .02, M.black, 0, 1.54, 0);
  k.lathe([[.05, .3], [.085, .27], [.09, .05], [.06, 0]], M.amberGlass, 0, 1.25, 0).cyl(.055, .055, .015, M.black, 0, 1.235, 0).lathe([[.055, .13], [.13, .09], [.145, .03], [.13, 0]], M.amberGlass, 0, 1.1, 0).ball(.028, M.bulb, 0, 1.4, 0).ball(.028, M.bulb, 0, 1.17, 0);
};
P.wardrobe = (k, v = {}) => { // walnut frames with woven cane panels
  const n = v.n || 6, w = .51 * n, cw = w / n; k.box(w, H - .01, .56, M.gap, 0, 0, -.02).box(.02, H, .6, M.wood, -w / 2, 0, 0).box(.02, H, .6, M.wood, w / 2, 0, 0);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + cw * (i + .5), W = cw - .006;
    for (const [y, h] of [[.06, 2.19], [2.262, .525]]) { k.box(W - .06, h - .06, .012, M.cane, x, y + .03, .276); for (const s of [-1, 1]) k.box(.055, h, .022, M.wood, x + s * (W / 2 - .0275), y, .285); for (const q of [y, y + h - .055, ...(h > 1 ? [y + 1.02] : [])]) k.box(W - .11, .055, .022, M.wood, x, q, .285, { swap: true }); }
    k.box(.012, .16, .02, M.brass, x + (i % 2 ? -1 : 1) * (W / 2 - .028), 1.02, .305);
  }
};
P.wardrobeGlass = (k) => {
  const w = 1.5, d = .56, n = 3, cw = w / n, hs = [.02, .48, 2.16, H];
  k.box(w, H, .02, M.litBack, 0, 0, -d / 2 + .02).box(.02, H, d, M.gap, -w / 2 + .01, 0, 0).box(.02, H, d, M.gap, w / 2 - .01, 0, 0);
  for (const y of [.02, .78, 1.92, 2.28]) k.box(w, .022, d - .05, M.wood, 0, y, -.01, { swap: true });
  k.box(w - .04, .36, d - .08, M.wood, 0, .42, -.01, { swap: true }); for (let i = 0; i < n; i++) for (const y of [.5, .68]) k.box(.2, .014, .016, M.black, (i - 1) * cw, y, d / 2 - .045);
  k.cyl(.01, .01, w, M.black, 0, 1.8 - w / 2, 0, { rz: PI / 2, seg: 10 });
  for (const y of [1.91, 2.27, 2.77]) k.box(w - .04, .008, .012, M.led, 0, y, .12);
  for (let i = 0; i < 12; i++) { const x = -.64 + i * .112 + rr(-.015, .015); k.box(.035, rr(.62, .86), .36, M['garment' + (1 + (i % 3))], x, .96, 0, { r: .016, ry: rr(-.12, .12) }).tube([[x, 1.8, 0], [x, 1.83, .01]], .003, M.black); }
  for (let i = 0; i < n; i++) { k.box(.32, .06, .24, M.cushion2, (i - 1) * cw, .805, .05, { r: .02 }).box(.36, .22, .3, i ? M.garment2 : M.clay, (i - 1) * cw, 1.945, .02, { r: .008 }).box(.36, .2, .3, M.gap, (i - 1) * cw, .05, .02); }
  for (let i = 0; i <= n; i++) k.box(.026, H, .034, M.black, -w / 2 + .013 + i * (w - .026) / n, 0, d / 2);
  for (const y of [0, 2.25, H - .03]) k.box(w, .028, .034, M.black, 0, y, d / 2); k.plane(w - .04, H - .04, M.smokeGlass, 0, H / 2, d / 2);
};
P.console = (k, v) => {
  const f = (v.len || 1.7) / 1.7; // shorter consoles keep the same pieces, closer together
  for (const x of [-1.05, -.9, -.45, 0, .15, .6, .78, 1.05]) if (f === 1) k.box(.005, H, .004, M.gap, x, 0, -.158);
  k.box(1.7 * f, .055, .28, M.wood, 0, .83, -.02, { r: .025, swap: true }).box(1.6 * f, .12, .012, M.sage, 0, .885, -.15).box(1.6 * f, .006, .012, M.led, 0, 1.006, -.153).plane(1.8 * f, .4, M.glowDown, 0, 1.19, -.155, { rz: PI });
  for (const s of [-1, 1]) k.ball(.085, M.bulb, s * .62 * f, .74, 0).plane(.75, .75, M.glowDisc, s * .62 * f, .7, -.154);
  const ax = f < 1 ? 0 : -.45, vx = f < 1 ? -.34 : .55, bx = f < 1 ? .3 : .25; // a short console centres the art
  k.box(.76, 1.02, .025, M.black, ax, 1.22, -.145).plane(.73, .99, M.abstract, ax, 1.73, -.131);
  vase(k, 'tall', vx, .885, 0, 1.15); sprig(k, vx, 1.2, 0, .46, 7); books(k, bx, .885, 0, 2, true, .22); k.cyl(.045, .045, .09, M.stone, bx, .94, 0).ball(.007, M.flame, bx, 1.045, 0, { s: [.8, 1.8, .8] });
};
P.bookshelf = (k) => {
  const w = 1.25, d = .3; k.box(w, 2.5, .02, M.wood, 0, 0, -d / 2 + .01).box(w, .55, d, M.wood, 0, 0, 0); fronts(k, -w / 2, .04, [.625, .625], [.5], d / 2 + .008, M.cabinet);
  for (const x of [-w / 2 + .013, w / 2 - .013]) k.box(.026, 2.5, d, M.wood, x, 0, 0);
  [.94, 1.33, 1.72, 2.11, 2.48].forEach((y, i) => { k.box(w, .026, d, M.wood, 0, y, 0, { swap: true }).box(w - .08, .006, .012, M.led, 0, y - .006, -.1); });
  [.55, .966, 1.356, 1.746, 2.136].forEach((y, i) => { books(k, i % 2 ? -.55 : 0, y, 0, i % 2 ? 11 : 15); vase(k, ['round', 'tall', 'bowl', 'slim', 'round'][i], i % 2 ? .4 : -.4, y, 0, 1, i % 2 ? M.ceramic : M.clay); });
};
P.desk = (k) => { // breezy coastal curved writing desk in light oak (M.tableWood): slim tapered legs, zero heaviness, retiree-friendly rounded edges!
  const w = 1.4, d = .54, ty = .74, th = .034;
  const pill = (W, D) => {
    const r = D / 2, hw = W / 2 - r, s = new THREE.Shape();
    s.absarc(-hw, 0, r, PI / 2, PI * 1.5, false); s.absarc(hw, 0, r, -PI / 2, PI / 2, false); s.closePath(); return s;
  };
  // 1. Airy slim pill-shaped light-oak tabletop + neat under-top drawer apron in warm cream (M.cabinet)
  const topG = new THREE.ExtrudeGeometry(pill(w, d), { depth: th, bevelEnabled: true, bevelThickness: .005, bevelSize: .005, bevelSegments: 3, curveSegments: 28 }).rotateX(-PI / 2);
  k.add(topG, M.tableWood, 0, ty - th, 0);
  const apronG = new THREE.ExtrudeGeometry(pill(w - .14, d - .14), { depth: .072, bevelEnabled: false, curveSegments: 22 }).rotateX(-PI / 2);
  k.add(apronG, M.cabinet, 0, ty - th - .072, 0);
  // twin subtle brass drawer knobs on the airy cream apron
  for (const sx of [-.24, .24]) k.cyl(.018, .018, .012, M.brass, sx, ty - th - .036, d / 2 - .065, { rx: PI / 2, seg: 16 });
  k.box(.66, .018, .014, M.tableWood, 0, ty + .003, -d / 2 + .022, { r: .006, swap: true }); // slim rear lip

  // 2. Light, graceful splayed tapered oak legs with satin-brass ferrules + delicate curved side arch stretchers (totally open underneath!)
  for (const sx of [-1, 1]) {
    const lx = sx * (w / 2 - .2);
    for (const sz of [-1, 1]) {
      const lz = sz * (d / 2 - .1);
      k.cyl(.02, .013, ty - th - .1, M.tableWood, lx, .042, lz, { seg: 14, rx: -sz * .07, rz: sx * .06 });
      k.cyl(.0135, .011, .042, M.brass, lx + sx * .018, 0, lz + sz * .018, { seg: 14, rx: -sz * .07, rz: sx * .06 });
    }
    // subtle curved oak side arch bar tying front & back legs together gracefully
    k.tube([[lx, .24, -(d / 2 - .1)], [lx, .29, 0], [lx, .24, d / 2 - .1]], .011, M.tableWood, { seg: 12, rs: 8 });
  }

  // 3. Light, sunlit retiree sea-view writing vignette
  const padG = new THREE.ExtrudeGeometry(pill(.64, .32), { depth: .005, bevelEnabled: false, curveSegments: 22 }).rotateX(-PI / 2);
  k.add(padG, M.linen, -.05, ty + .005, .04);
  k.box(.32, .011, .21, M.steel, -.07, ty + .01, .03, { r: .004, ry: .06 });
  k.box(.32, .2, .009, M.steel, -.078, ty + .019, -.086, { rx: -.22, ry: .06, r: .003 });
  k.box(.29, .175, .004, M.linenShade, -.078, ty + .033, -.078, { rx: -.22, ry: .06 });
  k.box(.19, .014, .14, M.cushion2, .24, ty + .01, .1, { ry: -.14, r: .004 }).box(.004, .016, .14, M.gap, .24, ty + .01, .1, { ry: -.14 });
  k.cyl(.0035, .0035, .13, M.brass, .34, ty + .013 - .065, .09, { rx: PI / 2, rz: .3, seg: 8 });
  k.cyl(.044, .04, .008, M.tableWood, .19, ty + .01, -.06, { seg: 20 }).cyl(.027, .023, .06, M.ceramic, .19, ty + .018, -.06, { seg: 16 });
  // sculpted brass mushroom desk lamp
  const mx = -.44, mz = -.06;
  k.cyl(.062, .068, .015, M.brass, mx, ty + .005, mz, { seg: 24 }).cyl(.013, .009, .27, M.brass, mx, ty + .02, mz, { seg: 16 });
  k.lathe([[0, .1], [.056, .095], [.108, .058], [.122, 0], [.114, 0], [.1, .048], [.046, .084], [0, .088]], M.brass, mx, ty + .26, mz, { seg: 32 });
  k.ball(.03, M.bulb, mx, ty + .275, mz, { seg: 16 }).plane(.5, .5, M.glowDisc, mx, ty + .012, mz, { rx: -PI / 2 });
  books(k, .41, ty + .005, -.08, 2, true, .19);
  vase(k, 'round', .31, ty + .005, -.13, .55, M.ceramic); sprig(k, .31, ty + .105, -.13, .22, 4, M.leafSoft, .42);
};
P.sideTable = (k) => { k.cyl(.27, .27, .03, M.stone, 0, .47, 0, { seg: 44 }).cyl(.035, .035, .46, M.black, 0, .01, 0).cyl(.16, .17, .02, M.black, 0, 0, 0, { seg: 36 }); vase(k, 'slim', .08, .5, 0, .9); k.cyl(.03, .025, .06, M.ceramic, -.1, .5, .05, { seg: 18 }); };
P.nookRug = (k, v) => k.box(v.w || 1.6, .014, v.d || 1.3, M.nookRug, 0, .001, 0, { r: .006 });
P.juteRug = (k, v) => k.box(v.w || 2.3, .012, v.d || 2.5, M.jute, 0, .001, 0, { r: .005 });
P.mirror = (k) => { // full-length arched mirror, echoing the kitchen doors
  const arch = (r, h) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, PI, false); s.closePath(); return s; };
  k.add(new THREE.ExtrudeGeometry(arch(.39, 1.95), { depth: .025, bevelEnabled: false, curveSegments: 32 }), M.wood, 0, .08, -.012).add(new THREE.ShapeGeometry(arch(.362, 1.894), 40), M.mirror, 0, .108, .015).plane(1.6, 2.6, M.glowDisc, 0, 1.05, -.015); };
P.curtains = (k, v) => {
  const w = v.w, h = H - .05, mode = v.mode || 'sheer', y = h / 2 + .02; if (mode === 'none') return;
  k.box(w, .02, .02, M.black, 0, H - .035, 0);
  const s = v.side || .42;
  if (mode === 'sheer') for (const q of [-1, 1]) k.add(curtain(w * .3, h, Math.round(w * 2.6), .035), M.sheer, q * w * .35, y, 0, { keepUV: true });
  for (const q of [-1, 1]) k.add(curtain(mode === 'drapes' ? w * .36 : s * .62, h, mode === 'drapes' ? Math.round(w * 2.8) : 5, .04), M.drape, q * (mode === 'drapes' ? w * .32 : w / 2 - s * .31), y, .06, { keepUV: true });
};

/* baths, balcony */
const archShape = (r, h) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, PI, false); s.closePath(); return s; };
// Floating vanity: fluted walnut with an oval vessel (master) or a drawer unit with a stone bowl (guest). Back at z = -.22.
P.vanity = (k, v) => {
  if (v.mode === 'float') { // floating oak drawer unit, thick sand-stone top, stone vessel basin, brass wall tap, candle, plant, basket below
    const w = v.w || .9, d = .46, y0 = .38, tY = .86;
    k.box(w - .04, tY - .06 - y0, d - .04, M.bathOak, 0, y0, -.01, { r: .01 }).box(w - .1, .006, .004, M.gap, 0, y0 + .2, d / 2 - .03).box(.004, tY - .07 - y0, .004, M.gap, 0, y0 + .005, d / 2 - .029);
    for (const s of [-1, 1]) k.box(.16, .014, .02, M.bathOak, s * w / 4, y0 + .3, d / 2 - .02, { r: .005 });
    k.box(w, .07, d, M.basinStone, 0, tY - .07, 0, { r: .01 });
    k.box(w - .1, .005, d - .12, M.led, 0, y0 - .005, 0).plane(w + .1, .3, M.glowDown, 0, y0 - .15, -d / 2 + .003);
    k.lathe([[0, 0], [.08, 0], [.15, .03], [.2, .1], [.205, .135], [.19, .135], [.18, .1], [.14, .05], [0, .04]], M.basinStone, 0, tY, .02, { seg: 44 });
    k.cyl(.028, .028, .016, M.brass, 0, tY + .3, -d / 2 + .008, { rx: PI / 2 }).tube([[0, tY + .3, -d / 2 + .01], [0, tY + .3, -.06], [0, tY + .28, -.03]], .011, M.brass, { rs: 10 }).box(.012, .05, .012, M.brass, .07, tY + .27, -d / 2 + .02);
    k.cyl(.04, .04, .09, M.amberGlass, w / 2 - .1, tY, .1).ball(.009, M.flame, w / 2 - .1, tY + .1, .1, { s: [.8, 1.8, .8] });
    vase(k, 'round', -w / 2 + .12, tY, -.1, .85, M.clay); sprig(k, -w / 2 + .12, tY + .14, -.1, .4, 9, M.leaf, .55);
    k.cyl(.027, .027, .12, M.bottle, w / 2 - .13, tY, -.14).cyl(.005, .005, .04, M.brass, w / 2 - .13, tY + .12, -.14);
    k.lathe([[0, 0], [.14, 0], [.16, .24], [.15, .24], [.13, .02], [0, .02]], M.jute, -w / 2 + .2, 0, .02);
    for (const [x, y] of [[-.05, .2], [.05, .2], [0, .27]]) k.cyl(.045, .045, .2, M.towel, -w / 2 + .2 + x, y, .02, { rz: PI / 2, seg: 16 });
    return;
  }
  const flute = v.mode !== 'drawer', w = .78, d = .44, fm = v.oak || !flute ? M.bathOak : M.wood, under = flute ? .34 : .44, topY = flute ? .776 : .8;
  if (flute) {
    k.box(w - .02, .4, d - .03, M.gap, 0, .34, -.015);
    const n = Math.round(w / .025); for (let i = 0; i < n; i++) k.box(.0205, .4, .03, fm, -w / 2 + (i + .5) * (w / n), .34, d / 2 - .015, { r: .006, seg: 2 });
    k.box(w + .03, .036, d + .03, M.stone, 0, .74, .005, { r: .004 });
  } else {
    k.box(w, .32, d, fm, 0, .44, 0, { r: .008 }).box(w - .04, .006, .004, M.gap, 0, .585, d / 2 + .0005).box(.28, .012, .014, M.brass, 0, .69, d / 2 + .007, { r: .004 }).box(w + .03, .04, d + .03, fm, 0, .76, .005, { r: .006 });
  }
  k.box(w - .05, .005, d - .1, M.led, 0, under - .005, 0).plane(w + .1, .3, M.glowDown, 0, under - .15, -.2275);
  const bowl = flute ? [[0, 0], [.07, 0], [.14, .03], [.17, .1], [.172, .14], [.158, .14], [.15, .1], [.12, .05], [0, .035]] : [[0, 0], [.1, 0], [.17, .04], [.2, .12], [.198, .15], [.184, .15], [.175, .09], [.14, .05], [0, .03]];
  k.add(new THREE.LatheGeometry(bowl.map((q) => new THREE.Vector2(...q)), 44).scale(flute ? 1.35 : 1, 1, flute ? .82 : 1), flute ? M.porcelain : M.basinStone, 0, topY, .04);
  if (flute) { // wall-set brass tap with two levers
    k.cyl(.03, .03, .016, M.brass, 0, .982, -.215, { rx: PI / 2 }).tube([[0, .99, -.22], [0, .99, -.16], [0, .985, -.08], [0, .94, .02]], .0115, M.brass, { rs: 10 });
    for (const s of [-1, 1]) k.cyl(.012, .012, .03, M.brass, s * .1, .975, -.205, { rx: PI / 2, seg: 12 }).box(.008, .045, .008, M.brass, s * .1, .975, -.185);
  } else { // slim black deck tap
    k.cyl(.012, .012, .2, M.black, 0, topY, -.13, { seg: 14 }).tube([[0, topY + .2, -.13], [0, topY + .235, -.09], [0, topY + .235, -.01], [0, topY + .2, .03]], .0105, M.black, { rs: 10 }).box(.012, .012, .07, M.black, .03, topY + .19, -.13);
  }
  k.cyl(.027, .027, .12, M.bottle, .28, topY, -.12).cyl(.005, .005, .04, M.brass, .28, topY + .12, -.12).box(.03, .008, .008, M.brass, .295, topY + .156, -.12);
  vase(k, 'round', -.29, topY, -.1, .7, flute ? M.clay : M.bisque); sprig(k, -.29, topY + .12, -.1, .32, 8, M.leaf, .5);
  if (!flute) { k.cyl(.03, .03, .06, M.ceramic, -.1, topY, -.14).ball(.008, M.flame, -.1, topY + .066, -.14, { s: [.8, 1.8, .8] }); }
};
// Mirror, flat on the wall (z = 0): arched with a brass edge and a halo, or a round timber ring with a glowing halo.
P.bathMirror = (k, v) => {
  if (v.shape === 'oval') { const sy = 1.55; k.plane(1.1, 1.6, M.glowDisc, 0, 0, .002).add(new THREE.CircleGeometry(.3, 56).scale(1, sy, 1), M.mirrorBath, 0, 0, .03, { keepUV: true }).add(new THREE.TorusGeometry(.306, .01, 8, 72).scale(1, sy, 1), M.brass, 0, 0, .024, { keepUV: true }).add(new THREE.TorusGeometry(.33, .006, 6, 72).scale(1, sy, 1), M.led, 0, 0, .008, { keepUV: true }); return; }
  if (v.shape === 'round') {
    k.plane(1.1, 1.1, M.glowRing, 0, 0, .002).add(new THREE.CircleGeometry(.3, 56), M.mirrorBath, 0, 0, .03, { keepUV: true }).add(new THREE.TorusGeometry(.318, .026, 10, 64), M.bathOak, 0, 0, .022, { keepUV: true }).add(new THREE.TorusGeometry(.35, .005, 6, 64), M.led, 0, 0, .006, { keepUV: true });
    return;
  }
  const r = .34, h = 1.2, y0 = -h / 2, ex = (rr_, hh, dd) => new THREE.ExtrudeGeometry(archShape(rr_, hh), { depth: dd, bevelEnabled: false, curveSegments: 32 });
  k.plane(1.5, 1.8, M.glowDisc, 0, 0, .002).add(ex(r + .016, h + .016, .006), M.led, 0, y0 - .008, .004, { keepUV: true }).add(ex(r + .006, h + .006, .018), M.brass, 0, y0 - .003, .01, { keepUV: true });
  k.add((() => { const g = new THREE.ShapeGeometry(archShape(r, h), 40), q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / (2 * r) + .5, q.getY(i) / h); return g; })(), M.mirrorBath, 0, y0, .0285, { keepUV: true });
};
// Lit open shelves, back at z = 0, centred on y = 0
P.bathNiche = (k, v) => {
  const w = .42, h = 1, d = .16, fm = v.mode === 'oak' ? M.bathOak : M.wood, ys = [-h / 2, -h / 6, h / 6, h / 2 - .022];
  for (const s of [-1, 1]) k.box(.022, h, d, fm, s * (w / 2 - .011), -h / 2, d / 2);
  ys.forEach((y, i) => { k.box(w, .022, d, fm, 0, y, d / 2, { swap: true }); if (i) k.box(w - .04, .006, .01, M.led, 0, y - .006, .035).plane(w - .03, .3, M.glowDown, 0, y - .15, .003); });
  const fold = (x, y, z, n) => { for (let i = 0; i < n; i++) k.box(.17, .045, .13, M.towel, x, y + i * .046, z, { r: .012, ry: rr(-.06, .06) }); };
  const roll = (x, y, z) => k.cyl(.04, .04, .18, M.towel, x, y - .09 + .04, z, { rz: PI / 2, seg: 20 });
  const bottle = (x, y, z, hh = .11) => k.cyl(.022, .022, hh, M.bottle, x, y, z).cyl(.006, .006, .035, M.brass, x, y + hh, z).box(.025, .007, .007, M.brass, x + .011, y + hh + .035, z);
  const b0 = ys[0] + .022, b1 = ys[1] + .022, b2 = ys[2] + .022;
  fold(-.09, b0, .08, 3); roll(.1, b0, .09); roll(.1, b0 + .08, .09);
  bottle(-.12, b1, .07); bottle(-.06, b1, .08, .15); k.cyl(.03, .03, .06, M.ceramic, .09, b1, .08).ball(.008, M.flame, .09, b1 + .066, .08, { s: [.8, 1.8, .8] }); k.lathe([[0, 0], [.06, 0], [.075, .03], [.07, .045], [0, .02]], M.bisque, .13, b1, .1);
  vase(k, 'round', -.1, b2, .08, .55, M.clay); sprig(k, -.1, b2 + .08, .08, .26, 7, M.leafSoft, .5); roll(.1, b2, .09); roll(.1, b2 + .08, .09);
};
// Wall-hung WC (back at z = -.27) with a concealed-cistern plate
P.wc = (k, v) => {
  k.ball(.5, M.porcelain, 0, .27, .03, { s: [.37, .3, .52], seg: 28 }).box(.3, .28, .1, M.porcelain, 0, .13, -.215, { r: .03 }).ball(.5, M.porcelain, 0, .435, .03, { s: [.38, .07, .53], seg: 28 }).box(.2, .02, .03, M.steel, 0, .46, -.2);
  const pm = v.plate === 'black' ? M.black : M.brass; k.box(.2, .12, .012, pm, 0, .96, -.264, { r: .004 });
  for (const s of [-1, 1]) k.box(.07, .06, .006, M.gloss, s * .042, 1.0, -.256, { r: .004 }).box(.07, .02, .006, M.gloss, s * .042, .97, -.256);
};
// Walk-in shower. Local -z runs back to the wall; glass at z = 0. 'framed' = black pivot door, 'walkin' = frameless glass + rain head.
P.shower = (k, v) => {
  const framed = v.mode !== 'walkin', w = 1.36, dep = .685, bz = framed ? -.665 : -.62, BM = v.alt ? M.bathTile2 : M.bathTile;
  if (framed) {
    k.box(w, 2.04, .008, M.glass, 0, .02, 0).box(w, .03, .05, BM, 0, 0, 0, { r: .004 }).box(w - .4, .004, .045, M.steel, 0, .006, -.52).box(w - .42, .0045, .008, M.black, 0, .0062, -.52);
    for (const s of [-1, 1]) k.box(.02, 2.06, .02, M.black, s * (w / 2 - .01), 0, 0);
    k.box(w, .02, .02, M.black, 0, 2.04, 0).box(.016, 2.04, .016, M.black, 0, .01, 0).box(.06, .06, .03, M.black, 0, .22, 0).box(.06, .06, .03, M.black, 0, 1.78, 0).box(.014, .36, .03, M.black, .3, .8, .016);
    k.cyl(.011, .011, 1.05, M.black, .22, 1.1, bz).cyl(.011, .011, .32, M.black, .22, 1.99, bz + .16, { rx: PI / 2 }).box(.23, .012, .23, M.black, .22, 2.13, bz + .335, { r: .004 });
  } else {
    k.box(w, .012, dep, M.pebble, 0, 0, -dep / 2).box(w, .045, .07, BM, 0, 0, 0, { r: .012 }).box(.8, 2, .01, M.glass, -.28, .045, 0).box(.8, .012, .012, M.brass, -.28, 2.04, 0).box(.012, 2, .012, M.brass, -.68, .045, 0);
    for (const y of [.35, 1.0, 1.7]) k.box(.035, .07, .022, M.brass, -.665, y, 0);
    k.cyl(.011, .011, .5, M.brass, .2, 2.3, bz + .3).cyl(.12, .12, .014, M.brass, .2, 2.285, bz + .3, { seg: 36 }).cyl(.04, .04, .01, M.brass, .2, 2.79, bz + .3, { seg: 20 });
  }
  const vx = framed ? .22 : -.3, FM = v.brass ? M.brass : M.black;
  k.cyl(.042, .042, .014, FM, vx, 1.073, bz, { rx: PI / 2 }).box(.014, .065, .02, FM, vx, 1.05, bz + .018, { rz: .5 });
  k.box(.03, .06, .03, FM, -.28, 1.45, bz + .015).cyl(.012, .012, .2, FM, -.28, 1.26, bz + .05).tube([[-.28, 1.28, bz + .03], [-.34, .95, bz + .1], [-.2, .75, bz + .06], [vx, 1.03, bz + .02]], .006, FM, { rs: 5 });
  if (framed) { // lit niche
    const x = -.24, y = 1.2, nw = .5; for (const s of [-1, 1]) k.box(.025, .3, .05, BM, x + s * (nw / 2 + .0125), y - .01, bz + .025);
    k.box(nw + .05, .025, .05, BM, x, y + .29, bz + .025).box(nw + .05, .025, .05, BM, x, y - .035, bz + .025).box(nw, .27, .006, BM, x, y - .01, bz + .003).box(nw - .04, .006, .01, M.led, x, y + .284, bz + .04).plane(nw, .26, M.glowDown, x, y + .15, bz + .008);
    k.cyl(.022, .022, .12, M.bottle, x - .14, y - .01, bz + .05).cyl(.026, .026, .1, M.bottle, x + .02, y - .01, bz + .05).cyl(.03, .03, .06, M.ceramic, x + .15, y - .01, bz + .05);
  } else if (v.long) { // long lit niche across the back wall, with a trailing plant and bottles
    const nw = w - .2, y = 1.15, nh = .26; k.box(nw, nh, .006, BM, 0, y, bz + .003).box(nw, .02, .05, BM, 0, y - .02, bz + .025).box(nw, .02, .05, BM, 0, y + nh, bz + .025);
    k.box(nw - .04, .006, .01, M.led, 0, y + nh - .006, bz + .04).plane(nw, nh, M.glowDown, 0, y + nh / 2, bz + .008);
    vase(k, 'round', -.25, y, bz + .045, .6, M.bisque); sprig(k, -.25, y + .08, bz + .045, .3, 8, M.leaf, .7);
    for (const [x, h] of [[.25, .14], [.31, .12]]) k.cyl(.022, .022, h, M.amberGlass, x, y, bz + .05).cyl(.006, .006, .03, M.black, x, y + h, bz + .05);
    k.cyl(.02, .02, .03, M.ceramic, .38, y, bz + .05);
  } else { // arched niche with a candle, set into the stone
    const x = -.34, y = 1.1; k.add(new THREE.ExtrudeGeometry(archShape(.17, .4), { depth: .045, bevelEnabled: false, curveSegments: 24 }), M.clay, x, y, bz).add(new THREE.ShapeGeometry(archShape(.135, .36), 24), M.bathTile2, x, y + .01, bz + .047, { keepUV: true }).plane(.7, .7, M.glowDisc, x, y + .2, bz + .05);
    k.cyl(.03, .03, .07, M.ceramic, x + .02, y + .012, bz + .1).ball(.008, M.flame, x + .02, y + .09, bz + .1, { s: [.8, 1.8, .8] }).cyl(.02, .02, .13, M.bottle, x - .07, y + .012, bz + .1);
  }
};
P.bathMat = (k, v) => { if (v.round) { k.cyl(.45, .45, .012, M.jute, 0, 0, 0, { seg: 48 }); for (const r of [.18, .3, .42]) k.add(new THREE.TorusGeometry(r, .006, 4, 48), M.rattan, 0, .012, 0, { rx: PI / 2 }); return; } k.box(.5, .018, .8, M.bathMat, 0, 0, 0, { r: .008 }); k.box(.46, .0185, .02, M.gap, 0, 0, .34).box(.46, .0185, .02, M.gap, 0, 0, -.34); };
P.oliveTree = (k, v) => { // fuller potted Mediterranean olive tree: stone pot, curving trunk, seamless branch-to-foliage clusters
  const h = v.h || 1.62;
  k.lathe([[0, 0], [.11, 0], [.16, .26], [.155, .34], [.145, .34], [.138, .32], [0, .31]], M.basinStone, 0, 0, 0, { seg: 32 }).cyl(.14, .14, .012, M.soil || M.gap, 0, .31, 0, { seg: 24 });
  // organically curving olive trunk + two natural side boughs
  k.tube([[0, .31, 0], [.016, .62, .008], [-.012, .92, -.008], [.01, 1.18, .01], [0, 1.38, 0]], .019, M.wood, { seg: 16, rs: 7 });
  k.tube([[.008, .66, .008], [-.045, .9, .03], [-.085, 1.12, .045]], .011, M.wood, { seg: 10, rs: 6 });
  k.tube([[-.008, .88, -.008], [.06, 1.08, -.04], [.095, 1.24, -.05]], .01, M.wood, { seg: 10, rs: 6 });
  // 14 layered foliage clusters springing directly from each branch tip (zero detached cones!), ~9" airy-full oval crown
  const clusters = [
    [-.13, 1.04, .06, 1], [.13, 1.08, -.05, 0], [-.05, 1.1, -.12, 1], [.06, 1.06, .12, 0],
    [-.16, 1.2, -.03, 0], [.16, 1.22, .04, 1], [-.08, 1.24, .13, 0], [.09, 1.24, -.12, 1],
    [-.13, 1.34, -.07, 1], [.13, 1.34, .06, 0], [-.03, 1.32, .12, 1], [.04, 1.36, -.11, 0],
    [-.07, h - .14, .04, 0], [.07, h - .12, -.04, 1],
  ];
  for (const [x, y, z, alt] of clusters) {
    const b = [x * .12, Math.min(y - .18, 1.2), z * .12];
    k.tube([b, [x * .56, (b[1] + y) / 2, z * .56], [x, y, z]], .006, M.wood, { seg: 8, rs: 5 });
    sprig(k, x, y, z, .24, 8, alt ? M.leaf : M.leafSoft, .56);
    sprig(k, x * .82, y - .02, z * .82, .2, 6, alt ? M.leafSoft : M.leaf, .5);
  }
};
P.towelBasket = (k) => {
  k.lathe([[0, 0], [.1, 0], [.125, .2], [.115, .2], [.1, .02], [0, .02]], M.jute, 0, 0, 0);
  for (const [y, x, r] of [[.16, -.03, .04], [.16, .05, .04], [.215, .01, .038]]) k.cyl(r, r, .19, M.towel, x, y - .095 + .02, 0, { rz: PI / 2, seg: 18 });
};
P.lounge = (k) => { k.box(.62, .1, .6, M.cushion2, 0, .33, .02, { r: .045 }).box(.62, .42, .1, M.cushion2, 0, .4, -.27, { r: .045, rx: -.2 }); for (const s of [-1, 1]) k.box(.035, .035, .68, M.wood, s * .34, .52, 0).box(.035, .52, .035, M.wood, s * .34, 0, .3).box(.035, .62, .035, M.wood, s * .34, 0, -.3); k.box(.66, .04, .035, M.wood, 0, .29, .3, { swap: true }); };

/* dining: botanical ceramic dishes, modelled in relief */
function dish(k, x, y, w, h, mat, o = {}) {
  const n = o.n || 2, pts = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * PI, c = Math.cos(a), t = Math.sin(a), b = 1 + (o.wob || 0) * Math.sin(a * 2 + 1) + (o.wob || 0) * .6 * Math.sin(a * 3); pts.push(new THREE.Vector2(Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * (w / 2 - .012) * b, Math.sign(t) * Math.pow(Math.abs(t), 2 / n) * (h / 2 - .012) * b)); }
  k.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: .008, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 5 }), mat, x, y, .014, { rz: o.rz || 0 });
  if (o.rim) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)), true); k.add(new THREE.TubeGeometry(c, 90, .006, 8, true), mat, x, y, .034, { rz: o.rz || 0 }); }
}
function relief(k, x, y, h, mat, stemMat, lean = 0, n = 5) { // pressed-botanical sprig
  const X = (t) => x + lean * h * t * t, Y = (t) => y - h / 2 + h * t; k.tube([[X(0), Y(0), .036], [X(.35), Y(.35), .038], [X(.7), Y(.7), .038], [X(.95), Y(.95), .037]], .0032, stemMat, { seg: 12, rs: 6 });
  for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const t = .22 + (i / n) * .7; k.add(leafGeo(h * .24 * (1 - t * .35), h * .085, .25, 5), mat, X(t), Y(t), .037, { rz: -q * .75 - lean * .4 }); }
  k.add(leafGeo(h * .2, h * .08, .2, 5), mat, X(.93), Y(.93), .037);
}
P.dishes = (k) => {
  const G = M.glazeGreen, B = M.bisque, O = M.glazeOchre;
  dish(k, -.72, .2, .4, .4, G, { wob: .035, rim: 1 }); relief(k, -.73, .2, .28, B, B, .12);
  dish(k, -.36, -.03, .26, .6, B, { n: 3.4 }); { const x = -.36, y = -.03; k.tube([[x, y - .24, .036], [x + .005, y, .038], [x, y + .16, .037]], .0035, O); for (const [a, b, l] of [[-.065, .13, .0], [.06, .1, 0], [0, .19, 0], [.055, -.02, 0]]) { k.tube([[x, y + b - .12, .037], [x + a * .6, y + b - .04, .038], [x + a, y + b, .037]], .0024, O, { rs: 5 }); for (let i = 0; i < 11; i++) k.ball(rr(.005, .009), O, x + a + rr(-.032, .032), y + b + rr(-.004, .026), .038, { seg: 7 }); } }
  dish(k, -.38, .41, .24, .17, G, { rz: .08 });
  dish(k, .06, .11, .42, .56, G, { rim: 1 }); relief(k, .05, .1, .42, B, B, .08, 6);
  dish(k, -.7, -.2, .23, .23, G); for (let i = -5; i <= 5; i++) { const x = i * .018, h = 2 * Math.sqrt(Math.max(0, .0095 - x * x)); k.cyl(.0062, .0062, h, G, -.7 + x, -.2 - h / 2, .036, { seg: 8 }); }
  dish(k, .02, -.36, .25, .25, B, { rim: 1 }); relief(k, .02, -.36, .16, O, O, .05, 4);
  dish(k, .44, .27, .24, .46, B, { n: 3.2 }); for (let i = -4; i <= 4; i++) { const x = i * .022, h = .4 - Math.abs(i) ** 2 * .009; k.cyl(.006, .006, h, B, .44 + x, .27 - h / 2, .035, { seg: 8 }); } relief(k, .44, .27, .3, O, O, .1);
  dish(k, .76, .36, .22, .22, B); for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * PI; k.box(.005, .07, .006, B, .76 + Math.cos(a) * .055, .36 + Math.sin(a) * .055 - .035, .036, { rz: a - PI / 2 }); } k.ball(.011, O, .76, .36, .036);
  dish(k, .77, -.07, .38, .5, B, { n: 2.8, wob: .015 }); k.ball(.1, G, .85, -.18, .03, { s: [.8, 1.15, .14], seg: 32 }); relief(k, .7, -.06, .3, M.leafSoft, O, -.12);
  dish(k, .42, -.2, .23, .23, O, { rim: 1 });
};

/* master: window seat, swept curtain, rattan pendant */
P.windowSeat = (k, v) => { // airy, open coastal painted-cream shaker reading bench (Photo 1 + 4!) with light oak ledge, zero heavy walls, budget-smart!
  const w = v.w || 1.34, d = v.d || .72, zb = -d / 2;
  // 1. Airy warm cream painted shaker 3-drawer base (M.cabinet) with brushed brass cup pulls & subtle toe-kick glow
  k.box(w - .06, .055, d - .1, M.gap, 0, 0, -.03).box(w - .14, .006, .012, M.led, 0, .05, d / 2 - .05);
  k.box(w, .34, d - .02, M.cabinet, 0, .055, -.01, { r: .006 });
  const dn = 2, dw = w / dn;
  for (let i = 0; i < dn; i++) {
    const dx = -w / 2 + dw * (i + .5);
    k.box(dw - .024, .275, .016, M.cabinet, dx, .085, d / 2 - .01, { r: .004 });
    k.box(dw - .11, .185, .006, M.linen, dx, .13, d / 2 - .001); // subtle light linen shaker panel inset
    k.cyl(.03, .03, .012, M.brass, dx, .25, d / 2 + .006, { rx: PI / 2, seg: 18 }).box(.06, .009, .012, M.brass, dx, .263, d / 2 + .006);
  }
  // slim warm light-oak seat lip (just a touch of wood warmth!)
  k.box(w + .02, .024, d + .02, M.tableWood, 0, .395, .01, { r: .008, swap: true });

  // 2. Plush, breathable cream bouclé bench cushion + soft low channel-tufted backrest cushion (open sides so sea breeze flows!)
  const matY = .419, matH = .145, top = matY + matH;
  k.box(w - .015, matH, d - .01, M.seat, 0, matY, .01, { r: .058 });
  // soft curved-top upholstered backrest cushion resting cleanly against the sunlit plastered arch wall
  const backS = new THREE.Shape(), bhw = w / 2 - .04;
  backS.moveTo(-bhw, 0); backS.lineTo(bhw, 0); backS.lineTo(bhw, .3); backS.quadraticCurveTo(bhw, .48, 0, .52); backS.quadraticCurveTo(-bhw, .48, -bhw, .3); backS.closePath();
  k.add(new THREE.ExtrudeGeometry(backS, { depth: .075, bevelEnabled: true, bevelThickness: .022, bevelSize: .018, bevelSegments: 4, curveSegments: 24 }), M.seat, 0, top - .02, zb + .015);
  // twin cylindrical bolsters resting neatly at each open end as soft arms
  for (const s of [-1, 1]) k.cyl(.062, .062, .48, M.olive, s * (w / 2 - .12), top + .062 - .24, -.02, { rx: PI / 2, seg: 20 });

  // 3. Breezy coastal pillows + light oatmeal throw draped gracefully over the corner
  const pl = (x, sz, mat, ry, rz = 0, z = zb + .2) => k.add(pillow(sz, sz * .94, .17), mat, x, top - .01 + sz * .42, z, { rx: -.26, ry, rz });
  pl(-.38, .45, M.cushion2, .22, .04, zb + .19);
  pl(.38, .44, M.cushion2, -.24, -.04, zb + .19);
  pl(-.08, .38, M.block, .08, -.05, zb + .26);
  pl(.18, .34, M.accentPillow, -.14, .06, zb + .28);
  k.add(drapeOver(.42, .48, .14, .34, .012), M.cushion2, .34, top + .012, .19, { keepUV: true });
  k.box(.4, .01, .02, M.throw, .34, top + .014, .32);

  // 4. Airy round woven rope rug + slim light-oak round tea table with glowing candle lantern
  k.add(new THREE.CylinderGeometry(.62, .62, .012, 56), M.rope, 0, .007, d / 2 + .46, { keepUV: true });
  const tx = .56, tz = d / 2 + .34, th = .45;
  k.cyl(.2, .2, .022, M.tableWood, tx, th - .022, tz, { seg: 32 }).cyl(.016, .011, th - .022, M.tableWood, tx - .1, 0, tz - .08, { seg: 12, rx: .1, rz: .1 })
    .cyl(.016, .011, th - .022, M.tableWood, tx + .1, 0, tz - .08, { seg: 12, rx: .1, rz: -.1 })
    .cyl(.016, .011, th - .022, M.tableWood, tx, 0, tz + .12, { seg: 12, rx: -.12 });
  const lx = tx - .05, lz = tz - .02, lw = .11, lh = .18;
  k.box(lw, .01, lw, M.brass, lx, th, lz).box(lw, .01, lw, M.brass, lx, th + lh, lz)
    .lathe([[lw * .58, 0], [lw * .22, .035], [.01, .048], [0, .052]], M.brass, lx, th + lh + .01, lz, { seg: 4, ry: PI / 4 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.007, lh, .007, M.brass, lx + a * (lw / 2 - .004), th, lz + b * (lw / 2 - .004));
  k.cyl(.024, .024, .08, M.ceramic, lx, th + .01, lz, { seg: 14 }).ball(.009, M.flame, lx, th + .1, lz, { s: [.8, 1.8, .8], seg: 10 });
  books(k, tx + .08, th, tz + .05, 2, true, .14);
};
P.nookShelves = (k) => { // Breathable, coastal, budget-smart library wall (Photo 1 + 2 + 4): airy painted cream cabinetry + shallow gypsum arch + light oak shelf touches!
  // Zero heavy dark wood tunnel! All main framing is light painted cream (M.cabinet / M.archPlaster), with light oak (M.tableWood) accents only!
  const PAL_B = [M.books, M.booksDark, M.sage, M.terracotta, M.olive, M.glazeOchre, M.books, M.clay];
  const libRow = (x0, x1, y, z, lean = false) => {
    let px = x0 + .015;
    while (px < x1 - .045) {
      if (lean && px > x1 - .13) { k.box(.022, .18, .13, M.sage, px + .035, y, z, { rz: -.24 }); break; }
      const t = rr(.019, .036), h = rr(.155, .235), dp = rr(.12, .15);
      k.box(t, h, dp, PAL_B[Math.floor(rnd() * PAL_B.length)], px + t / 2, y, z + rr(-.006, .006));
      px += t + .003;
    }
  };

  // === A. CENTER AIRY PAINTED GYPSUM ARCH NICHE (x = -0.37..+0.97, width = 1.34, SHALLOW 0.28 m depth — open, breezy, affordable POP/gypsum arch! Stops cleanly below AC at y = 2.24) ===
  const cx = .30, cw = 1.34, cd = .28, cyTop = 2.24, rOut = cw / 2, rIn = rOut - .06, ySp = cyTop - rOut;
  // slim sculpted cream plaster arch canopy (just 28 cm deep — frames the nook without boxing you in!)
  const archS = new THREE.Shape();
  archS.moveTo(-rOut, .56); archS.lineTo(-rOut, ySp); archS.absarc(0, ySp, rOut, PI, 0, true); archS.lineTo(rOut, .56);
  archS.lineTo(rIn, .56); archS.lineTo(rIn, ySp); archS.absarc(0, ySp, rIn, 0, PI, false); archS.lineTo(-rIn, .56); archS.closePath();
  k.add(new THREE.ExtrudeGeometry(archS, { depth: cd, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 3, curveSegments: 40 }), M.archPlaster, cx, 0, 0);
  // soft recessed warm LED arch halo tucked inside the cream plaster curve
  const arcPts = []; for (let i = 0; i <= 24; i++) { const a = PI * (1 - i / 24); arcPts.push([cx + Math.cos(a) * (rIn - .01), ySp + Math.sin(a) * (rIn - .01), cd - .04]); }
  k.tube(arcPts, .005, M.led, { seg: 28, rs: 6 });
  // light breathable linen-plaster back inside the arch
  const backS = new THREE.Shape();
  backS.moveTo(-rIn, .56); backS.lineTo(rIn, .56); backS.lineTo(rIn, ySp); backS.absarc(0, ySp, rIn, 0, PI, false); backS.closePath();
  k.add(new THREE.ExtrudeGeometry(backS, { depth: .014, bevelEnabled: false, curveSegments: 36 }), M.linen, cx, 0, .002);
  // ONE airy curved-edge light-oak floating gallery shelf tucked inside the upper arch (y = 1.56) — keeps headroom wide open!
  const shY = 1.56, shW = rIn * 2 - .02;
  k.box(shW, .026, .2, M.tableWood, cx, shY, .11, { r: .007, swap: true });
  k.box(shW - .1, .005, .009, M.led, cx, shY - .005, .04).plane(shW - .06, .38, M.glowDown, cx, shY - .2, .022);
  // light coastal curated objects + small book clusters on the arch shelf (plenty of breathing space!)
  libRow(cx - shW / 2 + .06, cx - .2, shY + .026, .11, true);
  k.box(.22, .27, .012, M.tableWood, cx - .02, shY + .026, .06, { rx: -.08 }).plane(.19, .24, M.mural, cx - .02, shY + .161, .068, { rx: -.08 });
  vase(k, 'round', cx + .22, shY + .026, .11, .6, M.ceramic); sprig(k, cx + .22, shY + .125, .11, .2, 5, M.leafSoft, .5);
  books(k, cx + .4, shY + .026, .11, 3, true, .18);
  // twin petite satin-brass & warm-linen swing-arm reading sconces flanking the airy arch back
  for (const s of [-1, 1]) {
    const sx = cx + s * .42, sy = 1.24;
    k.cyl(.034, .034, .012, M.brass, sx, sy, .018, { rx: PI / 2, seg: 20 });
    k.tube([[sx, sy, .018], [sx, sy + .02, .1], [sx - s * .03, sy, .14]], .0055, M.brass, { seg: 10, rs: 6 });
    k.cyl(.042, .068, .105, M.linenShade, sx - s * .03, sy - .095, .145, { seg: 22 }).ball(.02, M.bulb, sx - s * .03, sy - .05, .145);
    k.plane(.44, .44, M.glowDisc, sx - s * .02, sy - .04, .024);
  }

  // === B. AIRY PAINTED CREAM FLANKING BOOKCASES WITH LIGHT-OAK SHELVES (Photo 1 + 2: light, breezy, budget-smart!) ===
  const bookcase = (x0, x1, vineLeft) => {
    const bw = x1 - x0, bx = (x0 + x1) / 2, bd = .28, bh = 2.66, baseH = .56;
    // painted warm-cream outer frame & crown cornice (blends effortlessly with the sunlit bedroom walls!)
    k.box(bw, bh, .014, M.wall, bx, 0, .007);
    for (const s of [-1, 1]) k.box(.026, bh, bd, M.cabinet, bx + s * (bw / 2 - .013), 0, bd / 2);
    k.box(bw + .028, .042, bd + .022, M.cabinet, bx, bh, bd / 2 + .004, { r: .006 });
    // airy painted cream shaker cabinet base with brass cup pull (matches reading bench!)
    k.box(bw - .03, baseH, bd - .015, M.cabinet, bx, .05, bd / 2 - .008);
    k.box(bw - .05, .05, bd - .05, M.gap, bx, 0, bd / 2 - .02);
    k.box(bw - .07, baseH - .12, .014, M.cabinet, bx, .11, bd - .006, { r: .004 });
    k.box(bw - .15, baseH - .21, .005, M.linen, bx, .155, bd);
    k.cyl(.026, .026, .012, M.brass, bx, .49, bd + .005, { rx: PI / 2, seg: 18 });
    // 5 breathable light-oak shelves (M.tableWood) with open coastal styling — books + ceramics + breathing room!
    const ys = [.56, .96, 1.36, 1.76, 2.16];
    ys.forEach((y, idx) => {
      k.box(bw - .03, .024, bd - .015, M.tableWood, bx, y, bd / 2, { swap: true });
      if (idx > 0) k.box(bw - .1, .005, .008, M.led, bx, y - .005, .05);
      const sy = y + .024;
      if (idx === 2) { // airy art + ceramic focal shelf
        k.box(.22, .24, .012, M.tableWood, bx - .07, sy, .11, { rx: -.08 }).plane(.19, .21, vineLeft ? M.mural : M.abstract, bx - .07, sy + .12, .118, { rx: -.08 });
        vase(k, 'round', bx + .12, sy, .13, .56, M.ceramic); sprig(k, bx + .12, sy + .1, .13, .16, 4, M.leafSoft, .48);
      } else if (idx === 1) { // horizontal stack + ceramic bowl + open breathing room
        books(k, bx - .08, sy, .13, 3, true, .17); vase(k, 'bowl', bx + .11, sy, .13, .55, M.bisque);
      } else if (idx === 4) { // top shelf: compact book cluster + trailing vine
        libRow(vineLeft ? bx - .02 : x0 + .04, vineLeft ? x1 - .04 : bx + .04, sy, .13);
      } else {
        libRow(x0 + .05, x1 - .05, sy, .13, idx === 3);
      }
    });
    // breezy green cascading vine softening the outer cream edge
    trailing(k, vineLeft ? x0 + .11 : x1 - .11, 2.26, bd - .04, .78, 10, M.ceramic, .76);
  };
  bookcase(-.92, -.37, true);  // Left airy cream bookcase (z = 0.80..1.35, clears desk & AC!)
  bookcase(.97, 1.46, false);  // Right airy cream bookcase (z = 2.69..3.18, clears AC!)
};
P.acCabinet = (k) => { // slatted walnut screen round an outdoor AC unit, topped with a planter; front (+z) faces the balcony
  const w = .9, d = .45, h = .66;
  k.box(w - .04, h - .04, d - .04, M.gap, 0, .02, 0).box(.5, .32, .3, M.porcelain, 0, .1, -.02, { r: .01 }).cyl(.12, .12, .01, M.black, .1, .2, .14, { rx: PI / 2, seg: 20 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(.04, h, .04, M.wood, sx * (w / 2 - .02), 0, sz * (d / 2 - .02));
  const n = Math.floor((w - .08) / .05); for (let i = 0; i < n; i++) k.box(.03, h - .06, .02, M.wood, -w / 2 + .06 + i * (w - .12) / (n - 1), .02, d / 2 - .01);
  const m = Math.floor((d - .08) / .05); for (let i = 0; i < m; i++) for (const sx of [-1, 1]) k.box(.02, h - .06, .03, M.wood, sx * (w / 2 - .01), .02, -d / 2 + .06 + i * (d - .12) / (m - 1));
  k.box(w, .03, d, M.wood, 0, h, 0, { swap: true }).box(.02, .05, d - .06, M.wood, -w / 2 + .1, h + .03, 0);
  vase(k, 'round', -.2, h + .03, 0, 1.15, M.clay); sprig(k, -.2, h + .25, 0, .75, 8, M.leaf, .7); vase(k, 'bowl', .24, h + .03, .02, .9, M.bisque);
};
/* ---------- master reading nook (from the owner's reference image): fluted walnut daybed under the window, arched niche library, floating desk ---------- */
const flutes = (k, x0, x1, y, h, z, mat, step = .045) => { for (let x = x0 + step / 2; x < x1 - .005; x += step) k.box(step * .55, h, .012, mat, x, y, z, { r: .004 }); };
P.nookDaybed = (k) => { // 2-tier oak reading platform: flush left landing step (1'9¼" × 2'9½", 11" high) + raised daybed (4'1½" × 2'9½") with 3×2 cubbies aligned to the step tread
  const L = 1.8, D = .85, b = -D / 2, f = D / 2, top = .56, t = .025, O = M.wood;
  const sw = .54, sh = .28, sx0 = -L / 2, ux0 = sx0 + sw, uw = L - sw, ux = ux0 + uw / 2, cd = .32;
  // 1. Flush solid oak left step (back flush with window wall, front flush with cubbies, zero overhanging lips)
  k.box(sw, sh, D, O, sx0 + sw / 2, 0, 0, { r: .004, swap: true });
  // 2. Right raised daybed carcass, clean step riser at ux0, and flush top oak deck
  k.box(uw, top - t, D - cd, O, ux, 0, b + (D - cd) / 2, { swap: true });
  k.box(t, top - t, cd, O, ux0 + t / 2, 0, f - cd / 2, { swap: true }); // riser panel stepping up from left step
  k.box(t, top - t, cd, O, L / 2 - t / 2, 0, f - cd / 2, { swap: true }); // right end panel against wall
  k.box(cw_back(uw), top - t, .02, O, ux, 0, f - cd + .01, { swap: true }); // crisp cubby back panel
  k.box(uw, t, D, O, ux, top - t, 0, { r: .004, swap: true }); // flush oak deck
  // 3. Open 3 × 2 oak cubbies whose middle shelf sits flush with the step tread (y = sh)
  const cw = uw - 2 * t, cx0 = ux0 + t, n = 3, bw = cw / n, zc = f - cd / 2;
  k.box(cw, t, cd, O, ux, 0, zc, { swap: true }); // bottom plinth shelf
  k.box(cw, t, cd, O, ux, sh - t, zc, { swap: true }); // middle shelf top flush with step top (y = 0.28)
  for (let i = 1; i < n; i++) k.box(t, top - t, cd, O, cx0 + i * bw, 0, zc); // inner vertical dividers
  const bk = [M.books, M.booksDark, M.linen, M.clay], rows = [t, sh];
  // Curated minimalist styling matching reference photo: neat vertical books + small pottery, calm negative space
  const addBooks = (x, y, count, hBase = .165) => {
    for (let j = 0; j < count; j++) { const w = .023 + (j % 3) * .006, h = hBase + ((j * 7) % 4) * .014; k.box(w, h, .19, bk[(j + count) % bk.length], x + w / 2, y, f - .15); x += w + .003; }
  };
  addBooks(cx0 + .025, rows[0], 6, .17); // bottom-left bay: neat vertical books
  addBooks(cx0 + bw - .13, rows[1], 3, .14); vase(k, 'bowl', cx0 + .08, rows[1], f - .14, .48, M.ceramic); // top-left
  k.cyl(.055, .068, .06, M.clay, cx0 + bw * 1.48, rows[0], f - .15, { seg: 20 }); // bottom-middle small bowl
  addBooks(cx0 + bw * 2 + bw * .45, rows[0], 4, .165); // bottom-right books
  // 4. Tailored oatmeal mattress, relaxed back/corner cushions, accent pillows & draped fringed throw
  k.box(uw - .02, .13, D - .03, M.seat, ux, top, .005, { r: .048 });
  const my = top + .13;
  // Back cushions leaning softly against window wall & corner pier (kept below sill & arch shelf 1)
  k.box(.54, .34, .13, M.seat, ux0 + .34, my - .02, b + .09, { r: .065, rx: -.2 });
  k.box(.54, .34, .13, M.seat, ux0 + .78, my - .02, b + .1, { r: .065, rx: -.2 });
  k.box(.14, .35, .44, M.seat, L / 2 - .28, my - .02, b + .36, { r: .065, rz: .18 });
  const pl = (x, z, w, h, mat, rz, ry = 0) => k.add(pillow(w, h, .14), mat, x, my + h / 2 - .02, z, { rx: -.28, rz, ry });
  pl(ux0 + .24, b + .28, .38, .36, M.accentPillow, .12, .25); // warm rust pillow left
  pl(ux0 + .46, b + .38, .3, .28, M.olive, -.05, .1); // small olive-sage square pillow front
  pl(ux0 + .64, b + .31, .34, .32, M.linen, .06, -.08); // warm oatmeal pillow middle
  pl(L / 2 - .38, b + .42, .34, .32, M.nookThrow, -.08, -.42); // soft camel pillow corner
  k.add(drapeOver(.38, .44, .13, .26, .012), M.nookThrow, ux + .2, my + .008, .2, { keepUV: true });
};
function cw_back(uw) { return uw; }
P.archNiche = (k) => { // built-in full-height limewash plaster arch on the study/desk wall above the daybed, 3 warm oak shelves & trailing greenery
  const w = .85, h = H, d = .24, r = .3, y0 = .72, y1 = 2.44, s = new THREE.Shape(), hole = new THREE.Path();
  s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  hole.moveTo(-r, y0); hole.lineTo(r, y0); hole.lineTo(r, y1 - r); hole.absarc(0, y1 - r, r, 0, PI, false); hole.closePath(); s.holes.push(hole);
  k.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 40 }), M.wall, 0, 0, 0);
  k.box(w, h, .015, M.wall, 0, 0, .008); // continuous seamless plaster back all the way behind daybed & shelves
  [1.22, 1.59, 1.96].forEach((y, i) => {
    k.box(2 * r, .03, d - .02, M.wood, 0, y, d / 2, { swap: true }).box(2 * r - .06, .005, .01, M.led, 0, y - .005, d - .03).plane(2 * r - .02, .32, M.glowDown, 0, y - .16, .02);
    if (i === 0) { books(k, -.2, y + .03, .1, 4); vase(k, 'round', .14, y + .03, .11, .72, M.clay); vase(k, 'bowl', .01, y + .03, .12, .45, M.ceramic); }
    if (i === 1) { vase(k, 'round', -.18, y + .03, .11, .52, M.ceramic); books(k, .02, y + .03, .1, 3, true, .15); }
    if (i === 2) { vase(k, 'tall', -.16, y + .03, .11, .82, M.ceramic); trailing(k, .14, y + .03, .12, .68, 10, M.clay, .85); }
  });
};
P.romanBlind = (k, v) => { // woven bamboo or cream block-print Roman blind, neatly raised at top of window
  const w = v.w || .9, drop = v.fabric ? .46 : .48, mat = v.fabric ? M.block : M.rattan;
  k.box(w + .04, .05, .05, v.fabric ? M.archPlaster : M.wood, 0, -.05, 0);
  for (let i = 0; i < 4; i++) k.box(w, .11, .028, mat, 0, -.05 - (i + 1) * .11, .01 + (i % 2) * .012, { r: .01 });
  if (!v.fabric) for (let y = -.06; y > -.05 - drop; y -= .012) k.box(w - .01, .002, .002, M.twig, 0, y, .032);
};
P.studyDesk = (k, v = {}) => { // rectangular 2-drawer floating oak desk flush against the daybed, lit shelf, brass lamp & wall sconce
  const w = v.w || 1.24, d = .5, b = -d / 2, y = 1.54, W = M.wood;
  // desk carcass + 2 clean push drawers facing room (+z local)
  k.box(w, .032, d, W, 0, .728, 0, { r: .004, swap: true }).box(w - .01, .105, d - .04, W, 0, .623, -.02, { swap: true });
  for (const s of [-1, 1]) {
    k.box(w / 2 - .014, .095, .016, W, s * w / 4, .626, d / 2 - .012, { swap: true });
    k.box(w / 2 - .02, .005, .008, M.gap, s * w / 4, .722, d / 2 - .008);
  }
  // smooth wall alcove + full-width under-lit oak shelf
  k.box(w, .038, .22, W, 0, y, b + .11, { swap: true }).box(w - .04, .006, .012, M.led, 0, y - .006, b + .18).plane(w, .68, M.glowDown, 0, y - .34, b + .004);
  // sleek brass task lamp on left end + angled brass wall sconce on right
  { const lx = -.44, lz = b + .13; k.cyl(.065, .07, .018, M.brass, lx, .76, lz, { seg: 24 }).tube([[lx, .778, lz], [lx + .01, 1.04, lz + .02], [lx + .1, 1.11, lz + .09]], .0065, M.brass, { seg: 16, rs: 8 });
    k.cyl(.03, .068, .105, M.brass, lx + .12, 1.045, lz + .11, { open: true, rx: .52, seg: 20 }).ball(.022, M.bulb, lx + .12, 1.055, lz + .12); }
  k.cyl(.03, .03, .015, M.brass, .44, 1.24, b + .008, { rx: PI / 2, seg: 16 }).cyl(.008, .008, .06, M.brass, .44, 1.24, b + .04, { rx: PI / 2, seg: 10 }).cyl(.026, .036, .11, M.brass, .44, 1.22, b + .075, { rx: .55, rz: .25, seg: 18 }).ball(.018, M.bulb, .42, 1.18, b + .09).plane(.45, .45, M.glowDisc, .42, 1.15, b + .004);
  // laptop, open notebook, mug & pen cup
  k.box(.33, .014, .23, M.steel, .09, .76, .01).box(.33, .22, .008, M.black, .09, .775, -.1, { rx: -.28 }).box(.3, .19, .002, M.screen, .09, .79, -.093, { rx: -.28 });
  k.box(.22, .012, .16, M.books, -.2, .76, .09, { ry: .06 }).cyl(.0028, .0028, .12, M.brass, -.18, .774, .09, { rz: PI / 2, ry: .45, seg: 6 });
  k.cyl(.042, .045, .01, M.ceramic, .34, .76, .11, { seg: 18 }).cyl(.035, .035, .085, M.ceramic, .34, .77, .11, { seg: 18 }).add(new THREE.TorusGeometry(.022, .006, 6, 14), M.ceramic, .38, .81, .11);
  k.cyl(.034, .034, .095, M.ceramic, .46, .76, b + .12); for (let i = 0; i < 4; i++) k.cyl(.003, .003, .12, M.black, .45 + (i % 2) * .014, .765, b + .11 + (i % 3) * .01, { seg: 5, rz: (i - 1.5) * .07 });
  // serene shelf styling: stacked books + stoneware on left, vertical books + pot on right
  k.box(.22, .025, .15, M.books, -.3, y + .038, b + .11).box(.19, .022, .14, M.linen, -.3, y + .063, b + .11); vase(k, 'round', -.11, y + .038, b + .11, .45, M.clay);
  books(k, .2, y + .038, b + .11, 6); vase(k, 'bowl', .46, y + .038, b + .11, .42, M.ceramic);
};
P.acSlat = (k) => { // warm oak slatted ceiling hood concealing the split AC cleanly flush above the desk
  const w = 1.24, h = .5, d = .33, M_ = M.wood;
  k.box(w, .022, d, M_, 0, h - .022, 0).box(.024, h, d, M_, -w / 2 + .012, 0, 0).box(.024, h, d, M_, w / 2 - .012, 0, 0);
  for (let i = 0; i < 7; i++) k.box(w - .04, .024, .034, M_, 0, .015 + i * .066, d / 2 - .017, { swap: true });
  for (let j = 0; j < 2; j++) k.box(w - .04, .018, .028, M_, 0, 0, d / 2 - .08 - j * .075, { swap: true }); // airy underside louver slats
};
P.sideDrape = (k, v) => { // soft beige linen panel gathered cleanly on the left side of the window, hemming gently on the oak step
  if (v.mode === 'none') return;
  const w = v.w || .92, gw = .25, top = H - .02, bot = v.bot ?? .285, nx = 90, ny = 30, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
  k.box(w + .08, .016, .025, M.porcelain, 0, top, 0);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, t = p.getY(i) + .5, y = bot + t * (top - bot), ease = 1 - .15 * t;
    p.setXYZ(i, -w / 2 + u * (gw * (.88 + .12 * (1 - t))), y, .018 + Math.sin(u * PI * 8) * .02 * ease + Math.sin(u * PI * 2.5) * .008);
    uv.setXY(i, u * gw * 1.5, y);
  }
  g.computeVertexNormals(); k.add(g, M.sheerLinen, 0, 0, 0, { keepUV: true });
};
P.swivelChair = (k) => { // upholstered tub swivel chair on a splayed oak base
  k.add(new THREE.CylinderGeometry(.27, .26, .1, 40), M.nookChair, 0, .48, .02);
  k.add(new THREE.LatheGeometry([[.235, 0], [.27, .01], [.295, .12], [.3, .3], [.285, .37], [.255, .38], [.24, .34], [.235, 0]].map((q) => new THREE.Vector2(...q)), 40, PI - 1.95, 3.9), M.nookChair, 0, .45, .02);
  k.cyl(.05, .06, .07, M.wood, 0, .36, .02, { seg: 20 });
  const a = .62, len = .43, my = .2, off = .16;
  k.cyl(.02, .016, len, M.wood, off, my - len / 2, .02, { rz: a, seg: 12 }).cyl(.02, .016, len, M.wood, -off, my - len / 2, .02, { rz: -a, seg: 12 });
  k.cyl(.02, .016, len, M.wood, 0, my - len / 2, .02 + off, { rx: -a, seg: 12 }).cyl(.02, .016, len, M.wood, 0, my - len / 2, .02 - off, { rx: a, seg: 12 });
};
P.splitAC = (k) => { // wall-mounted split-system indoor unit, set high so air sweeps across the room
  k.box(.9, .29, .2, M.porcelain, 0, 0, .1, { r: .035 }).box(.82, .02, .06, M.black, 0, .028, .19).box(.78, .035, .04, M.porcelain, 0, .01, .2, { r: .012 }).box(.025, .008, .004, M.led, .34, .2, .2005).box(.88, .004, .004, M.gap, 0, .225, .192);
};
P.swept = (k, v) => {
  if (v.mode === 'none') return; const w = v.w, top = H - .12, bot = .5, tie = 1.25, nx = 110, ny = 44, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
  k.cyl(.011, .011, w + .16, M.black, 0, top + .02 - (w + .16) / 2, .03, { rz: PI / 2, seg: 10 });
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, y = bot + (p.getY(i) + .5) * (top - bot), t = Math.max(0, (y - tie) / (top - tie)), open = y > tie ? .1 + (w - .1) * Math.pow(t, .62) : .1 + .1 * Math.min(1, (tie - y) / .3), dense = 1 - open / w;
    p.setXYZ(i, -w / 2 + u * open, y - u * .05 * dense * t, .03 + Math.sin(u * 2 * PI * 11) * (.016 + .02 * dense) + dense * .03 * Math.sin(u * PI)); uv.setXY(i, u * w * 1.6, y);
  }
  g.computeVertexNormals(); k.add(g, M.sheerLinen, 0, 0, 0, { keepUV: true }).add(new THREE.TorusGeometry(.065, .008, 8, 26), M.rattan, -w / 2 + .055, tie, .045, { rx: PI / 2 - .25 });
};
P.rattanLamp = (k) => {
  k.cyl(.045, .045, .015, M.black, 0, H - .015, 0).cyl(.004, .004, .42, M.black, 0, H - .43, 0, { seg: 6 }).lathe([[.05, .25], [.14, .22], [.2, .1], [.21, 0]], M.caneLamp, 0, 2.12, 0, { seg: 40 }).add(new THREE.TorusGeometry(.21, .008, 8, 44), M.rattan, 0, 2.12, 0, { rx: PI / 2 }).add(new THREE.TorusGeometry(.2, .006, 8, 44), M.rattan, 0, 2.22, 0, { rx: PI / 2 }).ball(.045, M.bulb, 0, 2.22, 0);
};

/* balconies */
const eggR = (t) => .43 * Math.pow(Math.sin(PI * Math.pow(t, .86)), .72); // t: 0 bottom .. 1 top
P.swing = () => {}; // built as a swaying part in rebuild()
P.jhula = () => {};
P.balconyBench = (k, v) => { // L-shaped built-in teak bench: long leg against the wall behind (-z), short return on the side s (+-x), warm LED under the seat
  const a = v.a || 1.5, b = v.b || .6, s = v.side || 1, d = .55, sh = .36, xr = s * (a / 2 - d / 2), zr = d / 2 + b / 2;
  const base = (w, dd, x, z) => { k.box(w - .06, .07, dd - .06, M.gap, x, 0, z).box(w, sh - .07, dd, M.wood, x, .07, z, { r: .008 }); };
  base(a, d, 0, 0); base(d, b, xr, zr);
  for (let i = 0; i < 3; i++) k.box(a - .02, .004, .004, M.gap, 0, .14 + i * .07, d / 2 + .001);
  k.box(a - .06, .008, .012, M.led, 0, .075, d / 2 - .025).plane(a, .16, M.glowDown, 0, .02, d / 2 + .004);
  k.box(a - .02, .1, d - .03, M.seat, 0, sh, .01, { r: .04 }).box(d - .03, .1, b, M.seat, xr - s * .01, sh, zr, { r: .04 });
  for (let i = 0, n = Math.round(a / .55); i < n; i++) k.box(a / n - .03, .42, .16, M.seat, -a / 2 + (i + .5) * a / n, sh + .09, -d / 2 + .09, { r: .07, rx: -.1 });
  k.box(.16, .42, b - .04, M.seat, s * (a / 2 - .09), sh + .09, zr, { r: .07 });
  const pl = (x, z, w, h, mat, ry, rz = 0) => k.add(pillow(w, h, .15), mat, x, sh + .1 + h / 2, z, { rx: -.28, ry, rz });
  pl(-a / 2 + .3, -d / 2 + .25, .44, .44, M.cushion2, .2, .06); pl(-a / 2 + .62, -d / 2 + .27, .4, .3, M.nookSage, -.05); pl(.1, -d / 2 + .26, .42, .42, M.fur, .05, -.05);
  pl(s * (a / 2 - .24), -d / 2 + .3, .42, .42, M.nookPeach, -s * .75); pl(s * (a / 2 - .25), zr + .05, .4, .3, M.accentPillow, -s * PI / 2, .08);
  k.add(drapeOver(.4, .5, .18, .3, .014), M.throw, s * (a / 2 - .45), sh + .1, .05, { keepUV: true });
};
P.trellis = (k) => { // square-lattice cedar trellis with small terracotta pots
  const w = .82, h = 1.0, t = .022; for (const s of [-1, 1]) k.box(t * 1.6, h, .03, M.wood, s * (w / 2 - t * .8), 0, .015); for (const y of [0, h - t * 1.6]) k.box(w, t * 1.6, .03, M.wood, 0, y, .015);
  for (let x = -w / 2 + .2; x < w / 2 - .05; x += .2) k.box(t * .7, h, .012, M.wood, x, 0, .035); for (let y = .2; y < h - .05; y += .2) k.box(w, t * .7, .012, M.wood, 0, y, .042);
  for (const [x, y, n] of [[-.2, .62, 9], [.2, .62, 7], [0, .22, 8], [-.2, .02, 0], [.2, .82, 6]]) { if (!n) continue; k.box(.13, .012, .1, M.wood, x, y - .005, .08); k.lathe([[0, 0], [.045, 0], [.06, .1], [.064, .11], [0, .11]], M.terracotta, x, y + .007, .09); sprig(k, x, y + .1, .09, .2, n, M.leaf, .5); }
};
P.railPlanter = (k, v) => { // trough hung on the inside of the railing: herbs, geraniums and trailing ivy
  const w = v.w || 1.8, y = .9; k.box(w, .16, .18, M.wood, 0, y, 0, { r: .015 }).box(w - .03, .01, .15, M.soil || M.gap, 0, y + .15, 0);
  for (let x = -w / 2 + .12; x < w / 2 - .08; x += .19) {
    for (let j = 0; j < 3; j++) sprig(k, x + rr(-.05, .05), y + .15, rr(-.05, .04), rr(.12, .24), 9, j ? M.leaf : M.leafSoft, .6);
    if (rnd() < .55) for (let i = 0; i < 6; i++) { const fx = x + rr(-.06, .06), fy = y + .24 + rr(0, .1), fz = rr(-.05, .05); for (let j = 0; j < 5; j++) k.add(leafGeo(.022, .018, .6, 2), M.petal, fx, fy, fz, { ry: j * 1.257, rx: .9 }); }
    if (rnd() < .5) k.tube([[x, y + .15, .07], [x + rr(-.05, .05), y - .05, .11], [x + rr(-.06, .06), y - rr(.25, .45), .1]], .003, M.leaf, { rs: 3 });
  }
};
P.pouf = (k) => { // woven rattan drum side table with a candle
  k.lathe([[0, 0], [.17, 0], [.2, .08], [.19, .3], [.2, .38], [0, .38]], M.rattan, 0, 0, 0, { seg: 28 }); k.cyl(.205, .205, .02, M.wood, 0, .38, 0, { seg: 28 });
  k.cyl(.04, .04, .09, M.ceramic, .06, .4, 0, { seg: 14 }).ball(.008, M.flame, .06, .5, 0, { s: [.8, 1.8, .8] }); books(k, -.08, .4, 0, 1, true, .16);
};
P.flatRug = (k, v) => { k.box(v.w || 1.6, .01, v.d || .55, M.rugFlat, 0, .001, 0, { r: .004 }); for (const s of [-1, 1]) k.box(.012, .012, (v.d || .55) - .02, M.jute, s * ((v.w || 1.6) / 2 + .004), .001, 0); };
function jhulaParts() { // traditional teak jhula on four brass chains; pivots at the ceiling so it sways front to back
  const k = new Kit(), top = -H, w = 1.0, d = .55, y = .45 + top, cx = w / 2 - .06, cz = d / 2 - .06;
  k.box(w, .06, d, M.wood, 0, y - .06, 0, { r: .012, swap: true }); for (let i = 1; i < 5; i++) k.box(.004, .061, d - .02, M.gap, -w / 2 + i * w / 5, y - .06, 0);
  for (const s of [-1, 1]) k.box(.03, .07, d + .01, M.brass, s * (w / 2 - .005), y - .065, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.cyl(.035, .035, .012, M.brass, sx * cx, -.012, sz * cz, { seg: 16 }).ball(.022, M.brass, sx * cx, y + .01, sz * cz, { seg: 10 });
    for (let i = 0, n = Math.floor((H - .48) / .045); i < n; i++) { const yy = -.035 - i * .045; k.add(new THREE.TorusGeometry(.016, .0045, 6, 12).scale(.72, 1.25, 1), M.brass, sx * cx, yy, sz * cz, { ry: i % 2 ? PI / 2 : 0 }); if (i % 11 === 5) k.ball(.02, M.brass, sx * cx, yy, sz * cz, { seg: 10 }); }
  }
  k.box(w - .16, .05, d - .08, M.seat, 0, y, 0, { r: .022 }); // thin mattress
  for (const s of [-1, 1]) k.cyl(.075, .075, d - .12, s < 0 ? M.accentPillow : M.olive, s * (w / 2 - .14), y + .12, 0, { rx: PI / 2, seg: 20 });
  k.add(drapeOver(.34, .3, .12, .26, .012), M.throw, .1, y + .05, .12, { keepUV: true }); return k.done();
}
function swingParts() {
  const k = new Kit(), top = -H, y0 = .36 + top, hh = 1.2, pt = (a, t, s = 1) => [Math.sin(a) * eggR(t) * s, y0 + hh * t, Math.cos(a) * eggR(t) * .9 * s], mouth = .86;
  k.cyl(.06, .06, .02, M.black, 0, -.02, 0); for (let i = 0; i < 27; i++) k.add(new THREE.TorusGeometry(.016, .0045, 6, 14).scale(.72, 1.25, 1), M.black, 0, -.05 - i * .0445, 0, { ry: i % 2 ? PI / 2 : 0 });
  k.ball(.03, M.rattan, 0, y0 + hh + .01, 0);
  for (let i = 0; i <= 15; i++) { const a = mouth + (i / 15) * (2 * PI - 2 * mouth), q = []; for (let j = 0; j <= 12; j++) q.push(pt(a, .02 + .97 * j / 12)); k.tube(q, i === 0 || i === 15 ? .019 : .0075, M.rattan, { seg: 34, rs: 7 }); }
  for (const t of [.1, .2, .3, .41, .52, .63, .74, .85, .93]) { const q = [], lo = t < .14 ? 0 : mouth; for (let j = 0; j <= 22; j++) q.push(pt(lo + (j / 22) * (2 * PI - 2 * lo), t, 1.012)); k.tube(q, .008, M.rattan, { seg: 60, rs: 6 }); }
  k.ball(.33, M.seat, 0, y0 + .27, .02, { s: [1.08, .3, .98] }).add(pillow(.6, .56, .2), M.seat, 0, y0 + .56, -.2, { rx: -.2 }); for (const s of [-1, 1]) k.add(pillow(.34, .3, .14), M.seat, s * .27, y0 + .42, .02, { ry: -s * 1.15, rx: -.1 });
  k.add(pillow(.36, .34, .15), M.accentPillow, -.11, y0 + .5, -.05, { rx: -.35, rz: .12 }).add(pillow(.32, .3, .14), M.olive, .14, y0 + .47, -.02, { rx: -.3, ry: -.25, rz: -.08 });
  k.add(drapeOver(.32, .3, .1, .2, .01), M.fur, -.14, y0 + .37, .14, { keepUV: true }); return k.done();
}
P.furRug = (k) => { const g = new THREE.CylinderGeometry(.56, .58, .026, 64, 1); k.add(g, M.fur, 0, .014, 0); k.add(new THREE.TorusGeometry(.57, .018, 10, 64), M.rope, 0, .018, 0, { rx: PI / 2 }); for (let i = 0; i < 95; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .54; k.ball(rr(.03, .048), M.fur, Math.cos(a) * r, .025, Math.sin(a) * r, { s: [1, .42, 1], seg: 7 }); } };
P.ropeRug = (k) => k.add(new THREE.CylinderGeometry(.54, .54, .014, 64), M.rope, 0, .008, 0, { keepUV: true });
P.lanterns = (k, v = {}) => {
  if (v.seaTea) { // cozy coastal sunset tea table + glowing brass-trimmed floor lanterns + blooming corner planter beside the swing
    // sculpted fluted-teak & travertine round bistro side table (within arm's reach of the egg swing!)
    const ty = .5;
    k.cyl(.22, .22, .028, M.travertine, 0, ty - .028, 0, { seg: 36 }).cyl(.11, .13, ty - .05, M.wood, 0, .022, 0, { seg: 24 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.cyl(.012, .012, ty - .06, M.wood, Math.cos(a) * .118, .026, Math.sin(a) * .118, { seg: 8 }); }
    k.cyl(.15, .16, .022, M.brass, 0, 0, 0, { seg: 28 });
    // sunset chai vignette on the table: stoneware teapot, two warm cups, glowing hurricane candle
    k.lathe([[0, 0], [.032, 0], [.054, .038], [.048, .085], [.024, .105], [0, .105]], M.ceramic, -.06, ty, -.02, { seg: 20 });
    k.cyl(.024, .02, .052, M.clay, .06, ty, .04, { seg: 16 }).cyl(.024, .02, .052, M.bisque, .02, ty, -.09, { seg: 16 });
    k.cyl(.032, .032, .065, M.amberGlass, .09, ty, -.04, { seg: 16 }).ball(.009, M.flame, .09, ty + .05, -.04, { s: [.7, 1.8, .7], seg: 8 });
    // pair of warm glowing floor lanterns tucked beside the table
    lantern(k, -.28, -.16, 1.15); lantern(k, -.08, -.26, .82);
    // low blooming terracotta coastal planter near the sea rail (softens the view without blocking the horizon!)
    k.lathe([[0, 0], [.12, 0], [.16, .14], [.17, .26], [.155, .26], [.14, .23], [0, .23]], M.terracotta, -.46, 0, -.2, { seg: 24 });
    sprig(k, -.46, .23, -.2, .42, 12, M.leaf, .55);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, r = rr(.05, .18), y = .38 + rr(0, .24); for (let j = 0; j < 5; j++) k.add(leafGeo(.028, .02, .6, 2), M.petal, -.46 + Math.cos(a) * r, y, -.2 + Math.sin(a) * r, { ry: j * 1.257, rx: .9 }); k.ball(.006, M.lemon, -.46 + Math.cos(a) * r, y + .008, -.2 + Math.sin(a) * r, { seg: 6 }); }
    return;
  }
  lantern(k, 0, 0, 1.15); lantern(k, .2, .05, .8);
};
P.floorPillows = (k, v = {}) => {
  if (v.seaWall) { // warm arched teak-slat & lit shelf feature wall framing the sea-balcony swing (slim 0.22 m depth so swing sways freely!)
    const w = 1.16, d = .22;
    // warm vertical teak slats framing a gentle arched linen plaster niche
    k.box(w, H - .14, .016, M.linen, 0, .06, .008);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + .03 + i * (w - .06) / (n - 1);
      if (Math.abs(x) > .34) k.box(.024, H - .18, .026, M.wood, x, .08, .022);
    }
    // curved arched teak frame & soft recessed warm LED ribbon inside the arch
    const aw = .35, ay0 = .55, ay1 = 2.28;
    const pts = [];
    for (let i = 0; i <= 20; i++) { const ang = PI * (1 - i / 20); pts.push([Math.cos(ang) * aw, ay1 - aw + Math.sin(ang) * aw, .028]); }
    k.tube(pts, .016, M.wood, { seg: 28, rs: 8 }).tube(pts.map(([x, y, z]) => [x, y - .018, z - .004]), .005, M.led, { seg: 24, rs: 6 });
    for (const s of [-1, 1]) k.box(.028, ay1 - aw - ay0, .028, M.wood, s * aw, ay0, .024);
    k.plane(aw * 2, .55, M.glowDown, 0, ay1 - .32, .026);
    // low built-in curved teak bench/footrest planter plinth at floor level (y = 0 to 0.34, warm toe-kick glow!)
    k.box(w - .06, .06, .16, M.gap, 0, 0, .09).box(w - .14, .006, .01, M.led, 0, .055, .17);
    k.box(w, .28, d, M.wood, 0, .06, d / 2, { r: .014, swap: true });
    k.box(.64, .065, d - .02, M.seat, 0, .34, d / 2, { r: .028 }); // soft footrest pad in the middle
    k.add(pillow(.36, .32, .14), M.accentPillow, -.16, .5, .13, { rx: -.25, ry: .2 }).add(pillow(.32, .3, .13), M.cushion2, .14, .49, .13, { rx: -.28, ry: -.2 });
    // twin potted coastal greenery flanking the plinth
    for (const s of [-1, 1]) { vase(k, 'round', s * .44, .34, .12, .72, s < 0 ? M.terracotta : M.bisque); sprig(k, s * .44, .46, .12, .36, 7, M.leaf, .55); }
    // two curved bullnose teak floating shelves inside the arch with warm under-shelf LED washes & coastal styling
    for (const y of [1.28, 1.74]) {
      const shS = new THREE.Shape(), sw = w - .12, sd = .18;
      shS.moveTo(-sw / 2, 0); shS.lineTo(sw / 2, 0); shS.quadraticCurveTo(sw / 2, sd, sw / 2 - .12, sd);
      shS.lineTo(-sw / 2 + .12, sd); shS.quadraticCurveTo(-sw / 2, sd, -sw / 2, 0); shS.closePath();
      k.add(new THREE.ExtrudeGeometry(shS, { depth: .028, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2, curveSegments: 16 }).rotateX(PI / 2), M.wood, 0, y + .028, .015);
      k.box(sw - .2, .006, .01, M.led, 0, y - .005, .045).plane(sw - .1, .38, M.glowDown, 0, y - .2, .024);
    }
    // shelf 1 (y = 1.31): green glazed vessel + candle + stacked coastal books
    vase(k, 'round', -.26, 1.308, .11, .75, M.glazeGreen); sprig(k, -.26, 1.43, .11, .22, 6, M.leafSoft, .55);
    k.cyl(.032, .032, .07, M.ceramic, .02, 1.308, .11, { seg: 16 }).ball(.009, M.flame, .02, 1.392, .11, { s: [.7, 1.8, .7], seg: 8 });
    books(k, .22, 1.308, .11, 5, false, .16);
    // shelf 2 (y = 1.77): trailing vine + bisque ceramic bowl + leaned coastal art print
    trailing(k, -.32, 1.86, .13, .72, 10, M.terracotta, .82);
    vase(k, 'bowl', .02, 1.768, .11, .6, M.bisque);
    k.box(.22, .28, .012, M.wood, .28, 1.768, .06, { rx: -.08 }).plane(.19, .25, M.mural, .28, 1.908, .068, { rx: -.08 });
    // warm woven rattan coastal pendant hanging cleanly over the sunset tea table (clear of the egg swing chain!)
    k.cyl(.035, .035, .012, M.black, -.16, H - .012, 1.52).cyl(.004, .004, .62, M.black, -.16, H - .63, 1.52, { seg: 6 });
    k.lathe([[.04, .22], [.12, .19], [.17, .09], [.18, 0]], M.caneLamp, -.16, 2.0, 1.52, { seg: 32 }).ball(.038, M.bulb, -.16, 2.09, 1.52);
    return;
  }
  k.add(pillow(.5, .48, .2), M.cushion2, -.22, .25, -.02, { rx: -.35, ry: .2 }).add(pillow(.46, .44, .19), M.accentPillow, .2, .23, .03, { rx: -.4, ry: -.25 });
};
P.fairy = (k, v) => { // festoon: a swag across the top and two drops
  const w = v.w, dz = .03, q = []; for (let i = 0; i <= 16; i++) { const u = i / 16; q.push([-w / 2 + w * u, -.16 * Math.sin(u * 2 * PI) ** 2, dz]); } k.tube(q, .003, M.black, { seg: 60, rs: 4 });
  const bulb = (x, y) => k.cyl(.007, .007, .02, M.black, x, y - .02, dz, { seg: 8 }).ball(.017, M.bulb, x, y - .034, dz, { s: [1, 1.25, 1], seg: 10 });
  for (const p of q.slice(1, -1)) bulb(p[0], p[1]); for (const s of [-1, 1]) if (v.drop) { k.tube([[s * w / 2, 0, dz], [s * (w / 2 - .015), -v.drop / 2, dz], [s * w / 2, -v.drop, dz]], .003, M.black, { rs: 4 }); for (let i = 1; i < v.drop / .14; i++) bulb(s * (w / 2 - .01), -i * .14); }
};
P.hanging = (k, v) => { k.cyl(.02, .02, .01, M.brass, 0, H - .01, 0); const y = v.y || 2.15; for (let i = 0; i < 3; i++) { const a = i * 2.094; k.tube([[0, H - .01, 0], [Math.cos(a) * .05, (H + y) / 2, Math.sin(a) * .05], [Math.cos(a) * .085, y - .01, Math.sin(a) * .085]], .0028, M.rope2, { rs: 4 }); } trailing(k, 0, y, 0, v.len || .9, 14, M[v.pot || 'bisque'], 1.15); };
P.globes = (k) => { for (const [x, z, y] of [[-.22, 0, 2.02], [.05, .12, 1.78], [.26, -.06, 2.14]]) k.cyl(.0035, .0035, H - y - .09, M.black, x, y + .09, z, { seg: 6 }).cyl(.016, .02, .05, M.brass, x, y + .06, z, { seg: 14 }).ball(.085, M.amberGlass, x, y, z).ball(.026, M.bulb, x, y, z); };
P.basket = (k) => { k.lathe([[0, 0], [.14, 0], [.175, .1], [.185, .22], [.17, .22], [.16, .11], [0, .1]], M.jute, 0, 0, 0); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .12 * Math.sqrt(i / 16); k.ball(.034, i % 5 ? M.lime : M.lemon, Math.cos(a) * r, .215 + .035 * (1 - r / .12), Math.sin(a) * r, { seg: 12 }); } };
P.flowers = (k) => { k.lathe([[0, 0], [.12, 0], [.15, .16], [.16, .3], [.145, .3], [.13, .27], [0, .27]], M.ceramic, 0, 0, 0); sprig(k, 0, .27, 0, .42, 12, M.leaf, .55); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = rr(.05, .2), y = .42 + rr(0, .26); for (let j = 0; j < 5; j++) k.add(leafGeo(.03, .022, .6, 2), M.petal, Math.cos(a) * r, y, Math.sin(a) * r, { ry: j * 1.257, rx: .9 }); k.ball(.006, M.lemon, Math.cos(a) * r, y + .008, Math.sin(a) * r, { seg: 6 }); } };
P.cityNook = (k) => { // bench across the balcony end, slatted back, lit shelves
  const w = 1.16, d = .6; k.box(w, .1, d - .08, M.wood, 0, .28, -.03, { swap: true }).box(w, .28, .34, M.wall, 0, 0, -.12).box(w - .06, .008, .014, M.led, 0, .272, .08).plane(w, .3, M.glowDown, 0, .13, .055); k.box(w - .02, .13, d - .04, M.seat, 0, .38, 0, { r: .05 });
  const n = 13; for (let i = 0; i < n; i++) k.box(.026, H - .52, .024, M.wood, -w / 2 + .02 + i * .04, .5, -d / 2 + .016); k.box(n * .04, H - .52, .004, M.gap, -w / 2 + n * .02, .5, -d / 2 + .003);
  for (const y of [1.42, 1.92]) k.box(w, .034, .2, M.wood, 0, y, -d / 2 + .11, { swap: true }).box(w - .06, .007, .012, M.led, 0, y - .008, -d / 2 + .06).plane(w, .42, M.glowDown, 0, y - .22, -d / 2 + .031);
  const pl = (x, s, m, ry, rz = 0) => k.add(pillow(s, s * .94, .17), m, x, .5 + s * .45, -.13, { rx: -.28, ry, rz }); pl(-.4, .44, M.throw, .2); pl(-.13, .44, M.cushion2, .05, -.06); pl(.16, .4, M.olive, -.08, .05); pl(.42, .42, M.accentPillow, -.25);
  k.add(drapeOver(.24, .48, .12, .26, .012), M.cushion2, .12, .517, .06, { keepUV: true });
  trailing(k, -.38, 2.09, -.17, .85, 11, M.ceramic, 1.05); vase(k, 'round', 0, 1.954, -.18, .8, M.clay); k.box(.26, .34, .014, M.black, .34, 1.954, -.22, { rx: -.08 }).plane(.23, .31, M.abstract, .34, 2.124, -.206, { rx: -.08 });
  vase(k, 'round', -.22, 1.454, -.18, .85, M.glazeGreen); sprig(k, -.22, 1.58, -.18, .16, 8, M.leaf, .8); k.cyl(.03, .03, .06, M.ceramic, .04, 1.454, -.17).ball(.008, M.flame, .04, 1.528, -.17, { s: [.8, 1.8, .8] }); books(k, .2, 1.454, -.19, 7);
};

/* pieces that can be added in the app */
P.partition = (k, v) => k.box(v.len, v.hgt, .12, M.wall, 0, 0, 0);
P.archwall = (k, v) => { // wall with an open doorway
  const L = v.len, o = .95, s = new THREE.Shape([[-L / 2, 0], [-o / 2, 0], [-o / 2, 1.75]].map((p) => new THREE.Vector2(...p)));
  if (v.arch !== false) s.absellipse(0, 1.75, o / 2, o / 2, PI, 0, true); else { s.lineTo(-o / 2, 2.2); s.lineTo(o / 2, 2.2); }
  s.lineTo(o / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, H); s.lineTo(-L / 2, H); s.closePath();
  k.add(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false, curveSegments: 32 }), M.wall, 0, 0, -.06);
};
P.screen = (k, v) => { const n = Math.round(v.len / .09); for (let i = 0; i < n; i++) k.box(.035, v.hgt - .06, .07, M.wood, -v.len / 2 + (i + .5) * v.len / n, .03, 0); for (const y of [0, v.hgt - .03]) k.box(v.len, .03, .08, M.wood, 0, y, 0, { swap: true }); };
P.glasswall = (k, v) => { const n = Math.max(1, Math.round(v.len / .7)); for (let i = 0; i <= n; i++) k.box(.03, v.hgt, .04, M.black, -v.len / 2 + .015 + i * (v.len - .03) / n, 0, 0); for (const y of [0, v.hgt * .38, v.hgt - .03]) k.box(v.len, .03, .04, M.black, 0, y, 0); k.box(v.len - .04, v.hgt - .04, .01, M.flute, 0, .02, 0); };
P.painting = (k, v) => {
  const m = artMaterial(v), w = v.sz, h = v.shape === 'round' || v.shape === 'square' ? w : v.shape === 'wide' ? w * .62 : w * 1.35;
  if (v.shape === 'round') k.add(new THREE.CylinderGeometry(w / 2, w / 2, .03, 64), M[v.frame || 'black'], 0, 0, .016, { rx: PI / 2 }).add(new THREE.CircleGeometry(w / 2 - .02, 64), m, 0, 0, .033, { keepUV: true });
  else k.box(w, h, .03, M[v.frame || 'black'], 0, -h / 2, .016).plane(w - .035, h - .035, m, 0, 0, .033);
};
P.floorLamp = (k) => { k.cyl(.15, .15, .02, M.black, 0, 0, 0).tube([[0, .01, 0], [0, 1.1, 0], [.04, 1.55, 0], [.2, 1.72, 0], [.34, 1.62, 0]], .009, M.black, { seg: 40, rs: 8 }).lathe([[.02, .14], [.14, .02], [.15, 0], [.14, 0]], M.black, .34, 1.48, 0).ball(.05, M.bulb, .34, 1.5, 0); };
P.pouf = (k) => { k.cyl(.27, .25, .3, M.accent, 0, .05, 0, { seg: 44 }).ball(.27, M.accent, 0, .35, 0, { s: [1, .28, 1] }).cyl(.23, .23, .05, M.gap, 0, 0, 0); };
P.bench = (k) => { k.box(1.25, .1, .4, M.chair, 0, .38, 0, { r: .045 }).box(1.2, .04, .36, M.wood, 0, .34, 0, { swap: true }); for (const s of [-1, 1]) k.box(.05, .34, .34, M.wood, s * .5, 0, 0); };
P.sofa2 = (k) => {
  k.box(1.7, .06, .72, M.gap, 0, 0, 0).box(1.75, .22, .84, M.sofa, 0, .07, 0, { r: .05 }); for (const s of [-1, 1]) { k.box(.18, .5, .86, M.sofa, s * .8, .07, 0, { r: .06 }).box(.7, .17, .64, M.sofa, s * .355, .28, .08, { r: .06 }).box(.7, .42, .2, M.sofa, s * .355, .4, -.27, { r: .08, rx: -.14 }); }
  k.box(1.5, .62, .16, M.sofa, 0, .12, -.35, { r: .06 }).add(pillow(.42, .42, .15), M.cushion, -.5, .62, -.08, { rx: -.35, rz: .08 });
};
P.sideboard = (k) => { k.box(1.6, .5, .42, M.wood, 0, .18, 0, { swap: true }); fronts(k, -.79, .2, [.395, .395, .395, .395], [.46], .215, M.cabinet); for (const s of [-1, 1]) for (const z of [-.15, .15]) k.cyl(.016, .012, .18, M.black, s * .68, 0, z, { seg: 12 }); vase(k, 'tall', -.5, .68, 0, 1.1); sprig(k, -.5, .97, 0, .4, 6); books(k, .35, .68, 0, 3, true, .26); };
P.lanternTable = (k) => { k.cyl(.07, .09, .16, M.ceramic, 0, 0, 0).lathe([[.07, .2], [.14, 0], [.135, 0], [.065, .2]], M.cushion2, 0, .16, 0).ball(.03, M.bulb, 0, .24, 0); };

export const ART_NAMES = { ...Object.fromEntries(Object.entries(ARTS).map(([k, a]) => [k, a.name])), abstract: 'Abstract blocks' };
const A = (name, type, w, d, o = {}) => ({ name, type, w, d, ...o });
export const CATALOG = {
  'Walls & screens': {
    wall: A('Solid wall', 'partition', 1.5, .12, { slots: ['wall'], sized: 1, wallish: 1, v: { len: 1.5, hgt: H } }),
    half: A('Half-height wall', 'partition', 1.5, .12, { slots: ['wall'], sized: 1, wallish: 1, v: { len: 1.5, hgt: 1.1 } }),
    arch: A('Wall with archway', 'archwall', 2, .12, { slots: ['wall'], sized: 1, wallish: 1, gapw: .95, minLen: 1.2, v: { len: 2 } }),
    slats: A('Timber slat screen', 'screen', 1.2, .08, { slots: ['wood'], sized: 1, v: { len: 1.2, hgt: H } }),
    fluted: A('Fluted glass screen', 'glasswall', 1.4, .05, { sized: 1, v: { len: 1.4, hgt: 2.4 } }),
  },
  'On the wall': {
    painting: A('Painting', 'painting', .7, .04, { mount: 1, nocol: 1, y: 1.6, v: { art: 'sage', shape: 'tall', sz: .7, frame: 'black' } }),
    roundArt: A('Round artwork', 'painting', .8, .04, { mount: 1, nocol: 1, y: 1.6, v: { art: 'terracotta', shape: 'round', sz: .8, frame: 'wood' } }),
    lamp: A('Wall lamp', 'wallLamp', .12, .16, { mount: 1, nocol: 1, y: 1.6 }), ring: A('Halo light', 'halo', .8, .05, { mount: 1, nocol: 1, y: 1.7 }), dishes: A('Ceramic dishes', 'dishes', 2, .05, { mount: 1, nocol: 1, y: 1.6, slots: ['glazeGreen', 'bisque', 'glazeOchre'] }), fairy: A('Festoon lights', 'fairy', 1.6, .04, { mount: 1, nocol: 1, y: 2.4, v: { w: 1.6, drop: 0 } }), bar: A('Linear wall light', 'sconce', 1.9, .06, { mount: 1, nocol: 1, y: 1.9 }),
  },
  Seating: {
    sofa2: A('Two-seat sofa', 'sofa2', 1.78, .88, { slots: ['sofa', 'cushion'] }), sofa3: A('Channel sofa', 'sofa', 3.3, .98, { slots: ['sofa', 'cushion', 'cushion2', 'throw'] }),
    arm: A('Curved armchair', 'armchair', .76, .76, { round: 1, slots: ['accent', 'cushion2'] }), chair: A('Dining chair', 'chair', .52, .52, { round: 1, slots: ['chair', 'tableWood'] }),
    lounge: A('Timber lounge chair', 'lounge', .72, .72, { slots: ['cushion2', 'wood'] }), pouf: A('Pouf', 'pouf', .54, .54, { round: 1, slots: ['accent'] }), bmir: A('Arched backlit mirror', 'bathMirror', .7, .03, { mount: 1, nocol: 1, y: 1.7, v: { shape: 'arch' } }), bmirR: A('Round halo mirror', 'bathMirror', .66, .04, { mount: 1, nocol: 1, y: 1.6, slots: ['bathOak'], v: { shape: 'round' } }), niche: A('Lit shelf niche', 'bathNiche', .42, .16, { mount: 1, nocol: 1, y: 1.7, slots: ['wood', 'towel'], v: { mode: 'walnut' } }), bmat: A('Bath mat', 'bathMat', .5, .8, { flat: 1, slots: ['bathMat'] }), tbask: A('Towel basket', 'towelBasket', .24, .24, { nocol: 1, slots: ['towel'] }),
    swing: A('Egg swing', 'swing', .8, .8, { round: 1, slots: ['rattan', 'seat', 'fur'] }), wseat: A('Window seat', 'windowSeat', 1.5, .6, { slots: ['seat', 'olive', 'cabinet', 'wood'], v: { w: 1.5 } }), bench: A('Bench', 'bench', 1.25, .4, { slots: ['chair', 'wood'] }),
  },
  'Tables & storage': {
    coffee: A('Coffee table', 'coffee', .86, .86, { round: 1, slots: ['travertine'] }), side: A('Side table', 'sideTable', .54, .54, { round: 1, slots: ['stone'] }), table: A('Dining table', 'table', 1.9, .92, { slots: ['tableWood'] }), desk: A('Study table', 'desk', 1.2, .55, { slots: ['wood', 'cabinet'] }),
    board: A('Sideboard', 'sideboard', 1.6, .44, { slots: ['wood', 'cabinet'] }), shelf: A('Bookshelf', 'bookshelf', 1.25, .32, { slots: ['wood', 'cabinet'] }), night: A('Nightstand', 'nightstand', .48, .42, { slots: ['wood'] }),
  },
  'Decor & lighting': {
    plant: A('Tall plant', 'plant', .5, .5, { round: 1, slots: ['ceramic', 'leaf'], v: { h: 1.6, n: 8 } }), small: A('Small plant', 'plant', .42, .42, { round: 1, slots: ['clay', 'leaf'], v: { h: 1.05, n: 8, pot: 'clay' } }),
    flamp: A('Arc floor lamp', 'floorLamp', .34, .34, { round: 1 }), hang: A('Hanging plant', 'hanging', .3, .3, { nocol: 1, slots: ['bisque'], v: { y: 2.15, len: .9 } }), bloom: A('Flowering planter', 'flowers', .32, .32, { round: 1, slots: ['ceramic'] }), rattan: A('Rattan pendant', 'rattanLamp', .42, .42, { nocol: 1 }), lant: A('Lanterns', 'lanterns', .2, .2, { nocol: 1 }), pend: A('Pendant light', 'pendant', .3, .3, { nocol: 1 }), mirror: A('Floor mirror', 'mirror', .82, .06),
    rugR: A('Rectangular rug', 'juteRug', 1.6, 2.3, { flat: 1, slots: ['jute'], v: { w: 1.6, d: 2.3 } }), rugC: A('Round rope rug', 'ropeRug', 1.08, 1.08, { flat: 1, slots: ['rope'] }), rugO: A('Oval rug', 'rug', 1.96, 2.8, { flat: 1, slots: ['rug', 'rugFlat'] }),
  },
};
export const catalogDef = (key) => Object.values(CATALOG).map((g) => g[key]).find(Boolean);

// id, name, builder, x, z, rotation°, footprint w × d, options
const L = -90, R = 90;
const LIST = [
  ['feature', 'Walnut feature wall', 'feature', 8.203, 2.92, L, 3.62, .12, { fixed: 1, slots: ['wood'] }],
  ['rug', 'Living room rug', 'rug', 6.63, 2.9, 0, 1.96, 2.8, { flat: 1, slots: ['rug', 'rugFlat'] }],
  ['sofa', 'Modular sofa', 'sofa', 7.653, 2.9, L, 3.3, .98, { slots: ['sofa', 'cushion', 'cushion2', 'throw'] }],
  ['coffee', 'Coffee table', 'coffee', 6.7, 2.9, 0, .86, .86, { k: .93, slots: ['travertine'], round: 1 }],
  ['armchair', 'Accent armchair', 'armchair', 6.88, 4.95, 205, .76, .76, { slots: ['accent', 'cushion2'], round: 1 }],
  ['linenWall', 'Linen panelled wall', 'linenWall', 5.522, 3.87, R, 5.1, .04, { fixed: 1, nocol: 1, slots: ['linen'], v: { mode: 'moulded' } }],
  ['scL', 'Bar wall light', 'barSconce', 5.561, 4.7325, R, .11, .07, { fixed: 1, nocol: 1, y: 1.5 }],
  ['tv', 'TV + floating console', 'tv', 5.735, 3.36, R, 2.4, .36, { fixed: 1, slots: ['linen', 'bathOak'] }],
  ['niche', 'Curved shelf column', 'niche', 5.672, 1.737, R, .83, .3, { fixed: 1, slots: ['linen', 'bathOak'] }],
  ['unit', 'Bar + aquarium tower', 'unit', 8.023, 5.21, L, .96, .46, { sx: .97, fixed: 1, slots: ['cabinet'] }],
  ['plant1', 'Dining plant', 'plant', 8.25, 11.45, 0, .5, .5, { slots: ['ceramic', 'leaf'], round: 1, v: { h: 1.6, n: 8 } }],
  ['table', 'Dining table', 'table', 7.24, 8.25, 90, 1.92, .94, { fixed: 1, slots: ['tableWood'], v: { state: 'wall' } }],
  ['tableRail', 'Dining wall rail', 'tableRail', 8.262, 8.25, L, 1.96, .03, { fixed: 1, nocol: 1, slots: ['wood'] }],
  ['diningBench', 'Dining bench (3-seat)', 'diningBench', 7.91, 8.25, R, 1.48, .34, { slots: ['chair', 'tableWood'] }],
  ...[[6.65, 7.63, R], [6.65, 8.25, R], [6.65, 8.87, R]].map((p, i) => ['chair' + (i + 1), 'Folding cane chair ' + (i + 1), 'foldChair', ...p, .48, .48, { slots: ['chair', 'tableWood', 'cane'], round: 1 }]),
  ...[[7.84, 7.63, L], [7.84, 8.25, L], [7.84, 8.87, L]].map((p, i) => ['chair' + (i + 4), 'Dining chair ' + (i + 4), 'chair', ...p, .52, .52, { slots: ['chair', 'tableWood'], round: 1 }]),
  ['sconce', 'Linear wall sconce', 'sconce', 8.259, 8.25, L, 1.9, .06, { fixed: 1, nocol: 1, y: 2.36 }],
  ['dishes', 'Ceramic wall dishes', 'dishes', 8.262, 8.25, L, 2, .05, { mount: 1, nocol: 1, y: 1.6, slots: ['glazeGreen', 'bisque', 'glazeOchre'] }],
  ['mandir', 'Mandir', 'mandir', 8.023, 9.6, L, .62, .42, { slots: ['wood'] }],
  ['curtLiving', 'Living curtains', 'curtains', 6.89, 1.21, 0, 2.8, .1, { fixed: 1, nocol: 1, curtain: 1, v: { w: 2.7 } }],
  ['curtDining', 'Dining curtains', 'curtains', 6.89, 9.965, 180, 2.8, .1, { fixed: 1, nocol: 1, curtain: 1, v: { w: 2.7 } }],
  // swapped: the hob is now on the guest-room side, its tall oven unit beside the fridge; the sink is on the utility side, basin near the window
  ['hob', 'Hob wall', 'hob', 3.47, 9.895, R, 2.4, .6, { sx: .904, flip: 1, fixed: 1, slots: ['baseCab', 'cabinet', 'stone'] }],
  ['sink', 'Sink wall', 'sink', 5.0, 9.8875, L, 2.3, .6, { sx: .93, flip: 1, fixed: 1, slots: ['baseCab', 'cabinet', 'stone'] }],
  ['fridge', 'Refrigerator', 'fridge', 3.52, 7.715, 0, .7, .62, { sx: .93, fixed: 1 }],
  ['laundry', 'Stacked laundry + hand basin', 'laundry', 4.655, 6.61, 0, 1.28, .62, { fixed: 1, slots: ['cabinet'] }],
  ['display', 'Luggage closet', 'luggageCloset', 4.27, 4.91, R, 2.3, .5, { sx: .9, fixed: 1, slots: ['cabinet'] }],
  ['gal1', 'Passage art', 'painting', 5.285, 3.95, L, .36, .04, { mount: 1, nocol: 1, y: 1.45, v: { art: 'sage', shape: 'tall', sz: .36, frame: 'wood' } }],
  ['gal2', 'Passage art', 'painting', 5.285, 4.4, L, .36, .04, { mount: 1, nocol: 1, y: 1.45, v: { art: 'ink', shape: 'tall', sz: .36, frame: 'wood' } }],
  ['gal3', 'Passage art', 'painting', 5.285, 4.85, L, .36, .04, { mount: 1, nocol: 1, y: 1.45, v: { art: 'terracotta', shape: 'tall', sz: .36, frame: 'wood' } }],
  ...[3.95, 4.4, 4.85].map((z, i) => ['gl' + (i + 1), 'Picture light', 'picLight', 5.29, z, L, .3, .06, { fixed: 1, nocol: 1, y: 1.87 }]),
  ['slat', 'Arched headwall', 'archHead', 0.212, 1.71, R, 2.3, .04, { fixed: 1, nocol: 1, slots: ['wood', 'linen', 'bedBase'], v: { mode: 'halo' } }],
  ['lampM1', 'Bedside lamp (window)', 'wallLampSoft', 0.212, 0.48, R, .2, .2, { fixed: 1, nocol: 1, y: 1.3 }],
  ['lampM2', 'Bedside lamp (door)', 'wallLampSoft', 0.212, 2.94, R, .2, .2, { fixed: 1, nocol: 1, y: 1.3 }],
  ['cinema', 'Ceiling beam + screen', 'cinemaBeam', 3.07, 1.74, L, 3.04, .34, { fixed: 1, nocol: 1, v: { state: 'up' } }],
  ['proj', 'Projector bay', 'projector', 0.22, 1.74, R, 1.3, .34, { fixed: 1, nocol: 1 }],
  ['mirrorE', 'Entrance arched mirror', 'archMirror', 5.535, 7.15, R, .9, .05, { fixed: 1, nocol: 1 }],
  ['rugM', 'Master rug', 'juteRug', 1.95, 1.71, 0, 2.1, 2.7, { flat: 1, slots: ['jute'], v: { w: 2.1, d: 2.7 } }],
  ['bedM', 'Master bed', 'bedMaster', 1.41, 1.71, R, 1.95, 2.25, { slots: ['bedding', 'bedBase', 'throw', 'cushion'] }],
  ['nsM1', 'Nightstand (window)', 'nightstand', 0.445, 0.48, R, .48, .42, { slots: ['wood'], v: { float: 1 } }],
  ['nsM2', 'Nightstand (door)', 'nightstand', 0.445, 2.94, R, .48, .42, { slots: ['wood'], v: { v: 1, float: 1 } }],
  ['nookSh', 'Arched niche library', 'archNiche', 5.3, .625, L, .85, .24, { fixed: 1, nocol: 1, slots: ['wood', 'wall'] }],
  ['blindM', 'Bamboo roman blind', 'romanBlind', 4.075, .23, 0, .88, .06, { fixed: 1, nocol: 1, y: 2.34, slots: ['rattan'], v: { w: .88 } }],
  ['acCover', 'Slatted AC cover', 'acSlat', 5.135, 1.67, L, 1.24, .33, { fixed: 1, nocol: 1, y: 2.3, slots: ['wood'] }],
  ['acM', 'Split AC (master)', 'splitAC', 5.295, 1.67, L, .9, .2, { fixed: 1, nocol: 1, y: 2.38 }],
  ['acG', 'Split AC (guest)', 'splitAC', 3.02, 10.2, L, .9, .2, { fixed: 1, nocol: 1, y: 2.3 }],
  ['acL', 'Split AC (living)', 'splitAC', 5.52, 3.36, R, .9, .2, { fixed: 1, nocol: 1, y: 2.25 }],
  ['acD', 'Split AC (dining)', 'splitAC', 5.52, 7.15, R, .9, .2, { fixed: 1, nocol: 1, y: 2.4 }],
  ['desk', 'Study desk', 'studyDesk', 5.05, 1.67, L, 1.24, .5, { fixed: 1, slots: ['wood'], v: { w: 1.24 } }],
  ['deskChair', 'Swivel study chair', 'swivelChair', 4.64, 1.67, R + 12, .6, .6, { slots: ['nookChair', 'wood'], round: 1 }],
  ['rugN', 'Nook rug', 'nookRug', 4.42, 1.68, 0, 1.5, 1.24, { flat: 1, slots: ['nookRug'], v: { w: 1.5, d: 1.24 } }],
  ['mirror', 'Full-length mirror', 'mirror', 3.07, 0.225, 0, .82, .05, { fixed: 1 }],
  ['ward', 'Master wardrobe', 'wardrobe', 2.97, 3.557, 180, 3.08, .6, { sx: .915, fixed: 1, slots: ['wood'] }],
  ['curtM1', 'Master curtains', 'curtains', 1.55, 0.31, 0, 2.5, .1, { fixed: 1, nocol: 1, curtain: 1, v: { w: 2.3 } }],
  ['curtM2', 'Sheer linen curtain', 'sideDrape', 3.92, .285, 0, .92, .08, { fixed: 1, nocol: 1, curtain: 1, slots: ['sheerLinen'], v: { w: .92 } }],
  ['seat', 'Window daybed', 'nookDaybed', 4.4, .625, 0, 1.8, .85, { fixed: 1, slots: ['seat', 'olive', 'wood', 'nookThrow', 'accentPillow'] }],
  ['rugG', 'Guest rug', 'juteRug', 1.4, 9.25, 0, 2.0, 2.1, { flat: 1, slots: ['jute'], v: { w: 2.0, d: 2.1 } }],
  ['bedG', 'Platform daybed', 'sofaBed', 1.25, 10.465, 180, 2.1, 1.02, { fixed: 1, slots: ['cushion2', 'bedding', 'bedBase', 'nookSage', 'archPlaster'], v: { state: 'sofa' } }],
  ['halo', 'Halo wall light', 'halo', 0.202, 10.2, R, .8, .05, { fixed: 1, nocol: 1, y: 1.72 }],
  ['wardG', 'Glass wardrobe', 'wardrobeGlass', 2.29, 7.67, 0, 1.52, .58, { sx: .96, fixed: 1, slots: ['wood'] }],
  ['consoleG', 'Floating console + art', 'console', 2.87, 10.22, L, 1.05, .3, { sz: .85, fixed: 1, slots: ['wood'], v: { len: 1.05 } }],
  ['mirrorG', 'Full-length mirror (guest)', 'mirror', 3.005, 9.25, L, .82, .05, { fixed: 1 }],
  ['curtG', 'Guest Roman blind', 'romanBlind', 1.615, 10.94, 180, 1.82, .06, { fixed: 1, nocol: 1, y: 2.45, v: { w: 1.82, fabric: 1 } }],
  ['van1', 'Master vanity', 'vanity', 0.44, 3.97, R, .9, .46, { fixed: 1, slots: ['bathOak'], v: { mode: 'float' } }],
  ['mir1', 'Oval backlit mirror', 'bathMirror', 0.213, 3.97, R, .62, .03, { fixed: 1, nocol: 1, y: 1.55, v: { shape: 'oval' } }],
  ['wc1', 'Master WC', 'wc', 0.48, 4.58, R, .38, .54, { fixed: 1, v: { plate: 'brass' } }],
  ['sh1', 'Master shower', 'shower', 0.81, 4.82, 180, 1.36, .02, { sx: .895, fixed: 1, v: { mode: 'walkin', brass: 1, long: 1 } }],
  ['mat1', 'Round jute rug', 'bathMat', 1.0, 4.12, 0, .9, .9, { flat: 1, round: 1, v: { round: 1 } }],
  ['pend1', 'Rattan pendant', 'rattanLamp', .62, 3.97, 0, .42, .42, { fixed: 1, nocol: 1 }],
  ['van2', 'Guest vanity', 'vanity', 0.44, 7.205, R, .78, .44, { fixed: 1, slots: ['bathOak', 'stone'], v: { mode: 'flute', oak: 1 } }],
  ['mir2', 'Arched backlit mirror', 'bathMirror', 0.213, 7.205, R, .7, .03, { fixed: 1, nocol: 1, y: 1.72, v: { shape: 'arch' } }],
  ['ni2', 'Lit shelf niche', 'bathNiche', 0.213, 6.595, R, .42, .16, { fixed: 1, nocol: 1, y: 1.78, slots: ['bathOak', 'towel'], v: { mode: 'oak' } }],
  ['wc2', 'Guest WC', 'wc', 0.48, 6.595, R, .38, .54, { fixed: 1, v: { plate: 'brass' } }],
  ['sh2', 'Guest shower', 'shower', 0.81, 6.355, 0, 1.36, .02, { sx: .895, fixed: 1, v: { mode: 'framed', alt: 1 } }],
  ['mat2', 'Bath mat', 'bathMat', 1.06, 7.0, 0, .5, .8, { flat: 1, slots: ['bathMat'] }],
  ['plantG', 'Floor plant', 'plant', 1.33, 6.55, 0, .26, .26, { round: 1, nocol: 1, slots: ['clay', 'leaf'], v: { h: .85, n: 8, pot: 'clay' } }],
  ['tb2', 'Towel basket', 'towelBasket', 1.24, 6.55, 0, .24, .24, { nocol: 1, slots: ['towel'] }],
  ['hg2', 'Hanging plant', 'hanging', .36, 7.66, 0, .3, .3, { nocol: 1, slots: ['bisque'], v: { y: 2.1, len: .85, pot: 'bisque' } }],
  ['swing', 'Egg swing', 'swing', 7.42, .32, -124, .8, .8, { round: 1, slots: ['rattan', 'seat', 'fur'] }],
  ['fur', 'Fluffy balcony rug', 'furRug', 7.36, .32, 0, 1.14, 1.14, { flat: 1, slots: ['fur', 'rope'] }],
  ['fairyW', 'Festoon lights (sea)', 'fairy', 8.258, .3, L, 1.14, .04, { mount: 1, nocol: 1, y: 2.54, v: { w: 1.12, drop: 1.45 } }],
  ['lanternsW', 'Sunset tea table & lanterns', 'lanterns', 6.68, .12, 0, .48, .48, { nocol: 1, slots: ['wood', 'travertine'], v: { seaTea: 1 } }],
  ['pillowsW', 'Sea balcony arched feature wall', 'floorPillows', 8.255, .28, L, 1.16, .22, { fixed: 1, nocol: 1, slots: ['wood', 'linen', 'seat', 'accentPillow'], v: { seaWall: 1 } }],
  ['hangW', 'Trailing plant (sea)', 'hanging', 5.88, -.08, 0, .3, .3, { nocol: 1, slots: ['bisque'], v: { y: 2.2, len: 1.1 } }],
  ['nook', 'City reading nook', 'cityNook', 7.955, 10.865, L, 1.16, .6, { fixed: 1, slots: ['seat', 'wood', 'olive', 'accentPillow'] }],
  ['rope', 'Round rope rug', 'ropeRug', 7.02, 10.86, 0, 1.08, 1.08, { flat: 1, slots: ['rope'] }],
  ['globes', 'Globe pendants', 'globes', 7.15, 10.98, 0, .6, .3, { nocol: 1 }],
  ['flowersE', 'Flowering planter', 'flowers', 7.38, 11.27, 0, .32, .32, { round: 1, slots: ['ceramic'] }],
  ['basketE', 'Citrus basket', 'basket', 7, 11.27, 0, .37, .37, { round: 1 }],
  ['hangE', 'Trailing plant (city)', 'hanging', 5.82, 11.2, 0, .3, .3, { nocol: 1, slots: ['terracotta'], v: { y: 2.25, len: 1.25, pot: 'terracotta' } }],
  ['lanternsE', 'Lanterns (city)', 'lanterns', 6.4, 11.3, 0, .2, .2, { nocol: 1 }],
];
/* Plan B: the master is entered through the builder's doorway off the living room (the wall facing the main door is RCC).
   The sofa backs onto that solid wall and faces north to a TV on the outer wall; the entrance gets a console facing the door. */
// outside the front door, in the lift lobby (the same for both plans)
LIST.push(['portal', 'Front door wall + shoe cabinet', 'doorPortal', 8.463, 5.62, R, 2.36, .15, { fixed: 1, nocol: 1, slots: ['wood'] }],
  ['safety', 'Safety door', 'safetyDoor', 8.585, 6.225, R, 1.02, .05, { fixed: 1, nocol: 1, slots: ['wood'] }],
  ['toran', 'Marigold toran', 'toran', 8.63, 5.62, R, 2.3, .04, { fixed: 1, nocol: 1, v: { w: 2.3 } }],
  ['matFront', 'Coir doormat', 'juteRug', 8.98, 6.225, R, .9, .55, { flat: 1, nocol: 1, v: { w: .9, d: .55 } }],
  ['lift', 'Lift', 'liftDoor', 10.25, 6.8, 180, 1.1, .1, { fixed: 1, nocol: 1 }],
  ['plantLobby', 'Lobby plant', 'plant', 9.95, 4.68, 0, .4, .4, { round: 1, slots: ['clay', 'leaf'], v: { h: 1.25, n: 8, pot: 'clay' } }]);
if (!PLAN_B) { // Plan A: matching overhead cane loft above master bath door so wardrobe + door read as one continuous unit (consistent with Plan B)
  LIST.push(['loftA', 'Wardrobe loft over bath door', 'pocketDoor', 1.08, 3.272, 0, .94, .04, { fixed: 1, nocol: 1, slots: ['wood'], v: { w: .94, loftOnly: 1 } }]);
}
if (PLAN_B) {
  const set = (id, x, z, deg, w, d, o) => { const r = LIST.find((e) => e[0] === id); r.splice(3, 5, x, z, deg ?? r[5], w ?? r[6], d ?? r[7]); if (o) r[8] = { ...r[8], ...o, v: { ...r[8].v, ...o.v } }; };
  const drop = (id) => { const i = LIST.findIndex((e) => e[0] === id); if (i >= 0) LIST.splice(i, 1); };
  ['scL', 'armchair', 'swing', 'fur', 'pillowsW', 'lanternsW', 'hangW', 'nook', 'rope', 'globes', 'flowersE', 'basketE', 'hangE', 'lanternsE'].forEach(drop);
  set('ward', 2.727, 3.557, 180, 2.57, .6, { v: { n: 5 } }); // one module less: the master bath door sits beside it
  set('linenWall', 5.522, 3.87, R, 5.1, .04, { v: { door: [B_DOOR.z0, B_DOOR.z1], end: 6.75, mould: [3.42, 5.62, 3], glow: 4.52 } });
  set('feature', 8.203, 4.05, L, 3.26, .12, { v: { w: 3.26 } }); // Japandi walnut feature wall centered behind the larger sofa
  set('sofa', 7.653, 4.05, L, 3.2, .98, { v: { w: 3.2 } }); // 10'6" sofa on exterior wall, clear of jhula and front door
  set('coffee', 6.52, 4.05, 0, .6, .6, { v: { r: .3 } }); // 2 ft table: about a foot clear to the sofa and to the TV shelf
  set('rug', 6.63, 4.05, 0);
  set('tv', 5.735, 4.5, R); // TV + floating console on the linen-panelled door wall (no wood added)
  { const u = LIST.find((e) => e[0] === 'unit'); u[1] = 'Aquarium partition'; u[2] = 'tankWall'; }
  set('unit', 7.655, 7.0, 0, 1.2, .36, { sx: 1, slots: ['cabinet', 'wood'], v: { w: 1.2 } }); // between the front door and the dining table, fixed to the front-door wall; 1.5 m walkway past its free end
  set('acL', 5.52, 4.5, R, null, null, { y: 2.35 });
  set('mirrorE', 5.535, 7.32, R);
  set('desk', 5.05, 1.67, L, 1.24, .5, { v: { w: 1.24 } });
  set('fridge', 3.95, 7.715, 0, .92, .64, { sx: 1, type: 'fridgeWide' }); LIST.find((e) => e[0] === 'fridge')[2] = 'fridgeWide';
  LIST.find((e) => e[0] === 'laundry')[1] = 'Stacked washer-dryer + basin';
  ['display', 'gal1', 'gal2', 'gal3', 'gl1', 'gl2', 'gl3'].forEach(drop); // the dead-end corridor behind the sofa becomes the master bath
  // master bath, swapped into the old passage (4'3" x 9'2"): vanity and WC on the shaft wall, shower at the far end
  set('van1', 4.23, 4.2, R); set('mir1', 4.013, 4.2, R); set('wc1', 4.28, 5.0, R);
  set('sh1', 4.655, 5.475, 180, null, null, { sx: .949 }); set('mat1', 4.82, 4.35, 0); set('pend1', 4.4, 4.2, 0);
  // walk-in closet in the old master bath (4'0" x 7'0"): saree + luggage wardrobe on the outer wall, shoes at the end, mirror and pegs on the shaft wall
  LIST.push(['sareeWI', 'Saree + luggage wardrobe', 'sareeWardrobe', .5, 4.56, R, 1.26, .6, { fixed: 1, nocol: 1, slots: ['wood', 'cabinet'], v: { w: 1.26 } }],
    ['shoeWI', 'Shoe rack', 'shoeRack', 1.075, 5.35, 180, .69, .32, { fixed: 1, nocol: 1, slots: ['wood', 'cabinet'], v: { w: .69, d: .32 } }],
    ['lightWI', 'Closet ceiling light', 'closetLight', .81, 4.45, 0, .2, .2, { fixed: 1, nocol: 1, y: H }],
    ['mirrorWI', 'Dressing mirror', 'slimMirror', 1.405, 4.95, L, .48, .03, { fixed: 1, nocol: 1, slots: ['wood'] }],
    ['hooksWI', 'Peg rail', 'hookRail', 1.41, 4.35, L, .62, .1, { fixed: 1, nocol: 1 }]);
  LIST.push(['doorWIC', 'Walk-in pocket door', 'pocketDoor', 1.08, 3.272, 0, .94, .04, { fixed: 1, nocol: 1, slots: ['wood'], v: { w: .94 } }]);
  LIST.push(['wcP', 'Powder room WC', 'wc', 4.285, 7.1, R, .38, .54, { fixed: 1, v: { plate: 'brass' } }]);
  set('acM', 5.295, 1.67, L); set('acCover', 5.135, 1.67, L); set('deskChair', 4.64, 1.67, R + 12);
  LIST.push(['consoleE', 'Entrance console + art', 'console', 5.715, 6.21, R, 1.0, .3, { sz: .85, fixed: 1, slots: ['wood'], v: { len: 1.0 } }]);
  LIST.push(['jhula', 'Wooden jhula (swing)', 'jhula', 6.89, 1.88, 180, 1.0, .55, { slots: ['wood', 'seat', 'throw'] }]);
  set('fairyW', 8.258, .3, L, 1.14, .04, { v: { w: 1.12, drop: .7 } });
  for (const [s, zw, zp, rot] of [['W', .9075, -.33, 180], ['E', 10.2675, 11.505, 0]]) { // sea (west) and city (east) balconies, the second mirrored
    const f = rot ? -1 : 1, zb = zw + f * .275, zr = zp - f * .15; // f points from the living-room wall towards the railing
    LIST.push([`bench${s}`, 'L-shaped balcony bench', 'balconyBench', 7.506, zb, rot, 1.51, 1.15, { fixed: 1, slots: ['wood', 'seat', 'throw'], v: { a: 1.51, b: .6, side: rot ? -1 : 1 } }],
      [`rug${s}`, 'Flat-weave rug', 'flatRug', 6.85, zb + f * .545, 0, 1.6, .5, { flat: 1, slots: ['rugFlat'], v: { w: 1.6, d: .5 } }],
      [`pouf${s}`, 'Rattan side table', 'pouf', 7.32, zp - f * .4, 0, .4, .4, { round: 1, slots: ['rattan'] }],
      [`trellis${s}`, 'Trellis with pots', 'trellis', 5.52, (zw + zp) / 2, R, .82, .1, { mount: 1, nocol: 1, y: 1.05, slots: ['wood'] }],
      [`planter${s}`, 'Railing planter', 'railPlanter', 6.75, zr, rot ? 0 : 180, 1.8, .18, { fixed: 1, nocol: 1, v: { w: 1.8 } }],
      [`tree${s}`, 'Potted fig tree', 'plant', 5.85, zp - f * .2, 0, .4, .4, { round: 1, slots: ['clay', 'leaf'], v: { h: 1.7, n: 10, pot: 'clay' } }],
      [`lamps${s}`, 'Lanterns', 'lanterns', 7.0, zp - f * .15, 0, .2, .2, { nocol: 1 }],
      [`lights${s}`, 'String lights', 'fairy', 6.9, zp - f * .08, rot ? 0 : 180, 2.6, .04, { mount: 1, nocol: 1, y: 2.6, v: { w: 2.6, drop: 0 } }]);
  }
}

export function rebuild(it) { // (re)build the meshes for one item from its variant options
  if (it.body) { it.group.remove(it.body); it.body.traverse((o) => o.geometry?.dispose()); }
  reseed(101 + it.id.length * 31 + it.id.charCodeAt(it.id.length - 1) * 7);
  const k = new Kit(); P[it.type](k, it.v); it.body = k.done(); it.group.add(it.body);
  if (it.flip) it.body.scale.x = -1; // mirror image of the module (the renderer flips face winding itself)
  it.body.traverse((o) => { if (o.isMesh) o.userData.item = it; });
  it.fish = null;
  it.sway = null;
  it.leaf = null; if (it.type === 'safetyDoor') { const l = new Kit(); safetyLeaf(l, .51, 0, 1.02, 2.17, false, 1); const g = l.done(); g.position.set(-.51, 0, 0); g.traverse((o) => { o.userData.item = it; }); it.body.add(g); it.leaf = g; }
  if (it.type === 'pocketDoor' && !it.v.loftOnly) { // Plan B walk-in sliding pocket door: 2 walnut + woven-cane panels matching P.wardrobe seamlessly
    const l = new Kit(), w = it.v.w || .94, cw = w / 2;
    l.box(w, .055, .024, M.gap, 0, 0, .02); // matching toe-kick shadow
    for (let i = 0; i < 2; i++) wardPanel(l, -w / 2 + cw * (i + .5), .06, cw, 2.19, .016, true);
    l.box(.012, .16, .02, M.brass, -w / 2 + .028, 1.02, -.004).box(.012, .16, .02, M.brass, -w / 2 + .028, 1.02, .036); // matching slim brass pull
    const g = l.done(); g.traverse((o) => { o.userData.item = it; }); it.body.add(g); it.slide = (t) => { g.position.x = (w - .05) * t; };
  }
  if (it.type === 'doorPortal') { const l = new Kit(); safetyLeaf(l, -.5, 0, 1.0, 2.17, true, -1); const g = l.done(); g.position.set(1.115, 0, .125); g.traverse((o) => { o.userData.item = it; }); it.body.add(g); it.slide = (t) => { g.rotation.y = 1.45 * t; }; } // the dummy door is the shoe cabinet's leaf, hinged on its outer edge
  if (it.type === 'caneDoor') { const w = it.v.w || 1.39, lw = w / 2 + .01; for (const [x, z] of [[-w / 4, .262], [w / 4, .3]]) { const g = slideLeaf(lw); g.position.set(x, 0, z); g.traverse((o) => { o.userData.item = it; }); it.body.add(g); it.leaf = g; } it.slide = (t) => { it.leaf.position.x = w / 4 - (w / 2 - .02) * t; }; } // the leaf on the open side slides over the other
  if (it.type === 'swing' || it.type === 'jhula') { const g = it.type === 'jhula' ? jhulaParts() : swingParts(); g.position.y = H; g.traverse((o) => { o.userData.item = it; }); it.body.add(g); it.sway = g; }
  if ((it.type === 'unit' || it.type === 'tankWall') && it.v.aquarium !== false) {
    it.fish = Array.from({ length: 9 }, (_, i) => {
      const f = new Kit(), m = i % 3 ? M.fish : M.fish2; f.ball(.02, m, 0, 0, 0, { s: [1.5, .8, .45], seg: 12 }).add(new THREE.ConeGeometry(.016, .026, 4), m, -.036, 0, 0, { rz: -PI / 2 });
      const g = f.done(); g.traverse((o) => { o.castShadow = false; o.userData.item = it; }); it.body.add(g); return { g, i, r: rr(.16, it.type === 'tankWall' ? .46 : .36), y: it.type === 'tankWall' ? rr(1.0, 1.34) : rr(1.12, 1.48), z: it.type === 'tankWall' ? 0 : .03, s: rr(.25, .55), p: rnd() * 6 };
    });
  }
}
export const sway = (items, t) => { for (const i of items) if (i.sway && i.body.visible) { i.sway.rotation.x = Math.sin(t * 1.25) * .035; i.sway.rotation.y = i.type === 'jhula' ? 0 : Math.sin(t * .42) * .07; } };
export const swim = (it, t) => it.fish?.forEach((f) => { const a = t * f.s + f.p; f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(a * 1.7) * .03, f.z + Math.sin(a) * .1); f.g.rotation.y = -a - PI / 2; });

export function makeItem(scene, def, x, z, r) {
  const it = { ...def, v: { ...(def.v || {}) }, slots: def.slots || [], home: { x, z, r, y: def.y || 0 }, over: {}, group: new THREE.Group() };
  it.group.position.set(x, it.home.y, z); it.group.rotation.y = r; rebuild(it); scene.add(it.group); return it;
}
export function buildFurniture(scene) {
  M.smokeMirror ||= new THREE.MeshStandardMaterial({ color: '#8d7c6b', roughness: .06, metalness: .95 }); M.smokeMirror.name = 'smokeMirror';
  return LIST.map(([id, name, type, x, z, deg, w, d, o]) => {
    return makeItem(scene, { id, name, type, w, d, ...o }, x, z, deg * PI / 180);
  });
}
