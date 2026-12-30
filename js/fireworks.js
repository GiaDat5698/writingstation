/* =====================================================================
   Notestory — Festive Fireworks Engine (Canvas 2D, screen-space overlay)
   ---------------------------------------------------------------------
   100% self-contained, zero assets / zero dependencies.
   - Rockets rise from below the frame leaving golden spark trails
   - Multi-layered shells: Peony, Chrysanthemum, Willow, Ring, Double Ring,
     Palm, five-petal Mai/Đào flower, Crackle glitter & Grand Finale
   - Additive glowing sprites (cached), soft smoke, flash illumination,
     twinkling glitter, gravity + air-drag physics
   - Choreographed ~10-second show with encore, random single shells
     triggered by Tết music, a 20-second daily 22:00 show and 15-minute
     continuous midnight celebrations (1/1, Tết, 30/4, 2/9, 24/11).
   ===================================================================== */

const PALETTE = {
  gold: [255, 198, 84],
  amber: [255, 152, 56],
  orange: [255, 104, 44],
  red: [255, 62, 74],
  rose: [255, 86, 136],
  pink: [255, 112, 192],
  magenta: [246, 92, 255],
  violet: [172, 112, 255],
  indigo: [112, 128, 255],
  azure: [76, 168, 255],
  cyan: [70, 230, 255],
  teal: [48, 234, 202],
  green: [92, 238, 132],
  lime: [186, 248, 100],
  white: [255, 247, 228],
};

const MAX_PARTICLES = 1450;
const MAX_ROCKET_TRAIL = 16;

// Choreographed show: t (seconds from start), x/y (normalised target),
// shell type, colour keys & relative size.
const SHOW = [
  { t: 0.05, x: 0.5, y: 0.3, type: 'chrysanthemum', colors: ['gold', 'white'], scale: 1.32 },
  { t: 0.55, x: 0.22, y: 0.34, type: 'peony', colors: ['pink', 'gold'], scale: 0.82 },
  { t: 0.85, x: 0.78, y: 0.3, type: 'ring', colors: ['cyan', 'white'], scale: 0.86 },
  { t: 1.25, x: 0.5, y: 0.23, type: 'newYearText', colors: ['gold', 'white', 'rose'], scale: 1.15 },
  { t: 1.45, x: 0.35, y: 0.24, type: 'palm', colors: ['green', 'gold'], scale: 0.95 },
  { t: 1.9, x: 0.65, y: 0.27, type: 'doubleRing', colors: ['violet', 'magenta'], scale: 0.95 },
  { t: 2.5, x: 0.17, y: 0.36, type: 'flower', colors: ['gold', 'amber'], scale: 0.85 },
  { t: 2.9, x: 0.83, y: 0.28, type: 'chrysanthemum', colors: ['red', 'gold'], scale: 1.0 },
  { t: 3.5, x: 0.5, y: 0.38, type: 'ring', colors: ['teal', 'azure'], scale: 1.02 },
  { t: 3.9, x: 0.3, y: 0.25, type: 'willow', colors: ['gold', 'amber'], scale: 0.95 },
  { t: 4.4, x: 0.72, y: 0.36, type: 'peony', colors: ['orange', 'rose'], scale: 0.9 },
  { t: 4.85, x: 0.56, y: 0.22, type: 'crackle', colors: ['white', 'gold'], scale: 0.95 },
  { t: 5.4, x: 0.4, y: 0.3, type: 'chrysanthemum', colors: ['azure', 'white'], scale: 1.04 },
  { t: 5.8, x: 0.71, y: 0.24, type: 'flower', colors: ['rose', 'pink'], scale: 0.9 },
  { t: 6.35, x: 0.24, y: 0.29, type: 'doubleRing', colors: ['gold', 'red'], scale: 0.92 },
  { t: 6.75, x: 0.82, y: 0.34, type: 'palm', colors: ['violet', 'cyan'], scale: 0.9 },
  // Grand finale
  { t: 7.45, x: 0.5, y: 0.27, type: 'willow', colors: ['gold', 'white'], scale: 1.3 },
  { t: 7.7, x: 0.22, y: 0.3, type: 'peony', colors: ['red', 'white'], scale: 1.02 },
  { t: 7.9, x: 0.78, y: 0.3, type: 'peony', colors: ['azure', 'cyan'], scale: 1.02 },
  { t: 8.3, x: 0.36, y: 0.34, type: 'chrysanthemum', colors: ['green', 'gold'], scale: 1.02 },
  { t: 8.55, x: 0.64, y: 0.24, type: 'chrysanthemum', colors: ['pink', 'violet'], scale: 1.02 },
  { t: 9.0, x: 0.5, y: 0.3, type: 'bigFinale', colors: ['gold', 'white', 'red'], scale: 1.45 },
  { t: 9.1, x: 0.5, y: 0.22, type: 'newYearText', colors: ['gold', 'white', 'cyan'], scale: 1.22 },
  { t: 9.2, x: 0.14, y: 0.24, type: 'crackle', colors: ['gold', 'white'], scale: 0.85 },
  { t: 9.35, x: 0.86, y: 0.24, type: 'crackle', colors: ['cyan', 'white'], scale: 0.85 },
];

const ENCORE = [
  { t: 0.0, x: 0.5, y: 0.27, type: 'bigFinale', colors: ['gold', 'white', 'magenta'], scale: 1.32 },
  { t: 0.22, x: 0.2, y: 0.3, type: 'chrysanthemum', colors: ['cyan', 'white'], scale: 1.0 },
  { t: 0.36, x: 0.8, y: 0.3, type: 'chrysanthemum', colors: ['pink', 'gold'], scale: 1.0 },
  { t: 0.66, x: 0.36, y: 0.24, type: 'peony', colors: ['green', 'gold'], scale: 0.95 },
  { t: 0.82, x: 0.66, y: 0.25, type: 'willow', colors: ['gold', 'amber'], scale: 1.05 },
];

