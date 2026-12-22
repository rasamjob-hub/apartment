import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { N8AOPass } from 'n8ao';
import * as T from './textures.js';
import { M, H } from './kit.js';
import { buildArchitecture, ROOMS, LOBBY } from './architecture.js';
import { buildFurniture, rebuild, swim, sway, makeItem, catalogDef } from './furniture.js';
import { STYLES, MOODS, DEFAULT_DECOR } from './presets.js';
import { buildViews } from './views.js';
import { floorPlanSVG } from './floorplan.js';
import { createUI } from './ui.js';
import { at, L0, L1 } from './layout.js';
import { PHONE, LITE, CRASHED, stage } from './device.js';
import { PLAN_B } from './plan.js';

const $ = (s) => document.querySelector(s), view = $('#view');
const EYE = 1.65, RAD = .18;

/* ---------- state ---------- */
{ // switch between the two floor plans (each is its own page on GitHub Pages, or ?plan=b on localhost dev server)
  const nav = document.getElementById('plans'), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (nav && (local || /\.github\.io$/.test(location.hostname))) {
    const hrefA = local ? '/' : (PLAN_B ? '../' : './'), hrefB = local ? '/?plan=b' : (PLAN_B ? './' : 'plan-b/');
    nav.innerHTML = `<a href="${hrefA}"${PLAN_B ? '' : ' aria-current="page"'} title="Master entered from the entrance hall">Plan A</a><a href="${hrefB}"${PLAN_B ? ' aria-current="page"' : ''} title="Master entered through the builder's doorway">Plan B</a>`;
    nav.hidden = false;
  }
}
const KEY = PLAN_B ? 'apartment-walkthrough-planb-v1' : 'apartment-walkthrough-v1'; // each plan keeps its own saved design
const fresh = () => { const { name, note, ...s } = STYLES.warm; return { style: 'warm', mood: 'day', quality: PHONE || LITE ? 'fast' : 'high', ...s, ...DEFAULT_DECOR, items: {}, added: [], layout: 4 }; };
let S = fresh();
try {
  const old = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (old) {
    if (!(old.layout >= 2)) for (const p of [...Object.values(old.items || {}), ...(old.added || [])]) if (p.x != null && p.z != null) [p.x, p.z] = at(p.x, p.z); // designs saved before the rooms were re-measured
    if (!(old.layout >= 3)) for (const [k, v] of Object.entries({ stone: 'cream', rug: '#7b8248', chair: '#e8dccb', rugShape: 'oval', tap: 'square', tapFinish: 'black' })) if (old[k] === v) delete old[k]; // untouched choices pick up the new design
    if (!(old.layout >= 4) && old.bath2 === 'tadelakt') delete old.bath2;
    S = { ...S, ...old, layout: 4 }; if (PHONE || LITE) S.quality = 'fast'; // phones always start light, whatever was saved
  }
} catch { /* storage unavailable */ }
const past = []; let snap = JSON.stringify(S), saveT;
function commit() { // persist, and remember the previous state for undo
  clearTimeout(saveT); const j = JSON.stringify(S); if (j === snap) return;
  const strip = (s) => { const { mood, quality, ...r } = JSON.parse(s); return JSON.stringify(r); };
  if (strip(j) !== strip(snap)) { past.push(snap); if (past.length > 40) past.shift(); }
  snap = j; try { localStorage.setItem(KEY, j); } catch { ui.toast('This browser could not save the change'); }
}
const save = () => { clearTimeout(saveT); saveT = setTimeout(commit, 250); };

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: !PHONE, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; // light mode: no shadows
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .05, 220); camera.rotation.order = 'YXZ';
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
let wake = 0; const dirty = () => { renderer.shadowMap.needsUpdate = true; wake = performance.now() + 300; };

/* ---------- floor with planar reflection ---------- */
const mirrorRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); // sized in resize(), only when the floor reflection is on
const mirrorCam = new THREE.PerspectiveCamera(), fu = { tRefl: { value: mirrorRT.texture }, reflM: { value: new THREE.Matrix4() }, reflK: { value: .5 }, reflR: { value: .004 } };
M.floor = new THREE.MeshStandardMaterial({ map: T.floorTex(S.floor), roughness: .3 }); M.floor.name = 'floor';
M.floor.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, fu);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 reflM; varying vec4 vRefl;').replace('#include <project_vertex>', '#include <project_vertex>\nvRefl = reflM * modelMatrix * vec4(transformed, 1.);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl; uniform float reflK, reflR; varying vec4 vRefl;').replace('#include <opaque_fragment>', `
    if (reflK > 0.) {
      vec2 ruv = vRefl.xy / vRefl.w; vec3 rc = vec3(0.); float wt = 0.;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { float w = 1. / (1. + float(i*i + j*j)); rc += min(texture2D(tRefl, ruv + vec2(float(i), float(j)) * reflR * 1.7).rgb, vec3(4.)) * w; wt += w; }
      float fr = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);
      outgoingLight = mix(outgoingLight, rc / wt, reflK * (.16 + .84 * fr));
    }
    #include <opaque_fragment>`);
};
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
function renderMirror() {
  mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect; mirrorCam.near = .05; mirrorCam.far = 220; mirrorCam.updateProjectionMatrix();
  camera.getWorldDirection(v1); mirrorCam.position.copy(camera.position); mirrorCam.position.y *= -1;
  mirrorCam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); mirrorCam.up.y *= -1; mirrorCam.up.negate();
  v2.copy(mirrorCam.position).add(v1.setY(-v1.y)); mirrorCam.lookAt(v2); mirrorCam.updateMatrixWorld();
  fu.reflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  const hide = [arch.floor, outline, ...items.filter((i) => i.flat).map((i) => i.group)], was = hide.map((o) => o.visible);
  hide.forEach((o) => { o.visible = false; }); slabMesh.visible = false;
  renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
  hide.forEach((o, i) => { o.visible = was[i]; }); slabMesh.visible = true;
}

