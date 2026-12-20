// Phones and small tablets get lighter rendering: smaller textures, fewer effects. Their browsers kill a page that uses too much memory.
export const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
// Copy a painted canvas at a smaller size (each side divided by k), so the large original can be freed.
export function shrink(c, k = 2, min = 256) {
  if (k <= 1 || Math.max(c.width, c.height) <= min) return c;
  const s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width / k)); s.height = Math.max(1, Math.round(c.height / k));
  const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); return s;
}
