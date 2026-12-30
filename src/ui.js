import * as T from './textures.js';
import { STYLES, PAL, MOODS, KITCHENS } from './presets.js';
import { WALLS } from './architecture.js';
import { X as TX, Z as TZ, W as AW, L0, L1 } from './layout.js';
import { CATALOG, ART_NAMES, TAPS, TAP_FINISH } from './furniture.js';

const $ = (s) => document.querySelector(s);
const el = (tag, p = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(p)) k in n ? (n[k] = v) : n.setAttribute(k, v); n.append(...kids.filter((x) => x != null)); return n; };
const SLOT = { wood: 'Timber', tableWood: 'Timber', sofa: 'Upholstery', cushion: 'Accent cushions', cushion2: 'Light cushions', throw: 'Throw', rug: 'Rug', rugFlat: 'Rug', coffee: 'Finish', accent: 'Upholstery', chair: 'Upholstery', cabinet: 'Cabinet fronts', stone: 'Stone', ceramic: 'Pot', clay: 'Pot', leaf: 'Foliage', bedding: 'Bedding', bedBase: 'Bed base', accentPillow: 'Accent pillow', jute: 'Rug', cane: 'Cane tint', wall: 'Wall paint', linen: 'Linen panelling', baseCab: 'Lower cabinets', travertine: 'Stone', seat: 'Seat cushion', olive: 'Accent textile', fur: 'Fluffy textile', rattan: 'Rattan', glazeGreen: 'Green glaze', bisque: 'Clay', glazeOchre: 'Ochre glaze', sheerLinen: 'Linen', rope: 'Rope', terracotta: 'Pot', towel: 'Towels', bathOak: 'Vanity wood', basinStone: 'Basin', bathMat: 'Mat', nookChair: 'Upholstery', nookRug: 'Rug', archPlaster: 'Plaster', nookSage: 'Cushions', nookPeach: 'Cushions', nookThrow: 'Throw' };
const METAL = { black: '#1b1918', brass: '#b98d4a', chrome: '#d9dadb', steel: '#a49e95' };
const thumbs = new Map();
const thumb = (key, tex) => { if (!thumbs.has(key)) { const c = document.createElement('canvas'); c.width = c.height = 96; const s = tex.image, n = Math.min(s.width, s.height) * (key[0] === 'm' ? 1 : .5); c.getContext('2d').drawImage(s, 0, 0, n, n, 0, 0, 96, 96); thumbs.set(key, `url(${c.toDataURL('image/jpeg', .8)})`); } return thumbs.get(key); };