/* ---------- build ---------- */
stage('building rooms'); const arch = buildArchitecture(scene);
const slabMesh = arch.shell.children.find((m) => m.userData.mat === 'cap');
const items = buildFurniture(scene), byId = Object.fromEntries(items.map((i) => [i.id, i]));
for (const it of items) if (it.type === 'safetyDoor') arch.doors.push({ id: it.id, get pivot() { return it.leaf; }, base: 0, swing: -1, ang: 1.5, open: 0, cx: it.home.x, cz: it.home.z });
for (const it of items) if (it.type === 'pocketDoor' && !it.v.loftOnly) arch.doors.push({ id: 'mbath', slide: (t) => it.slide?.(t), open: 0, cx: it.home.x, cz: it.home.z }); // Plan B walk-in: the pocket door opens as you walk up (and links the closet for room culling)
for (const it of items) if (it.type === 'doorPortal') arch.doors.push({ id: 'shoeCab', slide: (t) => it.slide?.(t), open: 0, cx: it.home.x + .85, cz: it.home.z - .75 }); // the dummy door is the shoe cabinet: it opens as you walk up
for (const it of items) if (it.type === 'caneDoor') arch.doors.push({ id: it.id, slide: (t) => it.slide?.(t), open: 0, cx: it.home.x, cz: it.home.z - .3 }); // furniture doors open as you walk up, like the real ones

const views = buildViews(scene), outdoors = views.group;

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
sun.target.position.set(4.3, .6, 5.6); sun.castShadow = true; sun.shadow.mapSize.set(PHONE ? 1024 : 4096, PHONE ? 1024 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 2.5;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 45 }); scene.add(hemi, sun, sun.target);
const spots = [[7.35, 3.4], [7.35, 8.7], [4.6, 10.3], [2.9, 1.9], [1.9, 10.3]].map(([tx, tz]) => {
  const [x, z] = at(tx, tz), l = new THREE.SpotLight('#ffd9ab', 1, 9, 1.28, .9, 1.6); l.position.set(x, H - .04, z); l.target.position.set(x, 0, z);
  l.castShadow = true; l.shadow.mapSize.set(PHONE ? 512 : 1024, PHONE ? 512 : 1024); l.shadow.camera.near = .1; l.shadow.bias = -.0008; l.shadow.normalBias = .02; l.shadow.radius = 5; scene.add(l, l.target); return l;
});
const points = [['tank', 8.1, 1.3, 5.68, '#7cc8f0', .7, 2.4], ['ring', 8.4, 1.62, 3.3, '#ffb668', .9, 2.6], ['sconce', 8.05, 1.7, 8.98, '#ffb668', 1.1, 3.4], ['', 5, 1.25, 11, '#ffb668', .4, 2], ['', 4.25, 1.25, 10.8, '#ffb668', .4, 2],
  ['', .75, 1.5, 1.94, '#ffb668', 2, 3.6], ['', .7, 1.6, 10.1, '#ffb668', 1.8, 3.4], ['', 2.9, .7, 10.75, '#ffc07a', 1.3, 2.8], ['', 5.3, 2.3, 5.1, '#ffd0a0', 3, 3.6], ['', 5.3, 2.3, 7.8, '#ffd0a0', 2, 2.8], ['', .92, 2.3, 4.7, '#ffe0bb', 2.6, 3], ['', .92, 2.3, 7.2, '#ffe0bb', 2.6, 3]]
  .map(([id, tx, y, tz, c, i, d]) => { const [x, z] = at(tx, tz), l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); l.userData = { id, i, always: tx === .92 || tx === 5.3 }; scene.add(l); return l; });
for (const [x, y, z, i, d] of [[.8, 1.75, 3.97, .8, 2.2], [.8, 1.75, 7.2, .8, 2.2], [7.15, 1.75, .2, 1.1, 3], [7.75, 1.3, 10.9, 1.5, 2.6], [4.2, 2.05, 1.15, 1.8, 3], [5.95, 1.6, 1.75, .6, 2]]) { const l = new THREE.PointLight('#ffb668', i, d, 1.7); l.position.set(x, y, z); l.userData = { id: '', i }; scene.add(l); points.push(l); }

{ const l = new THREE.PointLight('#ffdcae', 1.6, 6, 1.7); l.position.set(10.2, 2.35, (LOBBY.z0 + LOBBY.z1) / 2); l.userData = { id: '', i: 1.6, always: true }; scene.add(l); points.push(l); } // lift lobby
// Only the lamps nearest the camera are live while walking: a constant count, so shaders never recompile mid-stride.
let nearSig = ''; const LIVE = 4, LIVE_SPOTS = 2;
function cullPoints() {
  const p = camera.position, walkM = mode === 'walk'; camera.getWorldDirection(v2);
  if (MOODS[S.mood].spots) { // ceiling lights: favour what is in front of the viewer
    const rank = spots.map((l) => { const dx = l.position.x - p.x, dz = l.position.z - p.z, d = Math.hypot(dx, dz); return [d * (dx * v2.x + dz * v2.z < 0 ? 1.35 : 1) + (l.visible ? -.4 : 0) + (seen.has(zoneOf(l.position.x, l.position.z)) ? 0 : 50), l]; }).sort((a, b) => a[0] - b[0]);
    const on = rank.slice(0, walkM ? LIVE_SPOTS : 5).map((q) => q[1]); let ch = false; for (const l of spots) { const v = on.includes(l); if (l.visible !== v) { l.visible = v; ch = true; } } if (ch) dirty();
  }
  const lit = points.filter((l) => l.intensity > 0), all = !walkM || lit.length <= LIVE;
  const on = all ? lit : lit.map((l) => [Math.hypot(l.position.x - p.x, l.position.z - p.z) - l.distance * .5 + (seen.has(zoneOf(l.position.x, l.position.z)) ? 0 : 50), l]).sort((a, b) => a[0] - b[0]).slice(0, LIVE).map((q) => q[1]);
  const sig = on.map((l) => l.id).sort().join(); if (sig === nearSig) return; nearSig = sig; for (const l of points) l.visible = on.includes(l);
}
function applyMood() {
  const m = MOODS[S.mood]; sun.color.set(m.sun); sun.intensity = m.sunI; sun.position.set(...m.from);
  hemi.color.set(m.sky); hemi.groundColor.set(m.ground); hemi.intensity = m.hemi; scene.environmentIntensity = m.env; renderer.toneMappingExposure = m.exposure;
  for (const l of spots) { l.intensity = m.spots * (l === spots[2] ? .6 : 1); if (!m.spots) l.visible = false; }
  for (const l of points) { const bath = l.userData.always; l.intensity = l.userData.i * (bath ? Math.max(m.points, .55) : m.points) * (l.userData.id === 'tank' && !S.aquarium ? .15 : 1); }
  nearSig = '';
  for (const x of Object.values(M)) { if (x.userData.lamp) x.emissiveIntensity = x.userData.lamp * m.lamps; if (x.userData.glow) x.opacity = x.userData.glow * m.glow; }
  M.tankBack.emissiveIntensity = S.mood === 'evening' ? .95 : .6; M.sheer.emissiveIntensity = S.mood === 'evening' ? 0 : .14; M.amberGlass.emissiveIntensity = .5 * m.lamps;
  views.set(S.mood, m.view); bloom.strength = m.bloom; applyView(); dirty();
}

