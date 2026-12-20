// Every texture in the app is painted here on a canvas. No external images.
import * as THREE from 'three';
import { STATUE } from './statue.js';
import { PHONE, LOW, scaleFor } from './device.js';

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const reseed = (s) => { seed = s; };
const rr = (a, b) => a + (b - a) * rnd();

function canvas(w, h = w) { // drawing code always works in full-size units; on phones the canvas itself is smaller and scaled
  const k = scaleFor(w, h), c = document.createElement('canvas'); c.width = Math.round(w / k); c.height = Math.round(h / k);
  const g = c.getContext('2d'); if (k > 1) g.scale(1 / k, 1 / k);
  return [c, g];
}
function tex(c, { size = 1, sizeY = size, srgb = true, repeat = true, keep = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / sizeY); }
  t.anisotropy = LOW ? 2 : 8;
  return t;
}
const cache = new Map();
const memo = (key, f) => { if (!cache.has(key)) { reseed(11 + key.length * 97); cache.set(key, f()); } return cache.get(key); };

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const shade = (hex, k, a = 1) => {
  const [r, g, b] = rgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `rgba(${r},${g},${b},${a})`;
};

// Soft cloud noise: small random bitmap scaled up with smoothing.
function clouds(g, x, y, w, h, color, alpha, n) {
  const [c, k] = canvas(n); const im = k.createImageData(n, n); const [r, gg, b] = rgb(color);
  for (let i = 0; i < n * n; i++) {
    im.data.set([r, gg, b, Math.pow(rnd(), 1.6) * 255 * alpha], i * 4);
  }
  k.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(c, 1, 1, n - 2, n - 2, x, y, w, h);
}

/* ---------- wood ---------- */
export const WOODS = {
  walnut: { name: 'Warm walnut', base: '#93694a' },
  smoked: { name: 'Dark walnut', base: '#50362a' },
  teak: { name: 'Honey teak', base: '#ad7a48' },
  oak: { name: 'Light oak', base: '#d2b088' },
  ash: { name: 'Greige ash', base: '#b39a7c' },
  ebony: { name: 'Charcoal oak', base: '#37322e' },
};
function grain(g, x, y, w, h, base, n = 1) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const lines = Math.round(w * 0.62 * n);
  for (let i = 0; i < lines; i++) {
    const px = x + rnd() * w, amp = rr(0.5, 5), ph = rnd() * 6.28, f = rnd() < 0.6 ? 1 : 2;
    const dark = rnd() < 0.62;
    g.strokeStyle = shade(base, dark ? rr(0.55, 0.85) : rr(1.08, 1.28), rr(0.05, 0.26));
    g.lineWidth = rr(0.5, 2.4);
    for (const off of [-w, 0, w]) {
      if (Math.abs(px + off - x - w / 2) > w / 2 + 8) continue;
      g.beginPath();
      for (let j = 0; j <= 24; j++) {
        const t = j / 24, xx = px + off + Math.sin(t * 6.2832 * f + ph) * amp;
        j ? g.lineTo(xx, y + t * h) : g.moveTo(xx, y);
      }
      g.stroke();
    }
  }
  // pores
  for (let i = 0; i < (w * h) / 700; i++) {
    g.fillStyle = shade(base, 0.45, rr(0.08, 0.28));
    g.fillRect(x + rnd() * w, y + rnd() * h, 1, rr(4, 18));
  }
  g.restore();
}
export const wood = (tone) => memo('wood:' + tone, () => {
  const base = WOODS[tone].base, [c, g] = canvas(1024);
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 14; i++) { // broad tonal bands, as in crown-cut veneer
    const x = rnd() * 1024, w = rr(30, 130), gr = g.createLinearGradient(x - w, 0, x + w, 0);
    const col = rnd() < 0.5 ? 0.8 : 1.14;
    gr.addColorStop(0, shade(base, col, 0)); gr.addColorStop(0.5, shade(base, col, 0.3)); gr.addColorStop(1, shade(base, col, 0));
    g.fillStyle = gr; g.fillRect(x - w, 0, w * 2, 1024);
  }
  grain(g, 0, 0, 1024, 1024, base);
  return tex(c, { size: 1.1, sizeY: 2.2 });
});