export function createUI(app) {
  const panel = $('#panel'), toggle = $('#toggle'); let tab = 'Style', open = innerWidth > 900, started = false;
  const setOpen = (v) => { open = v; panel.classList.toggle('shut', !v); toggle.textContent = v ? 'Hide panel' : 'Customize'; toggle.setAttribute('aria-expanded', v); document.documentElement.style.setProperty('--shift', v && innerWidth > 900 ? '320px' : '0px'); };
  toggle.onclick = () => setOpen(!open); setOpen(open);

  /* controls */
  const colours = (list, cur, fn) => {
    const w = el('div', { className: 'sw' }, ...list.map((c) => el('button', { style: `background:${c}`, title: c, 'aria-label': 'Colour ' + c, 'aria-pressed': c === cur, onclick: () => fn(c) })));
    const i = el('input', { type: 'color', value: /^#/.test(cur || '') ? cur : '#cccccc', 'aria-label': 'Custom colour', onchange: () => fn(i.value) }); w.append(el('label', { title: 'Custom colour' }, '+', i)); return w;
  };
  const textures = (defs, make, pre, cur, fn) => el('div', { className: 'sw' }, ...Object.entries(defs).map(([k, d]) => el('button', { style: `background-image:${thumb(pre + k, make(k))}`, title: d.name, 'aria-label': d.name, 'aria-pressed': k === cur, onclick: () => fn(k) })));
  const woods = (cur, fn) => textures(T.WOODS, T.wood, 'w', cur, fn), stones = (cur, fn) => textures(T.STONES, T.stone, 's', cur, fn);
  const seg = (opts, cur, fn) => el('div', { className: 'seg' }, ...opts.map(([v, l]) => el('button', { 'aria-pressed': v === cur, onclick: () => fn(v) }, l)));
  const h = (t, note) => el('h2', {}, t, note ? el('span', {}, note) : null);

  const tapControls = (S) => [h('Kitchen design'), seg(Object.entries(KITCHENS).map(([k, v]) => [k, v.name]), S.kfront, (k) => { const { name, ...p } = KITCHENS[k]; app.set(p); }), h('Kitchen tap', TAP_FINISH[S.tapFinish]), seg(Object.entries(TAPS), S.tap, (tap) => app.set({ tap })), el('div', { className: 'sw', style: 'margin-top:10px' }, ...Object.keys(TAP_FINISH).map((k) => el('button', { style: `background:${METAL[k]}`, title: TAP_FINISH[k], 'aria-label': TAP_FINISH[k], 'aria-pressed': S.tapFinish === k, onclick: () => app.set({ tapFinish: k }) })))];
  const TABS = {
    Style: (S) => [
      ...Object.entries(STYLES).map(([k, s]) => el('button', { className: 'style', 'aria-pressed': S.style === k, onclick: () => app.style(k) },
        el('i', {}, ...[s.wall, T.WOODS[s.wood].base, s.sofa, T.FLOORS[s.floor].chip, s.cushion, T.STONES[s.stone].c[0]].map((c) => el('s', { style: `background:${c}` }))), el('span', {}, el('b', {}, s.name), el('small', {}, s.note)))),
      h('Rendering'), seg([['high', 'High quality'], ['fast', 'Fast']], S.quality, (v) => app.set({ quality: v })),
      el('div', { className: 'row' }, el('button', { className: 'btn', onclick: () => app.undo() }, 'Undo'), el('button', { className: 'btn', onclick: app.photo }, 'Save image'), el('button', { className: 'btn', title: 'Resets every colour, material and furniture position to the original design', onclick: (e) => { const b = e.currentTarget; if (b.dataset.armed) { app.reset(); return; } b.dataset.armed = 1; b.textContent = 'Click again to reset'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Reset design'; } }, 4000); } }, 'Reset design')),
      h('Shortcuts'), el('p', {}, 'W A S D or arrows to walk, Shift to go faster. Drag to look, or press F to lock the mouse. Cmd or Ctrl + Z undoes. 1–9 jump to rooms, O dollhouse, M plan, H hide controls.'),
    ],
    Surfaces: (S) => [
      h('Wall paint'), colours(PAL.wall, S.wall, (wall) => app.set({ wall })), h('Flooring', T.FLOORS[S.floor].name), textures(T.FLOORS, T.floorTex, 'f', S.floor, (floor) => app.set({ floor })),
      h('TV wall & flush door linen'), colours(PAL.panel, S.panel, (panel) => app.set({ panel })), h('Upper & tall cabinets'), colours(PAL.cabinet, S.cabinet, (cabinet) => app.set({ cabinet })), h('Kitchen lower cabinets'), colours(PAL.base, S.base, (base) => app.set({ base })), h('Kitchen wall tiles', T.TILES[S.tile].name), textures(T.TILES, (k) => T.tile(k).map, 't', S.tile, (tile) => app.set({ tile })), h('Master bath walls', T.BATHS[S.bath1].name), textures(T.BATHS, (k) => T.bathWall(k).map, 'b1', S.bath1, (bath1) => app.set({ bath1 })), h('Guest bath walls', T.BATHS[S.bath2].name), textures(T.BATHS, (k) => T.bathWall(k).map, 'b2', S.bath2, (bath2) => app.set({ bath2 })), h('Countertops', T.STONES[S.stone].name), stones(S.stone, (stone) => app.set({ stone })),
      h('Doors', T.WOODS[S.door].name), woods(S.door, (door) => app.set({ door })), h('Feature wall & joinery', T.WOODS[S.wood].name), woods(S.wood, (wood) => app.set({ wood })),
    ],
    Add: () => [
      el('p', { style: 'margin-top:12px' }, 'New pieces appear in front of you, ready to drag into place. Face a wall before adding a painting or wall light.'),
      ...Object.entries(CATALOG).flatMap(([g, list]) => [h(g), el('div', { className: 'adds' }, ...Object.entries(list).map(([k, d]) => el('button', { onclick: () => app.add(k) }, d.name)))]),
    ],
    Furnish: (S) => [
      h('Sofa'), colours(PAL.fabric, S.sofa, (sofa) => app.set({ sofa })), el('div', { className: 'row' }), seg(Object.entries(T.FABRICS), S.fabric, (fabric) => app.set({ fabric })),
      h('Sofa cushions'), colours(PAL.fabric, S.cushion, (cushion) => app.set({ cushion })),
      h('Living rug'), seg([['oval', 'Oval'], ['round', 'Round'], ['rect', 'Rectangle']], S.rugShape, (rugShape) => app.set({ rugShape })), el('div', { className: 'row' }), colours(PAL.fabric, S.rug, (rug) => app.set({ rug })),
      h('Artwork', T.ARTS[S.art].name), el('div', { className: 'sw big' }, ...Object.entries(T.ARTS).map(([k, a]) => el('button', { style: `background-image:${thumb('m' + k, T.mural(k))}`, 'aria-pressed': k === S.art, onclick: () => app.set({ art: k }) }, el('span', {}, a.name)))),
      h('Entrance partition'), seg([[true, 'Aquarium'], [false, 'Open shelves']], S.aquarium, (aquarium) => app.set({ aquarium })),
      h('Dining table', T.WOODS[S.tableWood].name), woods(S.tableWood, (tableWood) => app.set({ tableWood })), h('Dining chairs'), colours(PAL.fabric, S.chair, (chair) => app.set({ chair })),
      h('Curtains'), seg([['sheer', 'Sheer'], ['drapes', 'Linen drapes'], ['none', 'None']], S.curtains, (curtains) => app.set({ curtains })),
      ...tapControls(S),
      h('Bedding'), colours(PAL.fabric, S.bedding, (bedding) => app.set({ bedding })), h('Bedroom accent pillow'), colours(PAL.fabric, S.pillow, (pillow) => app.set({ pillow })),
      h('Edit a single piece'), picker(), Object.values(S.items).some((i) => i.hidden) ? el('div', { className: 'row' }, el('button', { className: 'btn', onclick: app.restore }, 'Bring back removed pieces')) : null,
    ],
  };
  const picker = () => { const s = el('select', { 'aria-label': 'Choose a piece to edit' }, el('option', { value: '' }, 'Choose a piece, or click it in the room'), ...app.items.filter((i) => i.group.visible).map((i) => el('option', { value: i.id }, i.name))); s.onchange = () => s.value && app.select(app.byId[s.value]); return s; };

  function itemView(it) {
    const S = app.S(), o = S.items[it.id]?.over || {}, present = new Set(); it.body.traverse((m) => m.userData.mat && present.add(m.userData.mat)); const deg = Math.round(((it.group.rotation.y * 180 / Math.PI) % 360 + 360) % 360);
    const out = [el('h1', {}, it.name), el('div', { className: 'row', style: 'margin-top:0' }, el('button', { className: 'btn', onclick: () => app.select(null) }, 'Done'), it.added ? el('button', { className: 'btn', onclick: () => app.duplicate() }, 'Duplicate') : el('button', { className: 'btn', onclick: app.resetItem }, 'Reset piece'), el('button', { className: 'btn', onclick: app.hide }, 'Remove'))];
    const range = (label, min, max, step, val, fn) => { const r = el('input', { type: 'range', min, max, step, value: val, 'aria-label': label, onchange: () => fn(+r.value) }); return r; }, m = (x) => x.toFixed(2).replace(/0$/, '') + ' m';
    if (it.type === 'painting') {
      out.push(h('Picture', it.v.img ? 'Your picture' : ART_NAMES[it.v.art]), el('div', { className: 'sw big' }, ...Object.entries(ART_NAMES).map(([k, n]) => el('button', { style: `background-image:${thumb('m' + k, k === 'abstract' ? T.abstractArt() : T.mural(k))}`, 'aria-pressed': !it.v.img && it.v.art === k, onclick: () => app.option({ art: k, img: null }) }, el('span', {}, n)))));
      const f = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => readImage(f.files[0]) }); out.push(el('div', { className: 'row' }, el('button', { className: 'btn', onclick: () => f.click() }, 'Use my own picture'), f));
      out.push(h('Shape'), seg([['tall', 'Tall'], ['wide', 'Wide'], ['square', 'Square'], ['round', 'Round']], it.v.shape, (shape) => app.option({ shape })), h('Width', m(it.v.sz)), range('Width', .3, 1.8, .05, it.v.sz, (sz) => app.option({ sz })), h('Frame'), seg([['black', 'Black'], ['wood', 'Timber'], ['brass', 'Brass'], ['ceramic', 'Cream']], it.v.frame, (frame) => app.option({ frame })));
    }
    if (it.sized) { out.push(h('Length', m(it.v.len)), range('Length', it.minLen || .4, 5, .05, it.v.len, (len) => app.option({ len }))); if (it.v.hgt) out.push(h('Height', m(it.v.hgt)), range('Height', .6, 2.8, .05, it.v.hgt, (hgt) => app.option({ hgt }))); if (it.type === 'archwall') out.push(h('Opening'), seg([[true, 'Arched'], [false, 'Square']], it.v.arch !== false, (arch) => app.option({ arch }))); }
    if (it.id === 'sink') out.push(...tapControls(S));
    if (it.type === 'linenWall') out.push(h('Wall design'), seg([['moulded', 'Moulded arcs'], ['panels', 'Seamed panels']], it.v.mode || 'moulded', (mode) => app.option({ mode })));
    if (it.type === 'sofaBed') out.push(h('Use as'), seg([['sofa', 'Daybed'], ['bed', 'Pull-out bed']], it.v.state || 'sofa', (state) => app.option({ state })));
    if (it.type === 'table') out.push(h('Table mode'), seg([['wall', 'Wall console'], ['half', 'Everyday 3-seat'], ['full', 'Full 6-seat']], it.v.state || 'wall', (state) => app.option({ state })));
    if (it.type === 'cinemaBeam') out.push(h('Projector screen'), seg([['up', 'Rolled up'], ['down', 'Down'], ['movie', 'Down + movie']], it.v.state || 'up', (state) => app.option({ state })));
    if (it.type === 'archHead') out.push(h('Headwall'), seg([['halo', 'Halo arch'], ['floral', 'Floral arch'], ['fluted', 'Fluted walnut'], ['linen', 'Linen + art']], it.v.mode || 'halo', (mode) => app.option({ mode })));
    for (const s of it.slots.filter((x) => present.has(x))) {
      const k = app.M[s].userData.kind, cur = o[s], fn = (v) => app.recolor(s, v); out.push(h(SLOT[s] || s));
      out.push(k === 'wood' ? woods(cur ?? (s === 'tableWood' ? S.tableWood : S.wood), fn) : s === 'stone' || s === 'travertine' ? stones(cur ?? (s === 'stone' ? S.stone : 'travertine'), fn) : colours(s === 'leaf' ? PAL.leaf : k === 'fabric' ? PAL.fabric : s === 'cabinet' ? PAL.cabinet : PAL.paint, cur ?? '#' + app.M[s].color.getHexString(), fn));
    }
    if (it.mount) {
      const B = (t, l, x, y) => el('button', { 'aria-label': l, onclick: () => app.nudge(x, 0, y) }, t), g = () => el('span');
      out.push(h('Position', '5 cm steps'), el('div', { className: 'pad' }, g(), B('↑', 'Higher', 0, .05), g(), B('←', 'Left', -.05, 0), g(), B('→', 'Right', .05, 0), g(), B('↓', 'Lower', 0, -.05), g()), el('p', { style: 'margin-top:14px' }, 'Or drag it along any wall.'));
    } else if (it.fixed) out.push(el('p', { style: 'margin-top:20px' }, 'This piece is built in, so it stays in place.'));
    else {
      const r = el('input', { type: 'range', min: 0, max: 345, step: 15, value: deg, 'aria-label': 'Rotation', oninput: () => app.rotate(r.value * Math.PI / 180) }), B = (t, l, x, z) => el('button', { 'aria-label': l, onclick: () => app.nudge(x, z) }, t), g = () => el('span');
      out.push(h('Rotate', deg + '°'), r, h('Move', 'plan directions, 10 cm'), el('div', { className: 'pad' }, g(), B('↑', 'Move up on plan', 0, -.1), g(), B('←', 'Move left on plan', -.1, 0), g(), B('→', 'Move right on plan', .1, 0), g(), B('↓', 'Move down on plan', 0, .1), g()), el('p', { style: 'margin-top:14px' }, 'Or drag the piece across the floor. Q and E turn it.'));
      if (!it.sized) { const s = S.items[it.id]?.s ?? 1; out.push(h('Size', Math.round(s * 100) + '%'), range('Size', .6, 1.5, .05, s, (v) => app.scale(v))); }
      const sw = el('select', { 'aria-label': 'Replace with' }, el('option', { value: '' }, 'Choose a different piece'), ...Object.entries(CATALOG).filter(([n]) => n !== 'On the wall').map(([n, l]) => el('optgroup', { label: n }, ...Object.entries(l).map(([k, d]) => el('option', { value: k }, d.name))))); sw.onchange = () => sw.value && app.replace(sw.value); out.push(h('Replace with'), sw);
    }
    return out;
  }
  function readImage(file) {
    if (!file) return; const i = new Image(), u = URL.createObjectURL(file); i.onerror = () => { URL.revokeObjectURL(u); api.toast('That file could not be opened as a picture'); };
    i.onload = () => { const k = Math.min(1, 900 / Math.max(i.width, i.height)), c = el('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const q = i.width / i.height; app.option({ img: c.toDataURL('image/jpeg', .85), shape: q > 1.2 ? 'wide' : q < .85 ? 'tall' : 'square' }); }; i.src = u;
  }
  let shown = '';
  function draw() {
    const it = app.sel, id = it ? it.id : tab, keep = id === shown ? panel.scrollTop : 0, f = document.activeElement, slider = f?.type === 'range' && panel.contains(f); shown = id;
    if (it) panel.replaceChildren(...itemView(it));
    else panel.replaceChildren(el('h1', {}, 'Customize'), el('div', { className: 'tabs', role: 'tablist' }, ...Object.keys(TABS).map((t) => el('button', { role: 'tab', 'aria-selected': t === tab, onclick: () => { tab = t; draw(); } }, t))), ...TABS[tab](app.S()).filter(Boolean));
    panel.scrollTop = keep; if (slider) panel.querySelector('input[type=range]')?.focus();
  }

  /* rooms + moods */
  const rooms = $('#rooms'), vbar = $('#views'), vb = (v) => el('button', { 'data-v': v[0], onclick: () => app.go(v[0]) }, v[1]);
  rooms.append(...app.PRESETS.map(vb)); vbar.append(...[['orbit', 'Dollhouse'], ['plan', 'Plan']].map(vb)); vbar.append(el('button', { onclick: () => app.floorPlan() }, 'Floor plan'));
  const moods = $('#moods'); moods.append(...Object.entries(MOODS).map(([k, m]) => el('button', { 'data-v': k, onclick: () => app.set({ mood: k }) }, m.name)));
  $('#hint').textContent = 'Drag to look  ·  W A S D to walk  ·  Click furniture to edit it';

  /* minimap */
  const mc = $('#mapc'), K = 16.4, P = 4, mw = AW * K + P * 2, mh = (L1 - L0) * K + P * 2, dp = Math.min(3, devicePixelRatio || 1), g = mc.getContext('2d'), base = document.createElement('canvas'); let stale = true;
  for (const c of [mc, base]) { c.width = mw * dp; c.height = mh * dp; } mc.style.width = mw + 'px'; mc.style.height = mh + 'px';
  const X = (x) => P + x * K, Z = (z) => P + (z - L0) * K, area = (x0, z0, x1, z1) => [X(TX(x0)), Z(TZ(z0, x1)), (TX(x1) - TX(x0)) * K, (TZ(z1, x1) - TZ(z0, x1)) * K];
  function drawBase() {
    const b = base.getContext('2d'); b.setTransform(dp, 0, 0, dp, 0, 0); b.clearRect(0, 0, mw, mh); b.fillStyle = '#efe5d5'; b.fillRect(X(0), Z(L0), AW * K, (L1 - L0) * K);
    b.fillStyle = '#dccfba'; b.fillRect(...area(5.98, -.08, 8.83, 1.2)); b.fillRect(...area(5.98, 11.2, 8.83, 12.4)); b.fillStyle = '#b5a894'; b.fillRect(...area(1.77, 4.28, 4.29, 7.82));
    for (const it of app.items) { if (!it.group.visible || it.nocol) continue; const q = it.group; b.save(); b.translate(X(q.position.x), Z(q.position.z)); b.rotate(-q.rotation.y); b.fillStyle = it.flat ? '#d8c9ae80' : it === app.sel ? '#e8893a' : '#b79a7c'; const w = it.w * K, d = it.d * K; if (it.round) { b.beginPath(); b.arc(0, 0, w / 2, 0, 7); b.fill(); } else b.fillRect(-w / 2, -d / 2, w, d); b.restore(); }
    b.fillStyle = '#3c332c'; for (const w of WALLS) b.fillRect(X(w[0]), Z(w[1]), (w[2] - w[0]) * K, (w[3] - w[1]) * K);
    b.strokeStyle = '#5f8fa0'; b.lineWidth = 1.5; for (const [a, c, z] of [[.78, 2.77, .11], [4.03, 4.97, .11], [.8, 2.78, 12.07], [4.08, 5.02, 12.07], [7.05, 8.55, 1.29], [7.05, 8.55, 11.11]]) { b.beginPath(); const y = Z(TZ(z, a)); b.moveTo(X(TX(a)), y); b.lineTo(X(TX(c)), y); b.stroke(); }
    b.fillStyle = '#c8402f'; b.beginPath(); const dz = Z(TZ(6.71, 9)); b.moveTo(X(TX(8.82)), dz); b.lineTo(X(AW) + 3, dz - 5); b.lineTo(X(AW) + 3, dz + 5); b.fill(); stale = false;
  }
  mc.onclick = (e) => { const r = mc.getBoundingClientRect(), s = mw / r.width; app.jump(Math.max(.4, Math.min(8.1, ((e.clientX - r.left) * s - P) / K)), Math.max(L0 + .3, Math.min(L1 - .3, ((e.clientY - r.top) * s - P) / K + L0))); };
  let where = '';
  function tick() {
    if (stale) drawBase(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, mc.width, mc.height); g.drawImage(base, 0, 0); g.setTransform(dp, 0, 0, dp, 0, 0);
    const { x, z } = app.pos, out = app.mode !== 'walk';
    if (!out) { const a = -app.yaw - Math.PI / 2; g.translate(X(x), Z(z)); g.rotate(a); g.fillStyle = '#c8602f33'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 30, -.6, .6); g.fill(); g.fillStyle = '#c24f22'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, 0); g.lineTo(-5, 5.5); g.lineTo(-2.5, 0); g.lineTo(-5, -5.5); g.closePath(); g.fill(); g.stroke(); }
    const n = out ? (app.mode === 'plan' ? 'Plan view' : 'Dollhouse') : app.ROOMS.find((r) => x >= r.b[0] && x <= r.b[2] && z >= r.b[1] && z <= r.b[3])?.name || ''; if (n !== where) { where = n; $('#where').replaceChildren(el('b', {}, n), el('span', {}, 'N →')); }
  }
  if (matchMedia('(pointer: coarse)').matches) {
    const st = $('#stick'), k = st.firstElementChild; st.hidden = false; const mv = (e) => { const r = st.getBoundingClientRect(); let a = (e.clientX - r.left - 52) / 42, b = (e.clientY - r.top - 52) / 42; const l = Math.max(1, Math.hypot(a, b)); app.stick.x = a / l; app.stick.y = b / l; k.style.transform = `translate(${a / l * 32}px,${b / l * 32}px)`; };
    st.onpointerdown = (e) => { st.setPointerCapture(e.pointerId); mv(e); st.onpointermove = mv; }; st.onpointerup = st.onpointercancel = () => { st.onpointermove = null; app.stick.x = app.stick.y = 0; k.style.transform = ''; };
  }
  let tt;
  const api = {
    tick, mapDirty() { stale = true; }, toast(m) { const t = $('#toast'); t.textContent = m; t.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => { t.style.opacity = 0; }, 3500); },
    moved() { if (!started) { started = true; $('#hint').style.opacity = 0; } },
    sync() {
      stale = true; if (app.sel && !open) setOpen(true); draw();
      for (const b of [...rooms.children, ...vbar.children]) b.setAttribute('aria-pressed', b.dataset.v === app.preset); for (const b of moods.children) b.setAttribute('aria-pressed', b.dataset.v === app.S().mood);
    },
  };
  return api;
}