/* ---------- what can be seen from where ----------
   Rooms behind a closed door are skipped entirely; kitchen, living and dining are one open zone. */
function zoneOf(x, z) {
  if (x > 5.41) return 'hall'; if (PLAN_B && x > 3.95 && z > 3.3 && z < 6.23) return 'mbath'; if (x < 1.49 && z > 3.3 && z < 5.59) return PLAN_B ? 'wic' : 'mbath'; if (x < 1.49 && z >= 5.59 && z < 7.86) return 'gbath';
  if (x > 3.95 && z > 6.23 && z < 7.87) return 'utility'; if (x < 3.1 && z > 7.3) return 'guest'; return z > 7.3 ? 'hall' : 'master';
}
const LINKS = { master: ['hall', 'master'], guest: ['hall', 'guest'], utility: ['hall', 'utility'], mbath: ['master', PLAN_B ? 'wic' : 'mbath'], mbath2: ['master', 'mbath'], gbath: ['guest', 'gbath'] }; let zoneSig = '', seen = new Set();
function cullRooms() {
  seen = new Set([zoneOf(pos.x, pos.z)]); const all = mode !== 'walk';
  for (let n = 0; n < 3; n++) for (const d of arch.doors) { const l = LINKS[d.id]; if (l && d.open > 0) { if (seen.has(l[0])) seen.add(l[1]); else if (seen.has(l[1])) seen.add(l[0]); } }
  const sig = all + [...seen].sort().join() + items.length; if (sig === zoneSig) return; zoneSig = sig; for (const i of items) i.body.visible = all || seen.has(i.zone); dirty();
}

/* ---------- applying choices ---------- */
function setMat(m, v) {
  const k = m.userData.kind;
  if (k === 'wood') m.map = T.wood(v); else if (/^(stone|travertine)$/.test(m.name)) m.map = T.stone(v); else m.color.set(v);
}
function applySurfaces() {
  setMat(M.wall, S.wall); setMat(M.cabinet, S.cabinet); setMat(M.stone, S.stone); for (const [m, key] of [[M.bathTile, S.bath1], [M.bathTile2, S.bath2]]) { const t = T.bathWall(key); m.map = t.map; m.bumpMap = t.bump; m.bumpScale = key === 'zellige' ? 5 : key === 'limestone' ? 1.6 : key === 'sandstone' ? .6 : 1; m.roughness = key === 'tadelakt' || key === 'sandstone' ? .6 : key === 'zellige' ? .2 : .38; m.needsUpdate = true; }
  setMat(M.door, S.door); const d = T.leafDoor(S.door); M.leafDoor.map = d.map; M.leafDoor.bumpMap = d.bump; setMat(M.wood, S.wood); setMat(M.tableWood, S.tableWood);
  M.ceiling.color.set(S.wall).lerp(new THREE.Color('#fffaf2'), .6);
  const f = T.FLOORS[S.floor]; M.floor.map = T.floorTex(S.floor); M.floor.roughness = f.rough; fu.reflR.value = .0012 + f.rough * .012;
  setMat(M.sofa, S.sofa); for (const n of ['sofa', 'accent']) { M[n].map = M[n].bumpMap = T.fabric(S.fabric); M[n].roughness = S.fabric === 'velvet' ? .62 : .95; }
  setMat(M.cushion, S.cushion); setMat(M.rug, S.rug); setMat(M.rugFlat, S.rug); setMat(M.chair, S.chair); setMat(M.accent, S.accent); M.mural.map = T.mural(S.art);
  setMat(M.linen, S.panel); setMat(M.baseCab, S.base); { const t = T.tile(S.tile); M.tile.map = t.map; M.tile.bumpMap = t.bump; } setMat(M.bedding, S.bedding); setMat(M.accentPillow, S.pillow); setMat(M.throw, S.throw); setMat(M.jute, S.jute); setMat(M.drape, S.drape);
}
const hasVariant = { rug: () => ({ shape: S.rugShape }), unit: () => ({ aquarium: S.aquarium }), sink: () => ({ tap: S.tap, tapFinish: S.tapFinish, front: S.kfront }), hob: () => ({ front: S.kfront }) };
function applyVariants(force) {
  for (const it of items) {
    const want = it.curtain ? { mode: S.curtains } : hasVariant[it.id]?.(); if (!want) continue;
    const sig = JSON.stringify(want); if (it.sig === sig && !force) continue; it.sig = sig; Object.assign(it.v, want); rebuild(it); applyOverrides(it);
  }
  dirty();
}
function applyOverrides(it) {
  const o = S.items[it.id]?.over || {};
  it.body.traverse((m) => {
    if (!m.isMesh) return; const key = m.userData.mat; if (!key || !it.slots.includes(key)) return;
    if (o[key] == null) { m.material = M[key]; delete it.over[key]; return; }
    const c = it.over[key] || (it.over[key] = Object.assign(M[key].clone(), { name: key })); setMat(c, o[key]); m.material = c;
  });
}
function placeItem(it) {
  const s = S.items[it.id] || {}, h = it.home, k = s.s ?? 1; it.group.position.set(s.x ?? h.x, s.y ?? h.y, s.z ?? h.z); const q = k * (it.k || 1); it.group.scale.set(q * (it.sx || 1), q, q * (it.sz || 1)); it.w = (it.w0 ??= it.w) * q * (it.sx || 1); it.d = (it.d0 ??= it.d) * q * (it.sz || 1); it.zone = zoneOf(it.group.position.x, it.group.position.z);
   it.group.rotation.y = s.r ?? h.r; it.group.visible = !s.hidden;
}
function syncTableMode() {
  const t = byId.table; if (!t) return; const st = t.v.state || 'wall';
  const cfg = st === 'wall' ? { x: 8.02, d: .46 } : st === 'half' ? { x: 7.9, d: .48 } : { x: t.home.x, d: .94 };
  t.group.position.x = cfg.x; t.d = cfg.d * (S.items.table?.s ?? 1); t.zone = zoneOf(t.group.position.x, t.group.position.z);
  const b = byId.diningBench;
  if (b) {
    b.group.visible = !S.items.diningBench?.hidden;
    b.group.position.x = st === 'wall' ? 7.92 : st === 'half' ? 7.42 : 7.88;
    b.group.rotation.y = (st === 'full' ? -90 : 90) * Math.PI / 180;
    b.zone = zoneOf(b.group.position.x, b.group.position.z);
  }
  for (let i = 1; i <= 6; i++) {
    const c = byId['chair' + i]; if (!c) continue;
    const show = st === 'full' && i <= 3;
    c.group.visible = !S.items[c.id]?.hidden && show;
    if (show) c.group.position.x = S.items[c.id]?.x ?? 6.64;
  }
}
const entry = (it) => (S.items[it.id] ||= {});

