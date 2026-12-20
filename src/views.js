// What you see from the 21st floor: Arabian Sea + mangroves to the west, city to the east.
// Painted on half-cylinders. A ground point d metres away sits at y = eye - R * ALT / d.
import * as THREE from 'three';
import { rnd, reseed } from './textures.js';
import { LOW, LITE } from './device.js';

const R = 70, ALT = 65, EYE = 1.65, TOP = 110, BOT = -130, W = 4096, HH = 2048, PX = HH / (TOP - BOT), AX = W / Math.PI;
const rr = (a, b) => a + (b - a) * rnd(), Y = (y) => (TOP - y) * PX, gy = (d, h = 0) => Y(EYE + (R * (h - ALT)) / d), HZ = Y(EYE);
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString();

const LOOK = {
  day: { sky: ['#5f9fd0', '#a9cde4', '#e6eeee'], haze: '#dbe6e8', sea: ['#a9c8d1', '#4f8fa4', '#4b7f86'], mang: ['#5c7a4c', '#39592f', '#7c9a55'], mud: '#9c8d6f', bld: ['#e9e2d6', '#d8cdbd', '#c9b8a2', '#cfd6d8', '#e3cfb6', '#b9c2c4'], win: '#5f7684', ground: '#8b9478', lit: 0, light: 1 },
  golden: { sky: ['#6f8fb4', '#f0b27c', '#ffdc9f'], haze: '#f7cf9c', sea: ['#f5c58a', '#b98a6c', '#6a6a6c'], mang: ['#6f6a3c', '#47482a', '#a08646'], mud: '#a8835a', bld: ['#f3c795', '#e2ad7c', '#cf9a70', '#d9b99a', '#f0b981', '#b79a86'], win: '#7b6a62', ground: '#8f8058', lit: .12, light: 1 },
  evening: { sky: ['#0b1226', '#27305a', '#8a5c6a'], haze: '#4d4560', sea: ['#5b4d66', '#1d2740', '#111a2b'], mang: ['#141e1c', '#0b1312', '#1c2a24'], mud: '#1f2430', bld: ['#2a2d3f', '#23273a', '#31324a', '#1d2133', '#2c2a3c', '#34344c'], win: '#151a2a', ground: '#12161f', lit: .5, light: .5 },
};
const DIV = LITE ? 4 : LOW ? 2 : 1; // phones paint the panoramas at half size (light mode: a quarter), in the same 4096-wide units
function sheet() { const c = document.createElement('canvas'); c.width = W / DIV; c.height = HH / DIV; const g = c.getContext('2d'); g.scale(1 / DIV, 1 / DIV); return [c, g]; }
function sky(g, L) {
  const s = g.createLinearGradient(0, 0, 0, HZ); s.addColorStop(0, L.sky[0]); s.addColorStop(.62, L.sky[1]); s.addColorStop(1, L.sky[2]); g.fillStyle = s; g.fillRect(0, 0, W, HZ + 2);
  g.save(); g.filter = 'blur(14px)';
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = HZ * rr(.45, .95), w = rr(120, 480); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(255,250,240,${.1 * L.light})`; g.beginPath(); g.ellipse(x + rr(-.5, .5) * w, y + rr(-9, 9), w * rr(.2, .5), rr(5, 18), 0, 0, 7); g.fill(); } }
  g.restore();
}
function paintSea(mood) {
  const [c, g] = sheet(), L = LOOK[mood]; reseed(4242); sky(g, L);
  const sx = W * .42, shore = (x) => 420 + 90 * Math.sin(x / 520) + 45 * Math.sin(x / 190 + 1) + 14 * Math.sin(x / 47);
  if (mood === 'golden') { const y = HZ - 19 * PX, q = g.createRadialGradient(sx, y, 0, sx, y, 620); q.addColorStop(0, 'rgba(255,250,224,1)'); q.addColorStop(.045, 'rgba(255,240,190,1)'); q.addColorStop(.07, 'rgba(255,205,130,.6)'); q.addColorStop(1, 'rgba(255,180,100,0)'); g.fillStyle = q; g.fillRect(0, 0, W, HZ); }
  const s = g.createLinearGradient(0, HZ, 0, gy(250)); s.addColorStop(0, L.sea[0]); s.addColorStop(.25, L.sea[1]); s.addColorStop(1, L.sea[2]); g.fillStyle = s; g.fillRect(0, HZ, W, HH);
  for (let i = 0; i < 9000; i++) { // swell, foreshortened toward the horizon
    const d = 300 / Math.pow(rr(.04, 1), 1), y = gy(d), w = rr(6, 30) * 300 / d + 3; g.fillStyle = rnd() < .5 ? `rgba(255,255,255,${.13 * L.light})` : 'rgba(10,35,50,.1)'; g.fillRect(rnd() * W, y, w, Math.max(1, 420 / d));
  }
  if (mood !== 'day') for (let i = 0; i < 2600; i++) { const t = rnd(), y = HZ + t * (gy(300) - HZ), sp = 24 + t * 190; g.fillStyle = mood === 'golden' ? `rgba(255,236,180,${rr(.2, .75)})` : `rgba(190,170,190,${rr(.03, .14)})`; g.fillRect(sx + (rnd() + rnd() - 1) * sp, y, rr(5, 26), rr(1, 2.6)); }
  // far headland and a few boats
  g.fillStyle = mix(L.haze, L.mang[1], .35); g.beginPath(); g.moveTo(W * .8, HZ + 1); for (let x = W * .8; x <= W; x += 14) g.lineTo(x, HZ - 12 * Math.sin((x - W * .8) / (W * .4) * Math.PI) - 2 * Math.sin(x / 31)); g.lineTo(W, HZ + 1); g.fill();
  for (let i = 0; i < 9; i++) { const d = rr(700, 2600), x = rnd() * W, y = gy(d), k = 1400 / d; g.fillStyle = mood === 'evening' ? '#ffd48a' : '#f7f3ea'; g.fillRect(x, y - 2 * k, 9 * k, 2 * k); g.fillRect(x + 3 * k, y - 5 * k, 3 * k, 3 * k); }
  // tidal flat, then mangrove canopy from far to near
  g.beginPath(); g.moveTo(0, HH); for (let x = 0; x <= W; x += 6) g.lineTo(x, gy(shore(x) + 24)); g.lineTo(W, HH); g.fillStyle = L.mud; g.fill();
  g.strokeStyle = `rgba(255,255,255,${.5 * L.light})`; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 6) g.lineTo(x, gy(shore(x) + 27)); g.stroke();
  const creek = (d, x) => { for (const [a, b, f, w] of [[W * .34, 330, .014, 13], [W * .72, 420, .011, 17], [W * .06, 240, .016, 9]]) { if (Math.abs(x - a - b * Math.sin(d * f)) < w * AX / d * .5) return true; } return false; };
  for (let d = 560; d > 34; d *= .988) {
    const k = AX / d, step = 2.5 * k, y = gy(d), n = W / step;
    for (let i = 0; i < n; i++) {
      const x = (i + rnd()) * step; if (d > shore(x) || rnd() < .04) continue;
      if (creek(d, x)) { g.fillStyle = mix(L.sea[1], L.sea[0], .35); g.fillRect(x - step, y - 3 * PX * R / d * .3, step * 2, 200 / d + 5); continue; }
      const t = rr(0, 1), col = t < .5 ? mix(mix(L.mang[1], '#0c1a10', .35), L.mang[0], t * 2) : mix(L.mang[0], L.mang[2], (t - .5) * 1.5), r = rr(1, 2.3) * k, h = rr(.8, 2) * R * PX / d * 1.3;
      g.fillStyle = mix(col, L.haze, d / 1300); g.beginPath(); g.ellipse(x, y, r, h, 0, 0, 7); g.fill();
      if (d < 330 && rnd() < .6) { g.fillStyle = mix(L.mang[2], L.haze, .12); g.globalAlpha = .35; g.beginPath(); g.ellipse(x - r * .25, y - h * .35, r * .5, h * .4, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
  }
  return c;
}
function paintCity(mood) {
  const [c, g] = sheet(), L = LOOK[mood]; reseed(977); sky(g, L);
  const s = g.createLinearGradient(0, HZ, 0, HH); s.addColorStop(0, L.haze); s.addColorStop(.08, mix(L.haze, L.ground, .6)); s.addColorStop(.3, L.ground); g.fillStyle = s; g.fillRect(0, HZ, W, HH);
  g.fillStyle = mix(L.haze, L.sky[1], .45); g.beginPath(); g.moveTo(0, HZ + 4); for (let x = 0; x <= W; x += 10) g.lineTo(x, HZ - 16 - 13 * Math.sin(x / 330) - 8 * Math.sin(x / 121 + 2)); g.lineTo(W, HZ + 4); g.fill(); // hills
  for (let d = 3600; d > 120; d *= .9) {
    const haze = Math.min(.9, Math.pow(d / 3300, .8)), k = AX / d, v = R * PX / d, base = gy(d);
    const trees = Math.min(2600, W / (2.2 * k)); for (let i = 0; i < trees; i++) { g.fillStyle = mix(rnd() < .5 ? L.mang[0] : L.mang[1], L.haze, haze); g.beginPath(); g.ellipse(rnd() * W, base + rr(-3, 3) * v, rr(1.6, 4.4) * k, rr(1.5, 4.5) * v, 0, 0, 7); g.fill(); }
    let x = -rnd() * 60 * k;
    while (x < W) {
      const tower = rnd() < (d > 500 ? .22 : .08), w = rr(16, tower ? 30 : 42), bh = tower ? rr(60, 150) : rr(14, 34), gap = rr(4, d < 600 ? 80 : 34);
      if (rnd() < (d < 260 ? .5 : .82)) {
        const col = mix(L.bld[Math.floor(rnd() * 6)], L.haze, haze), top = gy(d, bh), px = w * k, hpx = base - top, side = px * rr(.16, .34), lft = x < W / 2;
        g.fillStyle = col; g.fillRect(x, top, px, hpx); g.fillStyle = `rgba(20,22,34,${.26 * (1 - haze)})`; g.fillRect(lft ? x + px - side : x, top, side, hpx);
        if (bh < ALT && d < 1200) { g.fillStyle = mix(col, '#ffffff', .12 * L.light); const rt = gy(d + 16, bh) - top; g.beginPath(); g.moveTo(x, top); g.lineTo(x + px, top); g.lineTo(x + px * .96, top + rt); g.lineTo(x + px * .04, top + rt); g.fill(); g.fillStyle = mix('#33343a', L.haze, haze); g.fillRect(x + px * .3, top + rt - 3 * v, 4 * k, 3 * v + 1); }
        const fl = 3.2 * v, cw = 3.6 * k; // windows
        if (fl > 2.6) for (let yy = top + fl * .35; yy < base - fl * .5; yy += fl) for (let xx = x + cw * .3; xx < x + px - cw * .5; xx += cw) {
          const on = rnd() < L.lit; g.fillStyle = on ? ['#ffd287', '#ffe6b8', '#f7b566', '#dfe8ff'][Math.floor(rnd() * 3.3)] : mix(L.win, L.haze, haze); g.globalAlpha = on ? rr(.5, 1) : .7; g.fillRect(xx, yy, cw * .56, fl * .5);
        } else if (L.lit > .2) for (let i = 0; i < hpx * px * .05; i++) { g.fillStyle = '#ffd08a'; g.globalAlpha = rr(.2, .9); g.fillRect(x + rnd() * px, top + rnd() * hpx, 1.6, 1.6); }
        g.globalAlpha = 1; if (tower && L.lit > .2) { g.fillStyle = '#ff5a48'; g.fillRect(x + px / 2, top - 4, 3, 3); }
      }
      x += (w + gap) * k;
    }
    if (d < 420 && d > 375 || d < 190 && d > 170) { // a road with traffic
      const rh = gy(d - 12) - base; g.fillStyle = mix('#55565a', L.haze, mood === 'evening' ? .1 : .25); g.fillRect(0, base, W, rh); g.fillStyle = 'rgba(255,255,255,.4)'; for (let q = 0; q < W; q += 9 * k) g.fillRect(q, base + rh / 2, 4 * k, 1.5);
      for (let i = 0; i < 110; i++) { const lane = rnd() < .5; g.fillStyle = L.lit > .2 ? (lane ? '#fff0cc' : '#ff4b38') : ['#f2f2f2', '#2d3035', '#b8352c', '#e4c23c', '#8d9499'][Math.floor(rnd() * 5)]; g.fillRect(rnd() * W, base + rh * (lane ? .2 : .65), 4 * k, rh * .16); }
    }
  }
  for (let i = 0; i < 15000; i++) { const d = 125 - 85 * Math.pow(i / 15000, .7); g.fillStyle = mix(rnd() < .55 ? mix(L.mang[1], '#0c1a10', .3) : L.mang[1], L.mang[rnd() < .6 ? 0 : 2], rnd()); if (gy(d) < HH + 80) { g.beginPath(); g.ellipse(rnd() * W, gy(d), rr(.7, 2) * AX / d, rr(.6, 1.7) * R * PX / d, 0, 0, 7); g.fill(); } }
  return c;
}
const cache = {};
const tex = (side, mood) => (cache[side + mood] ||= (() => { const c = side === 'sea' ? paintSea(mood) : paintCity(mood), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 1 : 4; return t; })());
const forget = (mood) => { for (const k of Object.keys(cache)) if (!k.endsWith(mood)) { cache[k].dispose(); delete cache[k]; } }; // keep only the panoramas of the current mood

export function buildViews(scene) {
  const G = new THREE.Group(), mats = {};
  for (const [side, s] of [['sea', -1], ['city', 1]]) {
    const n = 48, p = [], uv = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, x = 4.5 - s * -R * Math.cos(a), z = 6 + s * R * Math.sin(a); p.push(x, BOT, z, x, TOP, z); uv.push(i / n, 0, i / n, 1); if (i < n) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    mats[side] = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); const m = new THREE.Mesh(g, mats[side]); m.frustumCulled = false; G.add(m);
  }
  scene.add(G);
  return { group: G, set(mood, k) { forget(mood); for (const s of ['sea', 'city']) { mats[s].map = tex(s, mood); mats[s].color.setScalar(k); mats[s].needsUpdate = true; } }, sky: (mood) => LOOK[mood].sky[0] };
}