// Bonus volley when the button is pressed again while a show is running
const SALUTE = [
  { t: 0.0, x: 0.3, y: 0.27, type: 'chrysanthemum', colors: ['gold', 'white'], scale: 0.96 },
  { t: 0.1, x: 0.7, y: 0.25, type: 'chrysanthemum', colors: ['red', 'gold'], scale: 0.96 },
  { t: 0.34, x: 0.5, y: 0.2, type: 'doubleRing', colors: ['cyan', 'magenta'], scale: 0.96 },
  { t: 0.54, x: 0.2, y: 0.32, type: 'peony', colors: ['lime', 'white'], scale: 0.86 },
  { t: 0.62, x: 0.8, y: 0.32, type: 'peony', colors: ['violet', 'pink'], scale: 0.86 },
  { t: 0.88, x: 0.5, y: 0.3, type: 'bigFinale', colors: ['gold', 'white', 'red'], scale: 1.16 },
];

const AUTO_SHELLS = [
  { type: 'peony', colors: ['gold', 'rose'], scale: 0.8 },
  { type: 'ring', colors: ['cyan', 'white'], scale: 0.8 },
  { type: 'chrysanthemum', colors: ['red', 'gold'], scale: 0.86 },
  { type: 'flower', colors: ['gold', 'amber'], scale: 0.78 },
  { type: 'willow', colors: ['gold', 'amber'], scale: 0.82 },
  { type: 'doubleRing', colors: ['violet', 'magenta'], scale: 0.82 },
  { type: 'palm', colors: ['green', 'gold'], scale: 0.8 },
  { type: 'peony', colors: ['azure', 'white'], scale: 0.85 },
];

// Finale barrage timed so the daily 22:00 show lasts ~20 seconds end-to-end
// (t is relative to base + 15.15s; last shells burst at ~19.3s).
const DAILY_FINALE = [
  { t: 0.0, x: 0.3, y: 0.28, type: 'chrysanthemum', colors: ['cyan', 'white'], scale: 1.0 },
  { t: 0.25, x: 0.7, y: 0.26, type: 'chrysanthemum', colors: ['pink', 'gold'], scale: 1.0 },
  { t: 0.7, x: 0.5, y: 0.22, type: 'ring', colors: ['violet', 'magenta'], scale: 1.0 },
  { t: 1.1, x: 0.18, y: 0.32, type: 'peony', colors: ['red', 'gold'], scale: 0.95 },
  { t: 1.35, x: 0.82, y: 0.32, type: 'peony', colors: ['azure', 'cyan'], scale: 0.95 },
  { t: 1.9, x: 0.34, y: 0.3, type: 'willow', colors: ['gold', 'amber'], scale: 1.08 },
  { t: 2.15, x: 0.66, y: 0.3, type: 'flower', colors: ['gold', 'rose'], scale: 1.02 },
  { t: 2.7, x: 0.5, y: 0.26, type: 'bigFinale', colors: ['red', 'gold', 'white'], scale: 1.5 },
  { t: 3.05, x: 0.18, y: 0.26, type: 'crackle', colors: ['gold', 'white'], scale: 0.9 },
  { t: 3.25, x: 0.82, y: 0.26, type: 'crackle', colors: ['cyan', 'white'], scale: 0.9 },
  { t: 3.55, x: 0.5, y: 0.2, type: 'bigFinale', colors: ['gold', 'white', 'magenta'], scale: 1.42 },
];

// Shell pool for long celebratory shows (holiday midnights: 1/1, Tết, 30/4, 2/9, 24/11)
const LONG_SHOW_SHELLS = [
  { type: 'chrysanthemum', colors: ['gold', 'white'], scale: 0.95 },
  { type: 'peony', colors: ['red', 'gold'], scale: 0.88 },
  { type: 'ring', colors: ['cyan', 'white'], scale: 0.92 },
  { type: 'doubleRing', colors: ['violet', 'magenta'], scale: 0.9 },
  { type: 'willow', colors: ['gold', 'amber'], scale: 0.95 },
  { type: 'palm', colors: ['green', 'gold'], scale: 0.9 },
  { type: 'flower', colors: ['rose', 'gold'], scale: 0.88 },
  { type: 'crackle', colors: ['white', 'gold'], scale: 0.86 },
  { type: 'peony', colors: ['azure', 'cyan'], scale: 0.92 },
  { type: 'chrysanthemum', colors: ['pink', 'violet'], scale: 0.92 },
  { type: 'peony', colors: ['orange', 'rose'], scale: 0.88 },
  { type: 'flower', colors: ['gold', 'amber'], scale: 0.88 },
];

const rockets = [];
const particles = [];
const flashes = [];
const smokes = [];
const pending = [];
const textBanners = [];

function getCelebrationYear() {
  const now = new Date();
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
}