/* ---------- added pieces ---------- */
function spawn(a) { // a = { id, key, x, z, y, r, v }
  const def = catalogDef(a.key); if (!def) return null; const v = { ...def.v, ...a.v };
  const it = makeItem(scene, { ...def, id: a.id, key: a.key, added: a, v, y: a.y ?? def.y, w: def.type === 'painting' ? v.sz : v.len ?? def.w }, a.x, a.z, a.r); items.push(it); byId[a.id] = it; placeItem(it); applyOverrides(it); return it;
}
function unspawn(it) { scene.remove(it.group); it.body.traverse((o) => o.geometry?.dispose()); items.splice(items.indexOf(it), 1); delete byId[it.id]; }
function hydrate() { // make the scene match S (after undo or reset)
  select(null); for (const i of items.filter((q) => q.added)) unspawn(i); for (const a of S.added) spawn(a); items.forEach((i) => { i.over = {}; placeItem(i); applyOverrides(i); }); syncTableMode(); resize(); applySurfaces(); applyVariants(); applyMood(); ui.sync();
}
function wallHit(origin, dir) { // first wall surface along a ray
  ray.set(origin, dir); const h = ray.intersectObjects([arch.shell, ...items.filter((i) => i.wallish && i.group.visible).map((i) => i.group)], true).find((q) => /^(wall|bathTile|bathTile2|stone)$/.test(q.object.userData.mat)); if (!h) return null;
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (Math.abs(n.y) > .3) return null;
  return { x: h.point.x + n.x * .004, y: h.point.y, z: h.point.z + n.z * .004, r: Math.atan2(n.x, n.z) };
}
function addPiece(key, at) {
  const def = catalogDef(key); let x, z, y, r = 0; const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  if (at) ({ x, z, r } = at);
  else if (def.mount) { const from = mode === 'walk' ? new THREE.Vector3(pos.x, def.y, pos.z) : new THREE.Vector3(6.7, def.y, 7), h = wallHit(from, mode === 'walk' ? f : new THREE.Vector3(-1, 0, 0)); if (!h) { ui.toast('Face a wall, then add it again'); return; } ({ x, z, r } = h); y = def.y; }
  else {
    const c = mode === 'walk' ? [pos.x, pos.z] : [6.7, 6.6], probe = { ...def }; r = mode === 'walk' ? Math.round((yaw) / (Math.PI / 2)) * Math.PI / 2 : 0; let ok = false;
    const clear = (a, b) => !blocked(probe, a, b, r) && (def.flat || def.nocol || !items.some((i) => i.group.visible && !i.flat && !i.nocol && Math.hypot(i.group.position.x - a, i.group.position.z - b) < (Math.min(i.w, i.d) + Math.min(def.w, def.d)) / 2 + .05));
    for (const strict of [true, false]) { for (const dist of [1.5, 1.9, 1.15, 2.4, .9, 3]) { for (const t of [0, .35, -.35, .7, -.7, 1.2, -1.2, 2, -2, 3.1]) { const a = c[0] - Math.sin(yaw + t) * dist, b = c[1] - Math.cos(yaw + t) * dist; if (strict ? clear(a, b) : !blocked(probe, a, b, r)) { x = a; z = b; ok = true; break; } } if (ok) break; } if (ok) break; }
    if (!ok) { ui.toast('Not enough room here. Walk to a larger space and try again.'); return; }
  }
  const a = { id: 'a' + Date.now().toString(36) + Math.floor(Math.random() * 99), key, x: +x.toFixed(3), z: +z.toFixed(3), r: +r.toFixed(4), v: {} }; if (y != null) a.y = y; S.added.push(a); const it = spawn(a); save(); dirty(); select(it); return it;
}

