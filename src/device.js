// Phones and small tablets get lighter rendering: smaller textures, fewer effects. Their browsers kill a page that uses too much memory.
const q = typeof location === 'object' ? new URLSearchParams(location.search) : new URLSearchParams();
let store = null; try { store = localStorage; } catch { /* storage blocked */ }
const get = (k) => { try { return store?.getItem(k); } catch { return null; } }, put = (k, v) => { try { v == null ? store?.removeItem(k) : store?.setItem(k, v); } catch { /* ignore */ } };
export const PHONE = q.has('phone') || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900);

// Crash recovery. The page records how far it got. If the last visit never finished starting (the browser crashed or
// killed the tab), this visit and later ones run in light mode. Add ?full to the address to go back to full detail.
const KEY = 'apartment-walkthrough-stage', LITE_KEY = 'apartment-walkthrough-lite', last = get(KEY);
if (q.has('full')) put(LITE_KEY, null);
export const CRASHED = !!last && last !== 'ok' && !q.has('full');
if (CRASHED || q.has('lite')) put(LITE_KEY, '1');
export const LITE = get(LITE_KEY) === '1' || q.has('lite');
export const LOW = PHONE || LITE; // paint small textures
export const stage = (s) => put(KEY, s);
stage('loading');

// Size divider for a painted canvas: phones paint at a quarter of the area or less, so the big canvases are never made.
export const scaleFor = (w, h = w) => { const m = Math.max(w, h); return !LOW || m < 1024 ? 1 : m >= 4096 ? 4 : m >= 2048 ? (LITE ? 8 : 4) : (LITE ? 4 : 2); };
// Copy a painted canvas at a smaller size (each side divided by k), so the large original can be freed.
export function shrink(c, k = 2, min = 256) {
  if (k <= 1 || Math.max(c.width, c.height) <= min) return c;
  const s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width / k)); s.height = Math.max(1, Math.round(c.height / k));
  const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); return s;
}