function spawnNewYearText(x, y, u, cols, scale = 1.1) {
  const year = String(getCelebrationYear());
  const topLine = 'HAPPY NEW YEAR';
  const subLine = `✦ ${year} ✦`;
  const mainRgb = cols[0] || PALETTE.gold;
  const accentRgb = cols[1] || PALETTE.white;
  const popRgb = cols[2] || PALETTE.rose;

  // Add luminous sky-writing banner overlay so greeting stays crystal-clear on any sky
  textBanners.push({
    x,
    y: Math.max(82, Math.min(y, viewH * 0.36)),
    topLine,
    subLine,
    life: 4.8,
    maxLife: 4.8,
    scale: Math.max(0.78, Math.min(1.35, u * scale)),
    mainRgb,
    accentRgb,
  });

  // Sample crisp offscreen glyph points into glittering firework starlight particles
  const off = document.createElement('canvas');
  off.width = 360;
  off.height = 96;
  const octx = off.getContext('2d');
  if (!octx) return;
  octx.clearRect(0, 0, off.width, off.height);
  octx.fillStyle = '#fff';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.font = 'bold 34px "Be Vietnam Pro", system-ui, sans-serif';
  octx.fillText(topLine, 180, 32);
  octx.font = 'bold 28px "Be Vietnam Pro", system-ui, sans-serif';
  octx.fillText(subLine, 180, 70);

  const img = octx.getImageData(0, 0, off.width, off.height).data;
  const step = 6;
  const spreadX = Math.min(viewW * 0.86, 370 * u * scale * 0.92);
  const spreadY = spreadX * (off.height / off.width);
  let spawned = 0;
  for (let py = 0; py < off.height; py += step) {
    for (let px = 0; px < off.width; px += step) {
      if (spawned >= 260) break;
      const alpha = img[(py * off.width + px) * 4 + 3];
      if (alpha > 150) {
        const tx = x + ((px / off.width) - 0.5) * spreadX;
        const ty = Math.max(54, y) + ((py / off.height) - 0.5) * spreadY;
        const pickCol = spawned % 5 === 0 ? accentRgb : spawned % 7 === 0 ? popRgb : mainRgb;
        addParticle({
          x: tx,
          y: ty,
          vx: rand(-10, 10) * u,
          vy: rand(-14, 8) * u,
          life: rand(2.3, 3.6),
          rgb: pickCol,
          size: rand(1.15, 1.8) * u,
          friction: 2.2,
          gravity: 16 * u,
          trailMax: 2,
          glitter: true,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: rand(14, 26),
        });
        spawned += 1;
      }
    }
  }
}

let clock = 0;
let showClock = 0;
let hooks = { onLaunch: null, onBurst: null };
let glowCache = new Map();
let smokeSprite = null;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function unitOf(cw, ch) {
  return Math.max(0.72, Math.min(1.75, Math.min(cw, ch) / 530));
}

function getGlowSprite(rgb) {
  if (typeof rgb === 'string') rgb = PALETTE[rgb] || PALETTE.gold;
  const key = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
  let c = glowCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.16, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.96)`);
    grad.addColorStop(0.42, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.4)`);
    grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(key, c);
  }
  return c;
}

function getSmokeSprite() {
  if (smokeSprite) return smokeSprite;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(205,212,228,0.55)');
  grad.addColorStop(0.55, 'rgba(170,180,204,0.24)');
  grad.addColorStop(1, 'rgba(150,160,190,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  smokeSprite = c;
  return c;
}

function addParticle(p) {
  if (particles.length >= MAX_PARTICLES) return;
  p.age = 0;
  p.maxLife = p.life;
  p.css = p.rgb[0] + ',' + p.rgb[1] + ',' + p.rgb[2];
  if (!p.trail) p.trail = [];
  particles.push(p);
}

function addMiniBurst(x, y, u, rgb, speed, count, sizeMul = 1, lifeMul = 1) {
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = speed * (0.55 + 0.45 * Math.random());
    addParticle({
      x, y,
      vx: Math.cos(theta) * r * sp,
      vy: Math.sin(theta) * r * sp,
      life: (1.0 + Math.random() * 0.45) * lifeMul,
      rgb, size: (1.25 + Math.random() * 0.65) * u * sizeMul,
      friction: 1.85, gravity: 46 * u, trailMax: 3,
      glitter: false, twinklePhase: 0, twinkleSpeed: 1,
    });
  }
}

function addFlashSmoke(x, y, u, cols, scale) {
  flashes.push({ x, y, rgb: cols[0], radius: 125 * u * scale, life: 0.4, maxLife: 0.4 });
  for (let i = 0; i < 4; i++) {
    smokes.push({
      x: x + rand(-20, 20) * u, y: y + rand(-14, 14) * u,
      vx: rand(-9, 9) * u, vy: rand(-16, -5) * u,
      r: rand(26, 44) * u * Math.sqrt(scale), grow: rand(14, 26) * u,
      life: rand(2.0, 3.2), maxLife: 3.2, rgb: cols[0],
    });
  }
}

// ---------------------------------------------------------------------
// Shell builders — every one emits particles from the burst point
// ---------------------------------------------------------------------

function spawnPeony(x, y, u, cols, scale, opts = {}) {
  const V = 232 * u * scale;
  const main = cols[0];
  const accent = cols[1] || cols[0];
  const coreCol = cols[2] || accent;
  const count = opts.count || 92;
  const lifeBase = 1.82;
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = V * (0.68 + 0.32 * Math.sqrt(Math.random()));
    const rgb = Math.random() < 0.28 ? accent : main;
    addParticle({
      x, y,
      vx: Math.cos(theta) * r * sp,
      vy: Math.sin(theta) * r * sp,
      life: lifeBase * (0.82 + 0.32 * Math.random()),
      rgb, size: (1.3 + Math.random() * 0.8) * u * Math.sqrt(scale),
      friction: 1.72, gravity: 56 * u, trailMax: opts.trailMax ?? 5,
      glitter: Math.random() < 0.2,
      twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(15, 28),
    });
  }
  if (opts.core !== false) {
    addMiniBurst(x, y, u, coreCol, V * 0.42, Math.round(count * 0.26), Math.sqrt(scale), 0.72);
  }
}