/* ---------- views and movement ---------- */
let mode = 'walk', yaw = 0, pitch = 0; const pos = new THREE.Vector3(6.3, EYE, 6.3);
const orbit = new OrbitControls(camera, view); orbit.enabled = false; orbit.enableDamping = true; orbit.maxPolarAngle = 1.5; orbit.minDistance = 3; orbit.maxDistance = 34;
export const PRESETS = [
  ['lobby', 'Front door', [11.4, 5.62], [8.5, 1.45, 5.62]], ['entrance', 'Entrance', [7.4, 6.5], [6.5, 1.2, 1.2]], ['living', 'Living', ...(PLAN_B ? [[6.25, 5.9], [7.25, 1.05, 1.4]] : [[6.35, 6.2], [7.3, 1.15, 2.5]])], ['dining', 'Dining', [5.85, 6.75], [8, 1.2, 8.6]], ['kitchen', 'Kitchen', [4.24, 8.2], [4.45, 1.25, 11]],
  ['master', 'Master', [4.4, 2.98], [1.1, 1.0, 1.2]], ['cinema', 'Movie night', [.95, 1.74], [3.07, 1.65, 1.74]], ['guest', 'Guest', [2.35, 8.35], [1.25, .92, 10.55]], ['mbath', 'Master bath', ...(PLAN_B ? [[4.95, 3.55], [4.5, 1.2, 5.55]] : [[1.12, 3.5], [.65, 1.18, 5.15]])], ['gbath', 'Guest bath', [1.12, 7.45], [.2, 1.3, 6.95]], ['nook', 'Window seat', [2.75, 3.12], [4.62, 1.22, .85]], ...(PLAN_B ? [['passage', 'Walk-in closet', [1.15, 3.55], [.45, 1.3, 4.9]], ['powder', 'Powder room', [4.95, 7.55], [4.3, 1.0, 6.6]]] : [['passage', 'Passage', [5, 5.75], [4.4, 1.35, 3.3]]]), ['sea', 'Sea balcony', ...(PLAN_B ? [[5.95, .85], [7.75, .55, -.05]] : [[5.98, .62], [7.8, 1.12, .12]])], ['city', 'City balcony', ...(PLAN_B ? [[5.95, 10.35], [7.75, .55, 11.25]] : [[5.9, 10.6], [8.1, 1.15, 10.95]])],
];
let preset = 'living';
function applyView() {
  const out = mode !== 'walk', m = MOODS[S.mood]; arch.ceiling.visible = !out; arch.cap.visible = out; outdoors.visible = !out; orbit.enabled = out;
  scene.background = new THREE.Color(out ? m.back : views.sky(S.mood)); fu.reflK.value = out || S.quality !== 'high' ? 0 : T.FLOORS[S.floor].refl;
  // the plaster ceiling bounces light; open views get a little less fill
  hemi.intensity = m.hemi * (out ? (S.mood === 'evening' ? 1.5 : .85) : 1); dirty();
}
const lookFrom = (p, t) => { const d = v1.set(...t).sub(p); yaw = Math.atan2(-d.x, -d.z); pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function cut(fn) { if (calm) return fn(); $('#fade').style.opacity = 1; setTimeout(() => { fn(); requestAnimationFrame(() => { $('#fade').style.opacity = 0; }); }, 220); }
function go(id, instant) {
  document.exitPointerLock?.(); const run = () => {
    preset = id; if (id === 'cinema') { const c = items.find((i) => i.id === 'cinema'); if (c && c.v.state !== 'movie') { c.v0 ||= { ...c.v }; (entry(c).v ||= {}).state = 'movie'; c.v.state = 'movie'; rebuild(c); applyOverrides(c); save(); dirty(); } }
    if (id === 'orbit' || id === 'plan') {
      mode = id; orbit.target.set(4.23, .4, id === 'plan' ? 6.2 : 6.2); orbit.maxPolarAngle = id === 'plan' ? .001 : 1.5; orbit.enableRotate = id === 'orbit'; orbit.maxAzimuthAngle = id === 'plan' ? 0 : Infinity; orbit.minAzimuthAngle = id === 'plan' ? 0 : -Infinity;
      const fit = Math.max(1, 1.35 / camera.aspect); if (id === 'plan') camera.position.set(4.23, 15.6 * fit, 6.201); else camera.position.set(4.23 + 5.4 * fit, 13.2 * fit, 6.2 + 6.6 * fit);
      orbit.update();
    } else { const p = PRESETS.find((q) => q[0] === id); mode = 'walk'; pos.set(p[2][0], EYE, p[2][1]); lookFrom(pos, p[3]); }
    applyView(); ui?.sync();
  }; instant ? run() : cut(run);
}
function jump(x, z) { cut(() => { mode = 'walk'; preset = ''; pos.set(x, EYE, z); collide(); applyView(); ui.sync(); }); }

const cos = Math.cos, sin = Math.sin;
function pushBox(p, x0, z0, x1, z1) { // circle vs axis-aligned box, returns true when it moved
  const cx = Math.max(x0, Math.min(p.x, x1)), cz = Math.max(z0, Math.min(p.z, z1)); let dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz);
  if (d >= RAD) return false;
  if (d > 1e-5) { p.x = cx + dx / d * RAD; p.z = cz + dz / d * RAD; return true; }
  const e = [[p.x - x0, -1, 0], [x1 - p.x, 1, 0], [p.z - z0, 0, -1], [z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += e[1] * (e[0] + RAD); p.z += e[2] * (e[0] + RAD); return true;
}
const lp = { x: 0, z: 0 };
function collide() {
  for (let n = 0; n < 4; n++) {
    let hit = false;
    for (const it of items) {
      if (it.nocol || it.flat || !it.group.visible) continue; const g = it.group, r = g.rotation.y, dx = pos.x - g.position.x, dz = pos.z - g.position.z; if (dx * dx + dz * dz > 6) continue;
      if (it.round) { const d = Math.hypot(dx, dz) || 1e-4, m = it.w / 2 + RAD; if (d < m) { pos.x = g.position.x + dx / d * m; pos.z = g.position.z + dz / d * m; hit = true; } continue; }
      lp.x = dx * cos(r) - dz * sin(r); lp.z = dx * sin(r) + dz * cos(r);
      if (it.gapw ? [pushBox(lp, -it.w / 2, -it.d / 2, -it.gapw / 2, it.d / 2), pushBox(lp, it.gapw / 2, -it.d / 2, it.w / 2, it.d / 2)].some(Boolean) : pushBox(lp, -it.w / 2, -it.d / 2, it.w / 2, it.d / 2)) { pos.x = g.position.x + lp.x * cos(r) + lp.z * sin(r); pos.z = g.position.z - lp.x * sin(r) + lp.z * cos(r); hit = true; }
    }
    for (const c of arch.colliders) hit = pushBox(pos, c.x0, c.z0, c.x1, c.z1) || hit; // walls last: they always win
    if (!hit) break;
  }
  pos.x = Math.max(.3, Math.min(pos.z > LOBBY.z0 + .15 && pos.z < LOBBY.z1 - .15 ? LOBBY.x1 - .3 : 8.15, pos.x)); // the lobby lets you step out of the front door pos.z = Math.max(L0 + .2, Math.min(L1 - .2, pos.z));
}
const keys = new Set(), stick = { x: 0, y: 0 }; const vel = new THREE.Vector2();
function walk(dt) {
  const f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')) - stick.y, s = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')) + stick.x;
  const len = Math.max(1, Math.hypot(f, s)), sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.9 : 1.55) / len, k = 1 - Math.exp(-dt * 11);
  vel.x += ((-sin(yaw) * f + cos(yaw) * s) * sp - vel.x) * k; vel.y += ((-cos(yaw) * f - sin(yaw) * s) * sp - vel.y) * k;
  if (vel.lengthSq() > 1e-5) {
    const steps = Math.ceil(vel.length() * dt / .08); for (let i = 0; i < steps; i++) { pos.x += vel.x * dt / steps; pos.z += vel.y * dt / steps; collide(); }
    if (f || s) { if (preset) { preset = ''; ui.sync(); } ui.moved(); }
  }
  camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0);
}
// the lobby shoe cabinet opens by itself as you walk up; a button beside it holds it open or shut
const shoeBtn = Object.assign(document.createElement('button'), { id: 'shoeBtn', hidden: true }); document.body.append(shoeBtn);
let shoeHold = null; shoeBtn.onclick = () => { const d = arch.doors.find((e) => e.id === 'shoeCab'); shoeHold = d && d.open > .5 ? 0 : 1; dirty(); };
function doors(dt) {
  for (const d of arch.doors) {
    const near = mode === 'walk' && Math.hypot(pos.x - d.cx, pos.z - d.cz) < 1.25;
    let want = !d.locked && near ? 1 : 0;
    if (d.id === 'shoeCab') {
      const close = mode === 'walk' && pos.x > LOBBY.x0 && Math.hypot(pos.x - d.cx, pos.z - d.cz) < 3.2; if (!close) shoeHold = null; else if (shoeHold !== null) want = shoeHold;
      shoeBtn.hidden = !close; const label = (want ? 'Close' : 'Open') + ' shoe cabinet'; if (shoeBtn.textContent !== label) shoeBtn.textContent = label;
    } if (Math.abs(want - d.open) < .002) continue;
    d.open += (want - d.open) * (1 - Math.exp(-dt * 5)); if (Math.abs(want - d.open) < .004) d.open = want; if (d.slide) d.slide(d.open); else d.pivot.rotation.y = d.base + d.swing * (d.ang || 0) * d.open; dirty();
  }
}

