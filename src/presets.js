// Whole-apartment palettes, swatches and lighting moods.
export const STYLES = {
  warm: { name: 'Warm Organic Modern', note: 'Yours: walnut, linen, sage, clay',
    wall: '#efe6d8', floor: 'marble', cabinet: '#e3d8c8', stone: 'calacatta', base: '#77836a', tile: 'olive', bath1: 'limestone', bath2: 'limestone', panel: '#e9dcc6', door: 'walnut', wood: 'walnut', tableWood: 'oak',
    sofa: '#e9dfcf', fabric: 'boucle', cushion: '#78863c', rug: '#5d6740', chair: '#cfa678', accent: '#d9c7ac', art: 'terracotta', bedding: '#eee5d7', pillow: '#b5572c', throw: '#9b8469', jute: '#cfae7f', drape: '#cbbba5' },
  scandi: { name: 'Scandi Light Oak', note: 'Pale oak, soft white, misty blue',
    wall: '#f3f1ec', floor: 'oak', cabinet: '#f1efe9', stone: 'white', base: '#a3b2a6', tile: 'mist', bath1: 'microcement', bath2: 'zellige', panel: '#f3ede2', door: 'oak', wood: 'oak', tableWood: 'oak',
    sofa: '#cfd1cd', fabric: 'linen', cushion: '#7e97a0', rug: '#e6e0d4', chair: '#f0ece4', accent: '#b9c2bd', art: 'terracotta', bedding: '#f6f4ef', pillow: '#7e97a0', throw: '#b8bcb6', jute: '#dccfb6', drape: '#e2ded5' },
  moody: { name: 'Moody Walnut & Charcoal', note: 'Smoked timber, dark stone, brass glow',
    wall: '#85796d', floor: 'walnut', cabinet: '#403a36', stone: 'charcoal', base: '#39443b', tile: 'ink', bath1: 'slate', bath2: 'slate', panel: '#a39583', door: 'smoked', wood: 'smoked', tableWood: 'ebony',
    sofa: '#7d7268', fabric: 'velvet', cushion: '#a35a2c', rug: '#4c4a42', chair: '#a5764f', accent: '#5b6250', art: 'terracotta', bedding: '#b9ab9b', pillow: '#8c4a28', throw: '#4d443d', jute: '#8d775a', drape: '#6f6358' },
  japandi: { name: 'Modern Japandi', note: 'Ash, travertine, moss and ink',
    wall: '#e7dfd0', floor: 'terrazzo', cabinet: '#c8bca8', stone: 'travertine', base: '#8b8d78', tile: 'sand', bath1: 'tadelakt', bath2: 'microcement', panel: '#ebdfca', door: 'ash', wood: 'ash', tableWood: 'ash',
    sofa: '#d3c6b0', fabric: 'linen', cushion: '#5c6450', rug: '#bfae93', chair: '#4f4a43', accent: '#8f8a78', art: 'terracotta', bedding: '#e2d8c6', pillow: '#5c6450', throw: '#857a69', jute: '#c6b08c', drape: '#d6cab6' },
};
export const DEFAULT_DECOR = { rugShape: 'round', aquarium: true, curtains: 'sheer', tap: 'arc', tapFinish: 'brass', kfront: 'arch' };
export const KITCHENS = { arch: { name: 'Sage arches', kfront: 'arch', base: '#77836a', tile: 'olive' }, profile: { name: 'Oak & cream', kfront: 'profile', base: '#ece3d5', tile: 'olive' } };
export const PAL = {
  base: ['#77836a', '#8f9a7c', '#4f5f4c', '#ece3d5', '#c9b596', '#a3b2a6', '#5d6b6e', '#39443b'],
  panel: ['#e9dcc6', '#f3ede2', '#b9a88c', '#a89a80', '#9aa088', '#a39583'],
  wall: ['#efe6d8', '#f5f2ec', '#e2d6c4', '#d3c4af', '#c9cbb9', '#b9c3c1', '#c99f84', '#85796d', '#4e4a47'],
  cabinet: ['#e3d8c8', '#f4f1ea', '#c8bca8', '#a89a86', '#8b957c', '#5d6b6e', '#403a36'],
  fabric: ['#e9dfcf', '#f4f0e8', '#c9b79d', '#a5764f', '#b5572c', '#78863c', '#5c6450', '#7e97a0', '#39506a', '#7d7268', '#3b3835'],
  paint: ['#efe7d9', '#ffffff', '#c9b498', '#b5572c', '#8c9a78', '#7a8c96', '#5a534d', '#262322'],
  leaf: ['#4d7432', '#6f8550', '#2f5a35', '#8a8f45', '#75603c'],
};
export const MOODS = {
  day: { name: 'Bright daylight', sun: '#fff0d8', sunI: 4.4, from: [10.5, 9.5, 21], sky: '#f3e6d2', ground: '#cfae84', hemi: 1.25, env: .28, lamps: .55, glow: .35, spots: 0, points: 0, exposure: .95, view: 1.25, back: '#e9e3d8', bloom: .06 },
  golden: { name: 'Golden hour', sun: '#ffab5e', sunI: 6.2, from: [.5, 5.1, -10], sky: '#ffd9ad', ground: '#c08a5a', hemi: .68, env: .18, lamps: .85, glow: .65, spots: 4, points: .5, exposure: 1.02, view: 1.12, back: '#e8cfae', bloom: .14 },
  evening: { name: 'Warm evening', sun: '#7f9bd0', sunI: .25, from: [0, 9, -10], sky: '#7a6a5c', ground: '#54402f', hemi: .34, env: .1, lamps: 1.5, glow: 1, spots: 15, points: 1, exposure: 1.12, view: 1, back: '#2a2522', bloom: .26 },
};