function spawnChrysanthemum(x, y, u, cols, scale, opts = {}) {
  const V = 226 * u * scale;
  const main = cols[0];
  const accent = cols[1] || cols[0];
  const count = opts.count || 126;
  const lifeBase = opts.lifeBase || 1.95;
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = V * (0.76 + 0.24 * Math.sqrt(Math.random()));
    const rgb = Math.random() < 0.24 ? accent : main;
    addParticle({
      x, y,
      vx: Math.cos(theta) * r * sp,
      vy: Math.sin(theta) * r * sp,
      life: lifeBase * (0.86 + 0.34 * Math.random()),
      rgb, size: (1.65 + Math.random() * 0.85) * u * Math.sqrt(scale),
      friction: 1.42, gravity: 54 * u, trailMax: 10,
      glitter: Math.random() < 0.42,
      twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(18, 34),
    });
  }
  addMiniBurst(x, y, u, cols[2] || accent, V * 0.38, 26, Math.sqrt(scale), 0.7);
}

function spawnWillow(x, y, u, cols, scale) {
  const V = 188 * u * scale;
  const main = cols[0];
  const accent = cols[1] || cols[0];
  for (let i = 0; i < 86; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = V * (0.7 + 0.3 * Math.sqrt(Math.random()));
    const rgb = Math.random() < 0.28 ? accent : main;
    addParticle({
      x, y,
      vx: Math.cos(theta) * r * sp,
      vy: Math.sin(theta) * r * sp * 0.92 - 18 * u * scale,
      life: 2.7 + Math.random() * 0.95,
      rgb, size: (1.75 + Math.random() * 0.85) * u * Math.sqrt(scale),
      friction: 1.02, gravity: 118 * u, trailMax: 14,
      glitter: Math.random() < 0.55,
      twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(16, 30),
    });
  }
  addMiniBurst(x, y, u, COLORS_WHITE(), V * 0.32, 24, Math.sqrt(scale), 0.75);
}

function COLORS_WHITE() {
  return PALETTE.white;
}

function addRing(x, y, u, rgb, V, tilt, flat, count, trailMax, friction) {
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bx = Math.cos(a) * V;
    const by = Math.sin(a) * V * flat;
    addParticle({
      x, y,
      vx: bx * cosT - by * sinT,
      vy: bx * sinT + by * cosT,
      life: 1.75 + Math.random() * 0.35,
      rgb, size: (1.65 + Math.random() * 0.75) * u,
      friction, gravity: 34 * u, trailMax,
      glitter: Math.random() < 0.28,
      twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(18, 32),
    });
  }
}

function spawnRing(x, y, u, cols, scale, opts = {}) {
  const V = 206 * u * scale;
  const tilt = opts.tilt ?? rand(-0.6, 0.6);
  const flat = opts.flat ?? rand(0.38, 0.7);
  const main = cols[0];
  const accent = cols[1] || cols[0];
  const count = opts.count || 58;
  addRing(x, y, u, main, V, tilt, flat, count, 6, 1.5);
  if (opts.alt !== false) {
    addRing(x, y, u, accent, V * 0.94, tilt, flat, Math.round(count * 0.32), 5, 1.55);
  }
  addMiniBurst(x, y, u, accent, V * 0.3, 16, Math.sqrt(scale), 0.72);
}

function spawnDoubleRing(x, y, u, cols, scale) {
  const V = 210 * u * scale;
  const tilt = rand(-0.55, 0.55);
  const flat = rand(0.4, 0.68);
  addRing(x, y, u, cols[0], V, tilt, flat, 52, 6, 1.5);
  addRing(x, y, u, cols[1] || cols[0], V * 0.58, tilt, flat, 34, 5, 1.55);
  addRing(x, y, u, PALETTE.white, V * 0.3, tilt, flat, 18, 3, 1.7);
  addMiniBurst(x, y, u, cols[1] || cols[0], V * 0.3, 20, Math.sqrt(scale), 0.75);
}

function spawnPalm(x, y, u, cols, scale) {
  const V = 236 * u * scale;
  const arms = 7 + Math.floor(Math.random() * 3);
  const main = cols[0];
  const accent = cols[1] || cols[0];
  const rot = Math.random() * Math.PI * 2;
  for (let a = 0; a < arms; a++) {
    const ang = rot + (a / arms) * Math.PI * 2 + rand(-0.07, 0.07);
    const armV = V * rand(0.84, 1.08);
    for (let j = 0; j < 13; j++) {
      const f = 0.4 + 0.6 * (j / 12);
      const va = ang + rand(-0.055, 0.055);
      const sp = armV * f;
      addParticle({
        x, y,
        vx: Math.cos(va) * sp,
        vy: Math.sin(va) * sp - 8 * u,
        life: 1.9 + Math.random() * 0.8,
        rgb: Math.random() < 0.22 ? accent : main,
        size: (2.0 + Math.random() * 0.9) * u * Math.sqrt(scale),
        friction: 1.26, gravity: 76 * u, trailMax: 9,
        glitter: Math.random() < 0.48,
        twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(18, 34),
      });
    }
  }
  addMiniBurst(x, y, u, accent, V * 0.26, 18, Math.sqrt(scale), 0.72);
}

function spawnFlower(x, y, u, cols, scale, opts = {}) {
  const petals = opts.petals || 5;
  const V = 208 * u * scale;
  const main = cols[0];
  const accent = cols[1] || cols[0];
  const rot = -Math.PI / 2 + (opts.rot ?? 0);
  const per = 15;
  for (let k = 0; k < petals; k++) {
    const ko = rot + (k / petals) * Math.PI * 2;
    for (let j = 0; j < per; j++) {
      const sweep = (j / (per - 1) - 0.5) * 2; // -1 .. 1 across the petal
      const radial = 0.24 + 0.76 * Math.cos((sweep * Math.PI) / 2);
      const ang = ko + sweep * 0.46;
      const sp = V * radial * rand(0.93, 1.04);
      addParticle({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1.78 + Math.random() * 0.45,
        rgb: Math.random() < 0.22 ? accent : main,
        size: (1.65 + Math.random() * 0.75) * u * Math.sqrt(scale),
        friction: 1.55, gravity: 36 * u, trailMax: 6,
        glitter: Math.random() < 0.32,
        twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(18, 32),
      });
    }
  }
  addMiniBurst(x, y, u, PALETTE.white, V * 0.22, 18, Math.sqrt(scale), 0.8);
}

