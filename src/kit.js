// Geometry builder + the shared material registry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';

export const H = 2.8; // ceiling height, metres

/* ---------- materials ----------
   kind: 'paint' takes a hex colour, 'fabric' a hex colour over a weave, 'wood' a tone key. */
export const M = {};
const std = (name, p, kind) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, ...p });
  m.name = name; m.userData.kind = kind; M[name] = m; return m;
};
const W = (name, tone, rough = 0.5) => std(name, { map: T.wood(tone), roughness: rough }, 'wood');
const F = (name, color, weave = 'linen') => {
  const t = T.fabric(weave);
  return std(name, { color, map: t, bumpMap: t, bumpScale: .6, roughness: 0.95 }, 'fabric');
};
std('wall', { color: '#efe6d8', map: T.plaster(), roughness: 0.92 }, 'paint');
std('ceiling', { color: '#f5efe5', roughness: 0.95 });
{ const a = T.bathWall('limestone'), b = T.bathWall('tadelakt'), r = T.rock(), p = T.pebbles();
  std('bathTile', { map: a.map, bumpMap: a.bump, bumpScale: 1.6, roughness: 0.38 }); std('bathTile2', { map: b.map, bumpMap: b.bump, bumpScale: 1, roughness: 0.55 });
  std('bathRock', { map: r.map, bumpMap: r.bump, bumpScale: 5, roughness: 0.9 }); std('pebble', { map: p.map, bumpMap: p.bump, bumpScale: 9, roughness: 0.4 }); }