/* ---------- floors ---------- */
const planks = (tone) => {
  const base = WOODS[tone].base, S = 2048, [c, g] = canvas(S), n = 12, pw = S / n;
  for (let i = 0; i < n; i++) {
    const cut = rr(0.1, 0.9) * S;
    for (const [y, h] of [[0, cut], [cut, S - cut]]) {
      const k = rr(0.86, 1.12), b = '#' + rgb(base).map((v) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join('');
      g.fillStyle = b; g.fillRect(i * pw, y, pw, h); grain(g, i * pw, y, pw, h, b, 0.8);
      g.fillStyle = 'rgba(30,18,8,.5)'; g.fillRect(i * pw, y, pw, 2);
    }
    g.fillStyle = 'rgba(30,18,8,.5)'; g.fillRect(i * pw, 0, 2, S);
  }
  return tex(c, { size: 2.2 });
};
function vein(g, x, y, w, h, color, width, alpha) {
  let px = x + rnd() * w, py = y - 10, a = rr(0.5, 2.6);
  g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    a += rr(-0.35, 0.35); const nx = px + Math.cos(a) * h / 50, ny = py + Math.abs(Math.sin(a)) * h / 42 + 1;
    g.globalAlpha = alpha * rr(0.35, 1); g.lineWidth = width * rr(0.4, 1.4);
    g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny;
    if (py > y + h) break;
  }
  g.globalAlpha = 1;
}
function marbleSlab(g, x, y, w, h, base, dark, light, strength = 1) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = base; g.fillRect(x, y, w, h);
  clouds(g, x, y, w, h, dark, 0.26 * strength, 8); clouds(g, x, y, w, h, light, 0.55, 7);
  clouds(g, x, y, w, h, dark, 0.12 * strength, 22);
  for (let i = 0; i < 5; i++) { g.filter = 'blur(5px)'; vein(g, x, y, w, h, dark, 10, 0.22 * strength); }
  g.filter = 'none';
  for (let i = 0; i < 7; i++) vein(g, x, y, w, h, i % 3 ? dark : light, 1.6, 0.4 * strength);
  g.restore();
}
const marbleFloor = () => {
  const S = 2048, [c, g] = canvas(S), n = 2, p = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    marbleSlab(g, i * p, j * p, p, p, '#e2d4bf', '#a5835f', '#f5ecdd');
    g.fillStyle = 'rgba(140,118,92,.42)'; g.fillRect(i * p, j * p, p, 2.5); g.fillRect(i * p, j * p, 2.5, p);
  }
  return tex(c, { size: 2.4 });
};
const terrazzo = () => {
  const S = 2048, [c, g] = canvas(S); g.fillStyle = '#ddd6ca'; g.fillRect(0, 0, S, S);
  const cols = ['#a89a88', '#8c8378', '#f4efe6', '#c19a78', '#6f6a62', '#cdbfa9'];
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * S, y = rnd() * S, r = Math.pow(rnd(), 2.4) * 17 + 2.5, n = 5 + Math.floor(rnd() * 3), a0 = rnd() * 6;
    g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.globalAlpha = rr(0.5, 0.95); g.beginPath();
    for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 6.283, q = r * rr(0.6, 1.1); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.fill();
  }
  g.globalAlpha = 1;
  return tex(c, { size: 1.8 });
};
export const FLOORS = {
  marble: { name: 'Cream marble', rough: 0.2, refl: 0.5, make: marbleFloor, chip: '#e9dfcf' },
  oak: { name: 'Light oak', rough: 0.5, refl: 0.14, make: () => planks('oak'), chip: '#d2b088' },
  walnut: { name: 'Walnut plank', rough: 0.45, refl: 0.16, make: () => planks('walnut'), chip: '#93694a' },
  terrazzo: { name: 'Matte terrazzo', rough: 0.65, refl: 0.06, make: terrazzo, chip: '#cfc6b8' },
};
export const floorTex = (k) => memo('floor:' + k, FLOORS[k].make);