function spawnCrackle(x, y, u, cols, scale) {
  const V = 168 * u * scale;
  const main = cols[0];
  const accent = cols[1] || PALETTE.white;
  for (let i = 0; i < 124; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = V * (0.3 + 0.7 * Math.sqrt(Math.random()));
    addParticle({
      x, y,
      vx: Math.cos(theta) * r * sp,
      vy: Math.sin(theta) * r * sp,
      life: 1.1 + Math.random() * 0.95,
      rgb: Math.random() < 0.58 ? PALETTE.white : main,
      size: (1.0 + Math.random() * 0.85) * u,
      friction: 1.9, gravity: 44 * u, trailMax: 2,
      glitter: true,
      twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(34, 60),
    });
  }
  // Bright coloured outer shell around the crackling core
  for (let i = 0; i < 30; i++) {
    const theta = Math.random() * Math.PI * 2;
    const z = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = V * 0.9 * rand(0.85, 1.05);
    addParticle({
      x, y,
      vx: Math.cos(theta) * r * sp,
      vy: Math.sin(theta) * r * sp,
      life: 1.5 + Math.random() * 0.5,
      rgb: accent, size: (1.5 + Math.random() * 0.7) * u * Math.sqrt(scale),
      friction: 1.6, gravity: 46 * u, trailMax: 5,
      glitter: Math.random() < 0.4,
      twinklePhase: Math.random() * Math.PI * 2, twinkleSpeed: rand(20, 36),
    });
  }
}

function spawnBigFinale(x, y, u, cols, scale) {
  spawnChrysanthemum(x, y, u, [cols[0], cols[2] || cols[1] || cols[0]], scale, { count: 142, lifeBase: 2.05 });
  spawnPeony(x, y, u, [cols[1] || PALETTE.white, cols[0]], scale * 0.6, { count: 64, core: false, trailMax: 4 });
  addRing(x, y, u, cols[2] || PALETTE.white, 330 * u * scale, rand(-0.5, 0.5), 0.36, 44, 4, 1.5);
  spawnCrackle(x, y, u, [PALETTE.white, PALETTE.gold], scale * 0.85);
}

// =====================================================================
// Rocket / shell scheduling, physics update & screen-space rendering
// =====================================================================

const SHELL_BUILDERS = {
  peony: spawnPeony,
  chrysanthemum: spawnChrysanthemum,
  willow: spawnWillow,
  ring: spawnRing,
  doubleRing: spawnDoubleRing,
  palm: spawnPalm,
  flower: spawnFlower,
  crackle: spawnCrackle,
  bigFinale: spawnBigFinale,
  newYearText: spawnNewYearText,
};

let viewW = 800;
let viewH = 560;
let showUntil = 0;
let showActive = false;
// Timed / scheduled show state ('daily' 20s show or 'newyear' 15-minute show)
let timedKind = null;
let timedEnd = 0;
let timedNextWaveAt = Infinity;
let timedWaveIdx = 0;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rgbOf(keys) {
  return (keys || ['gold']).map((k) => PALETTE[k] || PALETTE.gold);
}

function flightTimeFor(ny) {
  return 0.6 + (1 - ny) * 0.34;
}

function pushPending(entry, explodeAt) {
  const ny = clamp(entry.y ?? 0.3, 0.07, 0.74);
  const nx = clamp(entry.x ?? 0.5, 0.06, 0.94);
  pending.push({
    launchAt: explodeAt - flightTimeFor(ny),
    at: explodeAt,
    nx,
    ny,
    type: entry.type || 'peony',
    colors: rgbOf(entry.colors),
    scale: entry.scale || 0.9,
  });
  pending.sort((a, b) => a.launchAt - b.launchAt);
}

/** Register callbacks fired when a rocket launches (onLaunch) and bursts (onBurst). */
export function initFireworks(nextHooks = {}) {
  hooks = {
    onLaunch: nextHooks.onLaunch || null,
    onBurst: nextHooks.onBurst || null,
  };
}

/** Is the choreographed show (button mode) currently running? */
export function isFireworksShowRunning() {
  return showActive && clock < showUntil;
}

/**
 * Launch the choreographed multi-colour show (~12s + encore).
 * Pressing again mid-show fires a bonus volley and extends the show.
 */
export function startFireworksShow() {
  if (isFireworksShowRunning()) {
    const base = clock + 0.62;
    for (const s of SALUTE) {
      pushPending(
        {
          ...s,
          x: clamp(s.x + rand(-0.07, 0.07), 0.08, 0.92),
          y: clamp(s.y + rand(-0.04, 0.04), 0.1, 0.5),
        },
        base + s.t
      );
    }
    showUntil = Math.max(showUntil, clock + 4.4);
    showActive = true;
    return 'salute';
  }
  const base = clock + 0.98;
  for (const s of SHOW) pushPending(s, base + s.t);
  const encoreBase = base + 10.85;
  for (const s of ENCORE) pushPending(s, encoreBase + s.t);
  timedKind = null;
  timedEnd = 0;
  timedNextWaveAt = Infinity;
  showUntil = clock + 14.6;
  showActive = true;
  return 'show';
}