std('cabinet', { color: '#e3d8c8', roughness: 0.55 }, 'paint');
std('baseCab', { color: '#77836a', roughness: 0.5 }, 'paint');
{ const t = T.tile('olive'); std('tile', { map: t.map, bumpMap: t.bump, bumpScale: 5, roughness: 0.16 }); }
std('gap', { color: '#3a3029', roughness: 0.9 });
std('stone', { map: T.stone('cream'), roughness: 0.3 });
W('door', 'walnut'); W('wood', 'walnut'); W('tableWood', 'smoked', 0.38);
std('black', { color: '#1b1918', roughness: 0.48, metalness: 0.35 });
std('gloss', { color: '#0b0b0c', roughness: 0.08, metalness: 0.2 });
std('liftSteel', { color: '#cfccc6', map: T.brushed(), roughness: .36, metalness: .35 }); std('marigold', { color: '#e8861a', roughness: .8 }); std('marigold2', { color: '#f2b12c', roughness: .8 }); std('lobbyWall', { color: '#dcd5ca', roughness: .92 }, 'paint'); std('lobbyFloor', { map: T.stone('cream'), roughness: .35 });
std('doorJaali', { map: T.brassJaali(), color: '#c8994f', metalness: .7, roughness: .32, alphaTest: .5, side: THREE.DoubleSide }); std('flyMesh', { color: '#191919', transparent: true, opacity: .3, roughness: .9, side: THREE.DoubleSide, depthWrite: false }); M.doorJaali.userData.noShadow = M.flyMesh.userData.noShadow = true;
std('namePlate', { map: T.plate('Mrs. Prerana Rasam'), roughness: .45, metalness: .15 }); std('liftDisplay', { map: T.plate('▲ 21', { w: 256, h: 128, bg: '#0d0d0d', fg: '#ff5a36', border: false, font: "bold 70px 'Helvetica', Arial, sans-serif" }), emissive: '#ffffff', emissiveMap: T.plate('▲ 21', { w: 256, h: 128, bg: '#0d0d0d', fg: '#ff5a36', border: false }), emissiveIntensity: .7 });
std('steel', { color: '#b9b3aa', map: T.brushed(), roughness: 0.32, metalness: 0.88 });
std('chrome', { color: '#d8d8d8', roughness: 0.12, metalness: 1 });
std('brass', { color: '#b98d4a', roughness: 0.28, metalness: 0.95 });
std('ceramic', { color: '#efe8dc', roughness: 0.45 }, 'paint');
std('clay', { color: '#c9b498', roughness: 0.85 }, 'paint');
std('porcelain', { color: '#fbfaf7', roughness: 0.12 });
std('coffee', { color: '#efe7d9', map: T.plaster(), roughness: 0.6 }, 'paint');
std('terracotta', { color: '#b5572c', roughness: 0.8 }, 'paint');
std('books', { color: '#e8e0d2', roughness: 0.8 });
std('booksDark', { color: '#3b332d', roughness: 0.8 });
std('lemon', { color: '#eeb02f', roughness: 0.55 });
std('sage', { color: '#8c9a78', roughness: 0.6 });
std('leaf', { color: '#4d7432', roughness: 0.55, side: THREE.DoubleSide });
std('leafSoft', { color: '#6f8550', roughness: 0.7, side: THREE.DoubleSide });
std('twig', { color: '#4b3524', roughness: 0.9 });
std('soil', { color: '#34271d', roughness: 1 });
std('cane', { map: T.cane(), roughness: 0.75 });
std('screen', { color: '#08090b', roughness: 0.12, metalness: 0.3 });
F('sofa', '#e9dfcf', 'boucle'); F('cushion', '#78863c'); F('cushion2', '#f2eade');
F('chair', '#e8dccb'); F('accent', '#d9c7ac', 'boucle');
F('bedding', '#eee5d7'); F('throw', '#9b8469'); F('bedBase', '#cbb99f'); F('accentPillow', '#b5572c');
F('drape', '#cbbba5'); F('garment1', '#8d7f70'); F('garment2', '#453f3b'); F('garment3', '#c9bba8');
M.drape.side = THREE.DoubleSide;
F('linen', '#cdbb9f'); F('seat', '#efe6d6'); F('olive', '#5f6a3a'); F('fur', '#f6efe4', 'boucle'); F('nookSage', '#b2b89c'); F('nookPeach', '#dba88a'); F('nookChair', '#dcd6cc', 'boucle'); F('nookThrow', '#b9a690'); F('nookRug', '#ddd0bb', 'boucle'); F('sareePink', '#c96b80'); F('sareePlum', '#6d3558'); F('sareeTeal', '#2c7672'); F('sareeMustard', '#c79a2c'); F('sareeRed', '#a02c2c'); F('sareeBlue', '#334f78');
M.linen.map = M.linen.map.clone(); M.linen.map.repeat.set(3, 3); M.linen.bumpMap = M.linen.map; M.linen.bumpScale = .6; M.linen.emissive.set('#c9b08a'); M.linen.emissiveIntensity = .07;
std('gingham', { map: T.gingham(), roughness: .95 }); std('block', { map: T.block(), roughness: .95 });
std('rattan', { color: '#b88a55', roughness: .7 }, 'paint'); std('rope', { color: '#d8bd90', map: T.rings(), bumpMap: T.rings(), bumpScale: 3, roughness: 1 }, 'fabric');
std('travertine', { map: T.stone('travertine'), roughness: .55 }); std('deck', { map: T.wood('teak'), roughness: .65 });
std('glazeGreen', { color: '#7d8547', roughness: .24 }, 'paint'); std('glazeOchre', { color: '#a98a4a', roughness: .45 }, 'paint'); std('bisque', { color: '#dcc8a6', roughness: .75 }, 'paint'); std('enamel', { color: '#f6f1e6', roughness: .18 });
W('bathOak', 'oak', .55); std('floral', { map: T.floral(), roughness: .9, emissive: '#e8c98f', emissiveMap: T.floral(), emissiveIntensity: .4 }); std('mirrorBath', { map: T.glint(), roughness: .08, metalness: .6, emissive: '#d9c9ae', emissiveMap: T.glint(), emissiveIntensity: .28 }); std('basinStone', { color: '#3f3d3a', roughness: .42 }, 'paint'); F('towel', '#f3ede2'); std('bottle', { color: '#2b231d', roughness: .28 }); std('bathMat', { color: '#5f5b55', map: T.jute(), bumpMap: T.jute(), bumpScale: 3, roughness: 1 }, 'fabric');
std('lime', { color: '#86a637', roughness: .5 }); std('petal', { color: '#e6a9a0', roughness: .8, side: THREE.DoubleSide });
std('rug', { color: '#7b8248', map: T.rings(), bumpMap: T.rings(), bumpScale: 3, roughness: 1 }, 'fabric');
std('rugFlat', { color: '#7b8248', map: T.jute(), bumpMap: T.jute(), bumpScale: 3, roughness: 1 }, 'fabric');
std('jute', { color: '#cfae7f', map: T.jute(), bumpMap: T.jute(), bumpScale: 3, roughness: 1 }, 'fabric');
std('mural', { map: T.mural('terracotta'), roughness: 0.95 });
std('abstract', { map: T.abstractArt(), roughness: 0.95 });
{ const d = T.leafDoor('walnut'); std('leafDoor', { map: d.map, bumpMap: d.bump, bumpScale: 9, roughness: 0.5 }); }
std('jaali', { color: '#b98d4a', alphaMap: T.jaali(), alphaTest: 0.5, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
std('tankBack', { map: T.tank(), emissive: '#ffffff', emissiveMap: T.tank(), roughness: 1 });
std('mirror', { color: '#efebe4', roughness: 0.06, metalness: 1, emissive: '#b8a88f', emissiveIntensity: .3 });
std('fish', { color: '#f08a2c', emissive: '#a8480c', emissiveIntensity: 0.7, roughness: 0.4 });
std('fish2', { color: '#d8e6ef', emissive: '#4f6b7c', emissiveIntensity: 0.6, roughness: 0.4 });
// see-through
const soft = (name, p) => { const m = std(name, { transparent: true, depthWrite: false, ...p }); m.userData.noShadow = true; return m; };
soft('glass', { color: '#dfeae8', opacity: 0.1, roughness: 0.03, metalness: 0.1 });
soft('smokeGlass', { color: '#4b3a2c', opacity: 0.34, roughness: 0.06, metalness: 0.2 });
soft('amberGlass', { color: '#e8c79a', opacity: 0.5, roughness: 0.1, emissive: '#ffb765', emissiveIntensity: 0.2 });
soft('flute', { map: T.flutes(), opacity: 0.85, roughness: 0.2 });
soft('sheer', { color: '#fffaf0', opacity: 0.52, roughness: 1, side: THREE.DoubleSide, emissive: '#fff3dd', emissiveIntensity: 0.12 });
soft('tankWater', { color: '#3f97bd', opacity: 0.3, roughness: 0.2, emissive: '#1f7fa8', emissiveIntensity: .35 });
soft('water', { color: '#8fd0ee', opacity: 0.12, roughness: 0.05 });
std('sheerLinen', { color: '#d9c7a6', map: T.fabric('linen'), roughness: 1, side: THREE.DoubleSide, emissive: '#c9a877', emissiveIntensity: .12 }, 'fabric'); std('caneLamp', { map: T.cane(), emissive: '#ffb35c', emissiveMap: T.cane(), emissiveIntensity: .5, side: THREE.DoubleSide, roughness: .8 }); M.caneLamp.userData.lamp = .5; M.caneLamp.userData.noShadow = true; std('rope2', { color: '#cbb083', roughness: 1 });
// light sources: intensity is driven by the lighting mood
const lamp = (name, color, base) => { const m = std(name, { color: '#000', emissive: color, emissiveIntensity: base }); m.userData.lamp = base; m.userData.noShadow = true; return m; };
lamp('led', '#ffc98a', 3); lamp('bulb', '#ffd6a0', 2.2); lamp('spot', '#ffe7c4', 4); lamp('flame', '#ffab45', 4);
std('litBack', { color: '#8f6a45', emissive: '#e8964a', emissiveIntensity: 0.5, roughness: 0.9 }); M.litBack.userData.lamp = 0.6;
// additive wall-wash decals
const glow = (name, map, color, base) => {
  const m = new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: base, polygonOffset: true, polygonOffsetFactor: -2 });
  m.name = name; m.userData.glow = base; m.userData.noShadow = true; M[name] = m;
};
glow('glowDown', T.glowDown(), '#ffb668', 0.6); glow('glowDisc', T.glowDisc(), '#ffbd78', 0.5); glow('glowRing', T.glowRing(), '#ffbe78', 0.8);
glow('glowTank', T.glowDisc(), '#6cc4f2', 0.3); glow('glowArch', T.archGlow(), '#ffbe78', 0.9); glow('glowHalo', T.archHalo(), '#ffc684', 0.85); std('linenShade', { color: '#eadcc0', emissive: '#ffcf8a', emissiveIntensity: .55, roughness: 1 }); std('projScreen', { color: '#efece4', roughness: .92 }); std('projMovie', { map: T.cinema(), roughness: .85, emissive: '#ffffff', emissiveMap: T.cinema(), emissiveIntensity: .95 }); std('archPlaster', { color: '#e8dcc8', roughness: .96 });

