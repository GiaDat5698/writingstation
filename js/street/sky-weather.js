/* =====================================================================
   Notestory — Đường Sách Sky & Atmospheric Constants
   Cloud silhouettes, parallax drift seeds, color tones & starfield.
   ===================================================================== */

export const CLOUD_SHAPES = [
  [[-72, 12, 30], [-38, -4, 38], [0, -18, 44], [40, -6, 36], [74, 12, 28], [-12, 22, 34], [30, 24, 30], [-44, 22, 26]],
  [[-86, 14, 24], [-52, 4, 30], [-15, -6, 34], [24, 0, 28], [58, 10, 26], [86, 16, 20], [4, 22, 28]],
  [[-34, 8, 24], [0, -6, 32], [34, 6, 24], [2, 20, 26]],
  [[-50, 12, 26], [-16, -10, 32], [20, -4, 36], [52, 12, 26], [2, 20, 30], [-30, 22, 22]],
];
export const CLOUDS = [
  { px: 0.16, y: 0.12, s: 1.15, speed: 12, v: 0, orbitPhase: 0.2, orbitSpeed: 0.24, orbitRx: 14, orbitRy: 5 },
  { px: 0.42, y: 0.24, s: 0.72, speed: 8.5, v: 2, orbitPhase: 1.5, orbitSpeed: 0.31, orbitRx: 11, orbitRy: 4 },
  { px: 0.58, y: 0.08, s: 0.95, speed: 14.5, v: 1, orbitPhase: 2.7, orbitSpeed: 0.21, orbitRx: 16, orbitRy: 6 },
  { px: 0.79, y: 0.21, s: 1.22, speed: 10, v: 3, orbitPhase: 3.9, orbitSpeed: 0.19, orbitRx: 13, orbitRy: 5 },
  { px: 1.02, y: 0.13, s: 0.82, speed: 11.5, v: 0, orbitPhase: 5.1, orbitSpeed: 0.27, orbitRx: 12, orbitRy: 4.5 },
  { px: 0.28, y: 0.33, s: 0.62, speed: 7.2, v: 1, orbitPhase: 0.9, orbitSpeed: 0.28, orbitRx: 10, orbitRy: 3.5 },
  { px: 0.71, y: 0.34, s: 0.66, speed: 9.2, v: 2, orbitPhase: 4.4, orbitSpeed: 0.25, orbitRx: 12, orbitRy: 4 },
];
export const CLOUD_TONES = {
  morning: { light: 'rgba(255,255,255,0.96)', shade: 'rgba(148,188,224,0.52)' },
  sunset: { light: 'rgba(255,224,196,0.94)', shade: 'rgba(150,96,126,0.52)' },
  night: { light: 'rgba(146,166,204,0.56)', shade: 'rgba(38,54,92,0.58)' },
};
export const STARS = Array.from({ length: 76 }, (_, i) => ({
  u: Math.sin(i * 127.1 + 0.7) * 0.5 + 0.5,
  v: Math.sin(i * 311.7 + 2.3) * 0.5 + 0.5,
  size: 0.6 + (i % 4) * 0.34 + (i % 9 === 0 ? 0.7 : 0),
  tw: 0.8 + (i % 5) * 0.45,
  ph: i * 1.37,
}));