function scheduleLongWave(now) {
  const rem = timedEnd - now;
  if (rem <= 0.6) return;
  const idx = timedWaveIdx++;

  if (rem <= 11) {
    // Grand finale barrage: dense multi-colour wall right up to the end
    const count = rem <= 4 ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const crown = i === 0 || i === Math.floor(count / 2);
      const shell = crown
        ? { type: 'bigFinale', colors: ['gold', 'white', 'red'], scale: 1.32 + Math.random() * 0.14 }
        : pick(LONG_SHOW_SHELLS);
      const x = 0.14 + ((i + Math.random() * 0.6) / count) * 0.72;
      const delay = Math.min(Math.max(0.12, rem - 0.12), 0.12 + i * 0.3 + Math.random() * 0.1);
      pushPending({ ...shell, x, y: rand(0.2, 0.36) }, now + delay);
    }
    timedNextWaveAt = now + (rem <= 4 ? 0.85 : 1.3);
    return;
  }

  if (idx % 6 === 5) {
    // Grand volley with a big finale crown
    const count = 5;
    for (let i = 0; i < count; i++) {
      const crown = i === Math.floor(count / 2);
      const shell = crown
        ? { type: 'bigFinale', colors: ['gold', 'white', 'red'], scale: 1.34 }
        : pick(LONG_SHOW_SHELLS);
      const x = clamp(0.14 + (i / (count - 1)) * 0.72 + rand(-0.03, 0.03), 0.08, 0.92);
      pushPending(
        { ...shell, x, y: rand(0.22, 0.36), scale: (shell.scale || 0.92) * rand(0.98, 1.12) },
        now + 1.35 + i * 0.2 + rand(0, 0.12)
      );
    }
    timedNextWaveAt = now + rand(3.3, 4.1);
    return;
  }

  // Regular colourful wave drifting across the sky
  const count = 3 + Math.floor(Math.random() * 3);
  const left = rand(0.16, 0.28);
  for (let i = 0; i < count; i++) {
    const shell = pick(LONG_SHOW_SHELLS);
    const x = count === 1 ? rand(0.26, 0.74) : left + (i / (count - 1)) * (1 - 2 * left) + rand(-0.05, 0.05);
    pushPending(
      { ...shell, x: clamp(x, 0.12, 0.88), y: rand(0.2, 0.4), scale: (shell.scale || 0.9) * rand(0.92, 1.08) },
      now + 1.3 + i * rand(0.18, 0.34)
    );
  }
  timedNextWaveAt = now + rand(2.5, 3.5);
}

/**
 * Start a scheduled fireworks show of `durationSec` seconds.
 * - kind 'daily': the choreographed ~20-second 22:00 show (SHOW + encore + finale).
 * - any other kind ('newyear', 'tet', 'reunification', 'nationalday', 'unityday'): continuous
 *   waves + finale barrage for the whole duration (15 minutes for midnight holiday shows).
 */
export function startTimedFireworksShow(durationSec = 20, kind = 'daily') {
  const dur = Math.max(2, Number(durationSec) || 20);
  if (kind === 'daily') {
    const base = clock + 0.65;
    for (const s of SHOW) pushPending(s, base + s.t);
    for (const s of ENCORE) pushPending(s, base + 10.85 + s.t);
    for (const s of DAILY_FINALE) pushPending(s, base + 15.15 + s.t);
    timedKind = 'daily';
    timedEnd = clock + Math.min(dur, 20);
    timedNextWaveAt = Infinity;
    timedWaveIdx = 0;
    showUntil = Math.max(showUntil, timedEnd);
    showActive = true;
    return { kind: 'daily', duration: dur };
  }
  timedKind = kind;
  timedEnd = clock + dur;
  timedNextWaveAt = clock + 0.55;
  timedWaveIdx = 0;
  showUntil = Math.max(showUntil, timedEnd);
  showActive = true;
  return { kind, duration: dur };
}

/** Launch one random single shell (used by Tết tracks / auto sparkle). */
export function launchRandomFirework() {
  const shell = pick(AUTO_SHELLS);
  const ny = rand(0.16, 0.4);
  const nx = rand(0.14, 0.86);
  pushPending({ ...shell, x: nx, y: ny }, clock + flightTimeFor(ny) + rand(0, 0.14));
  return true;
}

/** Launch one shell toward a normalised canvas point (0..1, 0..1). */
export function launchFireworkAt(nx, ny) {
  const shell = pick(AUTO_SHELLS);
  const ty = clamp(ny, 0.07, 0.68);
  const tx = clamp(nx, 0.06, 0.94);
  pushPending(
    { ...shell, x: tx, y: ty, scale: (shell.scale || 0.8) * 1.12 },
    clock + flightTimeFor(ty) + 0.02
  );
  showUntil = Math.max(showUntil, clock + 1.6);
  return true;
}

export function launchHappyNewYearFireworks() {
  const base = clock + 0.55;
  pushPending({ type: 'chrysanthemum', colors: ['gold', 'white'], x: 0.24, y: 0.28, scale: 1.02 }, base);
  pushPending({ type: 'chrysanthemum', colors: ['red', 'gold'], x: 0.76, y: 0.28, scale: 1.02 }, base + 0.14);
  pushPending({ type: 'newYearText', colors: ['gold', 'white', 'rose'], x: 0.5, y: 0.23, scale: 1.2 }, base + 0.48);
  pushPending({ type: 'willow', colors: ['gold', 'amber'], x: 0.18, y: 0.34, scale: 0.92 }, base + 1.05);
  pushPending({ type: 'willow', colors: ['cyan', 'white'], x: 0.82, y: 0.34, scale: 0.92 }, base + 1.15);
  pushPending({ type: 'bigFinale', colors: ['gold', 'white', 'magenta'], x: 0.5, y: 0.29, scale: 1.32 }, base + 2.1);
  timedKind = null;
  timedEnd = 0;
  timedNextWaveAt = Infinity;
  showUntil = Math.max(showUntil, clock + 6.6);
  showActive = true;
  return 'newyear';
}