/* ---------- selecting and moving furniture ---------- */
let sel = null; const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let outline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ff9a3c', transparent: true, depthTest: false })); outline.renderOrder = 9; outline.visible = false; scene.add(outline);
function refreshOutline() {
  outline.visible = !!sel && sel.group.visible; if (!outline.visible) return;
  const b = new THREE.Box3(); for (const m of sel.body.children) if (m.isMesh && !m.userData.mat?.startsWith('glow')) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); }
  const z = b.getSize(new THREE.Vector3()).addScalar(.03), c = b.getCenter(new THREE.Vector3()); outline.geometry.dispose();
  outline.geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(z.x, z.y, z.z).translate(c.x, c.y, c.z)); outline.scale.copy(sel.body.scale); sel.group.add(outline);
}
function select(it) { wake = performance.now() + 300; sel = it; if (!it) { outline.visible = false; outline.scale.set(1, 1, 1); scene.add(outline); } else refreshOutline(); ui.sync(); }
function castAt(e) {
  const r = view.getBoundingClientRect(); document.pointerLockElement ? nd.set(0, 0) : nd.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(nd, camera);
}
function pick(e) {
  castAt(e); const t = [...items.filter((i) => i.group.visible).map((i) => i.group), arch.shell];
  const h = ray.intersectObjects(t, true).find((q) => q.object.isMesh && !/^(glow|glass$|sheer|smokeGlass)/.test(q.object.userData.mat || ''));
  return h?.object.userData.item || null;
}
function blocked(it, x, z, r) { // footprint against the walls only
  const c = Math.abs(cos(r)), s = Math.abs(sin(r)), k = it.round ? 1 : 0, hw = (k ? it.w : it.w * c + it.d * s) / 2 - .04, hd = (k ? it.d : it.w * s + it.d * c) / 2 - .04;
  if (it.mount) return false; if (x - hw < .18 || x + hw > 8.285 || z - hd < L0 + .05 || z + hd > L1 - .05) return true;
  return arch.colliders.some((b) => x + hw > b.x0 && x - hw < b.x1 && z + hd > b.z0 && z - hd < b.z1);
}
function moveItem(it, x, z, r = it.group.rotation.y) {
  const g = it.group, was = blocked(it, g.position.x, g.position.z, g.rotation.y); let ok = false;
  for (const [a, b] of [[x, z], [x, g.position.z], [g.position.x, z]]) if (was || !blocked(it, a, b, r)) { g.position.x = a; g.position.z = b; g.rotation.y = r; ok = true; break; }
  if (ok) { Object.assign(entry(it), { x: +g.position.x.toFixed(3), z: +g.position.z.toFixed(3), r: +r.toFixed(4) }); it.zone = zoneOf(g.position.x, g.position.z); zoneSig = ''; save(); dirty(); ui.mapDirty(); } return ok;
}
/* ---------- floor plan tab: a dimensioned 2D plan drawn from the model as it stands ---------- */
const fpBox = Object.assign(document.createElement('div'), { id: 'fp', hidden: true }); document.body.append(fpBox);
function floorPlan(show = true) {
  if (!show) { fpBox.hidden = true; return; }
  const svg = floorPlanSVG({ walls: arch.colliders, doors: arch.doors, items }), name = `floor-plan-${PLAN_B ? 'b' : 'a'}.png`;
  const bar = document.createElement('div'); bar.className = 'fpbar';
  const png = Object.assign(document.createElement('button'), { textContent: 'Download PNG', onclick: () => {
    const img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = () => { const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2; const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0); URL.revokeObjectURL(url);
      c.toBlob((b) => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name }); document.body.append(a); a.click(); a.remove(); }, 'image/png'); };
    img.src = url; } });
  bar.append(png, Object.assign(document.createElement('button'), { textContent: 'Close', onclick: () => floorPlan(false) }));
  const wrap = document.createElement('div'); wrap.className = 'fpsvg'; wrap.innerHTML = svg; fpBox.replaceChildren(bar, wrap); fpBox.hidden = false;
}
const api = {
  floorPlan,
  S: () => S, items, byId, M, get sel() { return sel; }, get mode() { return mode; }, get preset() { return preset; }, pos, get yaw() { return yaw; }, PRESETS, ROOMS, go, jump, select, stick,
  set(patch) { Object.assign(S, patch); if ('quality' in patch) resize(); applySurfaces(); applyVariants(); applyMood(); for (const i of items) if (S.items[i.id]?.over) applyOverrides(i); if (sel) refreshOutline(); save(); ui.sync(); },
  style(k) { const { name, note, ...s } = STYLES[k]; for (const i of Object.values(S.items)) delete i.over; for (const i of items) applyOverrides(i); api.set({ style: k, ...s }); },
  nudge(dx, dz, dy = 0) { if (sel?.mount) { const g = sel.group, r = g.rotation.y; Object.assign(entry(sel), { x: +(g.position.x + Math.cos(r) * dx).toFixed(3), z: +(g.position.z - Math.sin(r) * dx).toFixed(3), y: +Math.max(.4, Math.min(2.5, g.position.y + dy)).toFixed(3) }); placeItem(sel); save(); dirty(); } else if (sel && !sel.fixed) moveItem(sel, sel.group.position.x + dx, sel.group.position.z + dz); },
  rotate(r) { if (sel && !sel.fixed && !sel.mount && !moveItem(sel, sel.group.position.x, sel.group.position.z, r)) ui.toast('Not enough room to turn here'); ui.sync(); },
  recolor(slot, v) { const e = entry(sel); (e.over ||= {})[slot] = v; applyOverrides(sel); save(); ui.sync(); },
  add: addPiece,
  replace(key) { const o = sel, g = o.group, at = { x: g.position.x, z: g.position.z, r: g.rotation.y }; if (blocked({ ...catalogDef(key) }, at.x, at.z, at.r) && !blocked(o, at.x, at.z, at.r)) return ui.toast('That piece is too big for this spot'); api.hide(); addPiece(key, at); },
  duplicate() { const o = sel, e = S.items[o.id]; const n = addPiece(o.key || o.twin); if (!n) return; n.added.v = { ...o.v }; if (e) { const { x, y, z, r, hidden, ...keep } = e; S.items[n.id] = structuredClone(keep); } const id = n.id; unspawn(n); select(spawn(S.added.find((a) => a.id === id))); save(); },
  option(patch) { if (sel.added) Object.assign(sel.added.v, patch); else { sel.v0 ||= { ...sel.v }; Object.assign(entry(sel).v ||= {}, patch); } Object.assign(sel.v, patch); if ('len' in patch || 'sz' in patch) { sel.w0 = patch.len ?? patch.sz; } placeItem(sel); sel.over = {}; rebuild(sel); applyOverrides(sel); if (sel.id === 'table') { syncTableMode(); ui.mapDirty(); } refreshOutline(); zoneSig = ''; save(); dirty(); ui.sync(); },
  scale(k) { const e = entry(sel), old = e.s; e.s = k; const o = sel.group; placeItem(sel); if (blocked(sel, o.position.x, o.position.z, o.rotation.y)) { e.s = old; placeItem(sel); ui.toast('No room to make it bigger here'); } refreshOutline(); save(); dirty(); ui.sync(); },
  get canUndo() { return past.length > 0 || JSON.stringify(S) !== snap; },
  undo() { commit(); if (!past.length) return; const { mood, quality } = S; S = { ...fresh(), ...JSON.parse(past.pop()), mood, quality }; snap = JSON.stringify(S); try { localStorage.setItem(KEY, snap); } catch { /* ignore */ } hydrate(); ui.toast('Undone'); },
  hide() { const it = sel; select(null); if (it.added) { S.added = S.added.filter((a) => a.id !== it.id); delete S.items[it.id]; unspawn(it); save(); dirty(); ui.sync(); return; } sel = it; entry(sel).hidden = true; placeItem(sel); select(null); save(); dirty(); ui.mapDirty(); },
  resetItem() { delete S.items[sel.id]; if (sel.v0) { Object.assign(sel.v, sel.v0); rebuild(sel); } placeItem(sel); applyOverrides(sel); if (sel.id === 'table') syncTableMode(); refreshOutline(); save(); dirty(); ui.sync(); ui.mapDirty(); },
  restore() { for (const i of items) if (S.items[i.id]?.hidden) { delete S.items[i.id].hidden; placeItem(i); } save(); dirty(); ui.sync(); ui.mapDirty(); },
  reset() { const { mood, quality } = S; S = { ...fresh(), mood, quality }; hydrate(); save(); },
  photo() { sharp = true; resize(); const o = outline.visible; outline.visible = false; frame(0); outline.visible = o; view.toBlob(async (b) => {
    const filename = `apartment-${S.style}-${S.mood}.png`, dl = window.claude?.use ? await window.claude.use('downloads').catch(() => null) : null; // hosted page: ask the viewer's permission to save
    if (dl) { try { await dl.save({ filename, data: b }); } catch (e) { if (e?.code !== 'declined') ui.toast('The image could not be saved here'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }); },
};

let ptr = null;
view.addEventListener('pointerdown', (e) => {
  view.focus(); if (e.button) return; ptr = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, drag: null };
  if (sel && !sel.fixed && !document.pointerLockElement && pick(e) === sel) { ray.ray.intersectPlane(ground, v2) ; const h = ray.intersectObject(sel.group, true)[0]; ground.constant = -h.point.y; ptr.drag = { ox: sel.group.position.x - h.point.x, oz: sel.group.position.z - h.point.z }; orbit.enabled = false; }
  view.setPointerCapture(e.pointerId); view.classList.add(ptr.drag ? 'move' : 'drag');
});
view.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement) { yaw -= e.movementX * .0021; pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * .0021)); return; }
  if (!ptr) return; const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly; ptr.lx = e.clientX; ptr.ly = e.clientY; ptr.moved += Math.abs(dx) + Math.abs(dy); if (ptr.moved < 5) return;
  if (ptr.drag && sel.mount) { castAt(e); const h = wallHit(ray.ray.origin.clone(), ray.ray.direction.clone()); if (h) { Object.assign(entry(sel), { x: +h.x.toFixed(3), y: +Math.max(.4, Math.min(2.5, h.y)).toFixed(3), z: +h.z.toFixed(3), r: +h.r.toFixed(4) }); placeItem(sel); save(); dirty(); } } else if (ptr.drag) { castAt(e); if (ray.ray.intersectPlane(ground, v2) && v2.distanceTo(camera.position) < 30) moveItem(sel, v2.x + ptr.drag.ox, v2.z + ptr.drag.oz); } else if (mode === 'walk') { yaw += dx * .0034; pitch = Math.max(-1.35, Math.min(1.35, pitch + dy * .0034)); ui.moved(); }
});
const up = (e) => { view.classList.remove('drag', 'move'); if (!ptr) return; const p = ptr; ptr = null; ground.constant = 0; orbit.enabled = mode !== 'walk'; if (p.moved < 5 && e.type === 'pointerup') { const it = pick(e); if (it && document.pointerLockElement) document.exitPointerLock(); select(it); } };
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
document.addEventListener('pointerlockchange', () => { $('#cross').hidden = !document.pointerLockElement; });
addEventListener('blur', () => keys.clear());
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ' && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); api.undo(); return; }
  if (/INPUT|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code;
  if (/^(Key[WASD]|Arrow|Shift)/.test(c)) { keys.add(c); if (c.startsWith('Arrow')) e.preventDefault(); if (mode !== 'walk' && !c.startsWith('Shift')) { mode = 'walk'; preset = ''; applyView(); ui.sync(); } return; }
  if (e.repeat && c !== 'KeyQ' && c !== 'KeyE') return; const n = /^Digit([1-9])$/.exec(c);
  if (n) go(PRESETS[n[1] - 1][0]); else if (c === 'KeyO') go('orbit'); else if (c === 'KeyM') go('plan'); else if (c === 'Escape') { floorPlan(false); document.body.classList.remove('clean'); select(null); } else if (c === 'KeyH') document.body.classList.toggle('clean');
  else if (c === 'KeyF' && mode === 'walk') { if (document.pointerLockElement) document.exitPointerLock(); else view.requestPointerLock()?.catch?.(() => ui.toast('Mouse lock is not available here. Drag to look instead.')); }
  else if (sel && !sel.fixed && (c === 'KeyQ' || c === 'KeyE')) api.rotate(sel.group.rotation.y + (c === 'KeyQ' ? 1 : -1) * Math.PI / 12); else if (sel && (c === 'Delete' || c === 'Backspace')) api.hide();
});

