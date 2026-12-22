/** Conversiones de color. HSV y HSL van de 0 a 1. */
export type Terna = [number, number, number];
export const HEX = /^#[0-9a-f]{6}$/i;
export const aRgb = (hex: string): Terna => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const deRgb = (c: Terna): string => `#${c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;
export function aHsv(hex: string): Terna { const [r, g, b] = aRgb(hex).map((x) => x / 255), v = Math.max(r, g, b), c = v - Math.min(r, g, b), h = !c ? 0 : v === r ? ((g - b) / c + 6) % 6 : v === g ? (b - r) / c + 2 : (r - g) / c + 4; return [h / 6, v ? c / v : 0, v]; }
export function deHsv([h, s, v]: Terna): string { const k = (n: number) => { const q = (n + h * 6) % 6; return (v - v * s * Math.max(0, Math.min(q, 4 - q, 1))) * 255; }; return deRgb([k(5), k(3), k(1)]); }
export function aHsl(hex: string): Terna { const [h, s, v] = aHsv(hex), l = v * (1 - s / 2), m = Math.min(l, 1 - l); return [h, m ? (v - l) / m : 0, l]; }
export function deHsl([h, s, l]: Terna): string { const v = l + s * Math.min(l, 1 - l); return deHsv([h, v ? 2 * (1 - l / v) : 0, v]); }
/** Acepta «#abc», «abc», «aabbcc» y «#aabbcc». */
export function leerHex(t: string): string | null { let x = t.trim().replace(/^#/, '').toLowerCase(); if (/^[0-9a-f]{3}$/.test(x)) x = [...x].map((k) => k + k).join(''); return /^[0-9a-f]{6}$/.test(x) ? `#${x}` : null; }