export function stopFireworks() {
  pending.length = 0;
  rockets.length = 0;
  particles.length = 0;
  flashes.length = 0;
  smokes.length = 0;
  textBanners.length = 0;
  showUntil = 0;
  showActive = false;
  timedKind = null;
  timedEnd = 0;
  timedNextWaveAt = Infinity;
  timedWaveIdx = 0;
}

export function getFireworksStats() {
  return {
    pending: pending.length,
    rockets: rockets.length,
    particles: particles.length,
    flashes: flashes.length,
    smokes: smokes.length,
    showRunning: isFireworksShowRunning(),
    mode: timedKind || (showActive && clock < showUntil ? 'manual' : null),
    remaining: showActive ? Math.max(0, showUntil - clock) : 0,
  };
}

function launchRocket(p, cw, ch) {
  const tx = p.nx * cw;
  const ty = p.ny * ch;
  const sx = clamp(tx + rand(-85, 85), cw * 0.04, cw * 0.96);
  const sy = ch + 12;
  rockets.push({
    sx, sy, tx, ty, x: sx, y: sy,
    launchAt: p.launchAt, at: p.at,
    sway: rand(-16, 16), trail: [], shell: p, u: unitOf(cw, ch),
  });
  if (hooks.onLaunch) {
    try { hooks.onLaunch(); } catch { /* audio is optional */ }
  }
}

function burstRocket(r, cw, ch) {
  const shell = r.shell;
  const u = unitOf(cw, ch);
  const build = SHELL_BUILDERS[shell.type] || spawnPeony;
  build(r.tx, r.ty, u, shell.colors, shell.scale);
  addFlashSmoke(r.tx, r.ty, u, shell.colors, shell.scale);
  if (hooks.onBurst) {
    try { hooks.onBurst(shell.scale, shell.type, u); } catch { /* audio is optional */ }
  }
}

/** Advance rockets, explosions, sparkling trails, smoke and flashes. */
export function updateFireworks(dt, cw, ch) {
  viewW = cw || viewW;
  viewH = ch || viewH;
  if (!(dt > 0)) return;
  clock += dt;
  const u = unitOf(viewW, viewH);

  // Long scheduled shows (e.g. New Year 15-minute celebration): spawn waves as time advances
  if (showActive && timedKind && timedEnd > 0 && timedKind !== 'daily' && clock < timedEnd - 0.35) {
    if (clock >= timedNextWaveAt) scheduleLongWave(clock);
  }

  // Ignite any rockets whose launch time has arrived
  while (pending.length && pending[0].launchAt <= clock) {
    launchRocket(pending.shift(), viewW, viewH);
  }

  // Rising rockets
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    const span = Math.max(0.08, r.at - r.launchAt);
    const t = (clock - r.launchAt) / span;
    if (t >= 1) {
      r.x = r.tx;
      r.y = r.ty;
      rockets.splice(i, 1);
      burstRocket(r, viewW, viewH);
      continue;
    }
    const tc = Math.max(0, t);
    const e = 1 - Math.pow(1 - tc, 3);
    r.x = r.sx + (r.tx - r.sx) * e + Math.sin(tc * Math.PI) * r.sway;
    r.y = r.sy + (r.ty - r.sy) * e;
    r.trail.push(r.x, r.y);
    if (r.trail.length > 32) r.trail.splice(0, r.trail.length - 32);

    // Golden sparks dripping off the rocket tail
    if (Math.random() < 0.85) {
      addParticle({
        x: r.x + rand(-1.4, 1.4) * u,
        y: r.y + rand(1, 5) * u,
        vx: rand(-18, 18) * u,
        vy: rand(14, 52) * u,
        life: rand(0.28, 0.62),
        rgb: Math.random() < 0.35 ? PALETTE.white : PALETTE.gold,
        size: rand(0.42, 0.7) * u,
        friction: 1.9,
        gravity: 34 * u,
        trailMax: 2,
        glitter: Math.random() < 0.4,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: rand(20, 40),
      });
    }
  }

  // Airborne sparkling particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles[i] = particles[particles.length - 1];
      particles.pop();
      continue;
    }
    const drag = Math.exp(-p.friction * dt);
    p.vx *= drag;
    p.vy = p.vy * drag + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.trailMax > 0) {
      const tr = p.trail;
      const lastI = tr.length - 2;
      if (lastI < 0 || Math.hypot(p.x - tr[lastI], p.y - tr[lastI + 1]) > 1.25) {
        tr.push(p.x, p.y);
        const maxPts = p.trailMax * 2;
        if (tr.length > maxPts) tr.splice(0, tr.length - maxPts);
      }
    }
  }

  // Flash illumination
  for (let i = flashes.length - 1; i >= 0; i--) {
    flashes[i].life -= dt;
    if (flashes[i].life <= 0) flashes.splice(i, 1);
  }

  // Drifting smoke puffs
  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes[i];
    s.life -= dt;
    if (s.life <= 0) {
      smokes.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const drift = Math.exp(-0.9 * dt);
    s.vx *= drift;
    s.vy = s.vy * drift - 3 * dt;
    s.r += s.grow * dt;
  }

  for (let i = textBanners.length - 1; i >= 0; i--) {
    textBanners[i].life -= dt;
    if (textBanners[i].life <= 0) textBanners.splice(i, 1);
  }

  if (showActive && clock >= showUntil + 0.5 && !pending.length && !rockets.length) {
    showActive = false;
    timedKind = null;
    timedEnd = 0;
    timedNextWaveAt = Infinity;
    timedWaveIdx = 0;
  }
}