/* ---------- post-processing ---------- */
const composer = new EffectComposer(renderer), ao = new N8AOPass(scene, camera, 2, 2), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .1, .55, 1.05);
Object.assign(ao.configuration, { aoRadius: .7, distanceFalloff: .6, intensity: 2.6, halfRes: true, gammaCorrection: false, color: new THREE.Color('#1c0f06') }); ao.setQualityMode('Medium');
composer.addPass(ao); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new SMAAPass());
// Full resolution when the view is still, lighter while it moves.
let moveDpr = 1, sharp = true;
function resize() {
  const w = innerWidth, h = innerHeight, hq = S.quality === 'high', d = Math.min(devicePixelRatio, sharp ? (hq ? 1.5 : PHONE ? 1 : 1.25) : moveDpr);
  renderer.setPixelRatio(d); renderer.setSize(w, h, false);
  if (hq) { composer.setPixelRatio(d); composer.setSize(w, h); bloom.setSize(w * d * .5, h * d * .5); mirrorRT.setSize(Math.round(w * d * .4), Math.round(h * d * .4)); } // effect buffers only in high quality
  else if (mirrorRT.width > 1) { mirrorRT.setSize(1, 1); composer.setSize(2, 2); bloom.setSize(2, 2); }
  camera.aspect = w / h; camera.fov = w / h < 1 ? 76 : 60; camera.updateProjectionMatrix(); wake = performance.now() + 400;
}
addEventListener('resize', resize);

