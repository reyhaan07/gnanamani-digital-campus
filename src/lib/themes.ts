/**
 * Colour themes. Each theme is exactly three colours, mapped onto the site's three roles:
 *   dark  → headings, dark sections, header (and its deeper shade)
 *   accent → buttons, highlights, eyebrows, glows
 *   light → page background (a tint where the palette has no light colour)
 * Every other shade on the site is a color-mix of these, so switching a theme recolours everything.
 * The CSS for each theme lives in globals.css under [data-theme="…"].
 */
export type ThemeId = 'midnight' | 'graphite' | 'mint' | 'classic';

export const THEMES: { id: ThemeId; name: string; colours: { name: string; hex: string }[] }[] = [
  { id: 'midnight', name: 'Midnight Magenta', colours: [{ name: 'Midnight blue', hex: '#191970' }, { name: 'Black', hex: '#000000' }, { name: 'Hot magenta', hex: '#ff1dce' }] },
  { id: 'graphite', name: 'Graphite Red', colours: [{ name: 'Light gray', hex: '#d3d3d3' }, { name: 'Charcoal', hex: '#36454f' }, { name: 'Hidden red', hex: '#c1121f' }] },
  { id: 'mint', name: 'Mint Violet', colours: [{ name: 'Mint', hex: '#98ff98' }, { name: 'Black', hex: '#000000' }, { name: 'Electric violet', hex: '#8f00ff' }] },
  { id: 'classic', name: 'Classic', colours: [{ name: 'Navy', hex: '#0b2148' }, { name: 'Gold', hex: '#e0aa3e' }, { name: 'Cream', hex: '#fbf8f1' }] },
];
export const DEFAULT_THEME: ThemeId = 'midnight';
export const THEME_KEY = 'gct-theme';

export function currentTheme(): ThemeId {
  return (document.documentElement.dataset.theme as ThemeId) || DEFAULT_THEME;
}

export function setTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
  try { localStorage.setItem(THEME_KEY, id); } catch {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', `rgb(${themeRGB('--color-navy-900').join(',')})`);
  window.dispatchEvent(new CustomEvent('themechange', { detail: id }));
}

let probe: HTMLDivElement | null = null, px: CanvasRenderingContext2D | null = null;
/** Resolve any CSS colour expression or variable (incl. color-mix) to [r,g,b] 0–255, for canvas and WebGL. */
export function themeRGB(cssVar: string): [number, number, number] {
  if (!probe) { probe = document.createElement('div'); probe.style.display = 'none'; document.body.appendChild(probe); }
  if (!px) { const c = document.createElement('canvas'); c.width = c.height = 1; px = c.getContext('2d', { willReadFrequently: true }); }
  probe.style.color = cssVar.startsWith('--') ? `var(${cssVar})` : cssVar;
  const computed = getComputedStyle(probe).color;
  px!.clearRect(0, 0, 1, 1); px!.fillStyle = '#000'; px!.fillStyle = computed; px!.fillRect(0, 0, 1, 1);
  const d = px!.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
export const rgbStr = (c: number[], a = 1) => a === 1 ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a})`;
export const rgb01 = (c: number[]) => c.map(v => v / 255) as [number, number, number];

export function onThemeChange(fn: () => void) {
  window.addEventListener('themechange', fn);
  return () => window.removeEventListener('themechange', fn);
}
