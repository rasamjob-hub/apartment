// A dimensioned 2D floor plan, drawn as SVG from the live model: walls, doors and furniture as they stand now.
import { X, Z, box } from './layout.js';
import { PLAN_B } from './plan.js';
import { LOBBY } from './architecture.js';

const ft = (m) => { const t = Math.round(m / .0254), f = Math.floor(t / 12); return `${f}'${t - f * 12}"`; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const SKIP = new Set(['closetLight', 'fairy', 'sconce', 'curtains', 'sideDrape', 'romanBlind', 'splitAC', 'acSlat', 'wallLamp', 'wallLampSoft', 'halo', 'bathMirror', 'mirror', 'toran', 'cinemaBeam', 'projector', 'linenWall', 'mediaWall', 'archHead', 'nookArch', 'caneWall', 'tableRail', 'dishes', 'slimMirror', 'archMirror', 'hookRail', 'bathNiche', 'hanging', 'swingSconce', 'trellis', 'lanterns', 'doorPortal', 'safetyDoor', 'juteRug', 'flatRug', 'nookRug', 'rug', 'bathMat', 'towelBasket', 'railPlanter', 'pouf', 'painting', 'pendant']);
const LABEL = { bedM: 'Bed', ward: 'Wardrobe', sareeWI: 'Saree + luggage', shoeWI: 'Shoes', seat: 'Daybed', desk: 'Desk', sofa: 'Sofa', tv: 'TV', unit: 'Bar + aquarium', table: 'Dining table', mandir: 'Mandir', fridge: 'Fridge', hob: 'Hob + ovens', sink: 'Sink', laundry: 'Washer-dryer', wcP: 'WC', wc1: 'WC', wc2: 'WC', sh1: 'Shower', sh2: 'Shower', van1: 'Basin', van2: 'Basin', bedG: 'Sofa-bed', wardG: 'Wardrobe', jhula: 'Jhula', swing: 'Swing', lift: 'Lift', consoleE: 'Console', diningBench: 'Bench' };

// world-space footprint [x0, z0, x1, z1, y0] of an object's visible meshes
export function footprint(obj) {
  obj.updateMatrixWorld(true); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  obj.traverse((o) => { if (!o.isMesh || !o.geometry || !o.visible) return; o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox;
    for (const x of [q.min.x, q.max.x]) for (const y of [q.min.y, q.max.y]) for (const z of [q.min.z, q.max.z]) { const v = q.min.clone().set(x, y, z).applyMatrix4(o.matrixWorld); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], v.getComponent(i)); mx[i] = Math.max(mx[i], v.getComponent(i)); } } });
  return { mn, mx };
}
// hinge, closed end and open end of each swinging door
export function doorSwings(doors) {
  return doors.filter((d) => !d.slide && d.pivot).map((d) => {
    const p = d.pivot, keep = p.rotation.y, h = p.getWorldPosition(p.position.clone()), out = {};
    for (const [k, t] of [['c', 0], ['o', 1]]) { p.rotation.y = d.base + d.swing * (d.ang || 0) * t; const { mn, mx } = footprint(p); let best = null, bd = -1;
      for (const x of [mn[0], mx[0]]) for (const z of [mn[2], mx[2]]) { const dd = Math.hypot(x - h.x, z - h.z); if (dd > bd) { bd = dd; best = [x, z]; } } out[k] = best; }
    p.rotation.y = keep; p.updateMatrixWorld(true); return { h: [h.x, h.z], ...out };
  });
}