/* ---------- loop ---------- */
let slow = 0; const perf = { t: 0, n: 0, fps: 0 }; let last = performance.now(), lastDraw = 0, movedAt = 0; const prevView = new THREE.Matrix4();
function tune(dt) { // judged only while moving: lower the moving resolution, then drop effects
  if (dt > .25) return; perf.t += dt; perf.n++; if (perf.t < 2) return; perf.fps = perf.n / perf.t; perf.t = perf.n = 0;
  if (perf.fps >= 26) slow = 0; else if (++slow >= 3) { slow = 0; if (moveDpr > .7) { moveDpr -= .15; resize(); } else if (S.quality === 'high') { api.set({ quality: 'fast' }); ui.toast('Switched to fast rendering to keep movement smooth'); } }
}
function loop(now) {
  const gap = (now - last) / 1000; last = now; step(Math.min(.1, gap));
  const moving = !prevView.equals(camera.matrixWorld); prevView.copy(camera.matrixWorld);
  if (moving) { movedAt = now; tune(gap); if (sharp && devicePixelRatio > moveDpr && (keys.size || ptr || document.pointerLockElement || mode !== 'walk' || stick.x || stick.y)) { sharp = false; resize(); } }
  else if (!sharp && now - movedAt > 220) { sharp = true; resize(); }
  if (!moving && now > wake && now - lastDraw < 48) return; // at rest only the fish move
  lastDraw = now; draw(gap);
}
function step(dt) { if (mode === 'walk') walk(dt); else orbit.update(); doors(dt); camera.updateMatrixWorld(); }
function draw(dt) {
  swim(byId.unit, performance.now() / 1000); sway(items, performance.now() / 1000); cullRooms(); cullPoints();
  if (fu.reflK.value > 0) renderMirror();
  if (S.quality === 'high') composer.render(dt); else renderer.render(scene, camera);
  ui.tick();
}
function frame(dt) { step(dt); draw(dt); }
const ui = createUI(api);
if (!Array.isArray(S.added)) S.added = []; resize(); applySurfaces(); applyVariants(true); for (const a of S.added) spawn(a); for (const i of items) { const v = S.items[i.id]?.v; if (v) { i.v0 = { ...i.v }; Object.assign(i.v, v); rebuild(i); } } items.forEach((i) => { placeItem(i); applyOverrides(i); }); syncTableMode(); applyMood(); go('living', true); ui.sync();
stage('first frame'); renderer.setAnimationLoop(loop);
setTimeout(() => stage('ok'), 12000); // survived start-up
view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage('graphics lost'); ui.toast('The phone ran out of graphics memory. Reload the page to continue in light mode.'); });
if (CRASHED) setTimeout(() => ui.toast('The last visit did not finish loading, so this one runs in light mode'), 1500); else if (LITE) setTimeout(() => ui.toast('Light mode is on. Add ?full to the address for full detail.'), 1500);
requestAnimationFrame(() => requestAnimationFrame(() => { $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 800); }));
window.__app = { floorPlanSVG: () => floorPlanSVG({ walls: arch.colliders, doors: arch.doors, items }), api, items, byId, pos, PRESETS, go, select, perf, sim(dt) { walk(dt); doors(dt); }, frame, renderer, keys, look(y, p) { yaw = y; pitch = p; }, get S() { return S; }, blocked, arch };