/** Draw fireworks in CSS-pixel screen space (call after world + tint/weather overlays). */
export function renderFireworks(ctx, cw, ch) {
  if (!particles.length && !rockets.length && !flashes.length && !smokes.length && !textBanners.length) return;

  ctx.save();

  // 0) Soft twilight veil while shells are in the air so colours pop even at noon
  const energy = particles.length + rockets.length * 12 + flashes.length * 24;
  if (energy > 0) {
    const veil = Math.min(0.2, 0.06 + energy * 0.00014);
    const dusk = ctx.createLinearGradient(0, 0, 0, ch);
    dusk.addColorStop(0, `rgba(7, 10, 28, ${veil.toFixed(3)})`);
    dusk.addColorStop(0.72, `rgba(7, 10, 28, ${(veil * 0.55).toFixed(3)})`);
    dusk.addColorStop(1, 'rgba(7, 10, 28, 0)');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, cw, ch);
  }

  // 1) Soft lingering smoke (normal blending)
  if (smokes.length) {
    const smoke = getSmokeSprite();
    for (let i = 0; i < smokes.length; i++) {
      const s = smokes[i];
      const a = Math.max(0, s.life / s.maxLife);
      const r = s.r;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a * 0.4;
      ctx.drawImage(smoke, s.x - r, s.y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.14;
      ctx.drawImage(getGlowSprite(s.rgb), s.x - r * 0.7, s.y - r * 0.7, r * 1.4, r * 1.4);
    }
  }

  // 2) Additive light: flashes, rockets, spark trails, glowing stars
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < flashes.length; i++) {
    const f = flashes[i];
    const frac = Math.max(0, f.life / f.maxLife);
    const r = f.radius * (1.35 - 0.35 * frac);
    ctx.globalAlpha = frac * frac * 0.85;
    ctx.drawImage(getGlowSprite(f.rgb), f.x - r, f.y - r, r * 2, r * 2);
    ctx.globalAlpha = frac * frac * 0.55;
    ctx.drawImage(getGlowSprite(PALETTE.white), f.x - r * 0.42, f.y - r * 0.42, r * 0.84, r * 0.84);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < rockets.length; i++) {
    const r = rockets[i];
    const tr = r.trail;
    if (tr.length >= 4) {
      const grad = ctx.createLinearGradient(tr[0], tr[1], r.x, r.y);
      grad.addColorStop(0, 'rgba(255,186,80,0)');
      grad.addColorStop(0.55, 'rgba(255,200,96,0.55)');
      grad.addColorStop(1, 'rgba(255,246,214,0.95)');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tr[0], tr[1]);
      for (let k = 2; k < tr.length; k += 2) ctx.lineTo(tr[k], tr[k + 1]);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }
    const hu = r.u || 1;
    const hr = 15 * hu;
    ctx.globalAlpha = 0.95;
    ctx.drawImage(getGlowSprite(PALETTE.gold), r.x - hr, r.y - hr, hr * 2, hr * 2);
    const wr = 5 * hu;
    ctx.globalAlpha = 1;
    ctx.drawImage(getGlowSprite(PALETTE.white), r.x - wr, r.y - wr, wr * 2, wr * 2);
  }

  // Spark trails (one polyline per particle)
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const tr = p.trail;
    if (p.trailMax <= 0 || tr.length < 4) continue;
    const fade = p.life / p.maxLife;
    const a = fade < 0.45 ? fade / 0.45 : 1;
    if (a <= 0.03) continue;
    ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgba(${p.css},${(a * 0.5).toFixed(2)})`;
    ctx.lineWidth = Math.max(0.7, p.size * 0.65);
    ctx.beginPath();
    ctx.moveTo(tr[0], tr[1]);
    for (let k = 2; k < tr.length; k += 2) ctx.lineTo(tr[k], tr[k + 1]);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  // Glowing star heads
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const fade = p.life / p.maxLife;
    let a = fade < 0.45 ? fade / 0.45 : 1;
    if (p.age < 0.09) a = Math.min(a, p.age / 0.09);
    if (p.glitter) {
      a *= 0.45 + 0.55 * Math.abs(Math.sin(p.age * p.twinkleSpeed + p.twinklePhase));
    }
    if (a <= 0.02) continue;
    const rad = p.size * (4.6 + (1 - fade) * 1.2);
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(getGlowSprite(p.rgb), p.x - rad, p.y - rad, rad * 2, rad * 2);
    if (p.glitter && p.age > 0.24) {
      const cr = p.size * 2.2;
      ctx.globalAlpha = Math.min(1, a * 0.85);
      ctx.drawImage(getGlowSprite(PALETTE.white), p.x - cr, p.y - cr, cr * 2, cr * 2);
    }
  }

  // 3) Luminous shimmering "HAPPY NEW YEAR" sky greeting overlay
  if (textBanners.length) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < textBanners.length; i++) {
      const b = textBanners[i];
      const frac = Math.max(0, b.life / b.maxLife);
      const fadeIn = Math.min(1, (b.maxLife - b.life) / 0.35);
      const fadeOut = frac < 0.3 ? frac / 0.3 : 1;
      const alpha = fadeIn * fadeOut;
      const pop = 0.9 + 0.1 * fadeIn + (1 - frac) * 0.04;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = alpha;
      const topSz = Math.round(34 * b.scale);
      const subSz = Math.round(28 * b.scale);
      ctx.font = `900 ${topSz}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.strokeStyle = 'rgba(20, 12, 32, 0.78)';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.strokeText(b.topLine, 0, -Math.round(16 * b.scale));
      ctx.fillStyle = `rgb(${b.mainRgb[0]},${b.mainRgb[1]},${b.mainRgb[2]})`;
      ctx.fillText(b.topLine, 0, -Math.round(16 * b.scale));
      ctx.font = `800 ${subSz}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeText(b.subLine, 0, Math.round(18 * b.scale));
      ctx.fillStyle = '#fff9df';
      ctx.fillText(b.subLine, 0, Math.round(18 * b.scale));
      ctx.restore();
    }
  }

  ctx.restore();
}