// Hand-glazed wall tiles: colour map + relief map
export const TILES = {
  olive: { name: 'Olive capsule', c: '#7c8a60', cap: true }, forest: { name: 'Forest zellige', c: '#46613f' }, sand: { name: 'Sand capsule', c: '#cbb48f', cap: true }, mist: { name: 'Mist zellige', c: '#b4c0b6' }, ink: { name: 'Deep green capsule', c: '#33463a', cap: true },
};
export const tile = (key) => memo('tile:' + key, () => {
  const { c: base, cap } = TILES[key], S = 1024, [c, g] = canvas(S), [b, k] = canvas(S), nx = cap ? 12 : 6, ny = cap ? 4 : 6, w = S / nx, h = S / ny;
  g.fillStyle = shade(base, .78); g.fillRect(0, 0, S, S); k.fillStyle = '#222'; k.fillRect(0, 0, S, S);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = i * w + 3, y = j * h + 3, W = w - 6, HH = h - 6, r = cap ? 7 : 6, v = rr(.84, 1.14), gr = g.createLinearGradient(x, y, x + W * .4, y + HH);
    gr.addColorStop(0, shade(base, v * 1.12)); gr.addColorStop(.5, shade(base, v)); gr.addColorStop(1, shade(base, v * .86));
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, W, HH, r); g.fill(); k.fillStyle = `rgb(${150 + rr(-14, 14)},150,150)`; k.beginPath(); k.roundRect(x, y, W, HH, r); k.fill();
    if (cap) for (let q = 0; q < 5; q++) { // raised lozenge inside each tile
      const m = 13 + q * 3.2; k.fillStyle = `rgb(${150 + q * 22},${150 + q * 22},${150 + q * 22})`; k.beginPath(); k.roundRect(x + m, y + m, W - 2 * m, HH - 2 * m, (W - 2 * m) / 2); k.fill();
      if (!q) { g.strokeStyle = shade(base, .62, .65); g.lineWidth = 3; g.beginPath(); g.roundRect(x + m, y + m, W - 2 * m, HH - 2 * m, (W - 2 * m) / 2); g.stroke(); }
    } else { k.save(); k.beginPath(); k.rect(x, y, W, HH); k.clip(); clouds(k, x, y, W, HH, '#ffffff', .5, 6); k.restore(); clouds(g, x, y, W, HH, '#ffffff', .12, 7); }
  }
  const size = cap ? { size: .62, sizeY: .62 } : { size: .6 }; return { map: tex(c, size), bump: tex(b, { ...size, srgb: false }) };
});
export const gingham = () => memo('gingham', () => {
  const [c, g] = canvas(128); g.fillStyle = '#f3ecdd'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(92,102,58,.55)'; g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64); return tex(c, { size: .07 });
});
export const block = () => memo('block', () => { // small block-print sprigs
  const [c, g] = canvas(256); g.fillStyle = '#efe5d3'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b4653d';
  for (const [x, y] of [[64, 64], [192, 192]]) for (let a = 0; a < 6; a++) { g.save(); g.translate(x, y); g.rotate(a * 1.047); g.beginPath(); g.ellipse(0, -26, 9, 20, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#7d8a55'; for (const [x, y] of [[192, 64], [64, 192]]) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); } return tex(c, { size: .12 });
});

export const STONES = {
  calacatta: { name: 'Gold-veined marble', c: ['#ece4d8', '#b8966a', '#fbf7f0'] },
  cream: { name: 'Cream quartzite', c: ['#ddcdb5', '#b59c7c', '#f2e8d8'] },
  white: { name: 'White marble', c: ['#eeece8', '#a9a7a4', '#ffffff'] },
  travertine: { name: 'Travertine', c: ['#cfb898', '#a1835f', '#e5d5bb'] },
  charcoal: { name: 'Charcoal stone', c: ['#46423e', '#23211f', '#6f6963'] },
};
export const stone = (k) => memo('stone:' + k, () => {
  const [c, g] = canvas(1024); marbleSlab(g, 0, 0, 1024, 1024, ...STONES[k].c, 0.8); return tex(c, { size: 2.6 });
});

/* ---------- bathroom surfaces ---------- */
export const BATHS = { sandstone: { name: 'Sand terrazzo' }, limestone: { name: 'Ribbed limestone' }, tadelakt: { name: 'Warm tadelakt' }, microcement: { name: 'Greige microcement' }, zellige: { name: 'Sage zellige' }, slate: { name: 'Smoked slate' } };
export const bathWall = (key) => memo('bath:' + key, () => {
  if (key === 'zellige') return tile('mist');
  const S = 1024, [c, g] = canvas(S), [b, k] = canvas(S), base = { limestone: '#cfc1ae', tadelakt: '#dcc7a6', microcement: '#cbc2b5', slate: '#5d5a55', sandstone: '#d6c6ae' }[key];
  g.fillStyle = base; g.fillRect(0, 0, S, S); k.fillStyle = '#808080'; k.fillRect(0, 0, S, S);
  if (key === 'limestone') {
    for (let i = 0; i < 170; i++) { g.fillStyle = shade(base, rnd() < .5 ? rr(.8, .95) : rr(1.05, 1.15), rr(.04, .15)); g.fillRect(0, rnd() * S, S, rr(1, 7)); }
    for (let y = 0; y < S; y += 14) { k.fillStyle = 'rgba(30,30,30,.55)'; k.fillRect(0, y, S, 2.6); k.fillStyle = 'rgba(210,210,210,.3)'; k.fillRect(0, y + 2.6, S, 2); }
    for (const x of [0, S / 2]) { g.fillStyle = shade(base, .6, .6); g.fillRect(x - 1.5, 0, 3, S); k.fillStyle = '#151515'; k.fillRect(x - 1.5, 0, 3, S); }
  } else if (key === 'tadelakt') {
    for (let i = 0; i < 46; i++) { g.strokeStyle = shade(base, rr(.88, 1.12), rr(.08, .18)); g.lineWidth = rr(18, 60); g.beginPath(); g.arc(rnd() * S, rnd() * S, rr(70, 220), rnd() * 6, rnd() * 6 + rr(.8, 2)); g.stroke(); }
    clouds(k, 0, 0, S, S, '#ffffff', .25, 14);
  } else if (key === 'sandstone') { // warm sandy terrazzo: fine speckle plus a few larger chips
    for (let i = 0; i < 16000; i++) { g.fillStyle = shade(base, rr(.72, 1.2), rr(.15, .4)); g.fillRect(rnd() * S, rnd() * S, rr(1, 2.4), rr(1, 2.4)); }
    for (let i = 0; i < 900; i++) { g.fillStyle = shade(base, rnd() < .5 ? rr(.6, .8) : rr(1.08, 1.2), .5); g.beginPath(); g.arc(rnd() * S, rnd() * S, rr(1.5, 4), 0, 7); g.fill(); }
    clouds(k, 0, 0, S, S, '#ffffff', .12, 20);
  } else if (key === 'microcement') {
    for (let i = 0; i < 7000; i++) { g.fillStyle = shade(base, rr(.8, 1.15), .22); g.fillRect(rnd() * S, rnd() * S, 1.6, 1.6); }
  } else {
    for (let i = 0; i < 110; i++) { g.fillStyle = shade(base, rr(.7, 1.45), rr(.05, .16)); g.fillRect(0, rnd() * S, S, rr(1, 4)); }
    clouds(k, 0, 0, S, S, '#ffffff', .35, 18);
  }
  for (const n of [9, 24, 60]) clouds(g, 0, 0, S, S, key === 'slate' ? '#9a948b' : '#8d7a62', key === 'tadelakt' ? .13 : .07, n);
  return { map: tex(c, { size: 2.4 }), bump: tex(b, { size: 2.4, srgb: false }) };
});
export const floral = () => memo('floral', () => { // cream plaster with hand-painted gold sprigs, for the arched headwall (2.4 x 1.4 m)
  const W = 1024, Hh = 614, [c, g] = canvas(W, Hh); g.fillStyle = '#f3e8d3'; g.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rr(0, 1) > .5 ? '255,248,232' : '170,140,100'},${rr(.015, .05)})`; g.beginPath(); g.arc(rr(0, W), rr(0, Hh), rr(8, 40), 0, 7); g.fill(); }
  const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = rnd() > .4 ? '#c9983f' : '#dcb45e'; g.globalAlpha = rr(.7, .95); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * .55, -s * .42, s * 1.3, 0); g.quadraticCurveTo(s * .55, s * .42, 0, 0); g.fill(); g.restore(); };
  const flower = (x, y, s) => { g.save(); g.translate(x, y); g.globalAlpha = .9; g.fillStyle = '#d6a64d'; for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.beginPath(); g.ellipse(s * .55, 0, s * .55, s * .3, 0, 0, 7); g.fill(); } g.fillStyle = '#9d6f2a'; g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); g.restore(); };
  const branch = (x0, y0, ang, len, s) => {
    let x = x0, y = y0, a = ang; const n = Math.round(len / 16); g.strokeStyle = '#b98b3b'; g.globalAlpha = .85; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y);
    const pts = []; for (let i = 0; i < n; i++) { a += rr(-.16, .16); x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); pts.push([x, y, a]); } g.stroke(); g.globalAlpha = 1;
    pts.forEach(([px, py, pa], i) => { if (i % 2) return; const k = s * (1 - i / n * .45); leaf(px, py, pa + 1 + rr(-.3, .3), k); leaf(px, py, pa - 1 + rr(-.3, .3), k); if (i % 5 === 0) flower(px, py, k * .8); });
    flower(x, y, s * .8);
  };
  for (let i = 0; i < 16; i++) branch(rr(40, W - 40), Hh + 10, -Math.PI / 2 + rr(-.6, .6), rr(260, 520), rr(20, 30)); // up from the base
  for (let i = 0; i < 8; i++) { branch(-10, rr(60, Hh - 80), rr(-.5, .3), rr(200, 380), rr(18, 26)); branch(W + 10, rr(60, Hh - 80), Math.PI + rr(-.3, .5), rr(200, 380), rr(18, 26)); }
  for (let i = 0; i < 7; i++) branch(rr(150, W - 150), -10, Math.PI / 2 + rr(-.6, .6), rr(160, 300), rr(17, 24));
  return tex(c, { repeat: false });
});
export const cinema = () => memo('cinema', () => { // a night-sea film still, letterboxed
  const W = 1024, Hh = 576, [c, g] = canvas(W, Hh), gr = g.createLinearGradient(0, 0, 0, Hh * .62);
  [[0, '#0d1b2e'], [.55, '#2c4a6b'], [.85, '#d98a4a'], [1, '#f6c27a']].forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  const hy = Hh * .62, sg = g.createLinearGradient(0, hy, 0, Hh); sg.addColorStop(0, '#6d6a74'); sg.addColorStop(.25, '#1f3248'); sg.addColorStop(1, '#08121f'); g.fillStyle = sg; g.fillRect(0, hy, W, Hh - hy);
  const rg = g.createRadialGradient(W * .62, hy, 4, W * .62, hy, 150); rg.addColorStop(0, 'rgba(255,230,160,1)'); rg.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, Hh);
  g.strokeStyle = 'rgba(255,214,150,.5)'; for (let i = 0; i < 40; i++) { g.lineWidth = rr(1, 3); const y = hy + 6 + i * 5.5, w = rr(20, 90) * (1 + i / 20); g.beginPath(); g.moveTo(W * .62 - w + rr(-12, 12), y); g.lineTo(W * .62 + w + rr(-12, 12), y); g.stroke(); }
  g.fillStyle = '#0a0e14'; g.beginPath(); g.moveTo(W * .22, hy + 20); g.lineTo(W * .36, hy + 20); g.lineTo(W * .33, hy + 34); g.lineTo(W * .25, hy + 34); g.fill(); g.fillRect(W * .292, hy - 70, 3, 90); g.beginPath(); g.moveTo(W * .295, hy - 68); g.lineTo(W * .34, hy + 14); g.lineTo(W * .295, hy + 14); g.fill();
  g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh * .125); g.fillRect(0, Hh * .875, W, Hh * .125); return tex(c, { repeat: false });
});
export const glint = () => memo('glint', () => { // soft diagonal sheen so a mirror reads as glass
  const [c, g] = canvas(256), gr = g.createLinearGradient(0, 0, 256, 256);
  gr.addColorStop(0, '#a29d94'); gr.addColorStop(.35, '#d9d3c6'); gr.addColorStop(.5, '#f1ecdf'); gr.addColorStop(.62, '#cfc8ba'); gr.addColorStop(1, '#8f8a82');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return tex(c, { repeat: false });
});
export const rock = () => memo('rock', () => { // rough, honed sandstone: fine mottling, no large shapes
  const S = 1024, [c, g] = canvas(S), [b, k] = canvas(S); g.fillStyle = '#b09672'; g.fillRect(0, 0, S, S); k.fillStyle = '#808080'; k.fillRect(0, 0, S, S);
  for (const n of [8, 20, 48, 110]) { clouds(g, 0, 0, S, S, '#5e4930', .16, n); clouds(g, 0, 0, S, S, '#e9d4ad', .1, n); clouds(k, 0, 0, S, S, '#ffffff', .4, n); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = shade('#8a7152', rr(.7, 1.3), .3); g.fillRect(rnd() * S, rnd() * S, rr(1, 3), rr(1, 3)); }
  return { map: tex(c, { size: 1.2 }), bump: tex(b, { size: 1.2, srgb: false }) };
});
export const pebbles = () => memo('pebbles', () => {
  const S = 512, [c, g] = canvas(S), [b, k] = canvas(S), pal = ['#3a3835', '#56524c', '#7b766d', '#9c9589', '#262524', '#bdb4a3', '#4a4540'];
  g.fillStyle = '#1f1e1d'; g.fillRect(0, 0, S, S); k.fillStyle = '#202020'; k.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * S, y = rnd() * S, r = rr(11, 25), a = rnd() * 3, col = pal[Math.floor(rnd() * pal.length)];
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const px = x + ox, py = y + oy; if (px < -r || px > S + r || py < -r || py > S + r) continue;
      const gr = g.createRadialGradient(px - r * .3, py - r * .3, 1, px, py, r); gr.addColorStop(0, shade(col, 1.25)); gr.addColorStop(1, shade(col, .72));
      g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, r, r * .78, a, 0, 7); g.fill();
      const kr = k.createRadialGradient(px, py, 1, px, py, r); kr.addColorStop(0, '#f0f0f0'); kr.addColorStop(1, '#3c3c3c'); k.fillStyle = kr; k.beginPath(); k.ellipse(px, py, r, r * .78, a, 0, 7); k.fill();
    }
  }
  return { map: tex(c, { size: .7 }), bump: tex(b, { size: .7, srgb: false }) };
});

/* ---------- neutral textures, multiplied by a material colour ---------- */
export const plaster = () => memo('plaster', () => {
  const [c, g] = canvas(512); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3; i++) clouds(g, 0, 0, 512, 512, '#b9ab98', 0.045, 10 + i * 22);
  // mirror for a seamless tile
  const [d, k] = canvas(1024);
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { k.save(); k.translate(512, 512); k.scale(sx, sy); k.drawImage(c, 0, 0); k.restore(); }
  return tex(d, { size: 3 });
});
export const FABRICS = { linen: 'Linen', boucle: 'Bouclé', velvet: 'Velvet' };
export const fabric = (k) => memo('fab:' + k, () => {
  const S = 512, [c, g] = canvas(S); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, S, S);
  if (k === 'linen') for (let i = 0; i < S; i += 3) {
    for (let j = 0; j < S; j += 3) {
      const v = Math.round(((i / 3 + j / 3) % 2 ? 212 : 248) + rr(-16, 7)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, j, 3, 3);
    }
  } else if (k === 'boucle') for (let i = 0; i < 9000; i++) {
    const v = Math.round(rr(226, 255)); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.4; g.beginPath();
    g.arc(rnd() * S, rnd() * S, rr(2, 6), rnd() * 6, rnd() * 6 + 3); g.stroke();
  } else clouds(g, 0, 0, S, S, '#b5b5b5', 0.4, 60);
  return tex(c, { size: k === 'boucle' ? 0.42 : 0.35 });
});
export const jute = () => memo('jute', () => {
  const [c, g] = canvas(512); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) for (let x = -16; x < 512; x += 16) {
    const v = Math.round(rr(205, 255)); g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.ellipse(x + ((y / 16) % 2) * 8 + 8, y + 8, 8.5, 5.5, 0.35, 0, 7); g.fill();
    g.strokeStyle = 'rgba(70,60,50,.3)'; g.stroke();
  }
  return tex(c, { size: 0.5 });
});
export const rings = () => memo('rings', () => {
  const S = 1024, [c, g] = canvas(S); g.fillStyle = '#ddd'; g.fillRect(0, 0, S, S);
  for (let r = 4; r < 520; r += 9) {
    g.strokeStyle = 'rgba(20,20,10,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke();
    const n = Math.max(8, Math.round(r * 0.5));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, v = Math.round(rr(185, 255)); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 6;
      g.beginPath(); g.arc(512, 512, r + 4.5, a, a + 4.6 / n); g.stroke();
    }
  }
  return tex(c, { repeat: false });
});
export const cane = () => memo('cane', () => {
  const [c, g] = canvas(256); g.fillStyle = '#6d4a2a'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#d6ac70'; g.lineWidth = 7;
  for (let i = 0; i < 256; i += 32) {
    for (const o of [6, 17]) { g.beginPath(); g.moveTo(i + o, 0); g.lineTo(i + o, 256); g.moveTo(0, i + o); g.lineTo(256, i + o); g.stroke(); }
  }
  g.strokeStyle = '#c0935a'; g.lineWidth = 3.5;
  for (let i = -256; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
  return tex(c, { size: 0.13 });
});
export const flutes = () => memo('flutes', () => {
  const [c, g] = canvas(64); const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(40,26,14,.75)'); gr.addColorStop(0.3, 'rgba(255,226,180,.34)'); gr.addColorStop(0.55, 'rgba(255,240,214,.5)'); gr.addColorStop(1, 'rgba(40,26,14,.75)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return tex(c, { size: 0.02 });
});
export const brushed = () => memo('brushed', () => {
  const [c, g] = canvas(512); g.fillStyle = '#eee'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { const v = Math.round(rr(190, 255)); g.fillStyle = `rgba(${v},${v},${v},.4)`; g.fillRect(0, rnd() * 512, 512, 1); }
  return tex(c, { size: 0.6 });
});

/* ---------- artwork ---------- */
function ridge(g, S, y, amp, color, f, ph) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, S);
  for (let x = 0; x <= S; x += 8) {
    const t = x / S;
    g.lineTo(x, y - amp * (0.62 * Math.sin(t * f + ph) + 0.28 * Math.sin(t * f * 2.3 + ph * 2) + 0.1 * Math.sin(t * f * 6.1 + ph)));
  }
  g.lineTo(S, S); g.fill();
}
function weaveOver(g, S) {
  for (let i = 0; i < S; i += 3) { g.fillStyle = `rgba(40,14,4,${rr(0.02, 0.11)})`; g.fillRect(i, 0, 1.3, S); g.fillRect(0, i, S, 1.3); }
}
export const ARTS = {
  terracotta: { name: 'Terracotta ridges', sky: ['#a9431f', '#dd8656'], r: ['#b86a44', '#8a4527', '#5c2c1c', '#a5714f', '#7d5a45'], sun: null },
  sage: { name: 'Sage hills', sky: ['#e9e4d4', '#f3ede0'], r: ['#bcc3a8', '#96a283', '#6c7a5c', '#a8ad92', '#4e5a44'], sun: ['#e2b98a', 0.66, 0.3, 0.1] },
  nocturne: { name: 'Nocturne', sky: ['#14161c', '#3d3533'], r: ['#463a36', '#2f2827', '#1d1b1d', '#6b4a35', '#141316'], sun: ['#d9b27c', 0.36, 0.28, 0.085] },
  statue: { name: 'Raigad statue at sunset', sky: ['#f4a460', '#e0582c'], r: ['#120a0c'], sun: null },
  raigad: { name: 'Raigad at dusk', sky: ['#4a3a52', '#f09a3c'], r: ['#1a0f12'], sun: null },
  ink: { name: 'Ink & sun', sky: ['#ebe2d0', '#e6dac4'], r: ['#cfc4b0', '#a49a89', '#5a544c', '#837a6d', '#2f2c29'], sun: ['#b3472b', 0.63, 0.33, 0.13] },
};
const raigad = () => memo('raigad', () => { // fort silhouette against a sunset, painted to sit inside a round frame
  const S = 1024, [c, g] = canvas(S), gr = g.createLinearGradient(0, 0, 0, S * .8);
  [[0, '#3f3250'], [.22, '#9c5a46'], [.42, '#f2a042'], [.58, '#f6b258'], [.72, '#b8603f'], [1, '#4d3550']].forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9; i++) { const y = rr(.18, .62) * S, h = rr(10, 30); g.fillStyle = `rgba(255,${Math.round(rr(170, 215))},${Math.round(rr(80, 120))},${rr(.1, .3)})`; g.beginPath(); g.ellipse(rr(.2, .8) * S, y, rr(160, 420), h, 0, 0, 7); g.fill(); }
  const sx = .36 * S, sy = .5 * S, sg = g.createRadialGradient(sx, sy, 10, sx, sy, 220); sg.addColorStop(0, 'rgba(255,244,200,1)'); sg.addColorStop(.3, 'rgba(255,214,120,.7)'); sg.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = sg; g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(sx, sy, 62, 0, 7); g.fill();
  const hill = '#170d11'; g.fillStyle = hill; g.beginPath(); g.moveTo(0, S); g.lineTo(0, .76 * S); g.bezierCurveTo(.12 * S, .72 * S, .2 * S, .76 * S, .32 * S, .72 * S); g.bezierCurveTo(.42 * S, .68 * S, .5 * S, .7 * S, .56 * S, .66 * S); g.lineTo(.9 * S, .65 * S); g.bezierCurveTo(.95 * S, .67 * S, .98 * S, .7 * S, S, .74 * S); g.lineTo(S, S); g.fill();
  const R = (x, y, w, h) => g.fillRect(x * S, y * S, w * S, h * S);
  R(.54, .6, .38, .06); for (let i = 0; i < 14; i++) R(.54 + i * .0285, .585, .013, .018); // curtain wall + merlons
  R(.6, .56, .05, .05); R(.4, .66, .1, .03); R(.26, .68, .05, .03); // outbuildings
  R(.72, .46, .075, .15); R(.715, .45, .085, .02); for (let i = 0; i < 4; i++) R(.717 + i * .024, .43, .014, .025); // tower with parapet
  g.beginPath(); g.ellipse(.7575 * S, .425 * S, .022 * S, .028 * S, 0, 0, 7); g.fill(); R(.756, .385, .003, .02);
  for (let i = 0; i < 34; i++) { const x = (.1 + i * .006 + rr(0, .01)) * S, y = (.57 - i * .0035 + Math.sin(i * 1.3) * .012) * S; g.strokeStyle = '#201317'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 3); g.lineTo(x, y); g.lineTo(x + 4, y - 3); g.stroke(); }
  return tex(c, { repeat: false });
});
export const dunes = (n) => memo('dunes' + n, () => { // layered sand-coloured waves, like paper cut-outs
  const S = 512, [c, g] = canvas(S); g.fillStyle = '#f0e7d6'; g.fillRect(0, 0, S, S);
  const cols = ['#e3cfa9', '#c99a68', '#f2e8d4', '#b98757', '#e9d6b2', '#d2a874', '#f4ecdc'];
  for (let i = 0; i < 7; i++) {
    const base = 40 + i * 62, amp = rr(26, 52), f = rr(1.4, 2.6), ph = rr(0, 6) + n * 2.2, path = () => { g.beginPath(); g.moveTo(0, S); for (let x = 0; x <= S; x += 6) { const t = x / S; g.lineTo(x, base + amp * Math.sin(t * f * 3.14 + ph) + amp * .4 * Math.sin(t * f * 7 + ph * 2)); } g.lineTo(S, S); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(70,45,25,.55)'; g.shadowBlur = 14; g.shadowOffsetY = -5; g.fillStyle = cols[(i + n * 3) % cols.length]; path(); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,250,238,.7)'; g.lineWidth = 2; path(); g.stroke();
  }
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(90,60,35,${rr(.01, .05)})`; g.fillRect(rnd() * S, rnd() * S, rr(2, 10), 1.4); }
  return tex(c, { repeat: false });
});
export const archHalo = () => memo('archhalo', () => { // soft glow round the big headwall arch (plane 3.9 x 3.0 m, arch r 1.36, springing 1.3 m up, base 0.1 m above plane bottom)
  const S = 512, [c, g] = canvas(S), sx = S / 3.9, sy = S / 3.0, e = 1.372; g.setTransform(sx, 0, 0, sy, S / 2, S - .1 * sy);
  g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.lineWidth = .035; g.lineCap = 'round';
  for (const b of [60, 34, 16]) { g.shadowBlur = b; g.beginPath(); g.moveTo(-e, 0); g.lineTo(-e, -1.3); g.ellipse(0, -1.3, e, e, 0, Math.PI, 2 * Math.PI); g.lineTo(e, 0); g.stroke(); }
  return tex(c, { repeat: false });
});
const statue = () => memo('statue', () => { // the supplied sunset photo, embedded in the file (no outside links); a warm gradient shows until it decodes
  const S = 1024, [c, g] = canvas(S), gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#f6c488'); gr.addColorStop(.7, '#e8703a'); gr.addColorStop(1, '#6a3550'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  const t = tex(c, { repeat: false, keep: true }), im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, S, S); t.needsUpdate = true; window.dispatchEvent(new Event('art-ready')); }; im.src = STATUE; return t;
});
export const mural = (k) => k === 'raigad' ? raigad() : k === 'statue' ? statue() : memo('mural:' + k, () => {
  const S = 1024, [c, g] = canvas(S), A = ARTS[k], gr = g.createLinearGradient(0, 0, 0, S * 0.6);
  gr.addColorStop(0, A.sky[0]); gr.addColorStop(1, A.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  if (A.sun) { g.fillStyle = A.sun[0]; g.beginPath(); g.arc(A.sun[1] * S, A.sun[2] * S, A.sun[3] * S, 0, 7); g.fill(); }
  ridge(g, S, S * 0.44, 110, A.r[0], 5.2, 4.1); ridge(g, S, S * 0.57, 75, A.r[1], 6.5, 1.2);
  ridge(g, S, S * 0.7, 46, A.r[2], 5, 2.8); ridge(g, S, S * 0.83, 34, A.r[3], 5.6, 0.4); ridge(g, S, S * 0.92, 26, A.r[4], 4, 3.6);
  weaveOver(g, S); return tex(c, { repeat: false });
});
export const abstractArt = () => memo('abstract', () => {
  const [c, g] = canvas(768, 1024); g.fillStyle = '#ece4d8'; g.fillRect(0, 0, 768, 1024); clouds(g, 0, 0, 768, 1024, '#c9bba6', 0.25, 20);
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R('#d5cab4', 200, 70, 130, 380); R('#d2c7ab', 30, 820, 640, 110); R('#2b2522', 235, 400, 310, 470);
  R('#b4532a', 140, 425, 130, 85); R('rgba(190,98,52,.92)', 455, 690, 130, 80); R('#0f0d0c', 290, 0, 44, 980);
  return tex(c, { repeat: false });
});
// Carved leaf main door, returned as colour + bump maps.
export const leafDoor = (tone) => memo('leafdoor:' + tone, () => {
  const W = 512, H = 1024, [c, g] = canvas(W, H), [b, k] = canvas(W, H);
  g.fillStyle = WOODS[tone].base; g.fillRect(0, 0, W, H); grain(g, 0, 0, W, H, WOODS[tone].base);
  k.fillStyle = '#999'; k.fillRect(0, 0, W, H);
  const leaf = (x, y, len, ang, w) => {
    for (const [q, dark] of [[g, 'rgba(25,12,4,.6)'], [k, '#222']]) {
      q.save(); q.translate(x, y); q.rotate(ang); q.strokeStyle = dark; q.lineCap = 'round';
      const path = () => { q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(w, -len * 0.25, w, -len * 0.7, 0, -len); q.bezierCurveTo(-w, -len * 0.7, -w, -len * 0.25, 0, 0); };
      path(); if (q === g) { q.fillStyle = 'rgba(20,8,0,.13)'; q.fill(); } else { q.fillStyle = '#c4c4c4'; q.fill(); }
      q.lineWidth = 4; q.stroke(); q.save(); path(); q.clip(); q.lineWidth = 3;
      for (let i = 0; i < 24; i++) for (const s of [-1, 1]) {
        const yy = -len * (i / 23); q.beginPath(); q.moveTo(0, yy); q.quadraticCurveTo(s * w * 0.5, yy - len * 0.06, s * w, yy - len * 0.2); q.stroke();
      }
      q.lineWidth = 6; q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -len); q.stroke(); q.restore(); q.restore();
    }
  };
  leaf(400, 830, 660, -0.3, 160); leaf(330, 985, 400, -0.72, 92); leaf(425, 985, 300, 0.12, 62);
  for (const q of [g, k]) { q.strokeStyle = q === g ? 'rgba(25,12,4,.5)' : '#333'; q.lineWidth = 4; q.strokeRect(36, 36, W - 72, H - 72); }
  return { map: tex(c, { repeat: false }), bump: tex(b, { repeat: false, srgb: false }) };
});
export const jaali = () => memo('jaali', () => {
  const [c, g] = canvas(512); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#000';
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = i * 64 + 32, y = j * 64 + 32;
    for (let a = 0; a < 4; a++) { g.beginPath(); g.ellipse(x + Math.cos(a * 1.571) * 14, y + Math.sin(a * 1.571) * 14, 12, 6, a * 1.571, 0, 7); g.fill(); }
    g.beginPath(); g.arc(i * 64, j * 64, 7, 0, 7); g.fill();
  }
  return tex(c, { size: 0.4, srgb: false });
});
export const tank = () => memo('tank', () => {
  const [c, g] = canvas(512, 384), gr = g.createLinearGradient(0, 0, 0, 384);
  gr.addColorStop(0, '#a9dcf4'); gr.addColorStop(0.35, '#4a9ac4'); gr.addColorStop(1, '#174a66'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(255,255,255,.05)'; const x = rnd() * 512; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 70, 384); g.lineTo(x - 30, 384); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = rnd() < 0.5 ? rr(0, 190) : rr(320, 512); g.strokeStyle = `hsl(${rr(80, 135)},${rr(35, 60)}%,${rr(18, 38)}%)`; g.lineWidth = rr(2, 6);
    g.beginPath(); g.moveTo(x, 384); g.quadraticCurveTo(x + rr(-30, 30), 260, x + rr(-40, 40), rr(100, 280)); g.stroke();
  }
  return tex(c, { repeat: false });
});
export const glowDisc = () => memo('glow', () => {
  const [c, g] = canvas(256), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.42)'); gr.addColorStop(0.7, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return tex(c, { repeat: false });
});
export const archGlow = () => memo('archglow', () => { // soft halo round the headwall arch; plane is 3.3 x 2.92 m, arch 2.3 wide, 1.15 radius, springing at 1.27
  const S = 512, [c, g] = canvas(S), sx = S / 3.3, sy = S / 2.92, e = 1.172; g.setTransform(sx, 0, 0, sy, S / 2, S - .1 * sy);
  g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.lineWidth = .03; g.lineCap = 'round';
  for (const b of [46, 26, 12]) { g.shadowBlur = b; g.beginPath(); g.moveTo(-e, 0); g.lineTo(-e, -1.27); g.ellipse(0, -1.27, e, e, 0, Math.PI, 2 * Math.PI); g.lineTo(e, 0); g.stroke(); }
  return tex(c, { repeat: false });
});
export const glowRing = () => memo('glowring', () => {
  const [c, g] = canvas(512), gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(0.66, 'rgba(255,255,255,.35)'); gr.addColorStop(0.7, 'rgba(255,255,255,1)'); gr.addColorStop(0.78, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512); return tex(c, { repeat: false });
});
export const glowDown = () => memo('glowdown', () => { // bright edge at the top, fading down
  const [c, g] = canvas(128, 256), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.18, 'rgba(255,255,255,.45)'); gr.addColorStop(0.55, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, 128, 0);
  e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.1, '#000'); e.addColorStop(0.9, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = e; g.fillRect(0, 0, 128, 256);
  return tex(c, { repeat: false });
});

// Brass jaali for the safety doors: overlapping circles, a seamless tile with a transparent background
export const brassJaali = () => memo('brassJaali', () => {
  const s = 256, [c, g] = canvas(s); g.clearRect(0, 0, s, s); g.strokeStyle = '#fff'; g.lineWidth = 13;
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) { g.beginPath(); g.arc(x, y, s / 2, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#fff'; for (const [x, y] of [[s / 2, 0], [0, s / 2], [s, s / 2], [s / 2, s]]) { g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.fill(); }
  return tex(c, { size: .2 });
});
// Engraved plate: brass letters on dark wood (name plate, lift floor display)
export const plate = (text, o = {}) => memo('plate:' + text, () => {
  const w = o.w || 1024, h = o.h || 256, [c, g] = canvas(w, h);
  g.fillStyle = o.bg || '#211a14'; g.fillRect(0, 0, w, h); g.strokeStyle = o.fg || '#d6ad62';
  if (o.border !== false) { g.lineWidth = 5; g.strokeRect(18, 18, w - 36, h - 36); }
  g.fillStyle = o.fg || '#d6ad62'; g.font = o.font || `italic 600 ${Math.round(h * .38)}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 4); return tex(c, { repeat: false });
});