export function floorPlanSVG({ walls, doors, items }) {
  const S = 78, Z0 = -.75, XMAX = 13.2, PADL = 150, PADT = 140, sx = (z) => PADL + (z - Z0) * S, sy = (x) => PADT + (XMAX - x) * S;
  const W = Math.round(sx(11.95) + 150), Hh = Math.round(sy(-.1) + 190), g = [], f1 = (v) => v.toFixed(1);
  const rect = (x0, z0, x1, z1, a) => g.push(`<rect x="${f1(sx(Math.min(z0, z1)))}" y="${f1(sy(Math.max(x0, x1)))}" width="${f1(Math.abs(z1 - z0) * S)}" height="${f1(Math.abs(x1 - x0) * S)}" ${a}/>`);
  const text = (x, z, s, a = '') => g.push(`<text x="${f1(sx(z))}" y="${f1(sy(x))}" ${a}>${esc(s)}</text>`);
  const col = [X(4.47), Z(3.62), X(5.76), Z(6.66)], back = [X(4.47), Z(6.8), X(5.76), Z(8.46)], oldBath = box([.22, 3.62, 1.62, 5.94]);
  const rooms = [
    ['Master bedroom', box([.22, .22, 5.76, 3.46]), '#f3e9dc', [3.95, 2.6]],
    [PLAN_B ? 'Walk-in closet' : 'Master bath', oldBath, PLAN_B ? '#efe2cf' : '#dfe8ea', PLAN_B ? [1.15, 4.45] : [1.05, 4.05]],
    ['Guest bath', box([.22, 6.12, 1.62, 8.42]), '#dfe8ea', [1.05, 7.15]],
    ['AV shaft', box([1.77, 4.28, 4.29, 7.82]), 'url(#hatch)', null],
    [PLAN_B ? 'Master bath' : 'Passage', PLAN_B ? col : box([4.47, 3.46, 5.76, 6.66]), PLAN_B ? '#dfe8ea' : '#f3e9dc', PLAN_B ? [4.95, 4.75] : [4.9, 4.9]],
    [PLAN_B ? 'Powder room' : 'Utility', back, PLAN_B ? '#dfe8ea' : '#eee7d6', [4.95, 7.35]],
    ['Guest bedroom', box([.22, 8.6, 3.33, 11.96]), '#f3e9dc', [2.1, 10.15]], ['Kitchen', box([3.48, 8.6, 5.76, 11.96]), '#eee7d6', [4.3, 9.9]],
    ['Living + dining hall', box([5.98, 1.38, 8.83, 11.02]), '#f6efe4', [7.0, 3.55]],
    ['Sea balcony (west)', box([5.98, -.02, 8.83, 1.2]), '#e6ecdf', [6.6, .35, 1]], ['City balcony (east)', box([5.98, 11.2, 8.83, 12.34]), '#e6ecdf', [6.6, 10.75, 1]],
    ['Lift lobby (common)', [LOBBY.x0, LOBBY.z0, LOBBY.x1, LOBBY.z1], '#ecebe8', [11.6, (LOBBY.z0 + LOBBY.z1) / 2]],
  ];
  for (const [, b, c] of rooms) rect(b[0], b[1], b[2], b[3], `fill="${c}"`);
  for (const it of items) {
    if (SKIP.has(it.type) || it.flat || !it.group.visible) continue; const { mn, mx } = footprint(it.group); if (mn[1] > 1.2 || mx[0] < mn[0]) continue;
    const x0 = Math.max(mn[0], .2), x1 = mx[0], z0 = mn[2], z1 = mx[2]; if (x1 - x0 < .02 || z1 - z0 < .02) continue;
    rect(x0, z0, x1, z1, `fill="#fffdf9" fill-opacity=".75" stroke="#9c8b78" stroke-width="1"${it.type === 'plant' ? ' rx="12"' : ''}`);
    const L = LABEL[it.id]; if (L) { const vert = (x1 - x0) > (z1 - z0) * 1.6 && (z1 - z0) < .5, X1 = f1(sx((z0 + z1) / 2)), Y1 = f1(sy((x0 + x1) / 2));
      g.push(`<text class="f" x="${X1}" y="${Y1}"${vert ? ` transform="rotate(-90 ${X1} ${Y1})"` : ''}>${esc(L)}</text>`); }
  }
  for (const it of items) if (it.type === 'doorPortal') { const x = it.group.position.x, z = it.group.position.z; rect(x - .2, z - 1.11, x + .09, z - .12, 'fill="#fffdf9" stroke="#9c8b78"'); } // shoe cabinet behind the dummy door
  for (const w of walls) rect(w.x0, w.z0, w.x1, w.z1, 'fill="#2f2a26"');
  for (const b of [[.78, 0, 2.77, .22], [4.03, 0, 4.97, .22], [.8, 11.96, 2.78, 12.17], [4.08, 11.96, 5.02, 12.17], [6.3, 1.2, 8.55, 1.38], [6.3, 11.02, 8.55, 11.2]]) {
    const [x0, z0, x1, z1] = box(b), zm = sx((z0 + z1) / 2); rect(x0, z0, x1, z1, 'fill="#dcecf3" stroke="#5f8796" stroke-width="1"'); g.push(`<line x1="${zm}" y1="${sy(x0)}" x2="${zm}" y2="${sy(x1)}" stroke="#5f8796"/>`);
  }
  for (const d of doorSwings(doors)) {
    const [hx, hz] = d.h, [cx, cz] = d.c; let [ox, oz] = d.o;
    if (Math.hypot(ox - cx, oz - cz) < .05) { const vx = cx - hx, vz = cz - hz, a = [hx - vz, hz + vx], b = [hx + vz, hz - vx]; [ox, oz] = a[0] < b[0] ? a : b; }
    const r = Math.hypot(cx - hx, cz - hz) * S, cr = (cz - hz) * (ox - hx) - (cx - hx) * (oz - hz);
    g.push(`<line x1="${f1(sx(hz))}" y1="${f1(sy(hx))}" x2="${f1(sx(oz))}" y2="${f1(sy(ox))}" stroke="#6b4a2f" stroke-width="2"/><path d="M${f1(sx(cz))} ${f1(sy(cx))} A${f1(r)} ${f1(r)} 0 0 ${cr > 0 ? 0 : 1} ${f1(sx(oz))} ${f1(sy(ox))}" fill="none" stroke="#6b4a2f" stroke-dasharray="4 3"/>`);
  }
  for (const [n, b, , p0] of rooms) {
    const w = Math.abs(b[2] - b[0]), l = Math.abs(b[3] - b[1]), p = p0 || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], a = n.toUpperCase(), s = `${ft(l)} × ${ft(w)}`;
    if (!p[2]) { text(p[0] + .08, p[1], a, 'class="r"'); text(p[0] - .2, p[1], s, 'class="d"'); continue; }
    for (const [t, dz, c] of [[a, -.1, 'r'], [s, .17, 'd']]) { const X1 = f1(sx(p[1] + dz)), Y1 = f1(sy(p[0])); g.push(`<text class="${c}" x="${X1}" y="${Y1}" transform="rotate(-90 ${X1} ${Y1})">${esc(t)}</text>`); }
  }
  for (const it of items) if (it.type === 'doorPortal') { const x = it.group.position.x, z = it.group.position.z, X1 = f1(sx(z - .62)), Y1 = f1(sy(x + .3)); g.push(`<text class="f" x="${X1}" y="${Y1}" transform="rotate(-90 ${X1} ${Y1})">Shoes (dummy door)</text>`); }
  text(7.35, 8.3, 'DINING', 'class="r s"'); text(6.95, 6.55, 'ENTRANCE', 'class="r s"');
  const dim = (pts, fixed, axis, off, lz) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = lz ?? (a + b) / 2, L = ft(b - a);
    if (axis === 'z') { const y = sy(fixed) + off; g.push(`<line class="dl" x1="${sx(a)}" y1="${y}" x2="${sx(b)}" y2="${y}"/><line class="dt" x1="${sx(a)}" y1="${y - 6}" x2="${sx(a)}" y2="${y + 6}"/><line class="dt" x1="${sx(b)}" y1="${y - 6}" x2="${sx(b)}" y2="${y + 6}"/><text class="dm" x="${sx(m)}" y="${y + (off > 0 ? 16 : -6)}">${L}</text>`); }
    else { const x = sx(fixed) + off, ya = sy(a), yb = sy(b), ym = sy(m), tx = x + (off > 0 ? 14 : -14); g.push(`<line class="dl" x1="${x}" y1="${ya}" x2="${x}" y2="${yb}"/><line class="dt" x1="${x - 6}" y1="${ya}" x2="${x + 6}" y2="${ya}"/><line class="dt" x1="${x - 6}" y1="${yb}" x2="${x + 6}" y2="${yb}"/><text class="dm" x="${tx}" y="${ym}" transform="rotate(-90 ${tx} ${ym})">${L}</text>`); } } };
  for (const [a, b] of [[.22, 3.46], [3.62, 5.94], [6.12, 8.42], [8.6, 11.96]]) dim([Z(a), Z(b)], 0, 'z', 26); dim([0, Z(12.17)], 0, 'z', 62);
  dim([Z(-.02, 9), Z(1.2, 9)], 8.463, 'z', -30); dim([Z(1.38, 9), Z(11.02, 9)], 8.463, 'z', -30, 2.6); dim([Z(11.2, 9), Z(12.34, 9)], 8.463, 'z', -30);
  dim([X(.22), X(5.76)], Z(0), 'x', -30); dim([X(5.98), X(8.83)], Z(-.08, 9), 'x', -30); dim([0, 8.463], Z(-.08, 9), 'x', -78);
  dim([X(.22), X(3.33)], Z(12.17), 'x', 30); dim([X(3.48), X(5.76)], Z(12.17), 'x', 30); dim([X(5.98), X(8.83)], Z(12.4, 9), 'x', 30);
  const scale = [0, 1, 2, 3, 4].map((i) => `<rect x="${i * .3048 * S}" y="0" width="${.3048 * S}" height="7" fill="${i % 2 ? '#fff' : '#2f2a26'}" stroke="#2f2a26" stroke-width=".8"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}">
<defs><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#f0eeea"/><line x1="0" y1="0" x2="0" y2="10" stroke="#c9c3ba" stroke-width="2"/></pattern>
<style>text{font-family:Inter,-apple-system,Helvetica,Arial,sans-serif;text-anchor:middle;dominant-baseline:middle}.r{font-size:12.5px;font-weight:700;fill:#3b322b;letter-spacing:.4px}.s{font-size:11px;fill:#7d6a58}.d{font-size:12px;fill:#6d5c4c}.f{font-size:9.5px;fill:#7d6a58}.dm{font-size:11.5px;fill:#a0522d;font-weight:600}.dl{stroke:#a0522d;stroke-width:1}.dt{stroke:#a0522d;stroke-width:1.4}.l{text-anchor:start}</style></defs>
<rect width="100%" height="100%" fill="#fbf8f3"/>
<text class="l" x="${PADL - 20}" y="44" style="font-size:24px;font-weight:700;fill:#2f2a26">Plan ${PLAN_B ? 'B' : 'A'} — 21st-floor apartment (flats 01 + 02 combined)</text>
<text class="l" x="${PADL - 20}" y="74" style="font-size:13px;fill:#6d5c4c">Clear inside sizes in feet and inches, length × width. Walls from the builder's brochure; furniture as placed in the 3D model now. Check all sizes on site.</text>
${g.join('\n')}
<g transform="translate(${W - 95},${PADT + 70})"><circle r="30" fill="none" stroke="#2f2a26"/><path d="M0 -26 L9 8 L0 2 L-9 8Z" fill="#2f2a26"/><text y="-40" style="font-weight:700;font-size:15px">N</text></g>
<g transform="translate(${W - 150},${PADT + 160})"><text class="l" x="0" y="-10" style="font-size:11px;fill:#6d5c4c">Scale (5 ft)</text>${scale}</g>
<g transform="translate(${PADL - 20},${Hh - 46})" style="font-size:12px"><rect width="22" height="12" fill="#2f2a26"/><text class="l" x="30" y="7">Wall</text><rect x="90" width="22" height="12" fill="#dcecf3" stroke="#5f8796"/><text class="l" x="120" y="7">Window / sliding door</text><path d="M290 12 A22 22 0 0 1 312 -10" fill="none" stroke="#6b4a2f" stroke-dasharray="4 3"/><line x1="290" y1="12" x2="290" y2="-10" stroke="#6b4a2f" stroke-width="2"/><text class="l" x="322" y="7">Door swing</text><rect x="420" width="22" height="12" fill="url(#hatch)"/><text class="l" x="450" y="7">AV shaft (no access)</text><text class="l" x="620" y="7" style="fill:#6d5c4c">West = sea and mangroves · East = city · Lobby width is approximate</text></g>
</svg>`;
}