{ const m = new THREE.MeshBasicMaterial({ color: '#2a1c10', transparent: true, opacity: .13, depthWrite: false }); m.name = 'mouldShade'; m.userData.noShadow = true; M.mouldShade = m; } // soft contact shadow beside wall mouldings
// Artwork for added paintings: one material per picture, shared between frames.
const arts = new Map();
export function artMaterial(v) {
  const key = v.img || v.art; if (arts.has(key)) return arts.get(key);
  const m = new THREE.MeshStandardMaterial({ roughness: .95 }); m.name = 'art';
  if (v.img) { const t = new THREE.TextureLoader().load(v.img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; } else m.map = v.art === 'abstract' ? T.abstractArt() : v.art === 'dunes' || v.art === 'dunes2' ? T.dunes(v.art === 'dunes2' ? 1 : 0) : T.mural(v.art);
  arts.set(key, m); return m;
}

/* ---------- geometry ---------- */
// UVs in metres from the dominant normal, so every texture keeps its real-world scale.
export function metricUV(g, swap) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = swap ? v : u; uv[i * 2 + 1] = swap ? u : v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

// Collects parts, then merges them into one mesh per material.
export class Kit {
  constructor() { this.parts = new Map(); }
  add(g, mat, x, y, z, o = {}) {
    if (!mat) throw new Error('missing material');
    if (!o.keepUV) metricUV(g, o.swap);
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), ONE));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g); return this;
  }
  // x,z = centre; y = underside
  box(w, h, d, mat, x = 0, y = 0, z = 0, o = {}) {
    const g = o.r ? new RoundedBoxGeometry(w, h, d, o.seg || 3, Math.min(o.r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, mat, x, y + h / 2, z, o);
  }
  cyl(r1, r2, h, mat, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 28, 1, !!o.open), mat, x, y + h / 2, z, o); }
  ball(r, mat, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || 22, 16); if (o.s) g.scale(...o.s); return this.add(g, mat, x, y, z, o); }
  lathe(pts, mat, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 32), mat, x, y, z, o); }
  plane(w, h, mat, x, y, z, o = {}) { return this.add(new THREE.PlaneGeometry(w, h), mat, x, y, z, { keepUV: true, ...o }); }
  tube(pts, r, mat, o = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(c, o.seg || 14, r, o.rs || 6), mat, o.x || 0, o.y || 0, o.z || 0, o);
  }
  done() {
    const G = new THREE.Group();
    for (const [mat, gs] of this.parts) {
      const m = new THREE.Mesh(mergeGeometries(gs), mat);
      m.castShadow = !mat.userData.noShadow; m.receiveShadow = !mat.userData.glow; m.userData.mat = mat.name;
      if (mat.transparent) m.renderOrder = mat.userData.glow ? 1 : 2;
      G.add(m);
    }
    return G;
  }
}
