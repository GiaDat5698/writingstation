/* =====================================================================
   Notestory — 2.5D Virtual Book Street (Đường Sách Nguyễn Văn Bình, TP.HCM)
   Features:
   - View looking out to Bưu điện TP.HCM (left) & Nhà thờ Đức Bà Sài Gòn (right)
   - Vietnamese cultural landmarks: Cột cờ Thủ Ngữ (waving red-gold flag)
     & overhead dây cờ Việt Nam swaying in the breeze
   - Live weather simulation: Nắng (sunny beams), Mưa (rain + puddle ripples),
     Sương mù (layered drifting mist)
   - Multi-colour fireworks show (🎆 button; Tết tracks auto-launch shells;
     click the sky during a show to fire extra shells). Automatic displays:
     every day at 22:00 (20 seconds) and 15-minute midnight shows on 1 Jan,
     Tết Nguyên Đán (mùng 1), 30/4, 2/9 and 24/11
   - Notre-Dame Cathedral bronze bell chimes on every real hour (strikes
     match the hour) with swinging belfry bells & golden sound ripples
   - Real-time clock (auto morning/sunset/night + live Post Office clock hands)
   - Book kiosks, extra Saigon coffee stalls, café tables & benches
   - NPC readers + live multi-tab multiplayer via BroadcastChannel
   ===================================================================== */

import { DISCOVER_CATALOG, RELIGION_CATALOG, SCIENCE_CATALOG } from './catalog.js';
import { getPublicReadingLabel } from './currently-reading.js';
import { importCatalogStory } from './discover-hubs.js';
import {
  initFireworks,
  isFireworksShowRunning,
  launchFireworkAt,
  launchHappyNewYearFireworks,
  launchRandomFirework,
  renderFireworks,
  startFireworksShow,
  startTimedFireworksShow,
  stopFireworks,
  updateFireworks,
} from './fireworks.js';
import { getActiveAccount, showToast, store } from './state.js';
import {
  WORLD_W,
  WORLD_H,
  ROAD_LEFT,
  ROAD_RIGHT,
  ROAD_TOP,
  ROAD_BOTTOM,
  STAGE_PLAZA_LEFT,
  STAGE_PLAZA_RIGHT,
  STAGE_PLAZA_TOP,
  STAGE_PLAZA_BOTTOM,
  STREET_GATES,
  AVATAR_KEY,
  GENDERS,
  OUTFITS,
  SKIN_COLORS,
  HAIR_COLORS,
  SHIRT_COLORS,
  PANTS_COLORS,
  HAIR_STYLES,
  HAT_STYLES,
  ACCESSORY_STYLES,
  PROP_STYLES,
  KIOSKS,
  TREES,
  PLANTERS,
  EVENT_STAGE,
  LED_PRESETS,
  LED_SCENES,
  TET_TREES,
  LAMPS,
  BENCHES,
  CAFE_TABLES,
  STATUES,
  PARASOLS,
  CATHEDRAL_FOUNTAIN,
  FLAG_ROPES,
  NPC_SEEDS,
  CAT_NPC_SEEDS,
  LIGHTING,
  STAGE_AUDIENCE_SEEDS,
} from './street/data.js';
import {
  getRoadBoundsAtY,
  isInsideStage,
  resolveFountainCollision,
  resolveStageCollision,
} from './street/physics.js';
import {
  CLOUD_SHAPES,
  CLOUDS,
  CLOUD_TONES,
  STARS,
} from './street/sky-weather.js';
import { drawStaticGroundSlice } from './street/static-cache.js';
import { createStreetRealtime } from './street/realtime.js';

import { selectStory } from './story-dialogs.js';
import {
  CHURCH_BELL_STRIKE_SEC,
  STAGE_TRACKS,
  getStageAudioState,
  getStageTrackId,
  getStageVolume,
  isStageMusicPlaying,
  playFireworkBurst,
  playFireworkLaunch,
  playTestChime,
  primeFireworkAudio,
  ringChurchBell,
  setStageTrack,
  setStageVolume,
  stopChurchBell,
  stopStageMusic,
  toggleStageMusic,
} from './street-audio.js';
import { $, $$, el, openDialogSafe, uid } from './utils.js';




function defaultAppearance() {
  return {
    displayName: '',
    gender: 'female',
    outfit: 'aodai',
    skin: SKIN_COLORS[1],
    hairColor: HAIR_COLORS[0],
    hairStyle: 'long',
    shirt: SHIRT_COLORS[0],
    pants: PANTS_COLORS[0],
    hat: 'nonla',
    accessory: 'none',
    prop: 'book',
  };
}

function normalizeAppearance(raw) {
  const d = defaultAppearance();
  if (!raw || typeof raw !== 'object') return d;
  // Backward compatibility: older saves stored 'glasses' inside `hat`
  const migratedHat = raw.hat === 'glasses' ? 'none' : raw.hat;
  const migratedAcc = raw.accessory
    ? raw.accessory
    : raw.hat === 'glasses'
    ? 'glasses'
    : d.accessory;
  return {
    displayName: String(raw.displayName || '').trim().slice(0, 24),
    gender: GENDERS.includes(raw.gender) ? raw.gender : d.gender,
    outfit: OUTFITS.includes(raw.outfit) ? raw.outfit : d.outfit,
    skin: SKIN_COLORS.includes(raw.skin) ? raw.skin : d.skin,
    hairColor: HAIR_COLORS.includes(raw.hairColor) ? raw.hairColor : d.hairColor,
    hairStyle: HAIR_STYLES.includes(raw.hairStyle) ? raw.hairStyle : d.hairStyle,
    shirt: SHIRT_COLORS.includes(raw.shirt) ? raw.shirt : d.shirt,
    pants: PANTS_COLORS.includes(raw.pants) ? raw.pants : d.pants,
    hat: HAT_STYLES.includes(migratedHat) ? migratedHat : d.hat,
    accessory: ACCESSORY_STYLES.includes(migratedAcc) ? migratedAcc : d.accessory,
    prop: PROP_STYLES.includes(raw.prop) ? raw.prop : d.prop,
  };
}

function loadAppearance() {
  try {
    const raw = localStorage.getItem(AVATAR_KEY);
    return raw ? normalizeAppearance(JSON.parse(raw)) : defaultAppearance();
  } catch {
    return defaultAppearance();
  }
}

function saveAppearance(app) {
  try {
    localStorage.setItem(AVATAR_KEY, JSON.stringify(app));
  } catch {
    // Ignore storage errors
  }
}

let playerAppearance = loadAppearance();
let draftAppearance = null;


let ledBannerText = LED_PRESETS[0];
let ledSceneId = 'auto';
let tetDecorEnabled = true;


const clientId = uid('reader');
let channel = null;
let initialized = false;
let running = false;
let rafId = null;
let lastTs = 0;
let worldTime = 0;
let timeMode = 'auto'; // 'auto' (realtime) | 'morning' | 'sunset' | 'night'
let lastClockSec = -1;
let lastPromptState = '';
let cachedCanvas = null;
let cachedCtx = null;
let cachedClockEl = null;
let cachedPromptBtn = null;
let cachedPromptLbl = null;
let cachedNowDate = new Date();
const glowSpriteCache = new Map();
const cloudSpriteCache = new Map();
const brickPatternCache = new Map();
const textWidthCache = new Map();
const reusableDrawables = [];

function getCachedTextWidth(ctx, font, text) {
  const key = `${font}|${text}`;
  const hit = textWidthCache.get(key);
  if (hit !== undefined) return hit;
  ctx.font = font;
  const w = ctx.measureText(text).width;
  if (textWidthCache.size > 300) textWidthCache.clear();
  textWidthCache.set(key, w);
  return w;
}

function drawGlowSprite(ctx, x, y, r, innerRgba, outerRgba) {
  const key = `${innerRgba}|${outerRgba}`;
  let stamp = glowSpriteCache.get(key);
  if (!stamp) {
    stamp = document.createElement('canvas');
    stamp.width = 96;
    stamp.height = 96;
    const sctx = stamp.getContext('2d');
    const g = sctx.createRadialGradient(48, 48, 2, 48, 48, 48);
    g.addColorStop(0, innerRgba);
    g.addColorStop(1, outerRgba);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 96, 96);
    glowSpriteCache.set(key, stamp);
  }
  ctx.drawImage(stamp, x - r, y - r, r * 2, r * 2);
}

function inkColor(strength = 1) {
  const alpha =
    activeTod === 'night'
      ? Math.min(0.88, 0.62 * strength)
      : activeTod === 'sunset'
      ? Math.min(0.86, 0.56 * strength)
      : Math.min(0.84, 0.48 * strength);
  return activeTod === 'night'
    ? `rgba(10, 14, 24, ${alpha.toFixed(2)})`
    : `rgba(42, 26, 18, ${alpha.toFixed(2)})`;
}

function inkStroke(ctx, width = 1.6, strength = 1) {
  ctx.save();
  ctx.strokeStyle = inkColor(strength);
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function getBrickPattern(ctx, brickA, brickB) {
  const key = `${brickA}|${brickB}`;
  const cached = brickPatternCache.get(key);
  if (cached) return cached;
  const tile = document.createElement('canvas');
  tile.width = 44;
  tile.height = 52;
  const tctx = tile.getContext('2d');
  tctx.fillStyle = brickA;
  tctx.fillRect(0, 0, 44, 52);
  const drawBrick = (bx, by, bw, bh) => {
    tctx.fillStyle = brickB;
    tctx.beginPath();
    tctx.roundRect(bx, by, bw, bh, 3);
    tctx.fill();
    tctx.strokeStyle = 'rgba(42, 24, 16, 0.24)';
    tctx.lineWidth = 1;
    tctx.stroke();
  };
  drawBrick(1, 2, 38, 19);
  drawBrick(22, 28, 22, 19);
  drawBrick(-14, 28, 30, 19);
  const pat = ctx.createPattern(tile, 'repeat');
  if (pat) brickPatternCache.set(key, pat);
  return pat;
}
let activeTod = 'morning';
let weather = 'sunny'; // 'sunny' | 'rain' | 'fog'
let lastClockStr = '';

const keys = new Set();
let walkTarget = null;
let activeTarget = null;
let drawerOpen = false;
let lastBroadcastTs = 0;
let lastPresenceTrackTs = 0;
let lastKeepaliveTs = 0;
let wasMovingLastFrame = false;
let realtimeClient = null;
let realtimeStatus = 'offline';
let openPeerId = null;
const knownJoinedIds = new Set();
const socialFx = []; // floating emoji reaction bursts above avatars

const PEER_ACTIONS = {
  wave: { emoji: '👋', label: 'Vẫy tay', bubble: (name) => `👋 Chào ${name}!`, toast: (from) => `👋 ${from} vừa vẫy tay chào bạn!` },
  heart: { emoji: '❤️', label: 'Thả tim', bubble: (name) => `❤️ Gửi tim tới ${name}`, toast: (from) => `❤️ ${from} vừa thả tim cho bạn!` },
  flower: { emoji: '🌸', label: 'Tặng hoa', bubble: (name) => `🌸 Tặng hoa cho ${name}`, toast: (from) => `🌸 ${from} vừa tặng bạn một bông hoa!` },
  coffee: { emoji: '☕', label: 'Mời cà phê', bubble: (name) => `☕ Mời ${name} ly cà phê!`, toast: (from) => `☕ ${from} vừa mời bạn ly cà phê sữa đá!` },
  cheer: { emoji: '👏', label: 'Cổ vũ', bubble: (name) => `👏 Cổ vũ ${name}!`, toast: (from) => `👏 ${from} vừa cổ vũ bạn!` },
};

// Fireworks show state (🎆 HUD button + gentle auto shells during Tết tracks)
const FESTIVE_TRACK_IDS = new Set(['tet', 'tet_spring', 'tet_fireworks']);
let autoFireworkTimer = 1.6;
let cachedFireworksBtn = null;
let fireworksBtnActive = false;

// Real-time schedule: hourly cathedral bell + daily 22:00 (20s) & midnight holiday (15 min) fireworks
const DAILY_FIREWORKS_SEC = 20;
const LONG_CELEBRATION_SEC = 15 * 60;
let lastScheduleMs = 0;
let scheduleReady = false;
let bellStrikes = []; // upcoming / recent chime times in worldTime seconds
let bellSwing = 0;
let bellRingGlow = 0;

// Start on the north plaza in front of the skyline so the first frame frames Post Office, Cathedral & Flagpole
const player = {
  x: 610,
  y: 476,
  vx: 0,
  vy: 0,
  moveBlend: 0,
  lean: 0,
  bubble: '',
  bubbleUntil: 0,
  stepPhase: 0,
};

// Cached HUD top inset & damped camera state (eliminates 60fps layout reflow thrashing!)
let cachedHudTopInset = 0;
let lastHudMeasureTs = -1;
let cachedHudLeftEl = null;
let cachedHudRightEl = null;
let camSmoothX = null;
let camSmoothY = null;
let lastFrameDt = 0.016;

const npcs = NPC_SEEDS.map((n) => ({
  ...n,
  homeX: n.x,
  homeY: n.y,
  targetX: n.x,
  targetY: n.y,
  waitTimer: 1 + Math.random() * 4,
  bubble: '',
  bubbleUntil: 0,
  chatterTimer: 4 + Math.random() * 10,
  stepPhase: Math.random() * Math.PI * 2,
}));

const CAT_STATS_KEY = 'notestory_cat_stats_v1';
function loadCatStats() {
  try {
    const raw = JSON.parse(localStorage.getItem(CAT_STATS_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}
function saveCatStats() {
  try {
    const out = {};
    for (const c of cats) {
      out[c.id] = {
        petCount: c.petCount,
        fedCount: c.fedCount,
        bellyCount: c.bellyCount,
        photoCount: c.photoCount,
      };
    }
    localStorage.setItem(CAT_STATS_KEY, JSON.stringify(out));
  } catch {
    // Ignore storage quota errors
  }
}


const stageAudience = STAGE_AUDIENCE_SEEDS.map((a, idx) => ({
  ...a,
  phase: idx * 0.95,
  cheerTimer: 4 + idx * 1.8,
  hypeTimer: 0,
  stepPhase: 0,
  bubble: '',
  bubbleUntil: 0,
}));

const savedCatStats = loadCatStats();
const cats = CAT_NPC_SEEDS.map((c, idx) => {
  const st = savedCatStats[c.id] || {};
  return {
    ...c,
    homeX: c.x,
    homeY: c.y,
    targetX: c.x,
    targetY: c.y,
    facing: idx % 2 === 0 ? 1 : -1,
    waitTimer: 1.5 + Math.random() * 3.5,
    sitting: idx === 0,
    petTimer: 0,
    eatTimer: 0,
    bellyTimer: 0,
    flashTimer: 0,
    petCount: Number(st.petCount) || 0,
    fedCount: Number(st.fedCount) || 0,
    bellyCount: Number(st.bellyCount) || 0,
    photoCount: Number(st.photoCount) || 0,
    lastPhotoUrl: '',
    meowTimer: 7 + Math.random() * 10,
    stepPhase: Math.random() * 6,
    bubble: '',
    bubbleUntil: 0,
  };
});

// Animated birds soaring across the sky (swallows / doves)
const SKY_BIRDS = Array.from({ length: 8 }, (_, i) => ({
  u: (i * 0.137 + 0.05) % 1,
  v: 0.06 + (i % 4) * 0.055 + Math.sin(i * 2.1) * 0.015,
  speed: 0.022 + (i % 3) * 0.008,
  wingPhase: i * 1.1,
  wingRate: 5.5 + (i % 3) * 1.2,
  size: 5.2 + (i % 3) * 1.6,
  dir: i % 5 === 0 ? -1 : 1,
}));

let shootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1.1, cooldown: 5 };

const peers = new Map();

// Global breeze state (0.15 calm … ~1.25 gusty) driven by layered sine waves; affects
// cloud drift, tree/flag/awning sway, falling leaves, fountain spray & wind streaks.
let windNow = 0.5;

const LEAF_COLORS = ['#f6c445', '#e79b3a', '#d86b3e', '#9cbf58', '#f2a7b8', '#cfd95e', '#e5b04a'];
const leaves = Array.from({ length: 42 }, (_, i) => ({
  x: Math.random() * WORLD_W,
  y: Math.random() * WORLD_H,
  vx: 12 + Math.random() * 24,
  vy: 16 + Math.random() * 24,
  size: 3.6 + Math.random() * 3.4,
  angle: Math.random() * Math.PI * 2,
  spin: (Math.random() - 0.5) * 3.4,
  phase: Math.random() * Math.PI * 2,
  color: LEAF_COLORS[i % LEAF_COLORS.length],
}));

// Soft curvy gust streaks that sweep across the avenue when the breeze picks up
const windStreaks = Array.from({ length: 7 }, (_, i) => ({
  x: Math.random() * WORLD_W,
  y: 430 + i * 195 + Math.random() * 80,
  len: 100 + Math.random() * 110,
  speed: 150 + Math.random() * 130,
  phase: Math.random() * Math.PI * 2,
  lift: 8 + Math.random() * 10,
}));

// Layered drifting clouds across the sky (screen-space, drawn behind the skyline)

const rainDrops = Array.from({ length: 120 }, () => ({
  x: Math.random() * 1400,
  y: Math.random() * 900,
  len: 12 + Math.random() * 14,
  speed: 480 + Math.random() * 220,
}));

const puddles = Array.from({ length: 18 }, () => ({
  x: ROAD_LEFT + 35 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 70),
  y: ROAD_TOP + 60 + Math.random() * (ROAD_BOTTOM - ROAD_TOP - 100),
  phase: Math.random() * Math.PI * 2,
  maxR: 8 + Math.random() * 10,
}));

const fogBands = Array.from({ length: 6 }, (_, i) => ({
  x: Math.random() * WORLD_W,
  y: 120 + i * 210,
  w: 480 + Math.random() * 360,
  h: 90 + Math.random() * 60,
  speed: (14 + Math.random() * 18) * (i % 2 === 0 ? 1 : -1),
}));

function getRealtimeTod(nowDate) {
  const mins = nowDate.getHours() * 60 + nowDate.getMinutes();
  if (mins >= 330 && mins < 990) return 'morning'; // 05:30 - 16:29
  if (mins >= 990 && mins < 1110) return 'sunset'; // 16:30 - 18:29
  return 'night'; // 18:30 - 05:29
}

function syncRealtimeClock() {
  const secNow = Math.floor(Date.now() / 1000);
  if (secNow === lastClockSec && timeMode === 'auto') {
    return null;
  }
  const now = new Date();
  checkRealtimeSchedule(now);
  if (timeMode === 'auto') {
    activeTod = getRealtimeTod(now);
  } else {
    activeTod = timeMode;
  }
  if (secNow !== lastClockSec) {
    lastClockSec = secNow;
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const str = `${hh}:${mm}:${ss}`;
    if (str !== lastClockStr) {
      lastClockStr = str;
      if (!cachedClockEl) cachedClockEl = $('#streetClockText');
      if (cachedClockEl) cachedClockEl.textContent = str;
    }
  }
  return now;
}

/* ---------- Real-time ceremony schedule (hourly bell, 22:00 & holiday midnight fireworks) ---------- */

function triggerCathedralBell(hour24, options = {}) {
  const hour = ((Math.floor(Number(hour24)) % 24) + 24) % 24;
  const count = hour % 12 || 12;
  const startAt = worldTime + 0.06;
  bellStrikes = [];
  for (let k = 0; k < count; k++) bellStrikes.push(startAt + k * CHURCH_BELL_STRIKE_SEC);
  ringChurchBell(count, { intervalSec: CHURCH_BELL_STRIKE_SEC, startDelay: 0.06 });
  if (!options.silent) {
    showBubble(
      player,
      `🔔 Chuông Đức Bà ${String(hour).padStart(2, '0')}:00 — ${count} hồi chuông`,
      6200
    );
  }
  return count;
}

/** Ring the cathedral bell right now as it would at hour `hour24` (0–23). */
export function ringCathedralBell(hour24 = new Date().getHours()) {
  return triggerCathedralBell(hour24);
}

// Mùng 1 Tết Nguyên Đán (lunar New Year day) in Vietnam, UTC+7 — computed with the
// Ho Ngoc Duc lunar calendar algorithm; MM-DD keyed by the solar year (2024–2080).
const TET_MONTH_DAY = {
  2024: '02-10', 2025: '01-29', 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13',
  2030: '02-02', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08',
  2036: '01-28', 2037: '02-15', 2038: '02-04', 2039: '01-24', 2040: '02-12', 2041: '02-01',
  2042: '01-22', 2043: '02-10', 2044: '01-30', 2045: '02-17', 2046: '02-06', 2047: '01-26',
  2048: '02-14', 2049: '02-02', 2050: '01-23', 2051: '02-11', 2052: '02-01', 2053: '02-18',
  2054: '02-08', 2055: '01-28', 2056: '02-15', 2057: '02-04', 2058: '01-24', 2059: '02-12',
  2060: '02-02', 2061: '01-21', 2062: '02-09', 2063: '01-29', 2064: '02-17', 2065: '02-05',
  2066: '01-26', 2067: '02-14', 2068: '02-03', 2069: '01-23', 2070: '02-11', 2071: '01-31',
  2072: '02-19', 2073: '02-07', 2074: '01-27', 2075: '02-15', 2076: '02-05', 2077: '01-24',
  2078: '02-12', 2079: '02-02', 2080: '01-22',
};

const OCCASION_MESSAGES = {
  newyear: '🎆 Năm mới! Pháo hoa rực rỡ 15 phút',
  tet: '🧧 Giao thừa! Pháo hoa Tết 15 phút',
  reunification: '🎆 30/4 — Pháo hoa Đại thắng 15 phút',
  nationalday: '🎆 2/9 Quốc khánh — Pháo hoa 15 phút',
  unityday: '🎆 24/11 — Pháo hoa rực rỡ 15 phút',
};

/** Long 15-minute midnight show occasion for a local calendar day, or null. */
function getMidnightOccasion(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (m === 1 && d === 1) return 'newyear';
  if (m === 4 && d === 30) return 'reunification';
  if (m === 9 && d === 2) return 'nationalday';
  if (m === 11 && d === 24) return 'unityday';
  if (
    (m === 1 || m === 2) &&
    TET_MONTH_DAY[y] === `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  ) {
    return 'tet';
  }
  return null;
}

function announceScheduledFireworks(kind) {
  const isLong = kind !== 'daily';
  showBubble(
    player,
    isLong
      ? OCCASION_MESSAGES[kind] || '🎆 Pháo hoa rực rỡ 15 phút'
      : '🎆 22:00 — Pháo hoa Đường Sách (20s)',
    isLong ? 7000 : 5200
  );
}

function startScheduledFireworks(kind, durationSec) {
  startTimedFireworksShow(durationSec, kind);
  announceScheduledFireworks(kind);
  return true;
}

function checkRealtimeSchedule(now) {
  const t = now.getTime();
  if (!scheduleReady) {
    scheduleReady = true;
    lastScheduleMs = t;
    return;
  }
  const prev = lastScheduleMs;
  if (t <= prev) return;
  lastScheduleMs = t;

  const y = now.getFullYear();
  const mo = now.getMonth();
  const d = now.getDate();
  const h = now.getHours();

  // 1) Hourly cathedral bell at the top of every real hour (12-hour strike count)
  const hourStart = new Date(y, mo, d, h, 0, 0, 0).getTime();
  if (prev < hourStart && t >= hourStart) {
    triggerCathedralBell(h);
  }

  // 2) Long 15-minute midnight shows: 1/1, Tết (mùng 1), 30/4, 2/9 and 24/11
  const longWindow = LONG_CELEBRATION_SEC * 1000;
  for (const dayOffset of [0, -1]) {
    const start = new Date(y, mo, d + dayOffset, 0, 0, 0, 0).getTime();
    if (prev < start && t >= start && t < start + longWindow) {
      const occasion = getMidnightOccasion(new Date(start));
      if (!occasion) continue;
      const remaining = (start + longWindow - t) / 1000;
      if (remaining > 2.5) startScheduledFireworks(occasion, remaining);
    }
  }

  // 3) Daily 22:00 fireworks lasting 20 seconds
  const dailyMs = DAILY_FIREWORKS_SEC * 1000;
  for (const dayOffset of [0, -1]) {
    const start = new Date(y, mo, d + dayOffset, 22, 0, 0, 0).getTime();
    if (prev < start && t >= start && t < start + dailyMs) {
      startScheduledFireworks('daily', DAILY_FIREWORKS_SEC);
    }
  }
}

/** Entering Book Street mid-celebration keeps the remaining show going. */
function resumeActiveScheduledShow(now) {
  const t = now.getTime();
  const longWindow = LONG_CELEBRATION_SEC * 1000;
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const occasion = getMidnightOccasion(midnight);
  const midnightMs = midnight.getTime();
  if (occasion && t >= midnightMs && t < midnightMs + longWindow) {
    const remaining = (midnightMs + longWindow - t) / 1000;
    if (remaining > 2.5) {
      startScheduledFireworks(occasion, remaining);
      return;
    }
  }
  const dailyStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 22, 0, 0, 0).getTime();
  const dailyMs = DAILY_FIREWORKS_SEC * 1000;
  if (t >= dailyStart && t < dailyStart + dailyMs) {
    startScheduledFireworks('daily', DAILY_FIREWORKS_SEC);
  }
}

function getPlayerName() {
  if (playerAppearance.displayName) return playerAppearance.displayName;
  const acc = getActiveAccount();
  if (acc) return acc.penName || acc.handle;
  return 'Bạn đọc';
}

function getAllStoriesForKiosk(kiosk) {
  const mine = (store.state.stories || []).map((s) => ({
    source: 'mine',
    id: s.id,
    title: s.title,
    author: s.anonymous ? 'Người kể ẩn danh' : s.author || 'Bạn',
    genre: s.genre || 'Truyện ngắn',
    raw: s,
  }));

  let cat = [];
  if (kiosk.sourceCatalog === 'science') {
    cat = SCIENCE_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c }));
  } else if (kiosk.sourceCatalog === 'religion') {
    cat = RELIGION_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c }));
  } else if (kiosk.isCafe) {
    cat = [...DISCOVER_CATALOG.slice(0, 4), ...SCIENCE_CATALOG.slice(0, 2), ...RELIGION_CATALOG.slice(0, 2)].map((c) => ({
      source: 'catalog',
      id: c.id,
      title: c.title,
      author: c.author,
      genre: c.genre,
      raw: c,
    }));
  } else {
    cat = DISCOVER_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c }));
  }

  const all = [...mine, ...cat];
  if (kiosk.genres.includes('ALL')) return all.slice(0, 12);
  const filtered = all.filter((item) => kiosk.genres.includes(item.genre));
  return filtered.length ? filtered : all.slice(0, 8);
}

function showBubble(entity, text, durationMs = 4500) {
  entity.bubble = String(text || '').slice(0, 96);
  entity.bubbleUntil = performance.now() + durationMs;
}

function updateOnlineBadge() {
  const elCount = $('#streetOnlineText');
  const dot = document.querySelector('.street-online-dot');
  if (dot) {
    dot.classList.toggle('is-connecting', realtimeStatus === 'connecting');
    dot.classList.toggle('is-offline', realtimeStatus === 'offline');
  }
  if (!elCount) return;
  const realCount = 1 + peers.size;
  const total = npcs.length + realCount;
  if (realtimeStatus === 'online') {
    elCount.textContent =
      peers.size > 0
        ? `${realCount} bạn đọc thật online · ${total} dạo phố · TP.HCM`
        : `Trực tuyến · ${total} đang dạo phố · TP.HCM`;
  } else if (realtimeStatus === 'connecting') {
    elCount.textContent = `Đang kết nối · ${total} đang dạo phố · TP.HCM`;
  } else {
    const extra = peers.size > 0 ? ` (${peers.size} tab khác)` : '';
    elCount.textContent = `${total} đang dạo phố${extra} · TP.HCM`;
  }
}

function getLocalPresenceState() {
  return {
    x: Math.round(player.x),
    y: Math.round(player.y),
    name: getPlayerName(),
    shirt: playerAppearance.shirt,
    appearance: playerAppearance,
    reading: getPublicReadingLabel(),
  };
}

function spawnSocialFx(x, y, emoji, count = 4) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  for (let i = 0; i < count; i++) {
    socialFx.push({
      x: x + (Math.random() - 0.5) * 32,
      y: y - 48 - Math.random() * 14,
      vx: (Math.random() - 0.5) * 36,
      vy: -(48 + Math.random() * 34),
      emoji,
      life: 0,
      maxLife: 1.45 + Math.random() * 0.55,
      size: 16 + Math.random() * 6,
    });
  }
  if (socialFx.length > 60) {
    socialFx.splice(0, socialFx.length - 60);
  }
}

function upsertPeer(senderId, msg, now, fromPresence = false) {
  if (!senderId || senderId === clientId) return null;
  const existing = peers.get(senderId) || {
    id: senderId,
    x: Number(msg.x) || 610,
    y: Number(msg.y) || 720,
    targetX: Number(msg.x) || 610,
    targetY: Number(msg.y) || 720,
    name: 'Bạn đọc',
    shirt: '#3d6ea8',
    bubble: '',
    bubbleUntil: 0,
    lastSeen: now,
    stepPhase: 0,
    fromPresence: false,
    reading: '',
  };
  if (msg.x !== null && msg.x !== undefined && Number.isFinite(Number(msg.x))) existing.targetX = Number(msg.x);
  if (msg.y !== null && msg.y !== undefined && Number.isFinite(Number(msg.y))) existing.targetY = Number(msg.y);
  if (msg.name) existing.name = String(msg.name).slice(0, 28);
  if (/^#[0-9a-fA-F]{6}$/.test(msg.shirt)) existing.shirt = msg.shirt;
  if (msg.appearance && typeof msg.appearance === 'object') {
    existing.appearance = normalizeAppearance(msg.appearance);
  }
  if (typeof msg.reading === 'string') {
    existing.reading = msg.reading.slice(0, 48);
  }
  if (fromPresence) existing.fromPresence = true;
  existing.lastSeen = now;
  peers.set(senderId, existing);
  return existing;
}

function broadcast(payload) {
  if (channel) {
    try {
      channel.postMessage({ ...payload, senderId: clientId, ts: Date.now() });
    } catch {
      // Ignore
    }
  }
  if (realtimeClient && payload.type !== 'bye') {
    realtimeClient.send(payload);
  }
}

function handleIncomingStreetMessage(msg) {
  if (!msg || !msg.senderId || msg.senderId === clientId) return;
  const now = performance.now();

  if (msg.type === 'bye') {
    peers.delete(msg.senderId);
    knownJoinedIds.delete(msg.senderId);
    if (openPeerId === msg.senderId) closeStreetDrawer();
    updateOnlineBadge();
    return;
  }

  if (msg.type === 'pos' || msg.type === 'hello') {
    const isFreshPeer = !peers.has(msg.senderId);
    const peer = upsertPeer(msg.senderId, msg, now, false);
    if (peer && isFreshPeer && msg.type === 'hello' && !knownJoinedIds.has(msg.senderId)) {
      knownJoinedIds.add(msg.senderId);
      showToast(`✨ ${peer.name} vừa vào Đường Sách!`, 3200);
      spawnSocialFx(peer.x, peer.y, '✨', 3);
    }
    updateOnlineBadge();
    if (msg.type === 'hello') {
      broadcast({ type: 'pos', ...getLocalPresenceState() });
    }
  } else if (msg.type === 'chat' && msg.text) {
    const existing = peers.get(msg.senderId);
    if (existing) {
      existing.lastSeen = now;
      showBubble(existing, msg.text, 5200);
    }
  } else if (msg.type === 'interact') {
    const sender = peers.get(msg.senderId);
    if (!sender) return;
    sender.lastSeen = now;
    const isForMe = msg.targetId === clientId;
    const targetPeer = isForMe ? player : peers.get(msg.targetId);
    const meta = PEER_ACTIONS[msg.action];
    if (msg.action === 'dm' && msg.text) {
      const cleanTxt = String(msg.text).slice(0, 96);
      showBubble(sender, `💬 ${cleanTxt}`, 5800);
      if (isForMe) {
        spawnSocialFx(player.x, player.y, '💬', 2);
        showToast(`💬 ${sender.name}: "${cleanTxt}"`, 4800);
      }
      return;
    }
    if (meta) {
      const targetName = isForMe ? getPlayerName() : (targetPeer && targetPeer.name) || 'bạn đọc';
      showBubble(sender, meta.bubble(targetName), 4200);
      spawnSocialFx(sender.x, sender.y, meta.emoji, 3);
      if (targetPeer) {
        spawnSocialFx(targetPeer.x, targetPeer.y, meta.emoji, isForMe ? 6 : 3);
      }
      if (isForMe) {
        showToast(meta.toast(sender.name), 3800);
      }
    }
  } else if (msg.type === 'led' && msg.text) {
    ledBannerText = String(msg.text).slice(0, 120);
  } else if (msg.type === 'led_scene' && msg.scene) {
    if (LED_SCENES.some((sc) => sc.id === msg.scene)) {
      ledSceneId = msg.scene;
    }
  }
}

function setupBroadcastChannel() {
  if (typeof BroadcastChannel !== 'undefined') {
    if (!channel) {
      try {
        channel = new BroadcastChannel('notestory_book_street_v1');
        channel.onmessage = (e) => handleIncomingStreetMessage(e.data);
      } catch {
        channel = null;
      }
    }
    if (channel) {
      try {
        channel.postMessage({ type: 'hello', ...getLocalPresenceState(), senderId: clientId, ts: Date.now() });
      } catch {
        // Ignore
      }
    }
  }

  if (!realtimeClient) {
    realtimeClient = createStreetRealtime({
      clientId,
      getPresenceState: getLocalPresenceState,
      onMessage: handleIncomingStreetMessage,
      onPresenceSync: (list) => {
        const now = performance.now();
        const activeIds = new Set();
        for (const item of list) {
          activeIds.add(item.id);
          knownJoinedIds.add(item.id);
          upsertPeer(item.id, item, now, true);
        }
        for (const [id, p] of peers.entries()) {
          if (p.fromPresence && !activeIds.has(id)) {
            peers.delete(id);
            knownJoinedIds.delete(id);
            if (openPeerId === id) closeStreetDrawer();
          }
        }
        updateOnlineBadge();
      },
      onPresenceJoin: (item) => {
        const peer = upsertPeer(item.id, item, performance.now(), true);
        if (peer && !knownJoinedIds.has(item.id)) {
          knownJoinedIds.add(item.id);
          showToast(`✨ ${peer.name} vừa vào Đường Sách!`, 3200);
          spawnSocialFx(peer.x, peer.y, '✨', 3);
        }
        updateOnlineBadge();
      },
      onPresenceLeave: (id) => {
        if (!id || id === clientId) return;
        knownJoinedIds.delete(id);
        const removed = peers.get(id);
        if (removed) {
          peers.delete(id);
          if (openPeerId === id) closeStreetDrawer();
          updateOnlineBadge();
        }
      },
      onStatusChange: (nextStatus) => {
        realtimeStatus = nextStatus;
        updateOnlineBadge();
      },
    });
  }
  realtimeClient.connect();
}

function openBookFromStreet(item) {
  closeStreetDrawer();
  if (item.source === 'mine') {
    selectStory(item.id);
    $('#btnModeRead')?.click();
  } else {
    importCatalogStory(item.raw, 'read');
  }
}

function closeStreetDrawer() {
  drawerOpen = false;
  openPeerId = null;
  const d = $('#streetDrawer');
  if (d) d.hidden = true;
}

function sendPeerInteraction(peer, action, text = '') {
  if (!peer) return;
  if (action === 'dm') {
    const clean = String(text || '').trim().slice(0, 96);
    if (!clean) return;
    showBubble(player, `💬 ${peer.name}: ${clean}`, 4800);
    spawnSocialFx(player.x, player.y, '💬', 2);
    spawnSocialFx(peer.x, peer.y, '💬', 2);
    broadcast({ type: 'interact', targetId: peer.id, action: 'dm', text: clean });
    showToast(`Đã gửi lời nhắn cho ${peer.name}!`, 2600);
    return;
  }
  const meta = PEER_ACTIONS[action];
  if (!meta) return;
  showBubble(player, meta.bubble(peer.name), 4200);
  spawnSocialFx(player.x, player.y, meta.emoji, 3);
  spawnSocialFx(peer.x, peer.y, meta.emoji, 5);
  broadcast({ type: 'interact', targetId: peer.id, action });
  showToast(`Đã ${meta.label.toLowerCase()} với ${peer.name}!`, 2600);
}

function findMatchingBookByLabel(readingLabel) {
  if (!readingLabel) return null;
  const clean = String(readingLabel).replace(/^📖\s*/, '').trim().toLowerCase();
  if (!clean) return null;
  const all = [
    ...(store.state.stories || []).map((s) => ({ source: 'mine', id: s.id, title: s.title, author: s.author || 'Bạn', genre: s.genre, raw: s })),
    ...DISCOVER_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c })),
    ...SCIENCE_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c })),
    ...RELIGION_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c })),
  ];
  return (
    all.find((b) => String(b.title || '').toLowerCase() === clean) ||
    all.find((b) => clean.length >= 4 && String(b.title || '').toLowerCase().includes(clean.replace(/…$/, ''))) ||
    null
  );
}

function openPeerDrawer(peer) {
  drawerOpen = true;
  openPeerId = peer.id;
  const drawer = $('#streetDrawer');
  if (!drawer) return;
  drawer.hidden = false;
  $('#streetDrawerKicker').textContent = 'Bạn đọc trực tuyến';
  $('#streetDrawerTitle').textContent = peer.name;
  $('#streetDrawerDesc').textContent = peer.reading
    ? `Đang đọc: ${peer.reading.replace(/^📖\s*/, '')}`
    : 'Đang dạo Đường Sách Nguyễn Văn Bình — gửi một lời chào nhé!';

  const list = $('#streetDrawerList');
  const dmInput = el('input', {
    type: 'text',
    className: 'peer-dm-input',
    maxlength: '96',
    placeholder: `Nhắn nhanh cho ${peer.name}...`,
  });
  const dmForm = el(
    'form',
    {
      className: 'peer-dm-form',
      onSubmit: (e) => {
        e.preventDefault();
        const txt = dmInput.value.trim();
        if (!txt) return;
        dmInput.value = '';
        sendPeerInteraction(peer, 'dm', txt);
      },
    },
    [
      dmInput,
      el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Gửi' }),
    ]
  );

  const nodes = [
    el('div', { className: 'street-drawer-card' }, [
      el('div', { className: 'peer-online-pill', text: realtimeStatus === 'online' ? '● Đang trực tuyến (Supabase Realtime)' : '● Cùng trình duyệt' }),
      el('div', { className: 'peer-action-grid' },
        Object.entries(PEER_ACTIONS).map(([actionKey, meta]) =>
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: `${meta.emoji} ${meta.label}`,
            onClick: () => sendPeerInteraction(peer, actionKey),
          })
        )
      ),
      dmForm,
    ]),
  ];

  const matchedBook = findMatchingBookByLabel(peer.reading);
  if (matchedBook) {
    nodes.push(
      el(
        'button',
        {
          type: 'button',
          className: 'street-book-item',
          onClick: () => openBookFromStreet(matchedBook),
        },
        [
          el('strong', { text: `📖 ${matchedBook.title}` }),
          el('span', { text: `${peer.name} đang đọc · Bấm để mở đọc cùng` }),
        ]
      )
    );
  }

  list.replaceChildren(...nodes);
}

function openKioskDrawer(kiosk) {
  drawerOpen = true;
  const drawer = $('#streetDrawer');
  if (!drawer) return;
  drawer.hidden = false;
  $('#streetDrawerKicker').textContent = kiosk.isCafe ? 'Không gian cộng đồng' : 'Gian hàng sách';
  $('#streetDrawerTitle').textContent = kiosk.title;
  $('#streetDrawerDesc').textContent = kiosk.desc;

  const list = $('#streetDrawerList');
  const items = getAllStoriesForKiosk(kiosk);
  list.replaceChildren(
    ...items.map((item) =>
      el(
        'button',
        {
          type: 'button',
          className: 'street-book-item',
          onClick: () => openBookFromStreet(item),
        },
        [
          el('strong', { text: item.title }),
          el('span', { text: `${item.genre} · ${item.author} · ${item.source === 'mine' ? 'Tủ của bạn' : 'Đọc ngay'}` }),
        ]
      )
    )
  );
}

function openNpcDrawer(npc) {
  drawerOpen = true;
  const drawer = $('#streetDrawer');
  if (!drawer) return;
  drawer.hidden = false;
  $('#streetDrawerKicker').textContent = 'Độc giả xung quanh';
  $('#streetDrawerTitle').textContent = npc.name;
  $('#streetDrawerDesc').textContent = npc.greeting;
  showBubble(npc, npc.chatter[Math.floor(Math.random() * npc.chatter.length)], 4800);

  const list = $('#streetDrawerList');
  const matched = [
    ...(store.state.stories || []).map((s) => ({ source: 'mine', id: s.id, title: s.title, author: s.author || 'Bạn', genre: s.genre, raw: s })),
    ...DISCOVER_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c })),
    ...SCIENCE_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c })),
    ...RELIGION_CATALOG.map((c) => ({ source: 'catalog', id: c.id, title: c.title, author: c.author, genre: c.genre, raw: c })),
  ]
    .filter((b) => b.genre === npc.genre)
    .slice(0, 4);

  const nodes = matched.map((item) =>
    el(
      'button',
      {
        type: 'button',
        className: 'street-book-item',
        onClick: () => openBookFromStreet(item),
      },
      [
        el('strong', { text: item.title }),
        el('span', { text: `Gợi ý bởi ${npc.name} · ${item.genre}` }),
      ]
    )
  );

  nodes.unshift(
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        onClick: () => {
          const msg = `👋 Chào ${npc.name}!`;
          showBubble(player, msg, 3600);
          broadcast({ type: 'chat', text: msg });
        },
      },
      [`👋 Vẫy tay chào ${npc.name}`]
    )
  );

  list.replaceChildren(...nodes);
}

function captureCatPolaroid(cat) {
  const canvas = cachedCanvas || $('#streetCanvas');
  if (!canvas || !canvas.width || !canvas.height) return '';
  const cw = canvas.clientWidth || 800;
  const ch = canvas.clientHeight || 560;
  const dprX = canvas.width / Math.max(1, cw);
  const dprY = canvas.height / Math.max(1, ch);
  const { offsetX, offsetY } = computeStreetCameraY(canvas, cw, ch);
  const screenX = cat.x + offsetX;
  const screenY = cat.y - 16 + offsetY;
  const cropCssW = 180;
  const cropCssH = 156;
  const sx = Math.max(0, Math.min(canvas.width - cropCssW * dprX, (screenX - cropCssW / 2) * dprX));
  const sy = Math.max(0, Math.min(canvas.height - cropCssH * dprY, (screenY - cropCssH / 2) * dprY));

  const outW = 260;
  const outH = 264;
  const snap = document.createElement('canvas');
  snap.width = outW;
  snap.height = outH;
  const sctx = snap.getContext('2d');
  if (!sctx) return '';

  // Warm cream Polaroid paper frame
  sctx.fillStyle = '#faf6ee';
  sctx.fillRect(0, 0, outW, outH);
  sctx.strokeStyle = 'rgba(60, 48, 36, 0.18)';
  sctx.lineWidth = 2;
  sctx.strokeRect(1, 1, outW - 2, outH - 2);

  // Cropped live Đường Sách snapshot around the cat
  sctx.drawImage(canvas, sx, sy, cropCssW * dprX, cropCssH * dprY, 14, 14, outW - 28, 198);
  sctx.strokeStyle = 'rgba(40, 32, 24, 0.15)';
  sctx.lineWidth = 1;
  sctx.strokeRect(14, 14, outW - 28, 198);

  // Polaroid caption footer
  sctx.fillStyle = '#2d261f';
  sctx.font = 'bold 14px "Be Vietnam Pro", system-ui, sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText(`🐾 ${cat.name} · Đường Sách`, outW / 2, 234);
  sctx.fillStyle = '#6c6258';
  sctx.font = '11px "Be Vietnam Pro", system-ui, sans-serif';
  const now = new Date();
  const stamp = `${now.toLocaleDateString('vi-VN')} · ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
  sctx.fillText(stamp, outW / 2, 252);

  try {
    return snap.toDataURL('image/png');
  } catch {
    return '';
  }
}

function openCatDrawer(cat, action = 'pet') {
  cat.sitting = true;
  let line = cat.meows[0];
  if (action === 'feed') {
    cat.fedCount += 1;
    cat.eatTimer = 3.6;
    cat.petTimer = 1.6;
    const feedLines = [
      `Nyam nyam~ Cá ngon quá trời! Cảm ơn bạn nha! 🐟`,
      `Meo~ Bụng ${cat.name} no căng luôn rồi! ✨`,
      `Gừ gừ~ Cho ${cat.name} thêm miếng nữa nha! 🐾`,
    ];
    line = feedLines[cat.fedCount % feedLines.length];
    showBubble(cat, line, 4400);
    saveCatStats();
  } else if (action === 'belly') {
    cat.bellyCount += 1;
    cat.bellyTimer = 3.6;
    cat.petTimer = 2.6;
    const bellyLines = [
      `Gừ gừ~ Thích quá! Xoa bụng ${cat.name} nữa đi bạn ơi~ 💕`,
      `Ưm~ ${cat.name} lăn ra cho bạn xoa bụng nè! 🐾`,
      `Hí hí nhột quá mà đã quá trời ơi~ ✨`,
    ];
    line = bellyLines[cat.bellyCount % bellyLines.length];
    showBubble(cat, line, 4400);
    saveCatStats();
  } else if (action === 'photo') {
    cat.photoCount += 1;
    cat.flashTimer = 0.65;
    cat.petTimer = 2.0;
    const photoLines = [
      `Tách! Góc nghiêng thần thái của ${cat.name} nè~ 📸`,
      `Meow~ Ảnh xinh xỉu luôn, nhớ lưu lại nha! ✨`,
      `Chụp kiểu này ${cat.name} lên hình sang lắm nè! 🐾`,
    ];
    line = photoLines[cat.photoCount % photoLines.length];
    showBubble(cat, line, 4400);
    // Capture live canvas snapshot after a tick so the cute happy eyes/flash render cleanly
    cat.lastPhotoUrl = captureCatPolaroid(cat);
    saveCatStats();
  } else {
    cat.petCount += 1;
    cat.petTimer = 2.6;
    line = cat.meows[cat.petCount % cat.meows.length];
    showBubble(cat, line, 4400);
    saveCatStats();
  }

  drawerOpen = true;
  const drawer = $('#streetDrawer');
  if (!drawer) return;
  drawer.hidden = false;
  $('#streetDrawerKicker').textContent = 'Mèo cư dân Đường Sách';
  $('#streetDrawerTitle').textContent = `🐾 ${cat.name}`;
  $('#streetDrawerDesc').textContent = cat.desc;
  const list = $('#streetDrawerList');
  if (!list) return;

  const nodes = [
    el('div', { className: 'street-drawer-card' }, [
      el('div', {
        className: 'cat-stats-summary',
        text: `♥ ${cat.petCount} vuốt · 🐟 ${cat.fedCount} ăn · 💕 ${cat.bellyCount} xoa bụng · 📸 ${cat.photoCount} ảnh`,
      }),
      el('p', { className: 'street-drawer-card-meta', text: line }),
      el('div', { className: 'cat-action-grid' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: '🐾 Vuốt đầu',
          onClick: () => openCatDrawer(cat, 'pet'),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: '🐟 Cho ăn',
          onClick: () => openCatDrawer(cat, 'feed'),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: '🤚 Xoa bụng',
          onClick: () => openCatDrawer(cat, 'belly'),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: '📸 Chụp ảnh',
          onClick: () => openCatDrawer(cat, 'photo'),
        }),
      ]),
    ]),
  ];

  if (cat.lastPhotoUrl) {
    nodes.push(
      el('div', { className: 'cat-polaroid-card' }, [
        el('img', { src: cat.lastPhotoUrl, alt: `Ảnh chụp bé mèo ${cat.name} tại Đường Sách`, className: 'cat-polaroid-img' }),
        el('a', {
          href: cat.lastPhotoUrl,
          download: `meo-${cat.id.replace('cat_', '')}-duong-sach.png`,
          className: 'btn btn-secondary btn-sm',
          text: '⬇ Tải ảnh Polaroid (.png)',
        }),
      ])
    );
  }

  list.replaceChildren(...nodes);
}

function triggerInteract() {
  if (!activeTarget) return;
  if (activeTarget.kind === 'peer') openPeerDrawer(activeTarget.ref);
  else if (activeTarget.kind === 'kiosk') openKioskDrawer(activeTarget.ref);
  else if (activeTarget.kind === 'stage') openStageDrawer();
  else if (activeTarget.kind === 'cat') openCatDrawer(activeTarget.ref);
  else if (activeTarget.kind === 'npc') openNpcDrawer(activeTarget.ref);
}

function update(dt) {
  worldTime += dt;

  // Layered breeze (calm lulls & gentle gusts) animating foliage, flags, leaves, clouds & fountains
  const gustNoise =
    Math.sin(worldTime * 0.31) * 0.5 +
    Math.sin(worldTime * 0.83 + 1.7) * 0.3 +
    Math.sin(worldTime * 1.91 + 0.4) * 0.2;
  const weatherWind = weather === 'rain' ? 0.34 : weather === 'fog' ? 0.06 : 0.08;
  windNow = Math.max(0.14, Math.min(1.25, 0.5 + gustNoise * 0.46 + weatherWind));

  // Cathedral bell swing & golden ripple animation (driven by each chime)
  let swingSum = 0;
  let glowSum = 0;
  for (let i = bellStrikes.length - 1; i >= 0; i--) {
    const age = worldTime - bellStrikes[i];
    if (age > 4.2) {
      bellStrikes.splice(i, 1);
      continue;
    }
    if (age < 0) continue;
    swingSum += Math.sin(age * 4.7) * Math.exp(-age * 0.8);
    glowSum += Math.exp(-age * 1.5);
  }
  bellSwing = Math.max(-1.6, Math.min(1.6, swingSum));
  bellRingGlow = Math.min(1, glowSum);

  const speed = 212;
  let dx = 0;
  let dy = 0;

  if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;

  let desiredVx = 0;
  let desiredVy = 0;
  if (dx !== 0 || dy !== 0) {
    walkTarget = null;
    const len = Math.hypot(dx, dy);
    desiredVx = (dx / len) * speed;
    desiredVy = (dy / len) * speed;
  } else if (walkTarget) {
    const tx = walkTarget.x - player.x;
    const ty = walkTarget.y - player.y;
    const dist = Math.hypot(tx, ty);
    if (dist < 6) {
      walkTarget = null;
    } else {
      // Soft graceful deceleration as the player arrives at the clicked spot
      const arrive = Math.min(1, Math.max(0.24, dist / 54));
      desiredVx = (tx / dist) * speed * arrive;
      desiredVy = (ty / dist) * speed * arrive;
    }
  }

  // Silky-smooth frame-rate-independent acceleration & deceleration easing
  const hasInput = desiredVx !== 0 || desiredVy !== 0;
  const accelRate = hasInput ? 13.5 : 10.5;
  const blend = 1 - Math.exp(-accelRate * dt);
  player.vx += (desiredVx - player.vx) * blend;
  player.vy += (desiredVy - player.vy) * blend;
  if (!hasInput && Math.hypot(player.vx, player.vy) < 1.2) {
    player.vx = 0;
    player.vy = 0;
  }

  const nextX = player.x + player.vx * dt;
  const nextY = player.y + player.vy * dt;
  const pBounds = getRoadBoundsAtY(nextY);
  player.x = Math.max(pBounds.left + 14, Math.min(pBounds.right - 14, nextX));
  player.y = Math.max(ROAD_TOP + 22, Math.min(ROAD_BOTTOM, nextY));
  if (resolveStageCollision(player, 18) && walkTarget && isInsideStage(walkTarget.x, walkTarget.y, 18)) {
    walkTarget = null;
  }
  resolveFountainCollision(player, 10);

  const curSpeed = Math.hypot(player.vx, player.vy);
  const moveRatio = Math.min(1, curSpeed / speed);
  // Smoothly ramp stride bounce & gentle directional lean (returns cleanly to 0 when idle!)
  player.moveBlend += (moveRatio - player.moveBlend) * (1 - Math.exp(-12 * dt));
  const targetLean = (player.vx / speed) * 0.045;
  player.lean += (targetLean - player.lean) * (1 - Math.exp(-10 * dt));

  if (curSpeed > 4) {
    wasMovingLastFrame = true;
    player.stepPhase += dt * (4.2 + moveRatio * 6.8);
    const now = performance.now();
    if (now - lastBroadcastTs > 95) {
      lastBroadcastTs = now;
      broadcast({ type: 'pos', ...getLocalPresenceState() });
    }
  } else if (wasMovingLastFrame) {
    wasMovingLastFrame = false;
    broadcast({ type: 'pos', ...getLocalPresenceState() });
    if (realtimeClient && performance.now() - lastPresenceTrackTs > 25000) {
      lastPresenceTrackTs = performance.now();
      realtimeClient.trackPresence();
    }
  }

  const now = performance.now();
  // Periodic keepalive position broadcast so idle tabs stay mutually visible without reloading
  if (realtimeStatus === 'online' && !document.hidden && now - lastKeepaliveTs > 10000) {
    lastKeepaliveTs = now;
    broadcast({ type: 'pos', ...getLocalPresenceState() });
  }
  for (const n of npcs) {
    n.waitTimer -= dt;
    if (n.waitTimer <= 0) {
      const ty = Math.max(ROAD_TOP + 40, Math.min(ROAD_BOTTOM - 20, n.homeY + (Math.random() - 0.5) * 120));
      const nb = getRoadBoundsAtY(ty);
      let tx = Math.max(nb.left + 28, Math.min(nb.right - 28, n.homeX + (Math.random() - 0.5) * 140));
      if (isInsideStage(tx, ty, 22)) tx = n.homeX < EVENT_STAGE.x ? EVENT_STAGE.x - EVENT_STAGE.w / 2 - 48 : EVENT_STAGE.x + EVENT_STAGE.w / 2 + 48;
      n.targetX = tx;
      n.targetY = ty;
      n.waitTimer = 3.5 + Math.random() * 5;
    }
    const tx = n.targetX - n.x;
    const ty = n.targetY - n.y;
    const d = Math.hypot(tx, ty);
    if (d > 4) {
      const nv = Math.min(44, d * 2.2);
      n.vx = (tx / d) * nv;
      n.vy = (ty / d) * nv;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.stepPhase += dt * 5.8;
    } else {
      n.vx = 0;
      n.vy = 0;
    }
    n.moveBlend = (n.moveBlend || 0) + ((d > 4 ? 1 : 0) - (n.moveBlend || 0)) * (1 - Math.exp(-8 * dt));
    resolveStageCollision(n, 20);
    resolveFountainCollision(n, 10);
    n.chatterTimer -= dt;
    if (n.chatterTimer <= 0) {
      n.chatterTimer = 8 + Math.random() * 14;
      if (Math.random() > 0.35) {
        showBubble(n, n.chatter[Math.floor(Math.random() * n.chatter.length)], 4200);
      }
    }
  }

  // Cheering crowd animation right in front of the Grand Event Stage
  const stagePlaying = isStageMusicPlaying();
  const anyAudienceBubble = stageAudience.some((x) => x.bubble && now < x.bubbleUntil);
  for (const a of stageAudience) {
    if (a.hypeTimer > 0) a.hypeTimer = Math.max(0, a.hypeTimer - dt);
    a.phase += dt * (stagePlaying || a.hypeTimer > 0 ? 7.8 : 3.8);
    a.cheerTimer -= dt;
    if (a.cheerTimer <= 0) {
      a.cheerTimer = (stagePlaying ? 5.5 : 10) + Math.random() * 7;
      if (!anyAudienceBubble && Math.random() > 0.35) {
        showBubble(a, a.cheers[Math.floor(Math.random() * a.cheers.length)], 3400);
      }
    }
  }

  // Cute autonomous wandering, napping & purring for the 5 Book Street cats
  for (const c of cats) {
    if (c.petTimer > 0) c.petTimer = Math.max(0, c.petTimer - dt);
    if (c.eatTimer > 0) c.eatTimer = Math.max(0, c.eatTimer - dt);
    if (c.bellyTimer > 0) c.bellyTimer = Math.max(0, c.bellyTimer - dt);
    if (c.flashTimer > 0) c.flashTimer = Math.max(0, c.flashTimer - dt);
    if (c.eatTimer > 0 || c.bellyTimer > 0) {
      c.sitting = true;
      continue;
    }
    c.waitTimer -= dt;
    if (c.waitTimer <= 0) {
      if (Math.random() < 0.38) {
        c.sitting = true;
        c.targetX = c.x;
        c.targetY = c.y;
        c.waitTimer = 3.2 + Math.random() * 4.5;
      } else {
        c.sitting = false;
        const cty = Math.max(ROAD_TOP + 36, Math.min(ROAD_BOTTOM - 24, c.homeY + (Math.random() - 0.5) * c.rangeY * 2));
        const cb = getRoadBoundsAtY(cty);
        let ctxTarget = Math.max(cb.left + 34, Math.min(cb.right - 34, c.homeX + (Math.random() - 0.5) * c.rangeX * 2));
        if (isInsideStage(ctxTarget, cty, 22)) {
          ctxTarget = c.homeX < EVENT_STAGE.x ? EVENT_STAGE.x - EVENT_STAGE.w / 2 - 44 : EVENT_STAGE.x + EVENT_STAGE.w / 2 + 44;
        }
        c.targetX = ctxTarget;
        c.targetY = cty;
        c.waitTimer = 3 + Math.random() * 4;
      }
    }
    const tx = c.targetX - c.x;
    const ty = c.targetY - c.y;
    const d = Math.hypot(tx, ty);
    if (!c.sitting && d > 3) {
      c.x += (tx / d) * 32 * dt;
      c.y += (ty / d) * 32 * dt;
      c.facing = tx >= 0 ? 1 : -1;
      c.stepPhase += dt * 8.5;
    } else if (d <= 3 && !c.sitting) {
      c.sitting = true;
    }
    resolveStageCollision(c, 18);
    resolveFountainCollision(c, 12);
    c.meowTimer -= dt;
    if (c.meowTimer <= 0) {
      c.meowTimer = 11 + Math.random() * 14;
      if (Math.random() > 0.45) {
        showBubble(c, c.meows[Math.floor(Math.random() * c.meows.length)], 3800);
      }
    }
  }

  // Smooth monotonic cloud drift + gentle elliptical orbital float (zero jerking!)
  for (const cl of CLOUDS) {
    cl.px = (cl.px + (cl.speed * dt) / 1200) % 1.32;
    cl.orbitPhase += cl.orbitSpeed * dt;
  }

  // Soaring birds drifting gracefully across the upper sky
  for (const b of SKY_BIRDS) {
    b.u += b.speed * b.dir * dt;
    b.wingPhase += b.wingRate * dt;
    if (b.dir > 0 && b.u > 1.12) b.u = -0.12;
    if (b.dir < 0 && b.u < -0.12) b.u = 1.12;
  }

  // Occasional shooting star gliding across the night sky
  if (activeTod === 'night' && weather !== 'rain') {
    if (shootingStar.active) {
      shootingStar.life += dt;
      shootingStar.x += shootingStar.vx * dt;
      shootingStar.y += shootingStar.vy * dt;
      if (shootingStar.life >= shootingStar.maxLife) {
        shootingStar.active = false;
        shootingStar.cooldown = 7 + Math.random() * 8;
      }
    } else {
      shootingStar.cooldown -= dt;
      if (shootingStar.cooldown <= 0) {
        shootingStar.active = true;
        shootingStar.life = 0;
        shootingStar.maxLife = 0.9 + Math.random() * 0.45;
        shootingStar.x = 0.12 + Math.random() * 0.52;
        shootingStar.y = 0.04 + Math.random() * 0.12;
        shootingStar.vx = 0.24 + Math.random() * 0.12;
        shootingStar.vy = 0.11 + Math.random() * 0.06;
      }
    }
  } else {
    shootingStar.active = false;
  }

  let peerChanged = false;
  for (const [id, p] of peers.entries()) {
    const ttl = p.fromPresence && realtimeStatus === 'online' ? 900000 : 45000;
    if (now - p.lastSeen > ttl) {
      peers.delete(id);
      knownJoinedIds.delete(id);
      if (openPeerId === id) closeStreetDrawer();
      peerChanged = true;
      continue;
    }
    const tx = p.targetX - p.x;
    const ty = p.targetY - p.y;
    const dist = Math.hypot(tx, ty);
    if (dist > 2) {
      p.x += tx * Math.min(1, dt * 10);
      p.y += ty * Math.min(1, dt * 10);
      p.stepPhase += dt * 9;
      p.vx = tx * 4;
      p.vy = ty * 4;
      p.moveBlend = Math.min(1, (p.moveBlend || 0) + dt * 6);
    } else {
      p.vx = 0;
      p.vy = 0;
      p.moveBlend = Math.max(0, (p.moveBlend || 0) - dt * 5);
    }
  }
  if (peerChanged) updateOnlineBadge();

  for (let i = socialFx.length - 1; i >= 0; i--) {
    const fx = socialFx[i];
    fx.life += dt;
    if (fx.life >= fx.maxLife) {
      socialFx.splice(i, 1);
      continue;
    }
    fx.x += fx.vx * dt;
    fx.y += fx.vy * dt;
    fx.vy *= 0.96;
  }

  if (weather !== 'rain') {
    const leafWind = 0.55 + windNow * 0.85;
    for (const lf of leaves) {
      lf.x += (lf.vx * leafWind + Math.sin(worldTime * 1.4 + lf.phase) * 18) * dt;
      lf.y += (lf.vy * (0.8 + windNow * 0.3) + Math.cos(worldTime * 1.9 + lf.phase) * 9) * dt;
      lf.angle += lf.spin * dt;
      if (lf.x > WORLD_W + 24) {
        lf.x = -24;
        lf.y = Math.random() * WORLD_H;
      }
      if (lf.y > WORLD_H + 24) {
        lf.y = -24;
        lf.x = Math.random() * WORLD_W;
      }
    }
  } else {
    for (const rd of rainDrops) {
      rd.x -= rd.speed * 0.22 * dt;
      rd.y += rd.speed * dt;
      if (rd.y > 920 || rd.x < -30) {
        rd.x = Math.random() * 1500;
        rd.y = -20;
      }
    }
  }

  // Sweeping breeze streaks across the avenue
  for (const ws of windStreaks) {
    ws.x += ws.speed * (0.45 + windNow) * dt;
    if (ws.x > WORLD_W + ws.len) {
      ws.x = -ws.len - Math.random() * 180;
      ws.y = 430 + Math.random() * 1340;
    }
  }

  if (weather === 'fog') {
    for (const fb of fogBands) {
      fb.x += fb.speed * dt;
      if (fb.x > WORLD_W + fb.w) fb.x = -fb.w;
      if (fb.x < -fb.w) fb.x = WORLD_W + fb.w;
    }
  }

  let best = null;
  let bestDist = 118;
  for (const k of KIOSKS) {
    const d = Math.hypot(player.x - (k.side === 'left' ? k.x + k.w * 0.65 : k.x - k.w * 0.65), player.y - k.y);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: 'kiosk', ref: k };
    }
  }
  for (const p of peers.values()) {
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    if (d < 92 && d < bestDist) {
      bestDist = d;
      best = { kind: 'peer', ref: p };
    }
  }
  for (const n of npcs) {
    const d = Math.hypot(player.x - n.x, player.y - n.y);
    if (d < 82 && d < bestDist) {
      bestDist = d;
      best = { kind: 'npc', ref: n };
    }
  }
  for (const c of cats) {
    const d = Math.hypot(player.x - c.x, player.y - c.y);
    if (d < 72 && d < bestDist) {
      bestDist = d;
      best = { kind: 'cat', ref: c };
    }
  }

  const stageDx = Math.max(0, Math.abs(player.x - EVENT_STAGE.x) - EVENT_STAGE.w / 2);
  const stageDy = Math.max(0, Math.abs(player.y - EVENT_STAGE.y) - EVENT_STAGE.h / 2);
  const dStage = Math.hypot(stageDx, stageDy);
  if (dStage < 68 && dStage < bestDist) {
    bestDist = dStage;
    best = { kind: 'stage', ref: EVENT_STAGE };
  }

  activeTarget = best;
  if (!cachedPromptBtn) cachedPromptBtn = $('#btnStreetInteract');
  if (!cachedPromptLbl) cachedPromptLbl = $('#streetInteractLabel');
  if (cachedPromptBtn && cachedPromptLbl) {
    const nextText =
      best && !drawerOpen
        ? best.kind === 'peer'
          ? `Tương tác với ${best.ref.name} 👋`
          : best.kind === 'kiosk'
          ? `Mở ${best.ref.shortLabel}`
          : best.kind === 'stage'
          ? 'Mở Sân khấu & Màn hình LED'
          : best.kind === 'cat'
          ? `Vuốt ve bé mèo ${best.ref.name} 🐾`
          : `Trò chuyện với ${best.ref.name}`
        : '';
    if (nextText !== lastPromptState) {
      lastPromptState = nextText;
      if (nextText) {
        cachedPromptBtn.hidden = false;
        cachedPromptLbl.textContent = nextText;
      } else {
        cachedPromptBtn.hidden = true;
      }
    }
  }

  // Fireworks: while Tết-flavoured tracks play, let colourful single shells drift up
  const stageAudio = getStageAudioState();
  if (stageAudio.playing && FESTIVE_TRACK_IDS.has(stageAudio.trackId)) {
    autoFireworkTimer -= dt;
    if (autoFireworkTimer <= 0) {
      autoFireworkTimer = 1.7 + Math.random() * 2.1;
      launchRandomFirework();
    }
  } else {
    autoFireworkTimer = 1.2;
  }

  // Keep the 🎆 HUD button lit while the grand show is running
  const showOn = isFireworksShowRunning();
  if (showOn !== fireworksBtnActive) {
    fireworksBtnActive = showOn;
    if (!cachedFireworksBtn) cachedFireworksBtn = $('#btnStreetFireworks');
    cachedFireworksBtn?.classList.toggle('is-active', showOn);
    cachedFireworksBtn?.setAttribute('aria-pressed', String(showOn));
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBronzeBell(ctx, pivotX, pivotY, angle, scale, glow) {
  const night = activeTod === 'night';
  const body = night ? '#ffe08a' : '#e2ac40';
  const rim = night ? '#c9932f' : '#a56f1d';
  if (glow > 0.02) {
    ctx.save();
    ctx.globalAlpha = 0.5 * glow;
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY + 13 * scale, 12 * scale + 4 * glow, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(Math.max(-0.62, Math.min(0.62, angle * 0.58)));
  ctx.scale(scale, scale);
  // Hanger loop
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 2.2, 2.1, 0, Math.PI * 2);
  ctx.stroke();
  // Bell body (shoulder flaring to the sound bow)
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-2.8, 5);
  ctx.quadraticCurveTo(-6.2, 8, -6, 14);
  ctx.quadraticCurveTo(-8.2, 17.5, -9.4, 21.5);
  ctx.lineTo(9.4, 21.5);
  ctx.quadraticCurveTo(8.2, 17.5, 6, 14);
  ctx.quadraticCurveTo(6.2, 8, 2.8, 5);
  ctx.closePath();
  ctx.fill();
  // Bright band, lip rim & highlight
  ctx.fillStyle = rim;
  ctx.fillRect(-9.8, 20.6, 19.6, 2.8);
  ctx.fillStyle = 'rgba(255,248,214,0.75)';
  ctx.fillRect(-4.1, 7.6, 2, 11.5);
  // Clapper swings a beat behind the bell
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(Math.sin(angle * 1.6) * 2.2, 25.4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlowerGardenPark(ctx, L) {
  // Lush Công xã Paris Flower Garden Park flanking both sides of the Cathedral forecourt
  const t = worldTime;
  const lawnBase = activeTod === 'night' ? '#244533' : activeTod === 'sunset' ? '#4f753e' : '#5e964b';
  const lawnLight = activeTod === 'night' ? '#305941' : activeTod === 'sunset' ? '#638c49' : '#74ad5c';
  const curbCol = activeTod === 'night' ? '#8c8374' : '#e6dccb';
  const pathCol = activeTod === 'night' ? '#6b655c' : '#ebe2d0';

  const drawWing = (x, y, w, h, side) => {
    const cx = x + w / 2;
    const cy = y + h / 2;

    // Soft outer garden shadow
    ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.55})`;
    drawRoundedRect(ctx, x + 3, y + 6, w, h, 24);
    ctx.fill();

    // Carved cream-stone garden curb with warm illustrated ink border
    ctx.fillStyle = curbCol;
    drawRoundedRect(ctx, x, y, w, h, 24);
    ctx.fill();
    inkStroke(ctx, 2.0, 1.1);

    // Rich emerald manicured grass bed
    ctx.fillStyle = lawnBase;
    drawRoundedRect(ctx, x + 7, y + 7, w - 14, h - 14, 18);
    ctx.fill();

    // Sunlit inner lawn highlight bands (mowed park stripes!)
    ctx.save();
    drawRoundedRect(ctx, x + 7, y + 7, w - 14, h - 14, 18);
    ctx.clip();
    ctx.fillStyle = lawnLight;
    for (let sx = x + 12; sx < x + w; sx += 34) {
      ctx.fillRect(sx, y + 7, 16, h - 14);
    }

    // Curving cream-pebble garden stepping-stone path leading to the statue & parasol
    ctx.strokeStyle = pathCol;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (side === 'left') {
      ctx.moveTo(x + w - 4, y + h - 42);
      ctx.quadraticCurveTo(cx + 12, cy + 4, x + 42, y + 52);
    } else {
      ctx.moveTo(x + 4, y + h - 42);
      ctx.quadraticCurveTo(cx - 12, cy + 4, x + w - 42, y + 52);
    }
    ctx.stroke();

    // Decorative cream stepping stones dotted along path
    ctx.fillStyle = activeTod === 'night' ? '#9c9385' : '#f7f2e8';
    for (let i = 0; i < 6; i++) {
      const p = i / 5;
      const sx =
        side === 'left'
          ? (1 - p) * (1 - p) * (x + w - 12) + 2 * (1 - p) * p * (cx + 10) + p * p * (x + 50)
          : (1 - p) * (1 - p) * (x + 12) + 2 * (1 - p) * p * (cx - 10) + p * p * (x + w - 50);
      const sy = (1 - p) * (1 - p) * (y + h - 42) + 2 * (1 - p) * p * (cy + 4) + p * p * (y + 52);
      ctx.beginPath();
      ctx.ellipse(sx, sy, 8, 5, side === 'left' ? 0.35 : -0.35, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 0.9, 0.8);
    }
    ctx.restore();

    // Curved scalloped flowerbed patches packed with colorful Saigon blooms
    const flowerBeds =
      side === 'left'
        ? [
            { bx: x + 68, by: y + 148, rx: 46, ry: 22, palette: ['#f4c430', '#ffdf6b', '#e67e22'] }, // Cúc vạn thọ / Hướng dương
            { bx: x + 236, by: y + 52, rx: 48, ry: 20, palette: ['#f06c9b', '#ff9ebb', '#fff2f7'] }, // Hồng & Hoa giấy
            { bx: x + 178, by: y + 168, rx: 38, ry: 18, palette: ['#9b72cf', '#c5a3f0', '#f3ebff'] }, // Oải hương
            { bx: x + 76, by: y + 52, rx: 36, ry: 18, palette: ['#ff6b6b', '#ffd166', '#ffffff'] },  // Hoa mùa xuân
          ]
        : [
            { bx: x + w - 68, by: y + 148, rx: 46, ry: 22, palette: ['#f4c430', '#ffdf6b', '#e67e22'] },
            { bx: x + w - 236, by: y + 52, rx: 48, ry: 20, palette: ['#f06c9b', '#ff9ebb', '#fff2f7'] },
            { bx: x + w - 178, by: y + 168, rx: 38, ry: 18, palette: ['#9b72cf', '#c5a3f0', '#f3ebff'] },
            { bx: x + w - 76, by: y + 52, rx: 36, ry: 18, palette: ['#ff6b6b', '#ffd166', '#ffffff'] },
          ];

    for (let b = 0; b < flowerBeds.length; b++) {
      const fb = flowerBeds[b];
      // Rich garden soil bed & rounded ink edge
      ctx.fillStyle = '#5c402d';
      ctx.beginPath();
      ctx.ellipse(fb.bx, fb.by, fb.rx, fb.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 1.3, 0.9);
      // Lush leafy bed base
      ctx.fillStyle = activeTod === 'night' ? '#2c5e3a' : '#3d8048';
      ctx.beginPath();
      ctx.ellipse(fb.bx, fb.by - 1, fb.rx - 4, fb.ry - 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cluster of swaying blossoms with bright centers
      const count = 11;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + b * 0.6;
        const rad = i % 2 === 0 ? 0.62 : 0.34;
        const sway = Math.sin(t * 2.1 + i + b) * 1.4;
        const fx = fb.bx + Math.cos(ang) * fb.rx * rad + sway;
        const fy = fb.by - 2 + Math.sin(ang) * fb.ry * rad;
        ctx.fillStyle = fb.palette[i % fb.palette.length];
        ctx.beginPath();
        ctx.arc(fx, fy, 4.1 + (i % 2) * 0.9, 0, Math.PI * 2);
        ctx.fill();
        inkStroke(ctx, 0.75, 0.8);
        ctx.fillStyle = i % 3 === 0 ? '#d97706' : '#fff5c2';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sculpted rounded boxwood topiary hedges at park corners
    const shrubs =
      side === 'left'
        ? [[x + 28, y + 28], [x + 28, y + h - 26], [x + w - 26, y + h - 24]]
        : [[x + w - 28, y + 28], [x + w - 28, y + h - 26], [x + 26, y + h - 24]];
    for (let i = 0; i < shrubs.length; i++) {
      const [hx, hy] = shrubs[i];
      ctx.fillStyle = activeTod === 'night' ? '#1d452c' : '#2e6b3d';
      ctx.beginPath();
      ctx.arc(hx, hy, 13, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 1.4, 1.0);
      ctx.fillStyle = activeTod === 'night' ? '#2e6340' : '#4e9654';
      ctx.beginPath();
      ctx.arc(hx - 2, hy - 3, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i === 1 ? '#ff9ebb' : '#ffe066';
      ctx.beginPath();
      ctx.arc(hx + 3, hy - 3, 2.2, 0, Math.PI * 2);
      ctx.arc(hx - 4, hy + 2, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle warm low garden bollard lights at night/sunset
    if (activeTod !== 'morning') {
      const bollardPts = side === 'left' ? [[x + 128, y + 104], [x + 266, y + 128]] : [[x + w - 128, y + 104], [x + w - 266, y + 128]];
      bollardPts.forEach(([lx, ly]) => {
        drawGlowSprite(ctx, lx, ly - 4, 24, 'rgba(255, 224, 140, 0.48)', 'rgba(255, 190, 90, 0)');
        ctx.fillStyle = '#2d333b';
        drawRoundedRect(ctx, lx - 2.5, ly - 6, 5, 10, 2);
        ctx.fill();
        ctx.fillStyle = '#ffe99f';
        ctx.beginPath();
        ctx.arc(lx, ly - 7, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  };

  drawWing(28, 320, 300, 198, 'left');
  drawWing(892, 320, 300, 198, 'right');

  // Symmetrical crescent floral parterres framing the expanded Cathedral fountain plaza
  const plazaBeds = [
    { x: 356, y: 338, w: 78, h: 46, palette: ['#f4c430', '#ff8fab', '#fff2f7'] },
    { x: 356, y: 444, w: 78, h: 46, palette: ['#ff9ebb', '#ffd166', '#c5a3f0'] },
    { x: 786, y: 338, w: 78, h: 46, palette: ['#f4c430', '#ff8fab', '#fff2f7'] },
    { x: 786, y: 444, w: 78, h: 46, palette: ['#ff9ebb', '#ffd166', '#c5a3f0'] },
  ];
  for (let b = 0; b < plazaBeds.length; b++) {
    const pb = plazaBeds[b];
    ctx.fillStyle = curbCol;
    drawRoundedRect(ctx, pb.x, pb.y, pb.w, pb.h, 16);
    ctx.fill();
    inkStroke(ctx, 1.5, 1.0);
    ctx.fillStyle = activeTod === 'night' ? '#244d34' : '#3e844a';
    drawRoundedRect(ctx, pb.x + 5, pb.y + 5, pb.w - 10, pb.h - 10, 12);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const fx = pb.x + 14 + (i % 4) * 16 + Math.sin(t * 2 + i + b) * 0.9;
      const fy = pb.y + 15 + Math.floor(i / 4) * 16;
      ctx.fillStyle = pb.palette[(i + b) % pb.palette.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 4.1, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 0.7, 0.75);
      ctx.fillStyle = '#fff5bf';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    if (activeTod !== 'morning') {
      drawGlowSprite(ctx, pb.x + pb.w / 2, pb.y + pb.h / 2, 26, 'rgba(255, 224, 140, 0.3)', 'rgba(255, 190, 90, 0)');
    }
  }

  // Ornamental golden rose trellises marking both park entrances
  [336, 884].forEach((tx) => {
    const ty = 414;
    ctx.strokeStyle = '#9e7c3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx - 6, ty + 18);
    ctx.lineTo(tx - 6, ty - 14);
    ctx.arc(tx, ty - 14, 6, Math.PI, 0);
    ctx.lineTo(tx + 6, ty + 18);
    ctx.stroke();
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.arc(tx - 5, ty - 14, 3.2, 0, Math.PI * 2);
    ctx.arc(tx + 5, ty - 14, 3.2, 0, Math.PI * 2);
    ctx.arc(tx, ty - 20, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Charming wooden park nameplate on the left lawn rim
  ctx.fillStyle = '#2e2017';
  drawRoundedRect(ctx, 74, 496, 174, 20, 99);
  ctx.fill();
  ctx.strokeStyle = '#e6be5c';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#fff0bf';
  ctx.font = 'bold 9.8px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('❀ VƯỜN HOA CÔNG XÃ PARIS ❀', 161, 506);

  // Delicate fluttering pastel butterflies drifting over both flower beds (day/sunset)
  if (activeTod !== 'night' && weather !== 'rain') {
    const butterflies = [
      { cx: 112, cy: 454, rx: 34, ry: 18, col: '#ffd166', phase: 0.2 },
      { cx: 242, cy: 368, rx: 30, ry: 14, col: '#ff9ebb', phase: 2.1 },
      { cx: 1098, cy: 452, rx: 32, ry: 16, col: '#7bdff2', phase: 1.4 },
      { cx: 970, cy: 370, rx: 28, ry: 14, col: '#ffd166', phase: 3.5 },
    ];
    for (let i = 0; i < butterflies.length; i++) {
      const bf = butterflies[i];
      const bx = bf.cx + Math.cos(t * 0.9 + bf.phase) * bf.rx;
      const by = bf.cy + Math.sin(t * 1.4 + bf.phase) * bf.ry;
      const flap = 2 + Math.abs(Math.sin(t * 12 + bf.phase)) * 3.5;
      ctx.fillStyle = bf.col;
      ctx.beginPath();
      ctx.ellipse(bx - 2.6, by, flap, 2.2, -0.35, 0, Math.PI * 2);
      ctx.ellipse(bx + 2.6, by, flap, 2.2, 0.35, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 0.65, 0.75);
    }
  }
}

function drawNotreDameCathedral(ctx, L) {
  // Architectural Saigon Notre-Dame Cathedral (Marseilles red brick courses, pilasters,
  // stone cornices, double-arched belfries, octagonal slate spires, rose window & park monument)
  const cx = 775;
  const baseY = 278;

  const brickMain = activeTod === 'night' ? '#7a3528' : '#b74f38';
  const brickLight = activeTod === 'night' ? '#8c4233' : '#c86048';
  const brickDark = activeTod === 'night' ? '#58241a' : '#8f3926';
  const mortar = activeTod === 'night' ? 'rgba(30,14,10,0.35)' : 'rgba(255,235,215,0.22)';
  const stoneTrim = activeTod === 'night' ? '#b09d86' : '#f1e4ce';
  const spireLeft = activeTod === 'night' ? '#2c3948' : '#536578';
  const spireRight = activeTod === 'night' ? '#1c2530' : '#3a4959';
  const crossColor = activeTod === 'night' ? '#ffe082' : '#f6d26d';

  // Công xã Paris circular manicured lawn & monument pedestal
  ctx.fillStyle = L.lawn;
  drawRoundedRect(ctx, 185, baseY - 12, 520, 48, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,234,218,0.6)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 189, baseY - 8, 512, 40, 14);
  ctx.stroke();

  // Contact shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 1.1})`;
  ctx.fillRect(cx - 178, baseY - 8, 360, 18);

  // Side aisle wings
  ctx.fillStyle = brickDark;
  ctx.fillRect(cx - 172, baseY - 96, 344, 96);

  // Central nave facade
  ctx.fillStyle = brickMain;
  ctx.fillRect(cx - 118, baseY - 156, 236, 156);
  inkStroke(ctx, 2.0, 1.1);

  // Subtle horizontal brick masonry courses
  ctx.fillStyle = mortar;
  for (let by = baseY - 150; by < baseY - 4; by += 8) {
    ctx.fillRect(cx - 116, by, 232, 1);
  }

  // Central Neo-Romanesque gable with stone coping
  ctx.fillStyle = brickLight;
  ctx.beginPath();
  ctx.moveTo(cx - 120, baseY - 154);
  ctx.lineTo(cx, baseY - 216);
  ctx.lineTo(cx + 120, baseY - 154);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = stoneTrim;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Central pediment clock / emblem
  ctx.fillStyle = '#fdf8ec';
  ctx.beginPath();
  ctx.arc(cx, baseY - 174, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = brickDark;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Detailed Stained-Glass Rose Window with concentric tracery petals
  const ry = baseY - 118;
  ctx.fillStyle = activeTod === 'night' ? '#f7c966' : '#2e4570';
  ctx.beginPath();
  ctx.arc(cx, ry, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = stoneTrim;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = activeTod === 'night' ? '#ffea9f' : '#c95c5c';
  ctx.beginPath();
  ctx.arc(cx, ry, 10, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.strokeStyle = activeTod === 'night' ? '#fff7d6' : '#d8e3f5';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, ry);
    ctx.lineTo(cx + Math.cos(a) * 25, ry + Math.sin(a) * 25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 18, ry + Math.sin(a) * 18, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stone arcade balustrade strip above portals
  ctx.fillStyle = stoneTrim;
  ctx.fillRect(cx - 116, baseY - 82, 232, 6);
  for (let bx = cx - 108; bx <= cx + 104; bx += 12) {
    ctx.fillStyle = brickDark;
    ctx.fillRect(bx, baseY - 76, 6, 8);
  }

  // 3 recessed Gothic arched portals with stone tympanums
  [-64, 0, 64].forEach((dx, idx) => {
    const dh = idx === 1 ? 62 : 48;
    const dw = idx === 1 ? 46 : 36;
    ctx.fillStyle = brickDark;
    drawRoundedRect(ctx, cx + dx - dw / 2 - 4, baseY - dh - 4, dw + 8, dh + 4, [dw / 2 + 4, dw / 2 + 4, 0, 0]);
    ctx.fill();
    ctx.fillStyle = activeTod === 'night' ? '#f7ce74' : '#2a1f19';
    drawRoundedRect(ctx, cx + dx - dw / 2, baseY - dh, dw, dh, [dw / 2, dw / 2, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = stoneTrim;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Wooden double door divider
    if (activeTod !== 'night') {
      ctx.strokeStyle = '#5c3c28';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + dx, baseY - dh + 14);
      ctx.lineTo(cx + dx, baseY);
      ctx.stroke();
    }
  });

  // Twin symmetrical Bell Towers with 3D shaded octagonal spires & corner pinnacles
  [-120, 120].forEach((tx) => {
    const towerX = cx + tx - 40;
    ctx.fillStyle = brickMain;
    ctx.fillRect(towerX, baseY - 214, 80, 214);
    // Brick courses
    ctx.fillStyle = mortar;
    for (let by = baseY - 208; by < baseY - 4; by += 8) {
      ctx.fillRect(towerX + 2, by, 76, 1);
    }
    // Corner pilasters (vertical buttresses)
    ctx.fillStyle = brickDark;
    ctx.fillRect(towerX, baseY - 214, 11, 214);
    ctx.fillRect(towerX + 69, baseY - 214, 11, 214);
    ctx.fillStyle = brickLight;
    ctx.fillRect(towerX + 11, baseY - 214, 5, 214);

    // Stone belt cornices
    ctx.fillStyle = stoneTrim;
    [216, 156, 102, 54].forEach((h) => {
      ctx.fillRect(towerX - 4, baseY - h, 88, 5);
    });

    // Arched Romanesque-Gothic belfry openings with louvers & swinging bronze bells
    [-13, 13].forEach((lx) => {
      const ax = cx + tx + lx;
      ctx.fillStyle = activeTod === 'night' ? '#f7cf72' : '#2c201b';
      drawRoundedRect(ctx, ax - 9, baseY - 198, 18, 36, [9, 9, 2, 2]);
      ctx.fill();
      ctx.strokeStyle = stoneTrim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Louver slats kept to the top of the arch so the bell stays clearly visible
      ctx.strokeStyle = activeTod === 'night' ? '#c89b44' : '#4a372f';
      ctx.lineWidth = 1;
      for (let sy = baseY - 191; sy < baseY - 184; sy += 4) {
        ctx.beginPath();
        ctx.moveTo(ax - 7, sy);
        ctx.lineTo(ax + 7, sy);
        ctx.stroke();
      }

      // Golden bronze bell swinging inside the arch
      drawBronzeBell(ctx, ax, baseY - 198, bellSwing, 0.78, bellRingGlow);
    });

    // Lower arched belfry window housing a swinging golden bell
    const lwx = cx + tx;
    ctx.fillStyle = activeTod === 'night' ? '#f5c76e' : '#31231e';
    drawRoundedRect(ctx, lwx - 11, baseY - 138, 22, 30, [11, 11, 2, 2]);
    ctx.fill();
    ctx.strokeStyle = stoneTrim;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    drawBronzeBell(ctx, lwx, baseY - 137, bellSwing, 1.08, bellRingGlow);

    // Mini corner stone pinnacles
    [-38, 38].forEach((px) => {
      ctx.fillStyle = stoneTrim;
      ctx.beginPath();
      ctx.moveTo(cx + tx + px - 4, baseY - 216);
      ctx.lineTo(cx + tx + px, baseY - 232);
      ctx.lineTo(cx + tx + px + 4, baseY - 216);
      ctx.closePath();
      ctx.fill();
    });

    // 3D faceted octagonal dark-slate spires
    ctx.fillStyle = spireLeft;
    ctx.beginPath();
    ctx.moveTo(towerX - 3, baseY - 216);
    ctx.lineTo(cx + tx, baseY - 278);
    ctx.lineTo(cx + tx, baseY - 216);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = spireRight;
    ctx.beginPath();
    ctx.moveTo(cx + tx, baseY - 278);
    ctx.lineTo(towerX + 83, baseY - 216);
    ctx.lineTo(cx + tx, baseY - 216);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + tx, baseY - 278);
    ctx.lineTo(cx + tx, baseY - 216);
    ctx.stroke();

    // Golden Cross atop each spire
    ctx.strokeStyle = crossColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + tx, baseY - 278);
    ctx.lineTo(cx + tx, baseY - 296);
    ctx.moveTo(cx + tx - 6, baseY - 289);
    ctx.lineTo(cx + tx + 6, baseY - 289);
    ctx.stroke();
  });

  // Golden sound ripples & floating musical notes while the hourly bell rings
  if (bellRingGlow > 0.02) {
    [-120, 120].forEach((tx, ti) => {
      const bx = cx + tx;
      const by = baseY - 124;
      drawGlowSprite(
        ctx,
        bx,
        by,
        50 * (0.78 + 0.32 * bellRingGlow),
        `rgba(255,214,120,${(0.36 * bellRingGlow).toFixed(3)})`,
        'rgba(255,214,120,0)'
      );
      for (let w = 0; w < 3; w++) {
        const phase = (worldTime * 0.85 + w / 3) % 1;
        const radius = 22 + phase * 108;
        const alpha = bellRingGlow * (1 - phase) * 0.78;
        if (alpha <= 0.02) continue;
        ctx.strokeStyle = `rgba(255, 224, 138, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.8 - phase * 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, radius, -Math.PI * 1.12, Math.PI * 0.12);
        ctx.stroke();
      }
      for (let n = 0; n < 3; n++) {
        const phase = (worldTime * 0.42 + n / 3 + ti * 0.17) % 1;
        const nx = bx + Math.sin((phase + n) * Math.PI * 2) * 13 + (n - 1) * 10;
        const ny = baseY - 150 - phase * 66;
        const alpha = bellRingGlow * Math.sin(phase * Math.PI) * 0.95;
        if (alpha <= 0.03) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = n % 2 ? '#ffe9a6' : '#ffd166';
        ctx.font = `bold ${12 + (n % 2) * 4}px "Be Vietnam Pro", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n % 2 ? '♫' : '♪', nx, ny);
        ctx.restore();
      }
    });
  }

  // Circular flowerbed + Our Lady of Peace statue pedestal in foreground plaza
  ctx.fillStyle = '#d9ccb6';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 24, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e87a90';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 24, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f0e4';
  ctx.fillRect(cx - 4, baseY + 8, 8, 16);
  ctx.beginPath();
  ctx.arc(cx, baseY + 4, 4, 0, Math.PI * 2);
  ctx.fill();

  // Landmark plaque
  ctx.fillStyle = '#2c2218';
  drawRoundedRect(ctx, cx - 126, baseY + 32, 252, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#f8eed4';
  ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NHÀ THỜ ĐỨC BÀ SÀI GÒN', cx, baseY + 43);
}

function drawPostOfficeLandmark(ctx, L, nowDate) {
  // Architectural Saigon Central Post Office (mansard roof, flanking pavilions,
  // green French louvered shutters, arched colonnade & live real-time clock)
  const x = 170;
  const y = 104;
  const w = 342;
  const h = 174;
  const cx = x + w / 2;

  const ochre = activeTod === 'night' ? '#8c7242' : '#eac36b';
  const ochreDark = activeTod === 'night' ? '#6d5832' : '#c99f4c';
  const trim = activeTod === 'night' ? '#b8a991' : '#fcf6e8';
  const roof = activeTod === 'night' ? '#5e382e' : '#a84f39';
  const shutter = activeTod === 'night' ? '#f5cf74' : '#265c47';

  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 1.05})`;
  ctx.fillRect(x + 8, y + h - 8, w, 16);

  // Tiled terracotta mansard roof
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 8);
  ctx.lineTo(x + w - 12, y + 8);
  ctx.lineTo(x + w + 4, y + 34);
  ctx.lineTo(x - 4, y + 34);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2.0, 1.1);
  // Subtle roof tile rows
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1;
  for (let ry = y + 14; ry < y + 34; ry += 5) {
    ctx.beginPath();
    ctx.moveTo(x + 4, ry);
    ctx.lineTo(x + w - 4, ry);
    ctx.stroke();
  }

  // Main ochre facade & flanking pavilions
  ctx.fillStyle = ochre;
  ctx.fillRect(x, y + 34, w, h - 34);
  inkStroke(ctx, 2.0, 1.1);
  ctx.fillStyle = ochreDark;
  ctx.fillRect(x, y + 34, 18, h - 34);
  ctx.fillRect(x + w - 18, y + 34, 18, h - 34);
  ctx.fillRect(x, y + 92, w, 4);

  // White decorative pilasters & cornice
  ctx.fillStyle = trim;
  ctx.fillRect(x - 6, y + 32, w + 12, 6);
  ctx.fillRect(x - 4, y + 96, w + 8, 4);
  [24, 108, w - 114, w - 30].forEach((px) => {
    ctx.fillRect(x + px, y + 38, 6, h - 38);
  });

  // Ornate central pediment around the real-time clock
  ctx.fillStyle = ochre;
  ctx.beginPath();
  ctx.moveTo(cx - 64, y + 34);
  ctx.lineTo(cx, y - 10);
  ctx.lineTo(cx + 64, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 3;
  ctx.stroke();

  // LIVE REAL-TIME CLOCK DIAL with 12 hour ticks
  const clockY = y + 48;
  ctx.fillStyle = '#fffdf5';
  ctx.beginPath();
  ctx.arc(cx, clockY, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f3120';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.strokeStyle = '#4a3d28';
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 15, clockY + Math.sin(a) * 15);
    ctx.lineTo(cx + Math.cos(a) * 18.5, clockY + Math.sin(a) * 18.5);
    ctx.stroke();
  }

  const sec = nowDate.getSeconds();
  const min = nowDate.getMinutes() + sec / 60;
  const hr = (nowDate.getHours() % 12) + min / 60;

  ctx.strokeStyle = '#241b12';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, clockY);
  ctx.lineTo(cx + Math.cos((hr / 12) * Math.PI * 2 - Math.PI / 2) * 10, clockY + Math.sin((hr / 12) * Math.PI * 2 - Math.PI / 2) * 10);
  ctx.stroke();

  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(cx, clockY);
  ctx.lineTo(cx + Math.cos((min / 60) * Math.PI * 2 - Math.PI / 2) * 15, clockY + Math.sin((min / 60) * Math.PI * 2 - Math.PI / 2) * 15);
  ctx.stroke();

  ctx.strokeStyle = '#b63b2e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, clockY);
  ctx.lineTo(cx + Math.cos((sec / 60) * Math.PI * 2 - Math.PI / 2) * 16.5, clockY + Math.sin((sec / 60) * Math.PI * 2 - Math.PI / 2) * 16.5);
  ctx.stroke();

  // Iconic green louvered arched windows (top & ground arcade)
  [36, 72, 236, 272].forEach((ox) => {
    [48, 108].forEach((wy) => {
      const wh = wy === 48 ? 38 : 54;
      ctx.fillStyle = shutter;
      drawRoundedRect(ctx, x + ox, y + wy, 28, wh, [14, 14, 2, 2]);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Horizontal shutter slats
      ctx.strokeStyle = activeTod === 'night' ? '#c89e48' : 'rgba(18,44,34,0.65)';
      ctx.lineWidth = 1;
      for (let sy = y + wy + 12; sy < y + wy + wh - 4; sy += 6) {
        ctx.beginPath();
        ctx.moveTo(x + ox + 4, sy);
        ctx.lineTo(x + ox + 24, sy);
        ctx.stroke();
      }
    });
  });

  // Grand arched central doorway with glass transom
  ctx.fillStyle = activeTod === 'night' ? '#f7cf70' : '#3d3025';
  drawRoundedRect(ctx, cx - 34, y + 102, 68, 72, [34, 34, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 34, y + 130);
  ctx.lineTo(cx + 34, y + 130);
  ctx.moveTo(cx, y + 102);
  ctx.lineTo(cx, y + 174);
  ctx.stroke();

  // Warm entrance lantern glow at night
  if (activeTod === 'night') {
    drawGlowSprite(ctx, cx, y + 140, 72, 'rgba(255, 224, 140, 0.45)', 'rgba(255, 224, 140, 0)');
  }

  ctx.fillStyle = '#2c2218';
  drawRoundedRect(ctx, cx - 92, y + 180, 184, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#f8eed4';
  ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BƯU ĐIỆN TP.HCM', cx, y + 191);
}

function drawPlanter(ctx, p, L) {
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.6})`;
  drawRoundedRect(ctx, p.x - 16, p.y - 6, 36, 18, 7);
  ctx.fill();
  ctx.fillStyle = '#b8a085';
  drawRoundedRect(ctx, p.x - 18, p.y - 10, 36, 18, 6);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.05);
  ctx.fillStyle = L.treeDeep;
  ctx.beginPath();
  ctx.arc(p.x - 7, p.y - 10, 9.5, 0, Math.PI * 2);
  ctx.arc(p.x + 7, p.y - 9, 9, 0, Math.PI * 2);
  ctx.arc(p.x, p.y - 14.5, 10, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.4, 0.95);
  ctx.fillStyle = L.treeMid;
  ctx.beginPath();
  ctx.arc(p.x - 6, p.y - 11.5, 6.5, 0, Math.PI * 2);
  ctx.arc(p.x + 6, p.y - 10.5, 6, 0, Math.PI * 2);
  ctx.arc(p.x, p.y - 16, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.flower;
  [[-6, -12, 2.8], [5, -13, 2.7], [1, -8, 2.6]].forEach(([ox, oy, rr]) => {
    ctx.beginPath();
    ctx.arc(p.x + ox, p.y + oy, rr, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 0.85, 0.85);
  });
}

function drawLedScene(ctx, lx, ly, lw, lh, sceneId) {
  const t = worldTime;
  const cycleOrder = [
    'benthanh',
    'bitexco',
    'landmark81',
    'vanmieu',
    'langbac',
    'onepillar',
    'halong',
    'hoian',
    'goldbridge',
    'baden',
    'phuquoc',
    'baidinh',
    'tamcoc',
    'phongnha',
    'dalat',
  ];
  const activeId = sceneId === 'auto' ? cycleOrder[Math.floor(t / 7) % cycleOrder.length] : sceneId;

  // Render scene on normalized 200×64 viewport scaled up cleanly to fill the giant LED screen
  ctx.save();
  ctx.translate(lx, ly);
  ctx.scale(lw / 200, lh / 64);
  const vlx = 0;
  const vly = 0;
  const vlw = 200;
  const vlh = 64;

  if (activeId === 'benthanh') {
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#2a3560');
    sky.addColorStop(0.55, '#c96b52');
    sky.addColorStop(1, '#f4c078');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    ctx.fillStyle = 'rgba(255,244,224,0.28)';
    for (let i = 0; i < 3; i++) {
      const cx = vlx + ((t * (10 + i * 3) + i * 74) % (vlw + 50)) - 25;
      ctx.beginPath();
      ctx.ellipse(cx, vly + 10 + (i % 2) * 6, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const mx = vlx + vlw / 2;
    const baseY = vly + vlh - 17;
    ctx.fillStyle = '#f2e0b6';
    ctx.fillRect(mx - 66, baseY - 14, 132, 16);
    ctx.fillStyle = '#a83c2d';
    ctx.beginPath();
    ctx.moveTo(mx - 70, baseY - 14);
    ctx.lineTo(mx + 70, baseY - 14);
    ctx.lineTo(mx + 62, baseY - 22);
    ctx.lineTo(mx - 62, baseY - 22);
    ctx.closePath();
    ctx.fill();

    // Central clock tower
    ctx.fillStyle = '#f6e7c2';
    ctx.fillRect(mx - 12, baseY - 37, 24, 39);
    ctx.fillStyle = '#b23e2e';
    ctx.beginPath();
    ctx.moveTo(mx - 15, baseY - 37);
    ctx.lineTo(mx, baseY - 47);
    ctx.lineTo(mx + 15, baseY - 37);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.arc(mx, baseY - 27, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33281e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mx, baseY - 27);
    ctx.lineTo(mx + Math.cos(t * 0.6) * 3.5, baseY - 27 + Math.sin(t * 0.6) * 3.5);
    ctx.stroke();

    // Side arched colonnades
    [-46, -28, 28, 46].forEach((ox) => {
      ctx.fillStyle = '#5a3a26';
      ctx.beginPath();
      ctx.arc(mx + ox, baseY - 6, 4.2, Math.PI, Math.PI * 2);
      ctx.lineTo(mx + ox + 4.2, baseY + 2);
      ctx.lineTo(mx + ox - 4.2, baseY + 2);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = '#3e2618';
    ctx.beginPath();
    ctx.arc(mx, baseY - 4, 7.5, Math.PI, Math.PI * 2);
    ctx.lineTo(mx + 7.5, baseY + 2);
    ctx.lineTo(mx - 7.5, baseY + 2);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const px = vlx + 18 + i * 33;
      const sway = Math.sin(t * 2.5 + i) * 2;
      ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#f4c95d';
      ctx.beginPath();
      ctx.arc(px + sway, baseY - 3 + (i % 2) * 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (activeId === 'bitexco') {
    // Tòa tháp Bitexco Financial Tower (TP.HCM) — lotus-bud curve & iconic cantilevered helipad deck
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#141e3b');
    sky.addColorStop(0.56, '#403b6b');
    sky.addColorStop(0.84, '#d97a5b');
    sky.addColorStop(1, '#122645');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    // Subtle stars near zenith
    for (let i = 0; i < 10; i++) {
      const sx = vlx + ((i * 41) % vlw);
      const sy = vly + 4 + ((i * 13) % 16);
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255,244,210,${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, 1.4, 1.4);
    }

    const riverY = vly + vlh - 19;
    // Saigon downtown silhouette buildings
    [[14, 18, 16], [36, 14, 24], [54, 16, 18], [130, 14, 22], [148, 16, 28], [168, 18, 16]].forEach(([ox, tw, th], idx) => {
      ctx.fillStyle = '#182442';
      ctx.fillRect(vlx + ox, riverY - th, tw, th);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,215,120,0.6)' : 'rgba(110,220,255,0.52)';
      for (let wy = riverY - th + 3; wy < riverY - 2; wy += 4.5) {
        ctx.fillRect(vlx + ox + 3, wy, tw - 6, 1.4);
      }
    });

    // Iconic Bitexco lotus-bud sculpted glass silhouette
    const tx = vlx + 98;
    const grad = ctx.createLinearGradient(tx - 10, riverY - 46, tx + 10, riverY);
    grad.addColorStop(0, '#72c8f0');
    grad.addColorStop(0.5, '#3b6ea5');
    grad.addColorStop(1, '#1e3a63');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(tx - 11, riverY);
    ctx.quadraticCurveTo(tx - 13, riverY - 24, tx - 5, riverY - 43);
    ctx.lineTo(tx + 4, riverY - 47);
    ctx.quadraticCurveTo(tx + 12, riverY - 26, tx + 10, riverY);
    ctx.closePath();
    ctx.fill();

    // Diagonal illuminated glass ribs
    ctx.strokeStyle = 'rgba(220,248,255,0.48)';
    ctx.lineWidth = 0.8;
    for (let gy = riverY - 38; gy < riverY - 2; gy += 5.5) {
      ctx.beginPath();
      ctx.moveTo(tx - 9, gy);
      ctx.lineTo(tx + 8, gy - 2);
      ctx.stroke();
    }

    // Iconic cantilevered circular helipad deck (sân đáp trực thăng tầng 52!)
    ctx.fillStyle = '#dcebf7';
    ctx.beginPath();
    ctx.moveTo(tx + 6, riverY - 31);
    ctx.lineTo(tx + 24, riverY - 31);
    ctx.lineTo(tx + 22, riverY - 28.5);
    ctx.lineTo(tx + 6, riverY - 28.5);
    ctx.closePath();
    ctx.fill();
    // Helipad blinking beacon light
    const blink = 0.4 + 0.6 * Math.abs(Math.sin(t * 4.5));
    ctx.fillStyle = `rgba(255, 224, 110, ${blink.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(tx + 23, riverY - 31.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Saigon River shimmering reflection + gentle boat
    ctx.fillStyle = '#0e1f3d';
    ctx.fillRect(vlx, riverY, vlw, 19);
    for (let i = 0; i < 6; i++) {
      const rw = 14 - i * 1.4;
      const rx = tx - rw / 2 + Math.sin(t * 2.2 + i) * 7;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(114,200,240,0.48)' : 'rgba(255,212,130,0.38)';
      ctx.fillRect(rx, riverY + 2 + i * 2.4, rw, 1.3);
    }
    const bx = vlx + ((t * 14) % (vlw + 26)) - 13;
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(bx, riverY + 5, 10, 2.2);
  } else if (activeId === 'landmark81') {
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#0c1530');
    sky.addColorStop(0.68, '#1a2f5c');
    sky.addColorStop(1, '#10213d');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    for (let i = 0; i < 14; i++) {
      const sx = vlx + ((i * 37) % vlw);
      const sy = vly + 4 + ((i * 19) % 24);
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255,248,210,${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }

    const riverY = vly + vlh - 21;
    const towers = [
      [14, 16, 16], [36, 12, 24], [58, 14, 19],
      [120, 14, 21], [140, 12, 28], [158, 16, 18], [178, 14, 14],
    ];
    towers.forEach(([ox, tw, th], idx) => {
      ctx.fillStyle = '#14203b';
      ctx.fillRect(vlx + ox, riverY - th, tw, th);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,220,120,0.65)' : 'rgba(110,220,255,0.55)';
      for (let wy = riverY - th + 3; wy < riverY - 2; wy += 5) {
        ctx.fillRect(vlx + ox + 3, wy, tw - 6, 1.6);
      }
    });

    const tx = vlx + vlw / 2;
    const tiers = [
      [-10, 20, 24], [-7, 14, 30], [-4.5, 9, 36], [-2, 4, 41],
    ];
    tiers.forEach(([dx, w, h], i) => {
      ctx.fillStyle = i % 2 === 0 ? '#274472' : '#356099';
      ctx.fillRect(tx + dx, riverY - h, w, h);
      ctx.fillStyle = `rgba(120, 235, 255, ${(0.5 + 0.35 * Math.sin(t * 3 + i)).toFixed(2)})`;
      ctx.fillRect(tx + dx + 1, riverY - h + 2, w - 2, 1.5);
    });
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * 4.5));
    ctx.strokeStyle = '#9cefff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tx, riverY - 41);
    ctx.lineTo(tx, riverY - 47);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,100,130,${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(tx, riverY - 47, 2.2 + pulse * 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0e1f3d';
    ctx.fillRect(vlx, riverY, vlw, 22);
    for (let i = 0; i < 8; i++) {
      const rw = 10 + Math.sin(t * 3 + i) * 4;
      const rx = tx - rw / 2 + Math.sin(t * 2 + i * 0.9) * 14;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,225,230,0.45)' : 'rgba(255,220,120,0.4)';
      ctx.fillRect(rx, riverY + 2 + i * 2.2, rw, 1.4);
    }
    const bx = vlx + ((t * 16) % (vlw + 30)) - 15;
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(bx, riverY + 4, 11, 2.5);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(bx + 2, riverY + 2, 5, 2);
  } else if (activeId === 'vanmieu') {
    // Văn Miếu – Quốc Tử Giám (Hà Nội): Khuê Văn Các crimson pavilion & round sun window
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#7ab8df');
    sky.addColorStop(0.58, '#f7e6c4');
    sky.addColorStop(1, '#dce8d0');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    const mx = vlx + vlw / 2;
    const baseY = vly + vlh - 17;
    // Giếng Thiên Quang tranquil green square pond in front
    ctx.fillStyle = '#4e7d62';
    ctx.fillRect(vlx, baseY - 2, vlw, 20);
    ctx.fillStyle = '#38707e';
    ctx.fillRect(vlx + 28, baseY, vlw - 56, 14);
    // Gentle water shimmer
    ctx.fillStyle = 'rgba(255,244,200,0.32)';
    const wShift = Math.sin(t * 2) * 4;
    ctx.fillRect(mx - 18 + wShift, baseY + 5, 36, 1.6);

    // Lush flanking courtyard trees
    [28, 48, 152, 172].forEach((tx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#2f6e3f' : '#4a8a4b';
      ctx.beginPath();
      ctx.arc(vlx + tx, baseY - 12 - (idx % 2) * 4, 11, 0, Math.PI * 2);
      ctx.fill();
    });

    // Brick lower base & white corner piers of Khuê Văn Các
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(mx - 22, baseY - 17, 44, 16);
    ctx.fillStyle = '#753328';
    ctx.fillRect(mx - 9, baseY - 15, 18, 14);

    // Crimson wooden upper pavilion + iconic golden circular sun window (Khuê Văn!)
    ctx.fillStyle = '#b52f29';
    ctx.fillRect(mx - 20, baseY - 34, 40, 17);
    ctx.fillStyle = '#f8eed4';
    ctx.beginPath();
    ctx.arc(mx, baseY - 25.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b52f29';
    ctx.beginPath();
    ctx.arc(mx, baseY - 25.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    // Sunburst golden spokes
    ctx.strokeStyle = '#ffd86b';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a) * 3.8, baseY - 25.5 + Math.sin(a) * 3.8);
      ctx.lineTo(mx + Math.cos(a) * 6.2, baseY - 25.5 + Math.sin(a) * 6.2);
      ctx.stroke();
    }

    // Two-tiered curved traditional Vietnamese tiled roofs
    ctx.fillStyle = '#8c2d23';
    ctx.beginPath();
    ctx.moveTo(mx - 28, baseY - 17);
    ctx.quadraticCurveTo(mx, baseY - 23, mx + 28, baseY - 17);
    ctx.lineTo(mx + 22, baseY - 14.5);
    ctx.lineTo(mx - 22, baseY - 14.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(mx - 29, baseY - 34);
    ctx.quadraticCurveTo(mx, baseY - 46, mx + 29, baseY - 34);
    ctx.lineTo(mx + 23, baseY - 31.5);
    ctx.lineTo(mx - 23, baseY - 31.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2cc6b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mx - 29, baseY - 34);
    ctx.quadraticCurveTo(mx, baseY - 46, mx + 29, baseY - 34);
    ctx.stroke();
  } else if (activeId === 'langbac') {
    // Lăng Chủ tịch Hồ Chí Minh (Ba Đình, Hà Nội) — granite colonnade & waving Vietnam flag
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#5a9be0');
    sky.addColorStop(0.62, '#cce6f8');
    sky.addColorStop(1, '#f4efe0');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    // Drifting peaceful white clouds
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    for (let i = 0; i < 3; i++) {
      const cx = vlx + ((t * 9 + i * 72) % (vlw + 48)) - 24;
      ctx.beginPath();
      ctx.ellipse(cx, vly + 9 + (i % 2) * 5, 18, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const mx = vlx + vlw / 2;
    const baseY = vly + vlh - 19;

    // Ba Đình manicured emerald lawn grid
    ctx.fillStyle = '#4e914f';
    ctx.fillRect(vlx, baseY, vlw, 20);
    ctx.fillStyle = '#e8dec8';
    for (let gx = 16; gx < vlw; gx += 26) {
      ctx.fillRect(vlx + gx, baseY + 2, 1.5, 16);
    }

    // Flank palm/garden trees
    [22, 178].forEach((tx) => {
      ctx.fillStyle = '#2d6338';
      ctx.beginPath();
      ctx.arc(vlx + tx, baseY - 8, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Stepped granite pedestal & monumental mausoleum body
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(mx - 54, baseY - 5, 108, 6);
    ctx.fillStyle = '#b4bcc4';
    ctx.fillRect(mx - 48, baseY - 26, 96, 21);

    // Square grey granite colonnade pillars
    ctx.fillStyle = '#757d87';
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(mx - 43 + i * 9, baseY - 24, 4.2, 18);
    }

    // Dark recessed granite sanctuary band & stepped roof fascia
    ctx.fillStyle = '#4c525a';
    ctx.fillRect(mx - 51, baseY - 32, 102, 6);
    ctx.fillStyle = '#9aa3ac';
    ctx.fillRect(mx - 42, baseY - 37, 84, 5);
    // Subtle gold inscription bar
    ctx.fillStyle = '#e6c15c';
    ctx.fillRect(mx - 24, baseY - 30, 48, 1.6);

    // Tall ceremonial flagstaff waving the red-gold Vietnam flag in Ba Đình Square
    const fx = mx - 66;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx, baseY);
    ctx.lineTo(fx, baseY - 41);
    ctx.stroke();
    const wave = Math.sin(t * 4.5) * 2.2;
    ctx.fillStyle = '#da251d';
    ctx.beginPath();
    ctx.moveTo(fx + 1, baseY - 41);
    ctx.lineTo(fx + 22, baseY - 40 + wave);
    ctx.lineTo(fx + 22, baseY - 28 + wave);
    ctx.lineTo(fx + 1, baseY - 29);
    ctx.closePath();
    ctx.fill();
    drawStar(ctx, fx + 11.5, baseY - 34.5 + wave * 0.5, 4, 1.6, '#ffcd00');
  } else if (activeId === 'hoian') {
    // Phố cổ Hội An (Quảng Nam): ochre heritage shophouses, glowing lanterns & Hoài River reflections
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#192242');
    sky.addColorStop(0.55, '#4b3860');
    sky.addColorStop(0.58, '#172947');
    sky.addColorStop(1, '#0c182c');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    const riverY = vly + 37;
    // Ochre heritage shophouses with dark tiled roofs
    const houses = [
      [10, 32, 22, '#e8b954'], [44, 28, 19, '#e0a943'], [74, 34, 24, '#f0c766'],
      [110, 30, 20, '#d99e3e'], [142, 34, 23, '#e8b954'], [178, 20, 18, '#e0a943'],
    ];
    houses.forEach(([ox, hw, hh, col], i) => {
      ctx.fillStyle = col;
      ctx.fillRect(vlx + ox, riverY - hh, hw, hh);
      ctx.fillStyle = '#6e3726';
      ctx.fillRect(vlx + ox - 2, riverY - hh - 4, hw + 4, 5);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(vlx + ox + 6, riverY - 12, 8, 12);
      ctx.fillStyle = '#ffd97a';
      ctx.fillRect(vlx + ox + hw - 10, riverY - 12, 6, 6);
      // Glowing colorful hanging lanterns
      const lx1 = vlx + ox + 10;
      const sway = Math.sin(t * 2.4 + i) * 1.6;
      const lc = ['#e63946', '#ffd166', '#ef476f', '#06d6a0'][i % 4];
      ctx.fillStyle = lc;
      ctx.beginPath();
      ctx.arc(lx1 + sway, riverY - hh + 4, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Shimmering river reflection
      ctx.fillStyle = lc;
      ctx.globalAlpha = 0.42 + 0.18 * Math.sin(t * 3 + i);
      ctx.fillRect(lx1 - 3, riverY + 3, 6, 9);
      ctx.globalAlpha = 1;
    });

    // Floating flower lanterns (đèn hoa đăng) & sampan boat on Hoài River
    const bx = vlx + ((t * 12) % (vlw + 30)) - 15;
    ctx.fillStyle = '#4e311d';
    ctx.beginPath();
    ctx.moveTo(bx - 11, riverY + 7);
    ctx.lineTo(bx + 11, riverY + 7);
    ctx.lineTo(bx + 7, riverY + 11);
    ctx.lineTo(bx - 7, riverY + 11);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const fx = vlx + ((t * 6 + i * 34) % vlw);
      const fy = riverY + 5 + (i % 3) * 3;
      ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#ff8fab';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (activeId === 'halong') {
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#f4a261');
    sky.addColorStop(0.52, '#f9d8a7');
    sky.addColorStop(0.55, '#1d7874');
    sky.addColorStop(1, '#0d4745');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    const sunX = vlx + vlw * 0.72;
    const sunY = vly + 20 + Math.sin(t * 0.8) * 2;
    ctx.fillStyle = 'rgba(255, 238, 165, 0.9)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(255, 230, 140, 0.45)';
      ctx.fillRect(sunX - 10 + i * 2, vly + 37 + i * 4, 20 - i * 4, 1.6);
    }

    const seaY = vly + 35;
    ctx.fillStyle = '#2d5a52';
    [[14, 18, 22], [44, 26, 18], [94, 22, 26], [148, 30, 16], [176, 18, 24]].forEach(([ox, iw, ih]) => {
      ctx.beginPath();
      ctx.moveTo(vlx + ox, seaY);
      ctx.quadraticCurveTo(vlx + ox + iw * 0.3, seaY - ih, vlx + ox + iw * 0.65, seaY - ih * 0.9);
      ctx.quadraticCurveTo(vlx + ox + iw, seaY - ih * 0.4, vlx + ox + iw, seaY);
      ctx.closePath();
      ctx.fill();
    });

    const bx = vlx + ((t * 14) % (vlw + 32)) - 16;
    const bob = Math.sin(t * 3) * 1.4;
    ctx.fillStyle = '#4e311d';
    ctx.beginPath();
    ctx.moveTo(bx - 10, seaY + 5 + bob);
    ctx.lineTo(bx + 10, seaY + 5 + bob);
    ctx.lineTo(bx + 7, seaY + 9 + bob);
    ctx.lineTo(bx - 7, seaY + 9 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d6453a';
    ctx.beginPath();
    ctx.moveTo(bx - 2, seaY + 5 + bob);
    ctx.quadraticCurveTo(bx + 8, seaY - 3 + bob, bx - 1, seaY - 9 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,40,48,0.6)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 2; i++) {
      const fx = vlx + ((t * 18 + i * 75) % vlw);
      const fy = vly + 11 + i * 6 + Math.sin(t * 5 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(fx - 3, fy);
      ctx.lineTo(fx, fy - 2);
      ctx.lineTo(fx + 3, fy);
      ctx.stroke();
    }
  } else if (activeId === 'goldbridge') {
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#5a9ed4');
    sky.addColorStop(0.65, '#c8e4f5');
    sky.addColorStop(1, '#eef5f9');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    ctx.fillStyle = '#5c8c78';
    ctx.beginPath();
    ctx.moveTo(vlx, vly + vlh);
    ctx.quadraticCurveTo(vlx + 46, vly + 18, vlx + 102, vly + 38);
    ctx.quadraticCurveTo(vlx + 158, vly + 15, vlx + vlw, vly + vlh);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const cx = vlx + ((t * 10 + i * 56) % (vlw + 60)) - 30;
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(cx, vly + vlh - 14 - (i % 2) * 8, 28, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#f4c542';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(vlx, vly + 34);
    ctx.quadraticCurveTo(vlx + vlw * 0.5, vly + 14, vlx + vlw, vly + 30);
    ctx.stroke();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(vlx, vly + 32);
    ctx.quadraticCurveTo(vlx + vlw * 0.5, vly + 12, vlx + vlw, vly + 28);
    ctx.stroke();

    [vlx + vlw * 0.34, vlx + vlw * 0.66].forEach((hx, idx) => {
      ctx.fillStyle = '#a8a29a';
      ctx.beginPath();
      ctx.moveTo(hx - 12, vly + vlh);
      ctx.quadraticCurveTo(hx - 10, vly + 26, hx + (idx === 0 ? 4 : -4), vly + 23);
      ctx.quadraticCurveTo(hx + 10, vly + 28, hx + 12, vly + vlh);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#759173';
      ctx.fillRect(hx - 5, vly + 36, 9, 5);
    });
  } else if (activeId === 'baden') {
    // Núi Bà Đen · Tây Ninh: lush peak piercing mist, gliding cable car & golden summit Buddha
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#5a9be0');
    sky.addColorStop(0.65, '#c4e3f7');
    sky.addColorStop(1, '#f7f2e4');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);
    // Warm sunlight glow behind peak
    ctx.fillStyle = 'rgba(255,244,190,0.45)';
    ctx.beginPath();
    ctx.arc(vlx + vlw * 0.68, vly + 16, 22, 0, Math.PI * 2);
    ctx.fill();
    // Distant green foothills
    ctx.fillStyle = '#4e8a62';
    ctx.beginPath();
    ctx.moveTo(vlx, vly + vlh);
    ctx.quadraticCurveTo(vlx + 42, vly + 34, vlx + 96, vly + vlh);
    ctx.fill();
    // Majestic Núi Bà Đen mountain peak
    ctx.fillStyle = '#2d6e49';
    ctx.beginPath();
    ctx.moveTo(vlx + 28, vly + vlh);
    ctx.quadraticCurveTo(vlx + 84, vly + 8, vlx + 112, vly + 18);
    ctx.quadraticCurveTo(vlx + 146, vly + 24, vlx + 190, vly + vlh);
    ctx.closePath();
    ctx.fill();
    // Golden summit Buddha statue silhouette
    ctx.fillStyle = '#ffd666';
    ctx.beginPath();
    ctx.arc(vlx + 110, vly + 12, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(vlx + 106, vly + 15, 8, 6);
    // Misty cloud ring wrapping summit
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    const cd = (t * 8) % 30;
    ctx.beginPath();
    ctx.ellipse(vlx + 90 + cd * 0.3, vly + 28, 28, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(vlx + 132 - cd * 0.25, vly + 32, 22, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gliding cable car cabin
    ctx.strokeStyle = 'rgba(40,54,68,0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(vlx + 24, vly + 52);
    ctx.lineTo(vlx + 104, vly + 22);
    ctx.stroke();
    const cp = (t * 0.16) % 1;
    const cx = vlx + 24 + cp * 80;
    const cy = vly + 52 - cp * 30;
    ctx.fillStyle = '#e04f3e';
    ctx.fillRect(cx - 3, cy + 1, 6, 4.5);
  } else if (activeId === 'phuquoc') {
    // Đảo Phú Quốc · Kiên Giang: turquoise beach, golden sunset, coconut palms & gentle boat
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + 34);
    sky.addColorStop(0, '#306aa8');
    sky.addColorStop(0.55, '#eb926c');
    sky.addColorStop(1, '#ffdc9e');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, 34);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(vlx + vlw * 0.62, vly + 26, 9, 0, Math.PI * 2);
    ctx.fill();
    // Crystal turquoise sea
    const sea = ctx.createLinearGradient(vlx, vly + 34, vlx, vly + vlh);
    sea.addColorStop(0, '#2ea4b8');
    sea.addColorStop(1, '#105770');
    ctx.fillStyle = sea;
    ctx.fillRect(vlx, vly + 34, vlw, vlh - 34);
    // Shimmering sunset reflection on water
    ctx.fillStyle = 'rgba(255,235,168,0.72)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(vlx + vlw * 0.56 - i * 2 + Math.sin(t * 2 + i) * 2, vly + 37 + i * 5, 22 + i * 4, 1.8);
    }
    // Warm golden sandy spit on left with swaying coconut palms
    ctx.fillStyle = '#f2d39c';
    ctx.beginPath();
    ctx.moveTo(vlx, vly + vlh);
    ctx.quadraticCurveTo(vlx + 36, vly + 42, vlx + 68, vly + vlh);
    ctx.fill();
    [18, 38].forEach((ox, i) => {
      const sway = Math.sin(t * 1.8 + i) * 2;
      ctx.strokeStyle = '#5c3c22';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(vlx + ox, vly + 52);
      ctx.quadraticCurveTo(vlx + ox + 4 + sway, vly + 32, vlx + ox + 8 + sway, vly + 20);
      ctx.stroke();
      ctx.strokeStyle = '#2d7a47';
      ctx.lineWidth = 2;
      [-8, -3, 4, 9].forEach((dx) => {
        ctx.beginPath();
        ctx.moveTo(vlx + ox + 8 + sway, vly + 20);
        ctx.quadraticCurveTo(vlx + ox + 8 + sway + dx, vly + 16, vlx + ox + 8 + sway + dx * 1.4, vly + 24);
        ctx.stroke();
      });
    });
    // Tiny bobbing fishing boat
    const bx = vlx + 146 + Math.sin(t * 0.5) * 14;
    const by = vly + 46 + Math.sin(t * 2.5) * 1.2;
    ctx.fillStyle = '#4a3525';
    ctx.beginPath();
    ctx.moveTo(bx - 10, by);
    ctx.lineTo(bx + 10, by);
    ctx.lineTo(bx + 7, by + 4);
    ctx.lineTo(bx - 7, by + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5efe6';
    ctx.beginPath();
    ctx.moveTo(bx, by - 11);
    ctx.lineTo(bx + 6, by);
    ctx.lineTo(bx, by);
    ctx.closePath();
    ctx.fill();
  } else if (activeId === 'baidinh') {
    // Chùa Bái Đính · Ninh Bình: grand tiered golden pagoda rising above green karst hills
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#ffd9a8');
    sky.addColorStop(0.55, '#fcefd9');
    sky.addColorStop(1, '#588261');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);
    // Karst hill silhouettes
    ctx.fillStyle = '#457557';
    ctx.beginPath();
    ctx.moveTo(vlx, vly + vlh);
    ctx.quadraticCurveTo(vlx + 34, vly + 24, vlx + 74, vly + vlh);
    ctx.quadraticCurveTo(vlx + 144, vly + 16, vlx + vlw, vly + vlh);
    ctx.fill();
    // Grand multi-tiered Bảo Tháp pagoda tower in center
    const px = vlx + vlw / 2;
    for (let tier = 0; tier < 5; tier++) {
      const tw = 34 - tier * 5;
      const ty = vly + 46 - tier * 8;
      ctx.fillStyle = '#8c422c';
      ctx.fillRect(px - tw / 2, ty, tw, 6.5);
      ctx.fillStyle = '#d9a43b';
      ctx.beginPath();
      ctx.moveTo(px - tw / 2 - 4, ty + 1);
      ctx.lineTo(px, ty - 4);
      ctx.lineTo(px + tw / 2 + 4, ty + 1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffd966';
    ctx.fillRect(px - 1, vly + 4, 2, 7);
    // Courtyard lanterns gently glowing
    [px - 44, px - 28, px + 28, px + 44].forEach((lx, i) => {
      const glow = 0.55 + Math.sin(t * 2.5 + i) * 0.25;
      ctx.fillStyle = `rgba(255, 224, 128, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lx, vly + 50, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (activeId === 'tamcoc') {
    // Tam Cốc – Bích Động · Ninh Bình: golden rice paddies & winding emerald river between peaks
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#72b6e3');
    sky.addColorStop(0.55, '#dff2fa');
    sky.addColorStop(1, '#589c6a');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);
    // Dramatic rounded karst peaks
    ctx.fillStyle = '#2d6b52';
    [22, 66, 138, 178].forEach((kx, i) => {
      ctx.beginPath();
      ctx.ellipse(vlx + kx, vly + 32, 26 + (i % 2) * 6, 22, 0, Math.PI, 0);
      ctx.fill();
    });
    // Golden ripening rice paddies on both riverbanks
    ctx.fillStyle = '#e5b94c';
    ctx.fillRect(vlx, vly + 34, vlw, vlh - 34);
    ctx.fillStyle = '#cf9e34';
    ctx.fillRect(vlx, vly + 46, vlw, 2);
    // Winding emerald Ngô Đồng river
    ctx.fillStyle = '#3899a1';
    ctx.beginPath();
    ctx.moveTo(vlx + 88, vly + 32);
    ctx.quadraticCurveTo(vlx + 62, vly + 48, vlx + 92, vly + vlh);
    ctx.lineTo(vlx + 128, vly + vlh);
    ctx.quadraticCurveTo(vlx + 96, vly + 48, vlx + 114, vly + 32);
    ctx.closePath();
    ctx.fill();
    // Drifting sampan rowboat
    const by = vly + 42 + Math.sin(t * 0.9) * 6;
    const bx = vlx + 98 + Math.sin(t * 0.9) * 2;
    ctx.fillStyle = '#5c3c22';
    ctx.beginPath();
    ctx.ellipse(bx, by, 7, 2.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#faf3e0';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 3, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (activeId === 'phongnha') {
    // Động Phong Nha – Kẻ Bàng: glowing turquoise cave river under illuminated stalactites
    const bg = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    bg.addColorStop(0, '#1e2c3a');
    bg.addColorStop(0.55, '#29404a');
    bg.addColorStop(1, '#0e5263');
    ctx.fillStyle = bg;
    ctx.fillRect(vlx, vly, vlw, vlh);
    // Bright cave mouth daylight glow inside back cavern
    ctx.fillStyle = 'rgba(130, 232, 235, 0.55)';
    ctx.beginPath();
    ctx.ellipse(vlx + vlw / 2, vly + 36, 46, 22, 0, Math.PI, 0);
    ctx.fill();
    // Glowing underground turquoise river
    const rv = ctx.createLinearGradient(vlx, vly + 36, vlx, vly + vlh);
    rv.addColorStop(0, '#5be0e0');
    rv.addColorStop(1, '#0e5f75');
    ctx.fillStyle = rv;
    ctx.fillRect(vlx, vly + 36, vlw, vlh - 36);
    // Dramatic dark cavern rock arch & hanging stalactites
    ctx.fillStyle = '#18212b';
    ctx.beginPath();
    ctx.moveTo(vlx, vly);
    ctx.lineTo(vlx + vlw, vly);
    ctx.lineTo(vlx + vlw, vly + 42);
    ctx.quadraticCurveTo(vlx + 150, vly + 10, vlx + 100, vly + 12);
    ctx.quadraticCurveTo(vlx + 50, vly + 10, vlx, vly + 42);
    ctx.closePath();
    ctx.fill();
    // Warm amber uplighted stalactites
    ctx.fillStyle = '#d9ad6c';
    [38, 66, 98, 126, 158].forEach((sx, i) => {
      const sh = 12 + (i % 3) * 5;
      ctx.beginPath();
      ctx.moveTo(vlx + sx - 4, vly + 8);
      ctx.lineTo(vlx + sx, vly + 8 + sh);
      ctx.lineTo(vlx + sx + 4, vly + 8);
      ctx.closePath();
      ctx.fill();
    });
    // Tiny glowing lantern boat gliding on cave river
    const bx = vlx + 98 + Math.sin(t * 0.7) * 18;
    ctx.fillStyle = '#3b2416';
    ctx.beginPath();
    ctx.ellipse(bx, vly + 48, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdf75';
    ctx.beginPath();
    ctx.arc(bx + 6, vly + 44, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (activeId === 'dalat') {
    // Đà Lạt · Hồ Xuân Hương: misty pine hills, pastel sunrise & tranquil lake reflection
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + 36);
    sky.addColorStop(0, '#a389c9');
    sky.addColorStop(0.55, '#f2b8c6');
    sky.addColorStop(1, '#fff0d9');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, 36);
    const lake = ctx.createLinearGradient(vlx, vly + 36, vlx, vly + vlh);
    lake.addColorStop(0, '#f2c4cf');
    lake.addColorStop(1, '#585c8a');
    ctx.fillStyle = lake;
    ctx.fillRect(vlx, vly + 36, vlw, vlh - 36);
    // Distant misty pine ridges
    ctx.fillStyle = '#344f5c';
    ctx.beginPath();
    ctx.moveTo(vlx, vly + 36);
    ctx.quadraticCurveTo(vlx + 56, vly + 16, vlx + 114, vly + 32);
    ctx.quadraticCurveTo(vlx + 160, vly + 18, vlx + vlw, vly + 36);
    ctx.closePath();
    ctx.fill();
    // Crisp lakeside pine silhouettes
    ctx.fillStyle = '#203b35';
    [16, 30, 168, 182].forEach((px, i) => {
      ctx.beginPath();
      ctx.moveTo(vlx + px, vly + 14 + (i % 2) * 5);
      ctx.lineTo(vlx + px - 6, vly + 36);
      ctx.lineTo(vlx + px + 6, vly + 36);
      ctx.closePath();
      ctx.fill();
    });
    // Soft sun glow & ripples
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(vlx + 102, vly + 28, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(vlx + 88 + Math.sin(t * 2) * 3, vly + 44);
    ctx.lineTo(vlx + 118, vly + 44);
    ctx.stroke();
  } else {
    const sky = ctx.createLinearGradient(vlx, vly, vlx, vly + vlh);
    sky.addColorStop(0, '#ffd4c4');
    sky.addColorStop(0.55, '#fef1dc');
    sky.addColorStop(0.58, '#4a7c8c');
    sky.addColorStop(1, '#264b59');
    ctx.fillStyle = sky;
    ctx.fillRect(vlx, vly, vlw, vlh);

    const mx = vlx + vlw / 2;
    const waterY = vly + 36;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    const rr = ((t * 10) % 24) + 6;
    ctx.beginPath();
    ctx.ellipse(mx, waterY + 5, rr, 3, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#b5ada0';
    ctx.fillRect(mx - 6, waterY - 12, 12, 18);
    ctx.fillStyle = '#7c4328';
    ctx.fillRect(mx - 20, waterY - 22, 40, 12);
    ctx.fillStyle = '#3b2012';
    ctx.fillRect(mx - 6, waterY - 20, 12, 10);

    ctx.fillStyle = '#b53a2a';
    ctx.beginPath();
    ctx.moveTo(mx - 30, waterY - 24);
    ctx.quadraticCurveTo(mx, waterY - 38, mx + 30, waterY - 24);
    ctx.lineTo(mx + 22, waterY - 20);
    ctx.lineTo(mx - 22, waterY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4cf6a';
    ctx.beginPath();
    ctx.arc(mx, waterY - 33, 2.2, 0, Math.PI * 2);
    ctx.fill();

    [-58, -32, 32, 62].forEach((ox, i) => {
      const bob = Math.sin(t * 2 + i) * 1.2;
      ctx.fillStyle = '#3c8056';
      ctx.beginPath();
      ctx.ellipse(mx + ox, waterY + 9 + (i % 2) * 5 + bob, 9, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8fab';
      ctx.beginPath();
      ctx.arc(mx + ox, waterY + 7 + (i % 2) * 5 + bob, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();

  // Crisp unscaled top landmark caption pill inside the giant LED screen
  const meta = LED_SCENES.find((sc) => sc.id === activeId);
  if (meta && meta.caption) {
    ctx.font = 'bold 11.5px "Be Vietnam Pro", sans-serif';
    const cw = ctx.measureText(meta.caption).width + 16;
    ctx.fillStyle = 'rgba(10, 16, 26, 0.72)';
    drawRoundedRect(ctx, lx + 8, ly + 7, cw, 20, 99);
    ctx.fill();
    ctx.fillStyle = '#ffe58f';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.caption, lx + 16, ly + 17);
  }
}

function drawAoDaiHost(ctx, x, y, playing) {
  // Smiling Vietnamese girl wearing traditional crimson-pink lotus Áo Dài
  const t = worldTime;
  const sway = Math.sin(t * (playing ? 3.2 : 1.8)) * (playing ? 2.6 : 1.2);
  const skirtWave = Math.sin(t * 3.0) * 3.2;
  const blink = (t % 3.8) > 3.66;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.36, 1.36);

  // Soft stage contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Silky long dark hair behind shoulders
  ctx.fillStyle = '#1f1814';
  ctx.beginPath();
  ctx.moveTo(-7.5, -34);
  ctx.quadraticCurveTo(-11, -18, -9 + skirtWave * 0.4, -10);
  ctx.lineTo(9 + skirtWave * 0.4, -10);
  ctx.quadraticCurveTo(11, -18, 7.5, -34);
  ctx.closePath();
  ctx.fill();

  // White silk pants (quần lụa trắng)
  ctx.fillStyle = '#faf7f0';
  ctx.beginPath();
  ctx.moveTo(-5.5, -14);
  ctx.lineTo(-7 + skirtWave * 0.2, 0);
  ctx.lineTo(-1, 0);
  ctx.lineTo(0, -10);
  ctx.lineTo(1, 0);
  ctx.lineTo(7 + skirtWave * 0.2, 0);
  ctx.lineTo(5.5, -14);
  ctx.closePath();
  ctx.fill();

  // Flowing back & front Áo Dài panels (tà áo dài thướt tha)
  ctx.fillStyle = '#c82d46';
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.lineTo(6, -24);
  ctx.quadraticCurveTo(9 + skirtWave, -10, 9.5 + skirtWave * 1.1, -1.5);
  ctx.lineTo(-8.5 + skirtWave * 0.6, -1.5);
  ctx.quadraticCurveTo(-8 + skirtWave * 0.4, -10, -6, -24);
  ctx.closePath();
  ctx.fill();

  // Front vibrant pink-red lotus panel with golden Tết trim
  ctx.fillStyle = '#e63e5c';
  ctx.beginPath();
  ctx.moveTo(-5.5, -24);
  ctx.lineTo(5.5, -24);
  ctx.lineTo(6.5 + skirtWave * 0.85, -2);
  ctx.lineTo(-6.5 + skirtWave * 0.5, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd86b';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // High traditional collar & golden Mai flower brooch
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(-3.2, -26.5, 6.4, 2.8);
  ctx.beginPath();
  ctx.arc(2.4, -20.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Left arm gently resting / swaying
  ctx.strokeStyle = '#e63e5c';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5.5, -22.5);
  ctx.lineTo(-8.5, -13 + sway * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#f8d5b8';
  ctx.beginPath();
  ctx.arc(-8.5, -12.5 + sway * 0.4, 2, 0, Math.PI * 2);
  ctx.fill();

  // Right arm warmly waving to guests!
  const waveAng = Math.sin(t * (playing ? 5.2 : 3.2)) * 4.5;
  ctx.strokeStyle = '#e63e5c';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(5.5, -22.5);
  ctx.lineTo(10.5, -28 + waveAng * 0.35);
  ctx.lineTo(12 + waveAng * 0.55, -34 + Math.abs(waveAng) * 0.2);
  ctx.stroke();
  ctx.fillStyle = '#f8d5b8';
  ctx.beginPath();
  ctx.arc(12 + waveAng * 0.55, -34.5 + Math.abs(waveAng) * 0.2, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Head
  const hx = sway * 0.3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = '#f8d5b8';
  ctx.beginPath();
  ctx.arc(hx, -33, 7.6, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.05, 0.95);

  // Hair cap & parted bangs
  ctx.fillStyle = '#1f1814';
  ctx.beginPath();
  ctx.arc(hx, -35.2, 8.1, Math.PI * 0.96, Math.PI * 2.04);
  ctx.fill();
  // Cute pink lotus hairclip
  ctx.fillStyle = '#ff9bb8';
  ctx.beginPath();
  ctx.arc(hx - 5.2, -39, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.arc(hx - 5.2, -39, 1, 0, Math.PI * 2);
  ctx.fill();

  // Rosy smiling cheeks
  ctx.fillStyle = 'rgba(244, 114, 146, 0.52)';
  ctx.beginPath();
  ctx.ellipse(hx - 4.2, -31.2, 1.8, 1.1, 0, 0, Math.PI * 2);
  ctx.ellipse(hx + 4.2, -31.2, 1.8, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy eyes (natural blink)
  ctx.strokeStyle = '#1e1612';
  ctx.fillStyle = '#1e1612';
  ctx.lineWidth = 1.2;
  if (blink) {
    ctx.beginPath();
    ctx.moveTo(hx - 4.2, -33.2);
    ctx.lineTo(hx - 1.6, -33.2);
    ctx.moveTo(hx + 1.6, -33.2);
    ctx.lineTo(hx + 4.2, -33.2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(hx - 2.9, -33.4, 1.15, 0, Math.PI * 2);
    ctx.arc(hx + 2.9, -33.4, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bright warm Vietnamese smile!
  ctx.strokeStyle = '#b52b3f';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(hx, -31.2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Floating musical notes beside her when music is playing
  if (playing) {
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 2; i++) {
      const p = (t * 0.9 + i * 0.5) % 1;
      const ny = -38 - p * 22;
      const nx = 14 + Math.sin(t * 4 + i * 2) * 5 + i * 4;
      ctx.fillStyle = `rgba(255, 224, 110, ${(1 - p).toFixed(2)})`;
      ctx.fillText(i === 0 ? '♪' : '♫', nx, ny);
    }
  }

  ctx.restore();
}

function drawTetBlossomTree(ctx, t, L) {
  // Traditional Vietnamese Tết blossom tree in glazed terracotta pot
  // kind: 'mai' (Southern yellow apricot blossom) | 'dao' (Northern pink peach blossom)
  const isMai = t.kind === 'mai';
  const sway = Math.sin(worldTime * 1.6 + t.phase) * (weather === 'rain' ? 3.8 : 2.1);

  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.scale(t.scale || 1, t.scale || 1);

  // Soft ground shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.9})`;
  ctx.beginPath();
  ctx.ellipse(4, 10, 22, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ornate terracotta/red glazed ceramic pot with golden rim
  ctx.fillStyle = '#9c2c24';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(11, 10);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 1.6, 1.1);
  ctx.fillStyle = '#e0b34c';
  drawRoundedRect(ctx, -16, -11, 32, 5, 2.5);
  ctx.fill();
  inkStroke(ctx, 1.3, 1.0);
  // Lucky diamond Tết charm on pot center
  ctx.fillStyle = '#e0b34c';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(4.5, 1);
  ctx.lineTo(0, 6);
  ctx.lineTo(-4.5, 1);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 0.9, 0.9);

  // Gnarled bonsai trunk & organic upward branches
  ctx.strokeStyle = '#5a3a26';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.quadraticCurveTo(-5, -24, 2 + sway * 0.3, -40);
  ctx.stroke();

  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-2, -24);
  ctx.quadraticCurveTo(-18, -32, -22 + sway * 0.6, -42);
  ctx.moveTo(1, -28);
  ctx.quadraticCurveTo(18, -36, 22 + sway * 0.7, -46);
  ctx.moveTo(2, -38);
  ctx.quadraticCurveTo(-8, -50, -10 + sway, -58);
  ctx.stroke();

  // Blossom clusters (5-petal Mai vàng / Đào hồng vibe)
  const colOuter = isMai ? '#ffcf33' : '#ff92b2';
  const colLight = isMai ? '#fff08a' : '#ffd1df';
  const colCenter = isMai ? '#d97706' : '#c92a5e';

  const blossoms = [
    [-22, -42], [-15, -48], [-12, -36],
    [-8, -56], [-1, -60], [6, -53],
    [16, -48], [22, -44], [14, -36],
    [0, -43], [-10, -44], [8, -42],
    [-18, -34], [20, -34], [2, -50],
  ];
  blossoms.forEach(([bx, by], idx) => {
    const px = bx + sway * (idx > 6 ? 0.8 : 0.55);
    const r = 5.4 + (idx % 3) * 1.1;
    ctx.fillStyle = idx % 2 === 0 ? colOuter : colLight;
    ctx.beginPath();
    ctx.arc(px, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colCenter;
    ctx.beginPath();
    ctx.arc(px, by, 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hanging red lucky envelopes (bao lì xì) & glowing tiny Tết lanterns
  const charms = [
    { x: -16 + sway * 0.6, y: -33, lantern: true },
    { x: 16 + sway * 0.7, y: -35, lantern: false },
    { x: 3 + sway * 0.6, y: -38, lantern: true },
  ];
  charms.forEach((c) => {
    ctx.strokeStyle = '#ffd86b';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 6);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();

    if (c.lantern) {
      if (activeTod !== 'morning') {
        drawGlowSprite(ctx, c.x, c.y + 3, 14, 'rgba(255, 190, 90, 0.52)', 'rgba(255, 120, 60, 0)');
      }
      ctx.fillStyle = '#e62e2d';
      drawRoundedRect(ctx, c.x - 3.2, c.y, 6.4, 7.2, 2.6);
      ctx.fill();
      ctx.fillStyle = '#ffd86b';
      ctx.fillRect(c.x - 1.6, c.y + 6.5, 3.2, 1.5);
    } else {
      // Tiny red bao lì xì envelope
      ctx.fillStyle = '#d91f26';
      ctx.fillRect(c.x - 2.6, c.y, 5.2, 7.8);
      ctx.fillStyle = '#ffd86b';
      ctx.fillRect(c.x - 2.6, c.y + 1.8, 5.2, 1.3);
    }
  });

  ctx.restore();
}

function drawEventStage(ctx, L, highlighted) {
  const s = EVENT_STAGE;
  const sx = s.x - s.w / 2;
  const sy = s.y - s.h / 2;
  const playing = isStageMusicPlaying();

  // Soft outer stage shadow (grounded cleanly under upgraded apron)
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 1.2})`;
  drawRoundedRect(ctx, sx + 4, sy + 56, s.w + 4, s.h - 40, 18);
  ctx.fill();

  // Soft glowing ambient light bounce onto rounded plaza during sunset/night or playback
  if (activeTod !== 'morning' || playing) {
    drawGlowSprite(
      ctx,
      s.x,
      sy + 12,
      300,
      playing ? 'rgba(255, 200, 95, 0.36)' : 'rgba(110, 190, 255, 0.24)',
      'rgba(0,0,0,0)'
    );
  }

  // Stepped cream-marble front apron framing the wooden festival deck
  ctx.fillStyle = activeTod === 'night' ? '#8c8374' : '#e6dccb';
  drawRoundedRect(ctx, sx - 6, sy + 56, s.w + 12, s.h - 48, 16);
  ctx.fill();
  inkStroke(ctx, 2, 1.1);

  // Spacious wooden festival deck platform with soft rounded ink frame
  ctx.fillStyle = '#633f28';
  drawRoundedRect(ctx, sx, sy + 60, s.w, s.h - 60, 13);
  ctx.fill();
  inkStroke(ctx, 2.2, 1.15);
  ctx.fillStyle = '#85583a';
  ctx.fillRect(sx + 8, sy + 64, s.w - 16, 16);
  // Front red carpet runner & double golden trim
  ctx.fillStyle = '#a33329';
  ctx.fillRect(s.x - 56, sy + 62, 112, s.h - 62);
  ctx.fillStyle = '#e6be5c';
  ctx.fillRect(s.x - 59, sy + 62, 2.8, s.h - 62);
  ctx.fillRect(s.x + 56, sy + 62, 2.8, s.h - 62);

  // Glowing golden warm footlights along the front deck edge
  for (let i = 0; i < 12; i++) {
    const fx = sx + 24 + i * ((s.w - 48) / 11);
    const fy = sy + s.h - 5;
    const pulse = playing ? 0.65 + 0.35 * Math.sin(worldTime * 7 + i * 0.8) : activeTod !== 'morning' ? 0.8 : 0.45;
    ctx.fillStyle = `rgba(255, 224, 130, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, playing ? 3.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (highlighted) {
    ctx.strokeStyle = '#f8eed4';
    ctx.lineWidth = 3.5;
    drawRoundedRect(ctx, sx - 8, sy - 70, s.w + 16, s.h + 82, 18);
    ctx.stroke();
  }

  // Upgraded side speaker towers with golden acoustic rings & animated woofer pulse
  const beat = playing ? Math.abs(Math.sin(worldTime * 9)) * 1.4 : 0;
  [sx + 6, sx + s.w - 32].forEach((tx) => {
    ctx.fillStyle = '#181e27';
    drawRoundedRect(ctx, tx, sy - 4, 26, 82, 5);
    ctx.fill();
    inkStroke(ctx, 1.4, 1.0);
    [18, 42, 65].forEach((oy, idx) => {
      const r = (idx === 1 ? 8.8 : idx === 0 ? 7.2 : 6.2) + beat * (idx === 1 ? 0.8 : 0.4);
      ctx.fillStyle = '#2d3544';
      ctx.beginPath();
      ctx.arc(tx + 13, sy + oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = playing ? '#f4cf6a' : '#55647a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = playing ? '#d4af37' : '#3a4250';
      ctx.beginPath();
      ctx.arc(tx + 13, sy + oy, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Heavy brushed-metal overhead truss pillars & arched roof bar with spotlight pods
  ctx.fillStyle = '#28313e';
  ctx.fillRect(sx + 32, sy - 64, 7, 136);
  ctx.fillRect(sx + s.w - 39, sy - 64, 7, 136);
  drawRoundedRect(ctx, sx + 22, sy - 70, s.w - 44, 13, 5);
  ctx.fill();
  ctx.strokeStyle = '#6c7c94';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Overhead stage light pods across truss bar
  [-120, -60, 0, 60, 120].forEach((ox, idx) => {
    const podColor = playing
      ? ['#5ce1e6', '#ffd666', '#ff8fb1', '#ffd666', '#5ce1e6'][idx]
      : activeTod !== 'morning'
      ? '#ffe6a3'
      : '#94a3b8';
    ctx.fillStyle = podColor;
    ctx.beginPath();
    ctx.arc(s.x + ox, sy - 62, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Giant Panoramic Event LED Screen frame (344 × 114) with luminous bevel chase
  const lx = sx + 38;
  const ly = sy - 56;
  const lw = s.w - 76;
  const lh = 114;
  ctx.fillStyle = '#0d131c';
  drawRoundedRect(ctx, lx, ly, lw, lh, 7);
  ctx.fill();
  ctx.strokeStyle = playing ? '#f6d573' : '#66778f';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Subtle ambient rim LED strips on left & right screen edges
  const stripCol = playing
    ? `hsl(${(worldTime * 90) % 360}, 82%, 68%)`
    : activeTod !== 'morning'
    ? '#5ce1e6'
    : 'rgba(130, 180, 220, 0.55)';
  ctx.fillStyle = stripCol;
  ctx.fillRect(lx - 2, ly + 8, 2.5, lh - 16);
  ctx.fillRect(lx + lw - 0.5, ly + 8, 2.5, lh - 16);

  // Animated Vietnamese Landmark Scene + marquee strip + equalizer inside LED
  ctx.save();
  drawRoundedRect(ctx, lx + 3, ly + 3, lw - 6, lh - 6, 4);
  ctx.clip();

  drawLedScene(ctx, lx + 3, ly + 3, lw - 6, lh - 6, ledSceneId);

  // Subtle LED pixel scanlines + diagonal glossy screen highlight
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let py = ly + 4; py < ly + lh; py += 4) {
    ctx.fillRect(lx, py, lw, 1);
  }
  const sheen = ctx.createLinearGradient(lx, ly, lx + lw * 0.55, ly + lh * 0.6);
  sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.015)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(lx + 3, ly + 3, lw - 6, lh - 6);

  // Semi-transparent bottom marquee bar
  ctx.fillStyle = 'rgba(10, 14, 24, 0.76)';
  ctx.fillRect(lx, ly + lh - 24, lw, 24);

  // Easy-to-read scrolling event banner text
  ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
  const msg = ledBannerText || LED_PRESETS[0];
  const msgW = ctx.measureText(msg).width;
  const scrollX = lx + lw - ((worldTime * 54) % (msgW + lw));
  ctx.fillStyle = '#ffe58f';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(msg, scrollX, ly + lh - 12);

  // Animated audio equalizer bars along right edge of LED screen when playing
  if (playing) {
    const barCount = 16;
    for (let i = 0; i < barCount; i++) {
      const bh = 4 + Math.abs(Math.sin(worldTime * 6.5 + i * 0.7)) * 16;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,225,230,0.88)' : 'rgba(247,201,102,0.88)';
      ctx.fillRect(lx + lw - 6 - barCount * 5 + i * 5, ly + lh - 24 - bh, 3.2, bh);
    }
  }
  ctx.restore();

  // Animated sweeping spotlight beams when music plays
  if (playing) {
    ctx.save();
    [-110, 0, 110].forEach((ox, idx) => {
      const sway = Math.sin(worldTime * 2.2 + idx * 1.4) * 38;
      const beam = ctx.createLinearGradient(s.x + ox, sy - 60, s.x + ox + sway, sy + 146);
      const col = idx === 1 ? '255, 224, 130' : idx === 0 ? '92, 225, 230' : '240, 130, 180';
      beam.addColorStop(0, `rgba(${col}, 0.34)`);
      beam.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(s.x + ox - 7, sy - 58);
      ctx.lineTo(s.x + ox + 7, sy - 58);
      ctx.lineTo(s.x + ox + sway + 48, sy + 150);
      ctx.lineTo(s.x + ox + sway - 48, sy + 150);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  // Mic stand balanced slightly left of center on wooden stage deck
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(s.x - 24, sy + 132);
  ctx.lineTo(s.x - 24, sy + 98);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(s.x - 24, sy + 96, 3, 0, Math.PI * 2);
  ctx.fill();

  // Smiling Vietnamese girl in traditional Áo Dài gracefully hosting/welcoming on stage
  drawAoDaiHost(ctx, s.x + 26, sy + 136, playing);

  // Stage label badge centered above truss roof
  ctx.fillStyle = 'rgba(20, 26, 34, 0.9)';
  drawRoundedRect(ctx, s.x - 76, sy - 92, 152, 22, 99);
  ctx.fill();
  ctx.fillStyle = playing ? '#ffe58f' : '#f8eed4';
  ctx.font = 'bold 11.5px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(playing ? '♪ ĐANG PHÁT NHẠC' : 'Sân khấu & LED', s.x, sy - 81);
}

function openStageDrawer() {
  drawerOpen = true;
  const drawer = $('#streetDrawer');
  if (!drawer) return;
  drawer.hidden = false;
  $('#streetDrawerKicker').textContent = 'Sân khấu sự kiện';
  $('#streetDrawerTitle').textContent = EVENT_STAGE.title;
  $('#streetDrawerDesc').textContent = EVENT_STAGE.desc;

  const list = $('#streetDrawerList');
  const stageBtn = $('#btnStreetStage');

  const audioStatus = el('p', {
    className: 'street-drawer-desc',
    text: '',
  });
  const volLabel = el('label', { text: `Âm lượng (${Math.round(getStageVolume() * 100)}%)` });

  const syncAudioUI = () => {
    const st = getStageAudioState();
    playBtn.textContent = st.playing ? '⏸ Tạm dừng nhạc sân khấu' : '▶ Phát nhạc sân khấu';
    playBtn.className = `btn ${st.playing ? 'btn-secondary' : 'btn-primary'} btn-block`;
    stageBtn?.classList.toggle('is-playing', st.playing);
    volLabel.textContent = `Âm lượng (${Math.round(st.volume * 100)}%)`;
    audioStatus.textContent = st.playing
      ? `♪ Đang phát: ${st.trackLabel} (${st.ctxState === 'running' ? 'Web Audio đang kêu' : 'chạm lại để bật âm thanh'})`
      : '⏸ Nhạc đang tạm dừng — nhấn Phát nhạc để nghe.';
  };

  const playBtn = el('button', {
    type: 'button',
    className: `btn ${isStageMusicPlaying() ? 'btn-secondary' : 'btn-primary'} btn-block`,
    text: isStageMusicPlaying() ? '⏸ Tạm dừng nhạc sân khấu' : '▶ Phát nhạc sân khấu',
    onClick: () => {
      toggleStageMusic();
      syncAudioUI();
      setTimeout(syncAudioUI, 180);
    },
  });

  const testBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary btn-sm',
    text: '🔊 Thử chuông âm thanh',
    onClick: () => {
      playTestChime();
      showBubble(player, '🔔 Ting ting! Âm thanh sân khấu đã sẵn sàng.', 2800);
    },
  });

  const sceneBtnsHost = el('div', { className: 'street-stage-presets' });
  const renderSceneButtons = () => {
    sceneBtnsHost.replaceChildren(
      ...LED_SCENES.map((sc) =>
        el('button', {
          type: 'button',
          className: `btn ${ledSceneId === sc.id ? 'btn-primary' : 'btn-secondary'} btn-sm`,
          text: sc.label,
          onClick: () => {
            ledSceneId = sc.id;
            broadcast({ type: 'led_scene', scene: sc.id });
            renderSceneButtons();
          },
        })
      )
    );
  };
  renderSceneButtons();

  const tetBtn = el('button', {
    type: 'button',
    className: `btn ${tetDecorEnabled ? 'btn-primary' : 'btn-secondary'} btn-sm btn-block`,
    text: tetDecorEnabled ? '🌼 Đang bật trang trí Tết (Mai & Đào)' : '🌸 Bật trang trí Tết (Mai & Đào)',
    onClick: () => {
      tetDecorEnabled = !tetDecorEnabled;
      tetBtn.textContent = tetDecorEnabled
        ? '🌼 Đang bật trang trí Tết (Mai & Đào)'
        : '🌸 Bật trang trí Tết (Mai & Đào)';
      tetBtn.className = `btn ${tetDecorEnabled ? 'btn-primary' : 'btn-secondary'} btn-sm btn-block`;
    },
  });

  const trackSelect = el(
    'select',
    {
      'aria-label': 'Chọn bản nhạc sân khấu',
      onChange: (e) => {
        setStageTrack(e.target.value);
        syncAudioUI();
      },
    },
    Object.values(STAGE_TRACKS).map((t) =>
      el('option', { value: t.id, text: t.label, selected: t.id === getStageTrackId() })
    )
  );

  const volInput = el('input', {
    type: 'range',
    min: '0',
    max: '1',
    step: '0.01',
    value: String(getStageVolume()),
    'aria-label': 'Âm lượng nhạc sân khấu',
    onInput: (e) => {
      setStageVolume(e.target.value);
      syncAudioUI();
    },
  });
  syncAudioUI();

  const ledInput = el('input', {
    type: 'text',
    maxlength: '120',
    value: ledBannerText,
    placeholder: 'Nhập chữ chạy trên màn hình LED...',
    'aria-label': 'Nội dung chữ chạy màn hình LED',
  });

  const ledForm = el(
    'form',
    {
      className: 'form-stack',
      onSubmit: (e) => {
        e.preventDefault();
        const txt = ledInput.value.trim();
        if (!txt) return;
        ledBannerText = txt.slice(0, 120);
        broadcast({ type: 'led', text: ledBannerText });
        showBubble(player, '📺 Đã cập nhật màn hình LED!', 3200);
      },
    },
    [
      ledInput,
      el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Cập nhật màn hình LED' }),
    ]
  );

  const presetBtns = el(
    'div',
    { className: 'street-stage-presets' },
    LED_PRESETS.map((preset, idx) =>
      el('button', {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        text: ['Chúc Mừng Năm Mới', 'Ngày hội Sách', 'Đêm Acoustic', 'Chào mừng VN'][idx],
        onClick: () => {
          ledBannerText = preset;
          ledInput.value = preset;
          broadcast({ type: 'led', text: ledBannerText });
        },
      })
    )
  );

  list.replaceChildren(
    el('div', { className: 'street-stage-panel' }, [
      playBtn,
      audioStatus,
      el('label', { text: 'Hoạt cảnh thắng cảnh Việt Nam trên LED' }),
      sceneBtnsHost,
      tetBtn,
      el('label', { text: 'Bản nhạc nền (offline Web Audio)' }),
      trackSelect,
      volLabel,
      volInput,
      testBtn,
      el('label', { text: 'Chữ chạy trên màn hình LED sự kiện' }),
      ledForm,
      presetBtns,
    ])
  );
}

function drawThuNguFlagpole(ctx, L) {
  // Historic Cột cờ Thủ Ngữ with gracefully waving Vietnamese national flag (Cờ đỏ sao vàng)
  const fx = 1024;
  const fy = 268;

  // Shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(fx + 10, fy + 8, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Historic watchtower octagonal base
  ctx.fillStyle = activeTod === 'night' ? '#9c9282' : '#f2ece0';
  drawRoundedRect(ctx, fx - 22, fy - 24, 44, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#9c4c38';
  ctx.fillRect(fx - 26, fy - 28, 52, 8);
  ctx.fillStyle = '#3d3025';
  ctx.fillRect(fx - 7, fy - 12, 14, 18);

  // Tall steel flagstaff
  ctx.strokeStyle = activeTod === 'night' ? '#cbd5e1' : '#f8fafc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fx, fy - 28);
  ctx.lineTo(fx, fy - 165);
  ctx.stroke();

  // Waving red Vietnamese flag with golden 5-point star
  const flagW = 74;
  const flagH = 48;
  const wind = weather === 'rain' ? 6.5 : 3.8;
  const topY = fy - 164;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(fx + 2, topY);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const wave = Math.sin(worldTime * 4.2 + t * 5) * wind * t;
    ctx.lineTo(fx + 2 + flagW * t, topY + wave);
  }
  for (let i = 12; i >= 0; i--) {
    const t = i / 12;
    const wave = Math.sin(worldTime * 4.2 + t * 5) * wind * t;
    ctx.lineTo(fx + 2 + flagW * t, topY + flagH + wave);
  }
  ctx.closePath();
  ctx.fillStyle = '#da251d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const starWave = Math.sin(worldTime * 4.2 + 2.5) * wind * 0.45;
  drawStar(ctx, fx + 2 + flagW * 0.5, topY + flagH * 0.5 + starWave, 13, 5.2, '#ffcd00');
  ctx.restore();

  // Label
  ctx.fillStyle = 'rgba(28, 22, 18, 0.85)';
  drawRoundedRect(ctx, fx - 54, fy + 10, 108, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#f8eed4';
  ctx.font = 'bold 10.5px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Cột cờ Thủ Ngữ', fx, fy + 20);
}

function drawFlagBunting(ctx) {
  // Festive Vietnamese red-gold flag bunting ropes criss-crossing Đường Sách
  for (const r of FLAG_ROPES) {
    const x1 = r.wide ? STAGE_PLAZA_LEFT + 18 : ROAD_LEFT + 6;
    const x2 = r.wide ? STAGE_PLAZA_RIGHT - 18 : ROAD_RIGHT - 6;
    const sway = Math.sin(worldTime * 2.1 + r.y1 * 0.02) * (weather === 'rain' ? 7 : 4);
    const midX = (x1 + x2) / 2;
    const midY = (r.y1 + r.y2) / 2 + r.sag + sway;

    ctx.strokeStyle = 'rgba(50, 42, 34, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, r.y1);
    ctx.quadraticCurveTo(midX, midY, x2, r.y2);
    ctx.stroke();

    const count = r.wide ? 13 : 9;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
      const py = (1 - t) * (1 - t) * r.y1 + 2 * (1 - t) * t * midY + t * t * r.y2;
      const flutter = Math.sin(worldTime * 3.5 + i + r.y1) * 2;
      if (i % 2 === 1) {
        // Miniature Vietnamese national flag
        ctx.fillStyle = '#da251d';
        ctx.fillRect(px - 10, py + 1, 20, 13);
        drawStar(ctx, px + flutter * 0.3, py + 7.5, 4.2, 1.7, '#ffcd00');
      } else {
        // Festive golden pennant triangle
        ctx.fillStyle = '#f2c14e';
        ctx.beginPath();
        ctx.moveTo(px - 8, py + 1);
        ctx.lineTo(px + 8, py + 1);
        ctx.lineTo(px + flutter, py + 16);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

function drawKiosk(ctx, k, L, highlighted) {
  // Heritage Vietnamese Indochine kiosk: curved terracotta yin-yang tiled roof,
  // dark lim-wood pillars, bamboo sunblind valance, golden lotus frieze,
  // glowing red lanterns, wooden gold-lettered signboard & warm interiors.
  const kx = k.x - k.w / 2;
  const ky = k.y - k.h / 2;
  const roofCol = k.roof || '#9c3a28';

  // Soft directional contact shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 1.05})`;
  drawRoundedRect(ctx, kx + (k.side === 'left' ? 10 : -5), ky + 20, k.w, k.h - 4, 8);
  ctx.fill();

  // Main painted Indochine kiosk facade (softer rounded corners + crisp espresso ink line)
  ctx.fillStyle = k.color;
  drawRoundedRect(ctx, kx + 2, ky + 16, k.w - 4, k.h - 16, 9);
  ctx.fill();
  inkStroke(ctx, 2.0, 1.15);

  // Carved dark lim-wood side pillars with golden lotus bases
  ctx.fillStyle = '#4a2b1d';
  drawRoundedRect(ctx, kx + 2, ky + 20, 9, k.h - 20, 2);
  ctx.fill();
  drawRoundedRect(ctx, kx + k.w - 11, ky + 20, 9, k.h - 20, 2);
  ctx.fill();
  ctx.fillStyle = '#e0b34c';
  ctx.fillRect(kx + 2, ky + k.h - 10, 9, 4);
  ctx.fillRect(kx + k.w - 11, ky + k.h - 10, 9, 4);

  if (highlighted) {
    ctx.strokeStyle = '#ffe58f';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, kx - 4, ky - 4, k.w + 8, k.h + 8, 10);
    ctx.stroke();
  }

  // Warm illuminated interior showcase window
  const winX = kx + 14;
  const winY = ky + 44;
  const winW = k.w - 28;
  const winH = k.h - 58;
  ctx.fillStyle = activeTod === 'night' ? '#523b23' : '#f7efe0';
  drawRoundedRect(ctx, winX, winY, winW, winH, 4);
  ctx.fill();
  ctx.strokeStyle = '#5c3826';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Night warm lantern glow inside kiosk window
  if (activeTod !== 'morning') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(winX, winY, winW, winH);
    ctx.clip();
    drawGlowSprite(ctx, k.x, winY + 26, 56, 'rgba(255, 224, 136, 0.32)', 'rgba(255, 190, 90, 0)');
    ctx.restore();
  }

  if (k.isCafe) {
    // Saigon café wooden bar, phin filters, iced coffee cups & tiny red plastic stools
    ctx.fillStyle = '#6b4428';
    ctx.fillRect(winX + 3, winY + 34, winW - 6, 12);
    [18, 44, 70, 96].forEach((ox, idx) => {
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(winX + ox, winY + 23, 9, 11);
      ctx.fillStyle = idx % 2 === 0 ? '#4e311d' : '#c98a4a';
      ctx.fillRect(winX + ox + 1, winY + 25, 7, 4);
      // Metal Vietnamese coffee phin lid on alternating cups
      if (idx % 2 === 0) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(winX + ox - 1, winY + 21, 11, 2.5);
      }
    });
    // Tiny chalkboard menu hanging inside
    ctx.fillStyle = '#22302a';
    ctx.fillRect(winX + 10, winY + 5, 42, 14);
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(winX + 14, winY + 9, 26, 1.5);
    ctx.fillRect(winX + 14, winY + 13, 18, 1.5);
    // Iconic low red Saigon stools out front
    [kx + 32, kx + k.w - 42].forEach((sx) => {
      ctx.fillStyle = '#c9332b';
      drawRoundedRect(ctx, sx, ky + k.h - 11, 11, 8, 2);
      ctx.fill();
    });
  } else {
    // Rich wooden bookshelves packed with colorful vertical book spines
    const rowColors = ['#2f5d62', '#8c3c4b', '#d4af37', '#3d6ea8', '#5c7c4f', '#c96f52', '#a83c2d'];
    for (let r = 0; r < 2; r++) {
      const sy = winY + 9 + r * 22;
      ctx.fillStyle = '#5c402d';
      ctx.fillRect(winX + 3, sy + 14, winW - 6, 4);
      for (let b = 0; b < 9; b++) {
        ctx.fillStyle = rowColors[(b + r * 3 + k.y) % rowColors.length];
        ctx.fillRect(winX + 6 + b * 12, sy + (b % 2) * 2, 9, 13 - (b % 2) * 2);
        // Tiny golden spine stripe
        ctx.fillStyle = 'rgba(255,232,165,0.65)';
        ctx.fillRect(winX + 7 + b * 12, sy + 4 + (b % 2) * 2, 7, 1);
      }
    }
  }

  // Curved Vietnamese yin-yang terracotta tiled roof with upturned eaves
  ctx.fillStyle = roofCol;
  ctx.beginPath();
  ctx.moveTo(kx - 14, ky + 22);
  ctx.quadraticCurveTo(k.x, ky + 1, kx + k.w + 14, ky + 22);
  ctx.lineTo(kx + k.w + 10, ky + 34);
  ctx.lineTo(kx - 10, ky + 34);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2.2, 1.2);

  // Golden roof ridge & tile scallop ribs
  ctx.strokeStyle = '#f2cc6b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(kx - 12, ky + 21);
  ctx.quadraticCurveTo(k.x, ky + 1, kx + k.w + 12, ky + 21);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1;
  for (let rx = kx - 2; rx <= kx + k.w + 2; rx += 11) {
    ctx.beginPath();
    ctx.moveTo(rx, ky + 15);
    ctx.lineTo(rx, ky + 33);
    ctx.stroke();
  }

  // Subtle bamboo blind valance strip & awning stripes beneath tiled eaves
  const stripes = 8;
  const sw = (k.w + 16) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? k.awning : k.awningAlt;
    ctx.fillRect(kx - 8 + i * sw, ky + 31, sw + 0.5, 9);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(kx - 8, ky + 39, k.w + 16, 3);

  // Hanging red miniature Vietnamese lanterns at both roof eaves
  if (tetDecorEnabled || activeTod !== 'morning') {
    [kx - 4, kx + k.w + 4].forEach((lx, idx) => {
      const sway = Math.sin(worldTime * 2.3 + k.y * 0.02 + idx) * 1.8;
      const ly = ky + 27;
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 3);
      ctx.lineTo(lx + sway, ly + 4);
      ctx.stroke();
      if (activeTod !== 'morning') {
        drawGlowSprite(ctx, lx + sway, ly + 8, 16, 'rgba(255, 196, 92, 0.55)', 'rgba(255, 110, 50, 0)');
      }
      ctx.fillStyle = '#da251d';
      drawRoundedRect(ctx, lx + sway - 4, ly + 4, 8, 9, 3);
      ctx.fill();
      ctx.fillStyle = '#ffd86b';
      ctx.fillRect(lx + sway - 2, ly + 12.5, 4, 1.5);
    });
  }

  // Ornate wooden heritage signboard plaque with golden lettering
  ctx.fillStyle = '#2d1c14';
  drawRoundedRect(ctx, kx + 4, ky - 22, k.w - 8, 28, 5);
  ctx.fill();
  ctx.strokeStyle = '#e0b34c';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 11.2px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(k.shortLabel, k.x, ky - 11);

  if (k.subTag) {
    ctx.fillStyle = 'rgba(248, 232, 188, 0.78)';
    ctx.font = '500 8.5px "Be Vietnam Pro", sans-serif';
    ctx.fillText(k.subTag, k.x, ky - 0.5);
  }
}

function drawCafeTable(ctx, tb, L) {
  // Upgraded realistic Saigon café table set with scalloped 8-panel stitched parasol
  const x = tb.x;
  const y = tb.y;
  // Soft directional sunlight shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.9})`;
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 11, 27, 17, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Two carved rattan café chairs with curved backrests
  [-21, 21].forEach((ox) => {
    const dir = ox < 0 ? -1 : 1;
    ctx.fillStyle = '#634029';
    ctx.beginPath();
    ctx.arc(x + ox, y + 2, 6.8, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.3, 1.0);
    ctx.fillStyle = '#c49664';
    ctx.beginPath();
    ctx.arc(x + ox, y + 2, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d2415';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + ox + dir * 2, y + 2, 6.8, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  });

  // Round wood café table with beveled rim & warm coffee glasses
  ctx.fillStyle = '#6e472d';
  ctx.beginPath();
  ctx.arc(x, y + 1, 14.5, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.05);
  ctx.fillStyle = '#b37d52';
  ctx.beginPath();
  ctx.arc(x, y, 12.2, 0, Math.PI * 2);
  ctx.fill();
  // Iced coffee cups with saucers & straws
  [[-5.5, -3.5], [3.5, -1.5]].forEach(([cx, cy]) => {
    ctx.fillStyle = '#efe9dc';
    ctx.beginPath();
    ctx.arc(x + cx, y + cy + 1.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c361d';
    drawRoundedRect(ctx, x + cx - 2.2, y + cy - 2.2, 4.4, 5, 1.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(x + cx - 1.5, y + cy - 1.2, 1.3, 2.5);
  });

  // Wooden pole peeking under canopy
  ctx.strokeStyle = '#3f2a1d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 18);
  ctx.stroke();

  // Realistic 8-panel scalloped fabric umbrella canopy with radial ribs & sunlit sheen
  const cy = y - 18;
  const r = 25;
  for (let i = 0; i < 8; i++) {
    const a1 = (i / 8) * Math.PI * 2;
    const a2 = ((i + 1) / 8) * Math.PI * 2;
    const am = (a1 + a2) / 2;
    ctx.fillStyle = tb.umbrella;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    ctx.quadraticCurveTo(x + Math.cos(am) * (r + 3.2), cy + Math.sin(am) * (r + 3.2), x + Math.cos(a2) * r, cy + Math.sin(a2) * r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(18,10,6,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,18,0.28)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,248,232,0.52)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, cy, r - 4, Math.PI * 1.08, Math.PI * 1.88);
  ctx.stroke();
  ctx.fillStyle = '#e8c15e';
  ctx.beginPath();
  ctx.arc(x, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.0, 0.9);
}

function drawTree(ctx, t, L) {
  // Realistic botanical Saigon street tree: carved stone tree-well, flared bark roots,
  // tapered curved trunk with forked limbs, and layered 4-tone irregular leafy canopy.
  // Supports species: 'banyan' (cây dầu / đa), 'tamarind' (cây me), 'flamboyant' (phượng vĩ).
  const sway = Math.sin(worldTime * 1.15 + t.phase) * (weather === 'rain' ? 4.8 : 2.6);
  const r = t.r;
  const kind = t.kind || 'banyan';

  const deepCol = kind === 'tamarind' ? '#214528' : kind === 'flamboyant' ? '#254a29' : L.treeDeep;
  const midCol = kind === 'tamarind' ? '#366b38' : kind === 'flamboyant' ? '#3d7035' : L.treeMid;
  const topCol = kind === 'tamarind' ? '#5e9649' : kind === 'flamboyant' ? '#629142' : L.treeTop;
  const rimCol = activeTod === 'night' ? '#3f6957' : kind === 'tamarind' ? '#85bc64' : '#80b563';

  // Soft elliptical directional canopy shadow on ground
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.92})`;
  ctx.beginPath();
  ctx.ellipse(t.x + 11, t.y + 18, r * 0.96, r * 0.56, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Stone tree-well border & dark soil mulch
  ctx.fillStyle = '#a39682';
  drawRoundedRect(ctx, t.x - 16, t.y + 8, 32, 16, 7);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.05);
  ctx.fillStyle = '#4a3829';
  drawRoundedRect(ctx, t.x - 13, t.y + 10, 26, 12, 5);
  ctx.fill();

  // Flared roots & tapered organic bark trunk with sunlit/shadow halves
  ctx.fillStyle = '#523826';
  ctx.beginPath();
  ctx.moveTo(t.x - 10, t.y + 17);
  ctx.quadraticCurveTo(t.x - 6, t.y + 8, t.x - 5.5, t.y - 6);
  ctx.lineTo(t.x + 5.5, t.y - 6);
  ctx.quadraticCurveTo(t.x + 6, t.y + 8, t.x + 10, t.y + 17);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 1.45, 1.05);

  // Sunlit bark side highlight & subtle bark grain lines
  ctx.fillStyle = '#75533a';
  ctx.beginPath();
  ctx.moveTo(t.x - 4.5, t.y + 14);
  ctx.quadraticCurveTo(t.x - 3.5, t.y + 2, t.x - 3, t.y - 5);
  ctx.lineTo(t.x + 0.5, t.y - 5);
  ctx.quadraticCurveTo(t.x + 0.2, t.y + 2, t.x - 1, t.y + 14);
  ctx.closePath();
  ctx.fill();

  // Forked upper branches peeking into the foliage
  ctx.strokeStyle = '#473021';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(t.x - 2, t.y - 3);
  ctx.lineTo(t.x - r * 0.36 + sway * 0.4, t.y - 16);
  ctx.moveTo(t.x + 2, t.y - 3);
  ctx.lineTo(t.x + r * 0.38 + sway * 0.4, t.y - 15);
  ctx.stroke();

  // Deep underside foliage clusters (organic irregular silhouette + soft ink edge)
  const backPuffs = [
    [-0.56, -0.22, 0.46], [0.56, -0.2, 0.45],
    [-0.28, -0.02, 0.48], [0.3, -0.04, 0.46],
    [0, -0.28, 0.58],
  ];
  ctx.fillStyle = deepCol;
  for (let i = 0; i < backPuffs.length; i++) {
    const [ox, oy, sr] = backPuffs[i];
    ctx.beginPath();
    ctx.arc(t.x + ox * r + sway * 0.45, t.y - 12 + oy * r, sr * r, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.5, 0.92);
  }

  // Mid forest green leafy clusters
  const midPuffs = [
    [-0.48, -0.36, 0.42], [0.46, -0.34, 0.4],
    [-0.18, -0.44, 0.46], [0.22, -0.4, 0.44],
    [0, -0.2, 0.44],
  ];
  ctx.fillStyle = midCol;
  for (let i = 0; i < midPuffs.length; i++) {
    const [ox, oy, sr] = midPuffs[i];
    ctx.beginPath();
    ctx.arc(t.x + ox * r + sway * 0.72, t.y - 15 + oy * r, sr * r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit crown highlights (slightly shifted toward top-left sun)
  const topPuffs = [
    [-0.32, -0.5, 0.3], [0.06, -0.56, 0.34], [0.34, -0.44, 0.28],
  ];
  ctx.fillStyle = topCol;
  for (let i = 0; i < topPuffs.length; i++) {
    const [ox, oy, sr] = topPuffs[i];
    ctx.beginPath();
    ctx.arc(t.x + ox * r + sway, t.y - 17 + oy * r, sr * r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp botanical sunlit rim flecks
  ctx.fillStyle = rimCol;
  ctx.beginPath();
  ctx.arc(t.x - r * 0.24 + sway, t.y - 24 - r * 0.32, r * 0.14, 0, Math.PI * 2);
  ctx.arc(t.x + r * 0.12 + sway, t.y - 25 - r * 0.38, r * 0.16, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Saigon summer red-orange blossoms for Phượng Vĩ trees
  if (kind === 'flamboyant') {
    const blooms = [
      [-0.36, -0.42], [-0.08, -0.58], [0.24, -0.46],
      [0.42, -0.3], [-0.2, -0.28], [0.08, -0.34],
    ];
    ctx.fillStyle = activeTod === 'night' ? '#b3382c' : '#e84c2f';
    for (let i = 0; i < blooms.length; i++) {
      const [bx, by] = blooms[i];
      ctx.beginPath();
      ctx.arc(t.x + bx * r + sway * 0.9, t.y - 16 + by * r, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = activeTod === 'night' ? '#d96b38' : '#ff984f';
    ctx.beginPath();
    ctx.arc(t.x - 0.1 * r + sway, t.y - 17 - 0.56 * r, r * 0.06, 0, Math.PI * 2);
    ctx.arc(t.x + 0.26 * r + sway, t.y - 17 - 0.44 * r, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCathedralFountain(ctx, f, L) {
  // Grand expanded 3-tier European-Saigon marble monument fountain at Notre-Dame promenade
  const t = worldTime;
  const x = f.x;
  const y = f.y;

  // Decorative stepped cream-stone & terracotta promenade mosaic apron
  ctx.fillStyle = activeTod === 'night' ? '#7a7062' : '#dfd4c0';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 126, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.5, 0.9);
  ctx.fillStyle = activeTod === 'night' ? '#5e554a' : '#c9b79c';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 112, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  // Compass star inlay tiles around outer fountain ring
  ctx.strokeStyle = activeTod === 'night' ? 'rgba(235,214,170,0.22)' : 'rgba(255,248,230,0.68)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 88, y + 6 + Math.sin(a) * 37);
    ctx.lineTo(x + Math.cos(a) * 110, y + 6 + Math.sin(a) * 45);
    ctx.stroke();
  }

  // Soft cast shadow under expanded marble basin
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 1.05})`;
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 14, 92, 39, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer carved cream-marble monument basin rim (expanded from 52x22 -> 86x36)
  ctx.fillStyle = activeTod === 'night' ? '#8c8374' : '#e6dccb';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 86, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 2.1, 1.15);
  ctx.fillStyle = activeTod === 'night' ? '#b0a695' : '#f8f2e7';
  ctx.beginPath();
  ctx.ellipse(x, y, 86, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.8, 1.05);

  // Shimmering expansive turquoise water basin
  const poolGrad = ctx.createRadialGradient(x, y - 4, 8, x, y + 2, 76);
  if (activeTod === 'night') {
    poolGrad.addColorStop(0, '#38a3bf');
    poolGrad.addColorStop(1, '#123e54');
  } else {
    poolGrad.addColorStop(0, '#7cd9eb');
    poolGrad.addColorStop(1, '#2f829e');
  }
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 76, 27, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing underwater accent pools at sunset & night
  if (activeTod !== 'morning') {
    drawGlowSprite(ctx, x, y, 84, 'rgba(92, 225, 230, 0.36)', 'rgba(92, 225, 230, 0)');
    [-44, 44].forEach((dx) => {
      drawGlowSprite(ctx, x + dx, y + 2, 34, 'rgba(255, 226, 150, 0.34)', 'rgba(255, 200, 110, 0)');
    });
  }

  // Animated concentric water ripples across the expanded basin
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.62 + i * 0.25) % 1;
    ctx.strokeStyle = `rgba(225, 248, 255, ${((1 - p) * 0.68).toFixed(2)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 16 + p * 54, 6 + p * 19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8 subtle bubbling ring jets spraying inward from the outer basin perimeter
  ctx.strokeStyle = 'rgba(228, 250, 255, 0.72)';
  ctx.lineWidth = 1.35;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ox = x + Math.cos(a) * 66;
    const oy = y + 1 + Math.sin(a) * 23;
    const ix = x + Math.cos(a) * 44;
    const iy = y + 1 + Math.sin(a) * 14;
    const h = 10 + Math.sin(t * 6.5 + i) * 2.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo((ox + ix) / 2, (oy + iy) / 2 - h, ix, iy);
    ctx.stroke();
  }

  // Carved marble lower pedestal & middle basin tier
  ctx.fillStyle = activeTod === 'night' ? '#9e9484' : '#ede4d5';
  ctx.fillRect(x - 10, y - 22, 20, 24);
  inkStroke(ctx, 1.2, 0.9);
  ctx.fillStyle = activeTod === 'night' ? '#b5ab9b' : '#faf5ec';
  ctx.beginPath();
  ctx.ellipse(x, y - 22, 38, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.5, 0.95);
  ctx.fillStyle = activeTod === 'night' ? '#2c7c96' : '#6cc2db';
  ctx.beginPath();
  ctx.ellipse(x, y - 23, 31, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper column & top chalice tier
  ctx.fillStyle = activeTod === 'night' ? '#9e9484' : '#ede4d5';
  ctx.fillRect(x - 6, y - 42, 12, 20);
  ctx.fillStyle = activeTod === 'night' ? '#b5ab9b' : '#faf5ec';
  ctx.beginPath();
  ctx.ellipse(x, y - 42, 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.3, 0.9);
  ctx.fillStyle = activeTod === 'night' ? '#2c7c96' : '#7dd2eb';
  ctx.beginPath();
  ctx.ellipse(x, y - 43, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden lotus finial spire
  ctx.fillStyle = '#e6be5c';
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 44);
  ctx.lineTo(x, y - 62);
  ctx.lineTo(x + 5, y - 44);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 1.0, 0.85);

  // Sweeping animated water arcs spraying gracefully across all 3 tiers
  ctx.strokeStyle = 'rgba(232, 250, 255, 0.88)';
  ctx.lineWidth = 1.85;
  const jetH = 14 + Math.sin(t * 7) * 2.5;
  const windPush = (windNow - 0.5) * 6;
  [-1, 1].forEach((dir) => {
    // Top chalice arcs
    ctx.beginPath();
    ctx.moveTo(x, y - 60);
    ctx.quadraticCurveTo(x + dir * 12 + windPush * 0.4, y - 66 - jetH * 0.45, x + dir * 16 + windPush * 0.5, y - 43);
    ctx.stroke();
    // Middle tier arcs
    ctx.beginPath();
    ctx.moveTo(x + dir * 13, y - 42);
    ctx.quadraticCurveTo(x + dir * 24 + windPush * 0.5, y - 50 - jetH * 0.35, x + dir * 30 + windPush * 0.6, y - 22);
    ctx.stroke();
    // Outer grand cascading arcs
    ctx.beginPath();
    ctx.moveTo(x + dir * 28, y - 21);
    ctx.quadraticCurveTo(x + dir * 48 + windPush * 0.6, y - 34 - jetH * 0.3, x + dir * 56 + windPush * 0.7, y + 2);
    ctx.stroke();
  });

  // Sparkling spray crown droplets
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 2.8;
    const dx = Math.cos(a) * (5 + (i % 2) * 3.5);
    const dy = -62 - Math.abs(Math.sin(t * 6.5 + i)) * 11;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 1.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStatue(ctx, st, L) {
  // Finely sculpted bronze & verdigris monument statue on 2-tier carved marble pedestal
  const x = st.x;
  const y = st.y;
  const stoneMain = activeTod === 'night' ? '#8c8376' : '#dcd2c0';
  const stoneDark = activeTod === 'night' ? '#635b50' : '#b8ad99';
  const stoneLight = activeTod === 'night' ? '#aba293' : '#f7f2e8';

  // Metallic bronze & patina vertical/diagonal shading gradients
  const bGrad = ctx.createLinearGradient(x - 10, y - 58, x + 10, y - 26);
  if (activeTod === 'night') {
    bGrad.addColorStop(0, '#c2a66e');
    bGrad.addColorStop(0.45, '#826f4c');
    bGrad.addColorStop(1, '#4a3d27');
  } else {
    bGrad.addColorStop(0, '#d9be82');
    bGrad.addColorStop(0.42, '#997a49');
    bGrad.addColorStop(1, '#574325');
  }
  const pGrad = ctx.createLinearGradient(x - 10, y - 56, x + 10, y - 26);
  pGrad.addColorStop(0, '#8cc2ad');
  pGrad.addColorStop(0.5, activeTod === 'night' ? '#4f7367' : '#5e8c7b');
  pGrad.addColorStop(1, '#2f4d44');

  // Subtle warm monument uplight at sunset/night
  if (activeTod !== 'morning') {
    drawGlowSprite(ctx, x, y - 34, 42, 'rgba(255, 224, 150, 0.28)', 'rgba(255, 200, 110, 0)');
  }

  // Soft cast ground shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 1.0})`;
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 8, 25, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stepped 2-tier carved marble & granite pedestal with molding shadows
  ctx.fillStyle = stoneDark;
  drawRoundedRect(ctx, x - 20, y - 1, 40, 12, 4);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.1);
  ctx.fillStyle = stoneMain;
  drawRoundedRect(ctx, x - 18, y - 4, 36, 7, 3);
  ctx.fill();
  inkStroke(ctx, 1.2, 1.0);
  // Central plinth shaft with shaded right face
  ctx.fillStyle = stoneLight;
  drawRoundedRect(ctx, x - 14.5, y - 24, 29, 21, 2.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.09)';
  ctx.fillRect(x + 2, y - 23.5, 12, 20);
  inkStroke(ctx, 1.5, 1.05);
  // Chamfered cornice top cap
  ctx.fillStyle = stoneMain;
  drawRoundedRect(ctx, x - 17, y - 27, 34, 4.5, 2);
  ctx.fill();
  inkStroke(ctx, 1.2, 1.0);
  // Riveted gilt-bronze engraved nameplate
  ctx.fillStyle = '#4f3a1f';
  drawRoundedRect(ctx, x - 10, y - 18, 20, 8.5, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#d9b355';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.fillStyle = '#f5d47a';
  ctx.fillRect(x - 7, y - 15.2, 14, 1.2);
  ctx.fillRect(x - 5.5, y - 12.6, 11, 1);

  // Sculpted figure silhouette with crisp contour & sunlit brass rim highlights
  const isPatina = st.kind === 'crane' || st.kind === 'lotus';
  ctx.fillStyle = isPatina ? pGrad : bGrad;
  ctx.strokeStyle = isPatina ? pGrad : bGrad;
  ctx.lineCap = 'round';
  if (st.kind === 'reader') {
    ctx.beginPath();
    ctx.ellipse(x, y - 34, 8.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.1, 0.9);
    ctx.beginPath();
    ctx.arc(x, y - 48.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.0, 0.85);
    ctx.fillStyle = '#6e4e23';
    drawRoundedRect(ctx, x - 7.5, y - 37.5, 15, 8, 1.5);
    ctx.fill();
    ctx.fillStyle = '#f7e5b0';
    ctx.fillRect(x - 6, y - 36.2, 5.5, 5.5);
    ctx.fillRect(x + 0.5, y - 36.2, 5.5, 5.5);
  } else if (st.kind === 'aodai') {
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 46);
    ctx.lineTo(x + 4, y - 46);
    ctx.quadraticCurveTo(x + 6.5, y - 36, x + 9.5, y - 27);
    ctx.lineTo(x - 9.5, y - 27);
    ctx.quadraticCurveTo(x - 6.5, y - 36, x - 4, y - 46);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.1, 0.9);
    ctx.strokeStyle = 'rgba(255,238,190,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 1.5, y - 44);
    ctx.quadraticCurveTo(x - 3, y - 35, x - 4.5, y - 28);
    ctx.stroke();
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(x, y - 51.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.0, 0.85);
    const hatGrad = ctx.createLinearGradient(x - 11, y - 56, x + 11, y - 52);
    hatGrad.addColorStop(0, '#f0d89e');
    hatGrad.addColorStop(1, '#9e7d43');
    ctx.fillStyle = hatGrad;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 52);
    ctx.lineTo(x, y - 62);
    ctx.lineTo(x + 11, y - 52);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.0, 0.9);
  } else if (st.kind === 'crane') {
    ctx.fillStyle = '#576b63';
    ctx.beginPath();
    ctx.ellipse(x, y - 28, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pGrad;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 28);
    ctx.lineTo(x - 2, y - 39);
    ctx.moveTo(x + 2, y - 28);
    ctx.lineTo(x + 3.5, y - 38);
    ctx.stroke();
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(x, y - 41, 8.2, 5, -0.22, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.0, 0.85);
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 42);
    ctx.quadraticCurveTo(x - 18, y - 56, x - 15, y - 44);
    ctx.quadraticCurveTo(x - 9, y - 45, x - 2, y - 40);
    ctx.moveTo(x + 2, y - 42);
    ctx.quadraticCurveTo(x + 18, y - 58, x + 15, y - 46);
    ctx.quadraticCurveTo(x + 9, y - 46, x + 2, y - 40);
    ctx.fill();
    inkStroke(ctx, 0.95, 0.8);
    ctx.strokeStyle = pGrad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x + 5, y - 43);
    ctx.quadraticCurveTo(x + 11, y - 53, x + 5, y - 60);
    ctx.stroke();
    ctx.fillStyle = '#f5d47a';
    ctx.beginPath();
    ctx.moveTo(x + 5, y - 61);
    ctx.lineTo(x + 13, y - 59);
    ctx.lineTo(x + 5, y - 57.5);
    ctx.closePath();
    ctx.fill();
  } else if (st.kind === 'violinist') {
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 46);
    ctx.lineTo(x + 5, y - 46);
    ctx.lineTo(x + 7, y - 27);
    ctx.lineTo(x - 7, y - 27);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.1, 0.9);
    ctx.beginPath();
    ctx.arc(x, y - 51.5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.0, 0.85);
    ctx.fillStyle = '#c48f3e';
    ctx.beginPath();
    ctx.ellipse(x + 6, y - 44.5, 4.8, 2.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7e1a0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 39);
    ctx.lineTo(x + 14, y - 52);
    ctx.stroke();
  } else if (st.kind === 'dove') {
    ctx.strokeStyle = '#d9b86c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y - 41, 10.5, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
    ctx.fillStyle = activeTod === 'night' ? '#d4cdbf' : '#fbf7ee';
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 46, 6, 3.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 0.9, 0.8);
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 47);
    ctx.quadraticCurveTo(x - 16, y - 61, x - 9, y - 49);
    ctx.moveTo(x - 1, y - 47);
    ctx.quadraticCurveTo(x + 11, y - 63, x + 5, y - 49);
    ctx.fill();
    inkStroke(ctx, 0.9, 0.8);
    ctx.fillStyle = '#f2cc6b';
    ctx.beginPath();
    ctx.arc(x + 5, y - 41, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (st.kind === 'couple') {
    [-6.2, 6.2].forEach((ox, i) => {
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(x + ox - 4, y - (i === 0 ? 46 : 44));
      ctx.lineTo(x + ox + 4, y - (i === 0 ? 46 : 44));
      ctx.lineTo(x + ox + 5.6, y - 27);
      ctx.lineTo(x + ox - 5.6, y - 27);
      ctx.closePath();
      ctx.fill();
      inkStroke(ctx, 1.0, 0.85);
      ctx.beginPath();
      ctx.arc(x + ox, y - (i === 0 ? 51.5 : 49.5), 4.2, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 0.95, 0.85);
    });
    ctx.fillStyle = '#f7e5b0';
    drawRoundedRect(ctx, x - 6.5, y - 38.5, 13, 6.5, 1.4);
    ctx.fill();
    inkStroke(ctx, 0.85, 0.8);
  } else if (st.kind === 'lotus') {
    [-9.5, -5, 0, 5, 9.5].forEach((dx, i) => {
      ctx.fillStyle = i % 2 === 0 ? pGrad : '#84baa6';
      ctx.beginPath();
      ctx.ellipse(x + dx, y - 33 - (i === 2 ? 3.5 : 0), 4.5, 9, dx * 0.06, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 0.9, 0.8);
    });
    ctx.fillStyle = '#f5d47a';
    drawRoundedRect(ctx, x - 7.5, y - 47, 15, 8, 1.6);
    ctx.fill();
    inkStroke(ctx, 0.9, 0.85);
    if (activeTod !== 'morning') {
      drawGlowSprite(ctx, x, y - 43, 28, 'rgba(255, 226, 145, 0.38)', 'rgba(255, 200, 90, 0)');
    }
  } else if (st.kind === 'kite') {
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 42);
    ctx.lineTo(x + 4, y - 42);
    ctx.lineTo(x + 5.8, y - 27);
    ctx.lineTo(x - 5.8, y - 27);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.05, 0.85);
    ctx.beginPath();
    ctx.arc(x, y - 47.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 0.95, 0.85);
    ctx.strokeStyle = '#f2cc6b';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 40);
    ctx.lineTo(x + 12.5, y - 60);
    ctx.stroke();
    ctx.fillStyle = '#e0b84f';
    ctx.beginPath();
    ctx.moveTo(x + 12.5, y - 68);
    ctx.lineTo(x + 18.5, y - 60);
    ctx.lineTo(x + 12.5, y - 52);
    ctx.lineTo(x + 6.5, y - 60);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 0.9, 0.85);
  } else {
    ctx.beginPath();
    ctx.moveTo(x - 5.5, y - 46);
    ctx.lineTo(x + 5.5, y - 46);
    ctx.lineTo(x + 7, y - 27);
    ctx.lineTo(x - 7, y - 27);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.1, 0.9);
    ctx.beginPath();
    ctx.arc(x, y - 52, 4.8, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.0, 0.85);
    ctx.fillStyle = '#f7e5b0';
    ctx.fillRect(x + 4, y - 42, 6.5, 8.5);
    inkStroke(ctx, 0.8, 0.8);
  }
}

function drawParasolSet(ctx, ps, L) {
  // Detailed Parisian–Saigon outdoor bistro parasol with marble table, chairs & scalloped canopy
  const x = ps.x;
  const y = ps.y;
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.9})`;
  ctx.beginPath();
  ctx.ellipse(x + 10, y + 12, ps.r * 0.92, ps.r * 0.46, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d2824';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  [-18, 18].forEach((ox) => {
    const dir = ox < 0 ? -1 : 1;
    ctx.fillStyle = '#5c3c24';
    ctx.beginPath();
    ctx.arc(x + ox, y + 5, 5.8, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.1, 0.9);
    ctx.fillStyle = '#c49664';
    ctx.beginPath();
    ctx.arc(x + ox, y + 5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + ox + dir * 1.5, y + 5, 5.8, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  });

  ctx.fillStyle = '#c9a452';
  ctx.beginPath();
  ctx.arc(x, y + 2, 12.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8f3e8';
  ctx.beginPath();
  ctx.arc(x, y + 2, 11.2, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.0, 0.85);
  ctx.fillStyle = '#593620';
  ctx.beginPath();
  ctx.arc(x - 4, y + 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3b2a1e';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x + ps.tilt * 2, y - 26);
  ctx.stroke();

  const cx = x + ps.tilt * 2;
  const cy = y - 24;
  const rad = ps.r * 0.82;
  for (let i = 0; i < 8; i++) {
    const a1 = (i / 8) * Math.PI * 2;
    const a2 = ((i + 1) / 8) * Math.PI * 2;
    const am = (a1 + a2) / 2;
    ctx.fillStyle = i % 2 === 0 ? ps.a : ps.b;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad);
    ctx.quadraticCurveTo(cx + Math.cos(am) * (rad + 4.2), cy + Math.sin(am) * (rad + 4.2), cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad);
    ctx.closePath();
    ctx.fill();
    const sunDot = Math.cos(am + 2.4);
    ctx.fillStyle = sunDot > 0 ? `rgba(255,255,255,${(sunDot * 0.16).toFixed(2)})` : `rgba(16,10,6,${(-sunDot * 0.18).toFixed(2)})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,18,0.28)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  ctx.fillStyle = '#e8c15e';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.0, 0.9);
}

function drawBench(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  drawRoundedRect(ctx, b.x - 32, b.y + 6, 66, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#82573b';
  drawRoundedRect(ctx, b.x - 34, b.y - 6, 68, 16, 5);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.05);
  ctx.fillStyle = '#5a3a25';
  ctx.fillRect(b.x - 32, b.y + 2, 64, 3);
  // Subtle rounded iron armrest caps
  ctx.fillStyle = '#2d3138';
  drawRoundedRect(ctx, b.x - 34, b.y - 7, 5, 18, 2.5);
  ctx.fill();
  drawRoundedRect(ctx, b.x + 29, b.y - 7, 5, 18, 2.5);
  ctx.fill();
}

function drawLamp(ctx, l, L) {
  if (L.lampGlow > 0) {
    ctx.globalAlpha = L.lampGlow;
    drawGlowSprite(ctx, l.x, l.y - 26, 104, 'rgba(255, 224, 140, 0.56)', 'rgba(255, 200, 100, 0)');
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#2c333b';
  drawRoundedRect(ctx, l.x - 2.8, l.y - 32, 5.6, 36, 2.5);
  ctx.fill();
  inkStroke(ctx, 1.2, 1.1);
  ctx.fillStyle = L.lampGlow > 0 ? '#ffe79c' : '#f2f5fa';
  ctx.beginPath();
  ctx.arc(l.x, l.y - 34, 6.4, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.4, 1.05);
}

function drawBookStreetGateBase(ctx, g, L) {
  // Ground shadows & carved stone plinths (compact scaled footprint for gate_north)
  const inset = g.inset || 0;
  const leftX = ROAD_LEFT + inset;
  const rightX = ROAD_RIGHT - inset;
  const bw = g.compact ? 24 : 32;
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.9})`;
  drawRoundedRect(ctx, leftX - bw / 2 + 2, g.y - 3, bw + 4, g.compact ? 14 : 18, 4);
  ctx.fill();
  drawRoundedRect(ctx, rightX - bw / 2 + 2, g.y - 3, bw + 4, g.compact ? 14 : 18, 4);
  ctx.fill();

  [leftX - bw / 2, rightX - bw / 2].forEach((px) => {
    ctx.fillStyle = '#c8bca6';
    drawRoundedRect(ctx, px, g.y - 10, bw, g.compact ? 17 : 22, 4);
    ctx.fill();
    ctx.fillStyle = '#9c8f78';
    ctx.fillRect(px + 2, g.y + (g.compact ? 2 : 4), bw - 4, 4);
  });
}

function drawBookStreetGateArch(ctx, g, L) {
  // Colonial-modern Book Street welcome arch (compact & pulled back for gate_north)
  const inset = g.inset || 0;
  const leftX = ROAD_LEFT + inset;
  const rightX = ROAD_RIGHT - inset;
  const cx = (leftX + rightX) / 2;
  const isCompact = Boolean(g.compact);
  const archTop = isCompact ? g.y - 68 : g.y - 96;
  const pillarTop = isCompact ? g.y - 54 : g.y - 76;
  const pillarW = isCompact ? 19 : 26;
  const pillarH = isCompact ? 54 : 74;
  const beamDrop = isCompact ? 26 : 34;

  // Soft cast shadow from arch beam
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.55})`;
  ctx.fillRect(leftX + 10, g.y - 10, rightX - leftX - 20, isCompact ? 7 : 10);

  // Left & right emerald-teal pillars with golden fluting & cap lanterns
  [leftX - pillarW / 2, rightX - pillarW / 2].forEach((px) => {
    ctx.fillStyle = activeTod === 'night' ? '#1c3e40' : '#245254';
    drawRoundedRect(ctx, px, pillarTop, pillarW, pillarH, 4);
    ctx.fill();
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(px + 3, pillarTop + 6, 2, pillarH - 12);
    ctx.fillRect(px + pillarW - 5, pillarTop + 6, 2, pillarH - 12);
    // Terracotta & gold cap
    ctx.fillStyle = '#a64432';
    drawRoundedRect(ctx, px - 4, pillarTop - (isCompact ? 7 : 9), pillarW + 8, isCompact ? 8 : 11, 3);
    ctx.fill();
    ctx.fillStyle = '#f2cc6b';
    ctx.fillRect(px - 2, pillarTop + 1, pillarW + 4, 2.5);
    // Glowing top globe lamp
    const lx = px + pillarW / 2;
    const ly = pillarTop - (isCompact ? 12 : 15);
    if (L.lampGlow > 0) {
      ctx.globalAlpha = L.lampGlow;
      drawGlowSprite(ctx, lx, ly, isCompact ? 26 : 36, 'rgba(255, 224, 140, 0.55)', 'rgba(255, 200, 100, 0)');
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = L.lampGlow > 0 ? '#ffeaa0' : '#f8f5ec';
    ctx.beginPath();
    ctx.arc(lx, ly, isCompact ? 4.8 : 6.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sweeping emerald & gold overhead arch crossbar (soft bold contour)
  ctx.fillStyle = activeTod === 'night' ? '#193538' : '#1f494d';
  ctx.beginPath();
  ctx.moveTo(leftX - (isCompact ? 13 : 18), pillarTop + 2);
  ctx.quadraticCurveTo(cx, archTop - (isCompact ? 22 : 32), rightX + (isCompact ? 13 : 18), pillarTop + 2);
  ctx.lineTo(rightX + (isCompact ? 10 : 14), pillarTop + beamDrop);
  ctx.quadraticCurveTo(cx, archTop + (isCompact ? 14 : 18), leftX - (isCompact ? 10 : 14), pillarTop + beamDrop);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, isCompact ? 2.8 : 3.8, 1.15);
  ctx.strokeStyle = '#e0b84f';
  ctx.lineWidth = isCompact ? 1.8 : 2.4;
  ctx.stroke();

  // Golden open-book crest emblem seated snugly at true arch peak
  const cy = archTop - (isCompact ? 8 : 11);
  const cr = isCompact ? 11 : 15;
  ctx.fillStyle = '#a63329';
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f6d26d';
  ctx.lineWidth = isCompact ? 1.8 : 2.2;
  ctx.stroke();
  const bs = isCompact ? 0.72 : 1;
  ctx.fillStyle = '#fff9e6';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5 * bs);
  ctx.quadraticCurveTo(cx - 6 * bs, cy - 9 * bs, cx - 10 * bs, cy - 4 * bs);
  ctx.lineTo(cx - 10 * bs, cy + 7 * bs);
  ctx.quadraticCurveTo(cx - 5 * bs, cy + 3 * bs, cx, cy + 7 * bs);
  ctx.quadraticCurveTo(cx + 5 * bs, cy + 3 * bs, cx + 10 * bs, cy + 7 * bs);
  ctx.lineTo(cx + 10 * bs, cy - 4 * bs);
  ctx.quadraticCurveTo(cx + 6 * bs, cy - 9 * bs, cx, cy - 5 * bs);
  ctx.closePath();
  ctx.fill();

  // Vietnamese star medallions flanking crest inside the dark emerald band
  const starOff = isCompact ? 142 : 186;
  drawStar(ctx, cx - starOff, archTop + (isCompact ? 15 : 21), isCompact ? 5 : 6.5, isCompact ? 2.2 : 2.8, '#ffcd00');
  drawStar(ctx, cx + starOff, archTop + (isCompact ? 15 : 21), isCompact ? 5 : 6.5, isCompact ? 2.2 : 2.8, '#ffcd00');

  // Crisp gold gate sign lettering dead-center inside true arch span
  ctx.fillStyle = '#fff3c4';
  ctx.font = isCompact ? 'bold 10px "Be Vietnam Pro", sans-serif' : 'bold 12.5px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(g.label, cx, archTop + (isCompact ? 9 : 11));

  ctx.fillStyle = 'rgba(255, 244, 214, 0.9)';
  ctx.font = isCompact ? '600 8px "Be Vietnam Pro", sans-serif' : '600 9.5px "Be Vietnam Pro", sans-serif';
  ctx.fillText(g.sub, cx, archTop + (isCompact ? 20 : 25));

  // Warm fairy string lights along underside of arch
  const lightCount = isCompact ? 10 : 14;
  for (let i = 1; i <= lightCount; i++) {
    const t = i / (lightCount + 1);
    const lx = leftX + t * (rightX - leftX);
    const ly = (1 - t) * (1 - t) * (pillarTop + beamDrop) + 2 * (1 - t) * t * (archTop + (isCompact ? 14 : 18)) + t * t * (pillarTop + beamDrop);
    ctx.fillStyle = activeTod !== 'morning' ? '#ffe082' : 'rgba(255, 232, 160, 0.72)';
    ctx.beginPath();
    ctx.arc(lx, ly + 2, activeTod !== 'morning' ? (isCompact ? 2 : 2.6) : 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Festive hanging red Tết lanterns on both gate sides
  if (tetDecorEnabled) {
    [leftX + (isCompact ? 24 : 32), rightX - (isCompact ? 24 : 32)].forEach((lx, idx) => {
      const sway = Math.sin(worldTime * 2.2 + idx) * 2.5;
      const ly = pillarTop + beamDrop;
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 5);
      ctx.lineTo(lx + sway, ly + 4);
      ctx.stroke();
      if (activeTod !== 'morning') {
        drawGlowSprite(ctx, lx + sway, ly + 11, isCompact ? 18 : 24, 'rgba(255, 190, 90, 0.5)', 'rgba(255, 120, 60, 0)');
      }
      ctx.fillStyle = '#da251d';
      drawRoundedRect(ctx, lx + sway - 7, ly + 4, 14, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#ffd86b';
      ctx.fillRect(lx + sway - 4, ly + 17, 8, 2.2);
    });
  }
}

function drawAvatarFigure(ctx, x, y, bob, appearance, stepPhase = 0, moving = false) {
  const gender = appearance.gender || 'neutral';
  const outfit = appearance.outfit || 'casual';
  const skin = appearance.skin || '#f2cfb3';
  const hairColor = appearance.hairColor || '#1d1815';
  const hairStyle = appearance.hairStyle || 'short';
  const shirt = appearance.shirt || '#d94158';
  const pants = appearance.pants || '#faf7f0';
  const hat = appearance.hat || 'none';
  const accessory = appearance.accessory || 'none';
  const prop = appearance.prop || 'none';

  const isFem = gender === 'female';
  const isMale = gender === 'male';
  const shoulderW = isMale ? 11.8 : isFem ? 9.6 : 10.6;
  const waistW = isFem ? 7.6 : isMale ? 10.2 : 9.0;
  const stride = moving ? Math.sin(stepPhase) * 3.4 : 0;
  const armSwing = moving ? Math.sin(stepPhase) * 3.0 : Math.sin(worldTime * 1.8) * 0.5;
  const skirtSway = Math.sin(worldTime * 2.8) * (moving ? 2.6 : 1.3);
  const blink = (worldTime % 4.1) > 3.96;

  ctx.save();
  ctx.translate(x, y + bob);

  // Back hair layer for longer styles
  if (['long', 'wavy', 'ponytail', 'bob'].includes(hairStyle)) {
    ctx.fillStyle = hairColor;
    if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.ellipse(4 + skirtSway * 0.3, -24, 4.5, 9.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'bob') {
      drawRoundedRect(ctx, -11.5, -35, 23, 16, 7);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-10.5, -35);
      ctx.quadraticCurveTo(-13.5, -20, -11 + skirtSway * 0.4, -10);
      ctx.lineTo(11 + skirtSway * 0.4, -10);
      ctx.quadraticCurveTo(13.5, -20, 10.5, -35);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Animated legs & realistic shoes
  const leftShoeY = 2 + Math.max(0, stride * 0.5);
  const rightShoeY = 2 + Math.max(0, -stride * 0.5);
  if (outfit !== 'dress') {
    ctx.fillStyle = pants;
    ctx.fillRect(-6.5, -7, 5.2, 9 + stride * 0.35);
    ctx.fillRect(1.3, -7, 5.2, 9 - stride * 0.35);
  } else {
    // Legs showing beneath dress
    ctx.fillStyle = skin;
    ctx.fillRect(-5.6, -5, 4, 7 + stride * 0.25);
    ctx.fillRect(1.6, -5, 4, 7 - stride * 0.25);
  }
  // Rounded shoes / loafers with soft ink edge
  ctx.fillStyle = outfit === 'aodai' ? '#7c323a' : '#252932';
  drawRoundedRect(ctx, -7.2, leftShoeY - 1, 6.2, 3.6, 1.8);
  ctx.fill();
  inkStroke(ctx, 0.9, 0.95);
  drawRoundedRect(ctx, 1, rightShoeY - 1, 6.2, 3.6, 1.8);
  ctx.fill();
  inkStroke(ctx, 0.9, 0.95);

  // Rear arms (with sleeves matching outfit)
  const sleeveColor = outfit === 'vest' ? shirt : outfit === 'dress' ? skin : shirt;
  ctx.strokeStyle = sleeveColor;
  ctx.lineCap = 'round';
  ctx.lineWidth = isMale ? 4.4 : 3.7;
  // Left arm
  ctx.beginPath();
  ctx.moveTo(-shoulderW + 1, -20);
  ctx.lineTo(-shoulderW - 1.5, -10 - armSwing * 0.65);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-shoulderW - 1.5, -9 - armSwing * 0.65, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Right arm (slightly poised forward when holding a prop)
  ctx.beginPath();
  ctx.moveTo(shoulderW - 1, -20);
  ctx.lineTo(shoulderW + 1.5, prop !== 'none' ? -12 : -10 + armSwing * 0.65);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(shoulderW + 1.5, prop !== 'none' ? -11 : -9 + armSwing * 0.65, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Watch / bracelet personal accessory on left wrist
  if (accessory === 'watch') {
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-shoulderW - 3.2, -12.5 - armSwing * 0.65, 3.6, 2);
  }

  // Outfit body rendering with shading & authentic details
  if (outfit === 'aodai') {
    // Traditional Vietnamese Women's Áo Dài with flowing split silk panels
    ctx.fillStyle = shirt;
    // Back panel
    ctx.beginPath();
    ctx.moveTo(-waistW - 0.5, -12);
    ctx.lineTo(waistW + 0.5, -12);
    ctx.lineTo(waistW + 2.8 + skirtSway, 1.5);
    ctx.lineTo(-waistW - 2.2 + skirtSway * 0.5, 1.5);
    ctx.closePath();
    ctx.fill();
    // Fitted torso with soft ink silhouette
    ctx.beginPath();
    ctx.moveTo(-shoulderW, -22);
    ctx.lineTo(shoulderW, -22);
    ctx.lineTo(waistW, -12);
    ctx.lineTo(-waistW, -12);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.15, 0.92);
    // Front flowing panel with gold Tết trim
    ctx.beginPath();
    ctx.moveTo(-waistW, -12);
    ctx.lineTo(waistW, -12);
    ctx.lineTo(waistW + 1.6 + skirtSway * 0.85, 1);
    ctx.lineTo(-waistW - 1.2 + skirtSway * 0.5, 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.88)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    // High collar & golden brooch
    ctx.fillStyle = '#ffd86b';
    ctx.fillRect(-3.6, -24.5, 7.2, 2.8);
    ctx.beginPath();
    ctx.arc(3.2, -17.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === 'aodai_nam') {
    // Dignified Men's Cách Tân Áo Dài tunic
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(-shoulderW, -22.5);
    ctx.lineTo(shoulderW, -22.5);
    ctx.lineTo(waistW + 1.5, -1.5);
    ctx.lineTo(-waistW - 1.5, -1.5);
    ctx.closePath();
    ctx.fill();
    // Diagonal front flap & golden diamond motif
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(4.5, -17);
    ctx.lineTo(4.5, -2);
    ctx.stroke();
    ctx.fillStyle = '#ffd86b';
    ctx.fillRect(-4.2, -24.5, 8.4, 2.8);
    ctx.beginPath();
    ctx.arc(0, -13, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (outfit === 'dress') {
    // Flared A-line dress with waist belt
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(-shoulderW + 1, -21.5);
    ctx.lineTo(shoulderW - 1, -21.5);
    ctx.lineTo(waistW, -12);
    ctx.lineTo(waistW + 5.5 + skirtSway * 0.4, -2);
    ctx.lineTo(-waistW - 5.5 + skirtSway * 0.3, -2);
    ctx.lineTo(-waistW, -12);
    ctx.closePath();
    ctx.fill();
    // Waist belt
    ctx.fillStyle = pants;
    ctx.fillRect(-waistW, -13, waistW * 2, 2.5);
  } else if (outfit === 'vest') {
    // Crisp white inner shirt + tailored blazer jacket & lapels
    ctx.fillStyle = '#f8f6f2';
    drawRoundedRect(ctx, -waistW - 1, -22, (waistW + 1) * 2, 16, 4);
    ctx.fill();
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(-shoulderW, -22);
    ctx.lineTo(-2.5, -22);
    ctx.lineTo(-1, -11);
    ctx.lineTo(-waistW - 1.2, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(shoulderW, -22);
    ctx.lineTo(2.5, -22);
    ctx.lineTo(1, -11);
    ctx.lineTo(waistW + 1.2, -5.5);
    ctx.closePath();
    ctx.fill();
    // Subtle tie / lapel shadow
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-1.1, -14.5, 2.2, 2.2);
  } else if (outfit === 'hoodie') {
    // Cozy hoodie with hood fold, pocket & drawstrings (softer curve + crisp ink)
    ctx.fillStyle = shirt;
    drawRoundedRect(ctx, -shoulderW, -22, shoulderW * 2, 16.5, 6.5);
    ctx.fill();
    inkStroke(ctx, 1.15, 0.96);
    // Kangaroo pocket
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -6, -12, 12, 5.5, 2);
    ctx.fill();
    // Hood rim & strings
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.8, -21);
    ctx.lineTo(-2.8, -14.5);
    ctx.moveTo(2.8, -21);
    ctx.lineTo(2.8, -15.5);
    ctx.stroke();
  } else if (outfit === 'shirt') {
    // Tailored collared button-down shirt (softer curve + crisp ink)
    ctx.fillStyle = shirt;
    drawRoundedRect(ctx, -shoulderW, -22, shoulderW * 2, 16, 5.5);
    ctx.fill();
    inkStroke(ctx, 1.15, 0.96);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.moveTo(-4.5, -22);
    ctx.lineTo(0, -18.5);
    ctx.lineTo(4.5, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-0.8, -18.5, 1.6, 12);
    [-16, -12.5, -9].forEach((by) => {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(0, by, 0.85, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Casual crew neck tee with soft depth highlight + crisp ink
    ctx.fillStyle = shirt;
    drawRoundedRect(ctx, -shoulderW, -22, shoulderW * 2, 16, 6.5);
    ctx.fill();
    inkStroke(ctx, 1.15, 0.96);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(0, -21.5, 4.4, 0, Math.PI);
    ctx.fill();
  }

  // Subtle shoulder/torso 3D rim shade
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-shoulderW + 1, -21, 3, 14);

  // Scarf or necklace personal accessories
  if (accessory === 'scarf') {
    ctx.fillStyle = '#c93838';
    drawRoundedRect(ctx, -7, -23.5, 14, 4.2, 2);
    ctx.fill();
    ctx.fillRect(1.5, -20.5, 3.8, 9.5);
  } else if (accessory === 'necklace') {
    ctx.strokeStyle = '#f7d972';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, -21.5, 4.6, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(0, -17, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crossbody tote bag
  if (prop === 'tote') {
    ctx.strokeStyle = '#c9a675';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -21);
    ctx.lineTo(10, -8);
    ctx.stroke();
    ctx.fillStyle = '#f5ebd6';
    drawRoundedRect(ctx, 6, -12, 10, 12, 2);
    ctx.fill();
    ctx.strokeStyle = '#9c7848';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Neck for realistic proportion
  ctx.fillStyle = skin;
  ctx.fillRect(-3.2, -25.5, 6.4, 4.5);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(-3.2, -24.5, 6.4, 1.5);

  // Ears
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-9.6, -31, 2.1, 0, Math.PI * 2);
  ctx.arc(9.6, -31, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Earrings personal accessory
  if (accessory === 'earrings') {
    ctx.fillStyle = '#ffd86b';
    ctx.beginPath();
    ctx.arc(-9.8, -28.6, 1.4, 0, Math.PI * 2);
    ctx.arc(9.8, -28.6, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head (soft rounded oval with warm illustrated ink contour)
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -32.2, isMale ? 9.8 : 9.4, 10.2, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.25, 1.0);

  // Rosy blush cheeks for warmth
  ctx.fillStyle = isFem ? 'rgba(244, 114, 146, 0.38)' : 'rgba(230, 120, 110, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-5.2, -29.8, 2.1, 1.2, 0, 0, Math.PI * 2);
  ctx.ellipse(5.2, -29.8, 2.1, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = isMale ? 1.4 : 1.05;
  ctx.beginPath();
  ctx.moveTo(-5.2, -35.2);
  ctx.lineTo(-1.8, -35.6);
  ctx.moveTo(1.8, -35.6);
  ctx.lineTo(5.2, -35.2);
  ctx.stroke();

  // Expressive eyes with glint & natural blink
  if (blink) {
    ctx.strokeStyle = '#1e1814';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4.8, -32.4);
    ctx.lineTo(-2.0, -32.4);
    ctx.moveTo(2.0, -32.4);
    ctx.lineTo(4.8, -32.4);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1b1512';
    ctx.beginPath();
    ctx.arc(-3.4, -32.4, 1.45, 0, Math.PI * 2);
    ctx.arc(3.4, -32.4, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-3.8, -32.9, 0.55, 0, Math.PI * 2);
    ctx.arc(3.0, -32.9, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate nose hint & warm gentle smile
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.arc(0, -30.4, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isFem ? '#b84254' : '#8a4a42';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(0, -28.6, 2.5, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();

  // Glasses / sunglasses personal accessories (worn cleanly with ANY hat!)
  if (accessory === 'glasses') {
    ctx.strokeStyle = '#2b221e';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(-3.5, -32.4, 3.2, 0, Math.PI * 2);
    ctx.moveTo(-0.3, -32.4);
    ctx.lineTo(0.3, -32.4);
    ctx.arc(3.5, -32.4, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (accessory === 'sunglasses') {
    ctx.fillStyle = '#181e28';
    drawRoundedRect(ctx, -7.2, -35.2, 6.2, 4.6, 1.6);
    ctx.fill();
    drawRoundedRect(ctx, 1, -35.2, 6.2, 4.6, 1.6);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-1, -33.2);
    ctx.lineTo(1, -33.2);
    ctx.stroke();
  }

  // Front hair layer (9 distinct styles)
  ctx.fillStyle = hairColor;
  if (hairStyle === 'buzz') {
    ctx.beginPath();
    ctx.arc(0, -34.2, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -35.5, 10.2, Math.PI * 0.94, Math.PI * 2.06);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -45.5, 5.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hairStyle === 'sidepart') {
    ctx.beginPath();
    ctx.arc(0, -35.5, 10.4, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9.5, -35.5);
    ctx.quadraticCurveTo(-2, -31.5, 7, -36.5);
    ctx.lineTo(9.5, -35.5);
    ctx.closePath();
    ctx.fill();
  } else if (hairStyle === 'layered') {
    ctx.beginPath();
    ctx.arc(0, -35.5, 10.8, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    [-7, -3, 1, 5].forEach((bx) => {
      ctx.beginPath();
      ctx.moveTo(bx - 2.5, -38);
      ctx.lineTo(bx, -33.5);
      ctx.lineTo(bx + 2.5, -38);
      ctx.closePath();
      ctx.fill();
    });
  } else if (hairStyle === 'wavy') {
    ctx.beginPath();
    ctx.arc(0, -35.5, 10.8, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8.5, -32.5, 4.2, 0, Math.PI * 2);
    ctx.arc(8.5, -32.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, -35.4, 10.2, Math.PI * 0.94, Math.PI * 2.06);
    ctx.fill();
  }

  // Soft rounded ink pass around the finished front hair silhouette
  inkStroke(ctx, 1.05, 0.9);

  // Headwear / hats (8 styles)
  if (hat === 'nonla') {
    ctx.fillStyle = '#f2d99b';
    ctx.beginPath();
    ctx.moveTo(-19.5, -35.5);
    ctx.lineTo(0, -54);
    ctx.lineTo(19.5, -35.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b08948';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-13, -41.5);
    ctx.lineTo(13, -41.5);
    ctx.moveTo(-6.8, -47.5);
    ctx.lineTo(6.8, -47.5);
    ctx.stroke();
  } else if (hat === 'khanxep') {
    // Traditional Vietnamese circular folded headdress (Khăn đóng / Mấn Tết)
    ctx.fillStyle = '#8c1d2c';
    drawRoundedRect(ctx, -12, -46, 24, 9.5, 4.5);
    ctx.fill();
    ctx.strokeStyle = '#ffd86b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, -41.5);
    ctx.lineTo(11, -41.5);
    ctx.stroke();
  } else if (hat === 'beret') {
    ctx.fillStyle = '#7d2e3d';
    ctx.beginPath();
    ctx.ellipse(1.5, -42, 12.2, 5.2, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-1, -48.5, 2.2, 4);
  } else if (hat === 'cap') {
    ctx.fillStyle = '#275c94';
    ctx.beginPath();
    ctx.arc(0, -36.5, 10.6, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -37.2, 15, 3.6);
  } else if (hat === 'fedora') {
    ctx.fillStyle = '#4a3d33';
    ctx.beginPath();
    ctx.ellipse(0, -38.5, 15, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, -8.5, -47, 17, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-8.5, -40.5, 17, 2);
  } else if (hat === 'bow') {
    ctx.fillStyle = '#e05779';
    ctx.beginPath();
    ctx.ellipse(6.5, -42, 4.8, 2.8, -0.25, 0, Math.PI * 2);
    ctx.ellipse(12, -40, 4.8, 2.8, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(9.2, -41, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'headband') {
    ctx.strokeStyle = '#e65c4f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -33.5, 9.8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Handheld props (7 options)
  if (prop === 'book') {
    ctx.fillStyle = '#f8eed4';
    drawRoundedRect(ctx, 8, -17, 10.5, 12.5, 2);
    ctx.fill();
    ctx.strokeStyle = '#8c3c4b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(8, -17, 10.5, 12.5);
  } else if (prop === 'coffee') {
    ctx.fillStyle = '#fffdf7';
    drawRoundedRect(ctx, 10, -17, 7.6, 10.5, 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a25';
    ctx.fillRect(11, -14, 5.6, 3.8);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(14.5, -17);
    ctx.lineTo(16.5, -22);
    ctx.stroke();
  } else if (prop === 'umbrella') {
    ctx.strokeStyle = '#5a3d2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, -7);
    ctx.lineTo(13, -49);
    ctx.stroke();
    ctx.fillStyle = '#2f5d62';
    ctx.beginPath();
    ctx.arc(13, -45, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8eed4';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (prop === 'camera') {
    ctx.fillStyle = '#2b303a';
    drawRoundedRect(ctx, 7, -16, 12, 8.5, 2);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(13, -11.8, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (prop === 'fan') {
    // Traditional Vietnamese folding paper fan
    ctx.fillStyle = '#f7d97e';
    ctx.beginPath();
    ctx.moveTo(11, -11);
    ctx.arc(11, -11, 13, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a83c2d';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();
}

function drawAvatar(ctx, entity, name, shirt, isSelf = false, isPeer = false, appearance = null) {
  const curSpd = Math.hypot(entity.vx || 0, entity.vy || 0);
  const isMoving = curSpd > 6;
  const moveBlend = entity.moveBlend !== undefined ? entity.moveBlend : isMoving ? 1 : 0;
  // Graceful light floating stride arc that settles smoothly back to 0 when stopped
  const bob = -Math.abs(Math.sin(entity.stepPhase || 0)) * 2.4 * moveBlend;
  const lean = entity.lean || 0;
  const x = entity.x;
  const y = entity.y;

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 15 - moveBlend * 1.4, 7 - moveBlend * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isSelf || isPeer) {
    ctx.strokeStyle = isSelf ? '#f8eed4' : '#38d97c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 18, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  if (Math.abs(lean) > 0.002) {
    ctx.translate(x, y + 2);
    ctx.rotate(lean);
    ctx.translate(-x, -(y + 2));
  }
  drawAvatarFigure(
    ctx,
    x,
    y,
    bob,
    appearance || { shirt, skin: '#f2cfb3', hairColor: '#1d1815', hairStyle: 'short', hat: 'none', prop: 'none' },
    entity.stepPhase || 0,
    isMoving
  );
  ctx.restore();

  ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
  const tw = getCachedTextWidth(ctx, '600 11px "Be Vietnam Pro", sans-serif', name) + 12;
  const tallHat = appearance && ['nonla', 'khanxep', 'fedora', 'bun'].includes(appearance.hat === 'none' ? appearance.hairStyle : appearance.hat);
  const nameY = tallHat ? y - 73 : y - 64;
  ctx.fillStyle = isSelf ? 'rgba(44, 88, 93, 0.92)' : isPeer ? 'rgba(28, 108, 66, 0.92)' : 'rgba(22, 28, 36, 0.74)';
  drawRoundedRect(ctx, x - tw / 2, nameY + bob, tw, 18, 99);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, x, nameY + 9 + bob);

  // Compact "Currently Reading" badge right below avatar feet when shared publicly
  const readingText = isSelf ? getPublicReadingLabel() : isPeer && entity.reading ? entity.reading : '';
  if (readingText) {
    ctx.font = '500 10px "Be Vietnam Pro", sans-serif';
    const rw = Math.min(180, getCachedTextWidth(ctx, '500 10px "Be Vietnam Pro", sans-serif', readingText) + 12);
    ctx.fillStyle = 'rgba(248, 238, 212, 0.94)';
    drawRoundedRect(ctx, x - rw / 2, y + 14, rw, 16, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(44, 88, 93, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#1f2630';
    ctx.fillText(readingText, x, y + 22);
  }

  if (entity.bubble && entity.bubbleUntil > performance.now()) {
    ctx.font = '500 11.5px "Be Vietnam Pro", sans-serif';
    const bText = entity.bubble.length > 38 ? `${entity.bubble.slice(0, 37)}…` : entity.bubble;
    const bw = Math.min(256, getCachedTextWidth(ctx, '500 11.5px "Be Vietnam Pro", sans-serif', bText) + 18);
    const bx = x - bw / 2;
    const by = nameY - 29 + bob;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
    drawRoundedRect(ctx, bx, by, bw, 24, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 38, 48, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#1f2630';
    ctx.fillText(bText, x, by + 12);
  }
}

function drawWeatherEffects(ctx, cw, ch) {
  if (weather === 'sunny' && activeTod !== 'night') {
    // Diagonal golden sunbeams streaming across Saigon Book Street
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 340 + Math.sin(worldTime * 0.25 + i) * 35) % (cw + 220)) - 80;
      const beam = ctx.createLinearGradient(bx, 0, bx + 200, ch);
      beam.addColorStop(0, 'rgba(255, 242, 190, 0.16)');
      beam.addColorStop(1, 'rgba(255, 242, 190, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 120, 0);
      ctx.lineTo(bx + 320, ch);
      ctx.lineTo(bx + 180, ch);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (weather === 'rain') {
    // Overcast damp sheen + slanted rain streaks
    ctx.fillStyle = 'rgba(32, 48, 68, 0.18)';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(215, 232, 255, 0.52)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (const rd of rainDrops) {
      const rx = rd.x % (cw + 60);
      const ry = rd.y % (ch + 40);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - rd.len * 0.22, ry + rd.len);
    }
    ctx.stroke();
  } else if (weather === 'fog') {
    // Soft atmospheric morning/evening mist blanket
    const fogGrad = ctx.createLinearGradient(0, 0, 0, ch);
    fogGrad.addColorStop(0, 'rgba(232, 238, 244, 0.42)');
    fogGrad.addColorStop(0.5, 'rgba(220, 230, 238, 0.24)');
    fogGrad.addColorStop(1, 'rgba(232, 238, 244, 0.34)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, 0, cw, ch);
  }
}

// Keep the floating top HUD clear of the north-plaza skyline (Post Office, Cathedral & Flagpole)
const NORTH_PLAZA_ANCHOR_Y = 380;
const NORTH_PLAZA_BLEND_Y = 560;

function getStreetHudTopInset(canvas) {
  // Cache DOM measurement (~every 900ms) instead of triggering layout reflow 60 times/sec!
  const nowMs = performance.now();
  if (lastHudMeasureTs >= 0 && nowMs - lastHudMeasureTs < 900) {
    return cachedHudTopInset;
  }
  const wrap = canvas?.parentElement;
  if (!wrap) return cachedHudTopInset;
  if (!cachedHudLeftEl || !cachedHudLeftEl.isConnected) cachedHudLeftEl = wrap.querySelector('.street-hud-top-left');
  if (!cachedHudRightEl || !cachedHudRightEl.isConnected) cachedHudRightEl = wrap.querySelector('.street-hud-top-right');
  const wrapTop = wrap.getBoundingClientRect().top;
  let hudBottom = 0;
  for (const hud of [cachedHudLeftEl, cachedHudRightEl]) {
    if (!hud) continue;
    const r = hud.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) hudBottom = Math.max(hudBottom, r.bottom - wrapTop);
  }
  lastHudMeasureTs = nowMs;
  cachedHudTopInset = hudBottom > 0 ? Math.ceil(hudBottom + 24) : 0;
  return cachedHudTopInset;
}

function computeStreetCameraY(canvas, cw, ch, advanceSmooth = false) {
  const targetCamX = Math.max(0, Math.min(WORLD_W - cw, player.x - cw / 2));
  if (ch > WORLD_H) {
    const offsetX = cw > WORLD_W ? (cw - WORLD_W) / 2 : -targetCamX;
    return { camY: 0, offsetX, offsetY: (ch - WORLD_H) / 2 };
  }
  const topInset = getStreetHudTopInset(canvas);
  let targetCamY;
  if (player.y < NORTH_PLAZA_BLEND_Y) {
    const rawT = Math.max(0, (player.y - NORTH_PLAZA_ANCHOR_Y) / (NORTH_PLAZA_BLEND_Y - NORTH_PLAZA_ANCHOR_Y));
    // Smoothstep S-curve removes harsh corner kink leaving the north plaza
    const t = rawT * rawT * (3 - 2 * rawT);
    const endY = Math.min(NORTH_PLAZA_BLEND_Y - ch * 0.62, WORLD_H - ch);
    targetCamY = -topInset + (endY + topInset) * t;
  } else {
    targetCamY = Math.min(player.y - ch * 0.62, WORLD_H - ch);
  }

  // Silky exponential camera damping (snaps only on very first frame)
  if (camSmoothX === null || camSmoothY === null) {
    camSmoothX = targetCamX;
    camSmoothY = targetCamY;
  } else if (advanceSmooth) {
    const camLerp = 1 - Math.exp(-9.5 * lastFrameDt);
    camSmoothX += (targetCamX - camSmoothX) * camLerp;
    camSmoothY += (targetCamY - camSmoothY) * camLerp;
  }

  const offsetX = cw > WORLD_W ? (cw - WORLD_W) / 2 : -camSmoothX;
  return { camY: camSmoothY, offsetX, offsetY: -camSmoothY };
}

function drawAudienceNpc(ctx, a, L) {
  const playing = isStageMusicPlaying();
  const hyped = playing || a.hypeTimer > 0;
  const bounce = Math.abs(Math.sin(a.phase)) * (hyped ? 4.4 : 2.1);
  const proxy = {
    x: a.x,
    y: a.y - bounce,
    stepPhase: 0,
    bubble: a.bubble,
    bubbleUntil: a.bubbleUntil,
  };
  drawAvatar(ctx, proxy, a.name, a.shirt, false, false, a.appearance);

  // Waving glowing concert lightstick beside cheering audience member
  const wave = Math.sin(a.phase * 1.25) * 0.65;
  const hx = a.x + (a.x < EVENT_STAGE.x ? 13 : -13);
  const hy = a.y - bounce - 20;
  const tipX = hx + Math.sin(wave) * 14;
  const tipY = hy - Math.cos(wave) * 14;
  if (activeTod !== 'morning' || hyped) {
    drawGlowSprite(ctx, tipX, tipY, hyped ? 22 : 14, a.stickColor, 'rgba(255,255,255,0)');
  }
  ctx.strokeStyle = a.stickColor;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#fffef0';
  ctx.beginPath();
  ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Floating tiny music note / heart cheer sparkles while playing or hyped
  if (hyped) {
    const floatP = (worldTime * 0.8 + a.x * 0.03) % 1;
    ctx.fillStyle = a.stickColor;
    ctx.globalAlpha = (1 - floatP) * 0.85;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.floor(a.x) % 2 === 0 ? '♪' : '♥', tipX + Math.sin(floatP * 6) * 4, tipY - 8 - floatP * 16);
    ctx.globalAlpha = 1;
  }
}

function drawCatNpc(ctx, cat, L) {
  const x = cat.x;
  const y = cat.y;
  const bob = cat.sitting ? 0 : Math.abs(Math.sin(cat.stepPhase)) * 1.8;
  const dir = cat.facing || 1;
  const tailWag = Math.sin(worldTime * (cat.petTimer > 0 ? 11 : 3.2) + cat.homeX) * (cat.petTimer > 0 ? 6 : 3.2);

  // Soft contact shadow
  ctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.9})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 14, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(dir, 1);
  // Playful belly-up roll animation while enjoying belly rubs!
  if (cat.bellyTimer > 0) {
    ctx.translate(0, -10);
    ctx.rotate(Math.sin(worldTime * 11) * 0.16 + Math.PI);
  }

  // Wagging curved tail
  ctx.strokeStyle = cat.fur;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.quadraticCurveTo(-18, -10 + tailWag * 0.4, -14, -18 + tailWag);
  ctx.stroke();
  inkStroke(ctx, 1.1, 0.95);

  // Plump rounded body
  ctx.fillStyle = cat.fur;
  ctx.beginPath();
  ctx.ellipse(0, -6, 11.5, cat.sitting ? 9.5 : 7.8, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.05);

  // Cute tabby stripes / calico patch
  if (cat.patch) {
    ctx.fillStyle = cat.patch;
    ctx.beginPath();
    ctx.arc(-4, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = cat.stripe;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.lineTo(-2.5, -7);
  ctx.moveTo(0, -12);
  ctx.lineTo(1, -8);
  ctx.stroke();

  // Cream belly patch
  ctx.fillStyle = cat.belly;
  ctx.beginPath();
  ctx.ellipse(4, -3.5, 5.2, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny paws
  const stride = cat.sitting ? 0 : Math.sin(cat.stepPhase) * 2.8;
  ctx.fillStyle = cat.belly;
  ctx.beginPath();
  ctx.ellipse(-5 - stride, 1.2, 3, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(5 + stride, 1.2, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.0, 0.9);

  // Collar & lucky golden bell (Giàu & Mực!)
  ctx.strokeStyle = cat.collar;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(2, -10.5);
  ctx.quadraticCurveTo(7, -8.5, 10, -11);
  ctx.stroke();
  if (cat.bell) {
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath();
    ctx.arc(8.5, -8, 2.6, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 0.9, 0.9);
  }

  // Round adorable head & pointed ears
  ctx.fillStyle = cat.fur;
  ctx.beginPath();
  ctx.moveTo(1, -18);
  ctx.lineTo(2, -26);
  ctx.lineTo(7, -21);
  ctx.moveTo(9, -21);
  ctx.lineTo(13.5, -26);
  ctx.lineTo(14, -17);
  ctx.fill();
  inkStroke(ctx, 1.3, 1.0);
  // Pink inner ears
  ctx.fillStyle = '#f2a4b0';
  ctx.beginPath();
  ctx.moveTo(2.6, -20);
  ctx.lineTo(3, -24);
  ctx.lineTo(6, -21);
  ctx.moveTo(10, -21);
  ctx.lineTo(12.6, -24);
  ctx.lineTo(13, -19.5);
  ctx.fill();

  ctx.fillStyle = cat.fur;
  ctx.beginPath();
  ctx.arc(8, -15.5, 7.6, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.5, 1.05);

  // Expressive eyes (happy ^ ^ when petted, blinking otherwise!)
  const blink = (worldTime * 0.65 + cat.homeY) % 5.2 < 0.14;
  if (cat.petTimer > 0 || blink) {
    ctx.strokeStyle = '#241a14';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(5.8, -15.2, 1.8, Math.PI, 0);
    ctx.moveTo(9.2, -15.2);
    ctx.arc(11, -15.2, 1.8, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = cat.eye;
    ctx.beginPath();
    ctx.arc(5.8, -15.8, 1.55, 0, Math.PI * 2);
    ctx.arc(11, -15.8, 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(6.2, -16.2, 0.55, 0, Math.PI * 2);
    ctx.arc(11.4, -16.2, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny pink nose & whiskers
  ctx.fillStyle = '#eb8aa0';
  ctx.beginPath();
  ctx.arc(8.6, -13.6, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,28,22,0.45)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(2, -13.5);
  ctx.lineTo(-2.5, -14.2);
  ctx.moveTo(13, -13.5);
  ctx.lineTo(17.5, -14.2);
  ctx.stroke();

  ctx.restore();

  // Tiny ceramic food bowl & golden fish when eating!
  if (cat.eatTimer > 0) {
    const bx = x + dir * 20;
    const by = y + 3;
    ctx.fillStyle = '#e8dfd0';
    ctx.beginPath();
    ctx.ellipse(bx, by, 8.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.1, 0.9);
    ctx.fillStyle = '#e58e3e';
    ctx.beginPath();
    ctx.ellipse(bx, by - 1, 5.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    const lift = (3.6 - cat.eatTimer) * 7;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐟', bx, by - 10 - (lift % 18));
  }

  // Camera shutter flash ring when taking a cat photo!
  if (cat.flashTimer > 0) {
    const p = 1 - cat.flashTimer / 0.65;
    drawGlowSprite(ctx, x, y - 14, 34 + p * 26, `rgba(255, 255, 255, ${(cat.flashTimer * 1.1).toFixed(2)})`, 'rgba(255,255,255,0)');
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📸', x + 14, y - 28 - p * 8);
  }

  // Floating tiny hearts when petted or belly-rubbed
  if (cat.bellyTimer > 0) {
    const lift = (3.6 - cat.bellyTimer) * 10;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💕', x - 4, y - 32 - (lift % 22));
  } else if (cat.petTimer > 0) {
    const lift = (2.6 - cat.petTimer) * 10;
    ctx.fillStyle = `rgba(235, 76, 118, ${Math.min(1, cat.petTimer).toFixed(2)})`;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', x + 4, y - 30 - lift);
  }

  // Crisp compact cat nameplate (golden highlight badge for Giàu!)
  const isGiau = cat.id === 'cat_giau';
  const label = isGiau ? `🐾 ${cat.name} ★` : `🐾 ${cat.name}`;
  const fontName = 'bold 9.5px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.font = fontName;
  const tw = getCachedTextWidth(ctx, fontName, label);
  const pw = tw + 11;
  const py = y - 40;
  ctx.fillStyle = isGiau ? 'rgba(130, 58, 12, 0.92)' : 'rgba(28, 34, 42, 0.84)';
  drawRoundedRect(ctx, x - pw / 2, py, pw, 15, 7.5);
  ctx.fill();
  if (isGiau) {
    ctx.strokeStyle = '#ffd25e';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.fillStyle = isGiau ? '#fff2b8' : '#faf6ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, py + 7.6);

  // Speech / meow bubble
  if (cat.bubble && performance.now() < cat.bubbleUntil) {
    const bubbleFont = '10.5px "Be Vietnam Pro", system-ui, sans-serif';
    const bw = Math.min(200, getCachedTextWidth(ctx, bubbleFont, cat.bubble) + 16);
    const by = py - 24;
    ctx.fillStyle = 'rgba(255, 252, 244, 0.96)';
    drawRoundedRect(ctx, x - bw / 2, by, bw, 20, 8);
    ctx.fill();
    ctx.strokeStyle = isGiau ? '#d98c24' : 'rgba(40,32,24,0.28)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#2d261f';
    ctx.font = '10.5px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cat.bubble, x, by + 10.2);
  }
}

function drawSkyBackdrop(ctx, cw, ch, nowDate) {
  const t = worldTime;
  const skyBandH = Math.min(ch * 0.42, 280);

  // 1. Twinkling starry sky + shooting star (night & soft fade at sunset)
  if (activeTod === 'night' || activeTod === 'sunset') {
    const starVis = activeTod === 'night' ? (weather === 'rain' ? 0.25 : 0.95) : 0.3;
    for (const s of STARS) {
      const tw = 0.45 + 0.55 * Math.sin(t * s.tw + s.ph);
      const sx = s.u * cw;
      const sy = s.v * skyBandH;
      const alpha = starVis * tw;
      ctx.fillStyle = `rgba(255, 250, 228, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
      if (s.size > 1.7 && tw > 0.72) {
        ctx.strokeStyle = `rgba(255, 252, 236, ${(alpha * 0.6).toFixed(2)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(sx - 4, sy);
        ctx.lineTo(sx + 4, sy);
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx, sy + 4);
        ctx.stroke();
      }
    }
    if (shootingStar.active) {
      const p = shootingStar.life / shootingStar.maxLife;
      const fade = Math.sin(p * Math.PI);
      const sx = shootingStar.x * cw;
      const sy = shootingStar.y * ch;
      const grad = ctx.createLinearGradient(sx, sy, sx - 64, sy - 28);
      grad.addColorStop(0, `rgba(255, 252, 232, ${(fade * 0.95).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(255, 252, 232, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 64, sy - 28);
      ctx.stroke();
    }
  }

  // 2. Radiant Sun (day/sunset) or Silver Crescent Moon (night)
  if (weather !== 'rain') {
    if (activeTod === 'morning') {
      let prog = 0.62;
      if (timeMode === 'auto' && nowDate) {
        const hrs = nowDate.getHours() + nowDate.getMinutes() / 60;
        prog = Math.max(0.08, Math.min(0.92, (hrs - 5.5) / 11));
      }
      const sunX = cw * (0.18 + prog * 0.64);
      const sunY = skyBandH * (0.58 - Math.sin(prog * Math.PI) * 0.34);
      drawGlowSprite(ctx, sunX, sunY, 94, 'rgba(255, 240, 170, 0.55)', 'rgba(255, 224, 120, 0)');
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (activeTod === 'sunset') {
      const sunX = cw * 0.78;
      const sunY = skyBandH * 0.62;
      drawGlowSprite(ctx, sunX, sunY, 120, 'rgba(255, 174, 102, 0.62)', 'rgba(255, 118, 76, 0)');
      const sGrad = ctx.createLinearGradient(sunX, sunY - 28, sunX, sunY + 28);
      sGrad.addColorStop(0, '#fff0b3');
      sGrad.addColorStop(1, '#ff8552');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const moonX = cw * 0.44;
      const moonY = skyBandH * 0.28;
      drawGlowSprite(ctx, moonX, moonY, 82, 'rgba(220, 236, 255, 0.44)', 'rgba(180, 210, 255, 0)');
      ctx.fillStyle = '#f5f7ff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
      ctx.fill();
      // Subtle crescent shadow bite
      ctx.fillStyle = '#18243f';
      ctx.beginPath();
      ctx.arc(moonX + 7, moonY - 3, 17, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Layered smoothly floating clouds with gentle orbital pivot (zero jerking!)
  const tone =
    weather === 'rain'
      ? { light: 'rgba(128,142,162,0.88)', shade: 'rgba(72,84,102,0.65)' }
      : CLOUD_TONES[activeTod] || CLOUD_TONES.morning;
  for (const cl of CLOUDS) {
    const cx = (cl.px - 0.16) * cw + Math.cos(cl.orbitPhase) * cl.orbitRx;
    const cy = cl.y * skyBandH + 14 + Math.sin(cl.orbitPhase) * cl.orbitRy;
    const tilt = Math.sin(cl.orbitPhase * 0.7) * 0.025;
    const puffs = CLOUD_SHAPES[cl.v] || CLOUD_SHAPES[0];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(cl.s * 0.72, cl.s * 0.62);
    ctx.fillStyle = tone.shade;
    ctx.beginPath();
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(px + pr, py + 5);
      ctx.arc(px, py + 5, pr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = tone.light;
    ctx.beginPath();
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  // 4. Flying swallows / doves soaring gracefully across the sky
  if (weather !== 'rain') {
    const birdColor = activeTod === 'night' ? 'rgba(200, 214, 240, 0.45)' : activeTod === 'sunset' ? '#4a2a38' : '#2d3b4c';
    ctx.strokeStyle = birdColor;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    for (const b of SKY_BIRDS) {
      const bx = b.u * cw;
      const by = b.v * skyBandH + Math.sin(t * 1.4 + b.wingPhase * 0.3) * 6;
      const flap = Math.sin(b.wingPhase) * b.size * 0.72;
      ctx.beginPath();
      ctx.moveTo(bx - b.size, by + flap);
      ctx.quadraticCurveTo(bx - b.size * 0.45, by - 3.5, bx, by);
      ctx.quadraticCurveTo(bx + b.size * 0.45, by - 3.5, bx + b.size, by + flap);
      ctx.stroke();
    }
  }
}

function renderFrame() {
  if (!cachedCanvas) {
    cachedCanvas = $('#streetCanvas');
    cachedCtx = cachedCanvas ? cachedCanvas.getContext('2d') : null;
  }
  const canvas = cachedCanvas;
  const ctx = cachedCtx;
  if (!canvas || !ctx) return;

  const freshDate = syncRealtimeClock();
  if (freshDate) cachedNowDate = freshDate;
  const nowDate = cachedNowDate;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth || 800;
  const ch = canvas.clientHeight || 560;
  const targetW = Math.round(cw * dpr);
  const targetH = Math.round(ch * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  const L = LIGHTING[activeTod] || LIGHTING.morning;

  const sky = ctx.createLinearGradient(0, 0, 0, ch);
  sky.addColorStop(0, L.skyTop);
  sky.addColorStop(1, L.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, cw, ch);

  // Live sky layer: stars, shooting star, sun/moon, drifting clouds & flying birds
  drawSkyBackdrop(ctx, cw, ch, nowDate);

  // Camera: when the player is on the north plaza, keep the whole landmark skyline (including the
  // Cathedral crosses at y = -18) framed below the floating HUD; blend smoothly into regular follow.
  const { offsetX, offsetY } = computeStreetCameraY(canvas, cw, ch, true);
  const viewTop = -offsetY - 140;
  const viewBottom = -offsetY + ch + 140;

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Pre-rendered static ground, brick avenue, rounded stage plaza, corner flowerbeds,
  // stone curbs, gate plinths, benches & planters (1 GPU blit per frame instead of ~250 calls!)
  drawStaticGroundSlice(ctx, `${activeTod}|${L.brickA}|${L.sidewalk}`, viewTop, viewBottom, (sctx) => {
    sctx.fillStyle = L.sidewalk;
    sctx.fillRect(0, ROAD_TOP - 36, WORLD_W, WORLD_H - ROAD_TOP + 36);

    const brickPat = getBrickPattern(sctx, L.brickA, L.brickB);
    sctx.fillStyle = brickPat || L.brickA;
    sctx.fillRect(ROAD_LEFT, ROAD_TOP - 12, ROAD_RIGHT - ROAD_LEFT, ROAD_BOTTOM - ROAD_TOP + 100);

    const pzX = STAGE_PLAZA_LEFT;
    const pzY = STAGE_PLAZA_TOP;
    const pzW = STAGE_PLAZA_RIGHT - STAGE_PLAZA_LEFT;
    const pzH = STAGE_PLAZA_BOTTOM - STAGE_PLAZA_TOP;
    const pzR = 54;
    sctx.fillStyle = `rgba(0,0,0,${L.shadowAlpha * 0.45})`;
    drawRoundedRect(sctx, pzX + 2, pzY + 6, pzW, pzH, pzR);
    sctx.fill();
    sctx.fillStyle = activeTod === 'night' ? '#8c8374' : '#e6dccb';
    drawRoundedRect(sctx, pzX - 8, pzY - 8, pzW + 16, pzH + 16, pzR + 8);
    sctx.fill();
    inkStroke(sctx, 2, 1.0);
    sctx.save();
    drawRoundedRect(sctx, pzX, pzY, pzW, pzH, pzR);
    sctx.clip();
    sctx.fillStyle = brickPat || L.brickA;
    sctx.fillRect(pzX, pzY, pzW, pzH);
    sctx.strokeStyle = activeTod === 'night' ? 'rgba(240,224,180,0.16)' : 'rgba(255,248,230,0.42)';
    sctx.lineWidth = 3;
    sctx.beginPath();
    sctx.ellipse(EVENT_STAGE.x, EVENT_STAGE.y + 42, 310, 92, 0, 0, Math.PI * 2);
    sctx.stroke();
    sctx.restore();

    const stageGardens = [
      { x: pzX + 28, y: pzY + 26, w: 86, h: 40, palette: ['#f4c430', '#ff8fab', '#fff3f7'] },
      { x: pzX + pzW - 114, y: pzY + 26, w: 86, h: 40, palette: ['#f4c430', '#ff8fab', '#fff3f7'] },
      { x: pzX + 28, y: pzY + pzH - 64, w: 86, h: 40, palette: ['#ff9ebb', '#ffd166', '#c5a3f0'] },
      { x: pzX + pzW - 114, y: pzY + pzH - 64, w: 86, h: 40, palette: ['#ff9ebb', '#ffd166', '#c5a3f0'] },
    ];
    for (let i = 0; i < stageGardens.length; i++) {
      const sg = stageGardens[i];
      sctx.fillStyle = activeTod === 'night' ? '#8c8374' : '#e6dccb';
      drawRoundedRect(sctx, sg.x, sg.y, sg.w, sg.h, 18);
      sctx.fill();
      inkStroke(sctx, 1.4, 0.9);
      sctx.fillStyle = activeTod === 'night' ? '#244d34' : '#3e844a';
      drawRoundedRect(sctx, sg.x + 5, sg.y + 5, sg.w - 10, sg.h - 10, 14);
      sctx.fill();
      for (let f = 0; f < 6; f++) {
        const fx = sg.x + 18 + (f % 3) * 24;
        const fy = sg.y + 14 + Math.floor(f / 3) * 12;
        sctx.fillStyle = sg.palette[(f + i) % sg.palette.length];
        sctx.beginPath();
        sctx.arc(fx, fy, 4, 0, Math.PI * 2);
        sctx.fill();
        sctx.fillStyle = '#fff5bf';
        sctx.beginPath();
        sctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
        sctx.fill();
      }
    }

    sctx.fillStyle = '#a69882';
    sctx.fillRect(ROAD_LEFT - 8, ROAD_TOP - 12, 8, STAGE_PLAZA_TOP - (ROAD_TOP - 12));
    sctx.fillRect(ROAD_RIGHT, ROAD_TOP - 12, 8, STAGE_PLAZA_TOP - (ROAD_TOP - 12));
    sctx.fillRect(ROAD_LEFT - 8, STAGE_PLAZA_BOTTOM + 8, 8, ROAD_BOTTOM - STAGE_PLAZA_BOTTOM + 80);
    sctx.fillRect(ROAD_RIGHT, STAGE_PLAZA_BOTTOM + 8, 8, ROAD_BOTTOM - STAGE_PLAZA_BOTTOM + 80);

    for (const g of STREET_GATES) drawBookStreetGateBase(sctx, g, L);
    for (const b of BENCHES) drawBench(sctx, b);
    for (const p of PLANTERS) drawPlanter(sctx, p, L);
  });

  // Rain puddle ripples on the wet brick road (culled to visible viewport)
  if (weather === 'rain') {
    for (const pd of puddles) {
      if (pd.y < viewTop || pd.y > viewBottom) continue;
      const r = ((worldTime * 1.4 + pd.phase) % 1) * pd.maxR;
      const alpha = 1 - r / pd.maxR;
      ctx.strokeStyle = `rgba(225, 240, 255, ${(alpha * 0.55).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(pd.x, pd.y, r * 1.3, r * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (walkTarget) {
    ctx.strokeStyle = 'rgba(248, 238, 212, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(walkTarget.x, walkTarget.y, 10 + Math.sin(worldTime * 8) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Historic Saigon skyline landmarks & flower garden park at north plaza (culled when scrolled south)
  if (viewTop < 560) {
    drawFlowerGardenPark(ctx, L);
  }
  if (viewTop < 420) {
    drawNotreDameCathedral(ctx, L);
    drawPostOfficeLandmark(ctx, L, nowDate);
    drawThuNguFlagpole(ctx, L);
  }
  for (const k of KIOSKS) {
    if (k.y + 90 >= viewTop && k.y - 90 <= viewBottom) {
      drawKiosk(ctx, k, L, Boolean(activeTarget && activeTarget.kind === 'kiosk' && activeTarget.ref.id === k.id));
    }
  }
  if (EVENT_STAGE.y + 160 >= viewTop && EVENT_STAGE.y - 190 <= viewBottom) {
    drawEventStage(ctx, L, Boolean(activeTarget && activeTarget.kind === 'stage'));
  }

  // Reuse a single pre-allocated array for depth sorting (zero GC churn per frame!)
  reusableDrawables.length = 0;
  if (CATHEDRAL_FOUNTAIN.y + 40 >= viewTop && CATHEDRAL_FOUNTAIN.y - 70 <= viewBottom) {
    reusableDrawables.push({ y: CATHEDRAL_FOUNTAIN.y + 6, kind: 'fountain', ref: CATHEDRAL_FOUNTAIN });
  }
  for (const st of STATUES) {
    if (st.y + 20 >= viewTop && st.y - 70 <= viewBottom) reusableDrawables.push({ y: st.y + 4, kind: 'statue', ref: st });
  }
  for (const ps of PARASOLS) {
    if (ps.y + 30 >= viewTop && ps.y - 60 <= viewBottom) reusableDrawables.push({ y: ps.y + 6, kind: 'parasol', ref: ps });
  }
  for (const tb of CAFE_TABLES) {
    if (tb.y >= viewTop && tb.y <= viewBottom) reusableDrawables.push({ y: tb.y, kind: 'table', ref: tb });
  }
  if (tetDecorEnabled) {
    for (const tt of TET_TREES) {
      if (tt.y + 30 >= viewTop && tt.y - 80 <= viewBottom) reusableDrawables.push({ y: tt.y + 8, kind: 'tet', ref: tt });
    }
  }
  for (const n of npcs) {
    if (n.y + 30 >= viewTop && n.y - 80 <= viewBottom) reusableDrawables.push({ y: n.y, kind: 'npc', ref: n });
  }
  for (const a of stageAudience) {
    if (a.y + 30 >= viewTop && a.y - 80 <= viewBottom) reusableDrawables.push({ y: a.y, kind: 'audience', ref: a });
  }
  for (const c of cats) {
    if (c.y + 20 >= viewTop && c.y - 50 <= viewBottom) reusableDrawables.push({ y: c.y + 2, kind: 'cat', ref: c });
  }
  for (const p of peers.values()) {
    if (p.y + 30 >= viewTop && p.y - 80 <= viewBottom) reusableDrawables.push({ y: p.y, kind: 'peer', ref: p });
  }
  reusableDrawables.push({ y: player.y, kind: 'player', ref: player });
  for (const l of LAMPS) {
    if (l.y + 110 >= viewTop && l.y - 130 <= viewBottom) reusableDrawables.push({ y: l.y, kind: 'lamp', ref: l });
  }
  for (const t of TREES) {
    if (t.y + t.r + 30 >= viewTop && t.y - t.r - 40 <= viewBottom) reusableDrawables.push({ y: t.y + 10, kind: 'tree', ref: t });
  }

  reusableDrawables.sort((a, b) => a.y - b.y);
  for (let i = 0; i < reusableDrawables.length; i++) {
    const d = reusableDrawables[i];
    if (d.kind === 'fountain') drawCathedralFountain(ctx, d.ref, L);
    else if (d.kind === 'statue') drawStatue(ctx, d.ref, L);
    else if (d.kind === 'parasol') drawParasolSet(ctx, d.ref, L);
    else if (d.kind === 'table') drawCafeTable(ctx, d.ref, L);
    else if (d.kind === 'tet') drawTetBlossomTree(ctx, d.ref, L);
    else if (d.kind === 'npc') drawAvatar(ctx, d.ref, d.ref.name, d.ref.shirt, false, false, d.ref.appearance || null);
    else if (d.kind === 'audience') drawAudienceNpc(ctx, d.ref, L);
    else if (d.kind === 'cat') drawCatNpc(ctx, d.ref, L);
    else if (d.kind === 'peer') drawAvatar(ctx, d.ref, d.ref.name, d.ref.shirt, false, true, d.ref.appearance || null);
    else if (d.kind === 'player') drawAvatar(ctx, player, getPlayerName(), playerAppearance.shirt, true, false, playerAppearance);
    else if (d.kind === 'lamp') drawLamp(ctx, d.ref, L);
    else drawTree(ctx, d.ref, L);
  }

  // Overhead Vietnamese flag bunting ropes & welcome gate arches above avatars
  drawFlagBunting(ctx);
  for (const g of STREET_GATES) {
    if (g.y + 40 >= viewTop && g.y - 140 <= viewBottom) drawBookStreetGateArch(ctx, g, L);
  }

  // Floating player-to-player reaction emoji bursts
  if (socialFx.length > 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const fx of socialFx) {
      const alpha = Math.max(0, 1 - fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `${Math.round(fx.size)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.fillText(fx.emoji, fx.x, fx.y);
      ctx.restore();
    }
  }

  // Drifting fog mist bands inside world coordinates (cached glow sprites)
  if (weather === 'fog') {
    for (const fb of fogBands) {
      if (fb.y + fb.h < viewTop || fb.y - fb.h > viewBottom) continue;
      ctx.save();
      ctx.translate(fb.x, fb.y);
      ctx.scale(fb.w / (fb.h * 2), 1);
      drawGlowSprite(ctx, 0, 0, fb.h, 'rgba(240, 246, 252, 0.34)', 'rgba(240, 246, 252, 0)');
      ctx.restore();
    }
  }

  // Gentle falling leaves & graceful curved wind breeze streaks (culled)
  if (weather !== 'rain') {
    const streakAlpha = (0.14 + Math.min(0.24, windNow * 0.18)) * (activeTod === 'night' ? 0.55 : 1);
    ctx.strokeStyle = activeTod === 'night' ? `rgba(210, 228, 255, ${streakAlpha.toFixed(2)})` : `rgba(255, 252, 240, ${streakAlpha.toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const ws of windStreaks) {
      if (ws.y + 30 < viewTop || ws.y - 30 > viewBottom) continue;
      const sway = Math.sin(worldTime * 2.2 + ws.phase) * ws.lift;
      ctx.beginPath();
      ctx.moveTo(ws.x, ws.y);
      ctx.quadraticCurveTo(ws.x + ws.len * 0.5, ws.y - sway, ws.x + ws.len, ws.y + sway * 0.3);
      ctx.stroke();
    }
    for (const lf of leaves) {
      if (lf.y < viewTop || lf.y > viewBottom) continue;
      ctx.fillStyle = lf.color;
      ctx.beginPath();
      ctx.ellipse(lf.x, lf.y, lf.size, lf.size * 0.5, worldTime + lf.phase, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Lighting & weather screen-space overlays
  ctx.fillStyle = L.tint;
  ctx.fillRect(0, 0, cw, ch);
  drawWeatherEffects(ctx, cw, ch);

  // Festive multi-colour fireworks (additive light layer on top of daylight/night)
  renderFireworks(ctx, cw, ch);

  ctx.restore();
}

function loop(ts) {
  if (!running) return;
  if (document.hidden) {
    lastTs = ts;
    rafId = requestAnimationFrame(loop);
    return;
  }
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  lastFrameDt = dt;
  update(dt);
  const streetCanvas = cachedCanvas || $('#streetCanvas');
  updateFireworks(
    dt,
    streetCanvas?.clientWidth || 800,
    streetCanvas?.clientHeight || 560
  );
  renderFrame();
  rafId = requestAnimationFrame(loop);
}

function canvasPointToWorld(clientX, clientY) {
  const canvas = $('#streetCanvas');
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;
  const cw = rect.width;
  const ch = rect.height;
  const { offsetX, offsetY } = computeStreetCameraY(canvas, cw, ch);
  return { x: sx - offsetX, y: sy - offsetY };
}

function bindStreetEvents() {
  if (initialized) return;
  initialized = true;

  $('#streetCanvas')?.addEventListener('pointerdown', (e) => {
    const pt = canvasPointToWorld(e.clientX, e.clientY);
    if (!pt) return;
    for (const k of KIOSKS) {
      if (pt.x >= k.x - k.w / 2 && pt.x <= k.x + k.w / 2 && pt.y >= k.y - k.h / 2 && pt.y <= k.y + k.h / 2) {
        openKioskDrawer(k);
        return;
      }
    }
    if (
      pt.x >= EVENT_STAGE.x - EVENT_STAGE.w / 2 &&
      pt.x <= EVENT_STAGE.x + EVENT_STAGE.w / 2 &&
      pt.y >= EVENT_STAGE.y - EVENT_STAGE.h / 2 - 90 &&
      pt.y <= EVENT_STAGE.y + EVENT_STAGE.h / 2
    ) {
      openStageDrawer();
      return;
    }
    for (const a of stageAudience) {
      if (Math.hypot(pt.x - a.x, pt.y - (a.y - 16)) < 30) {
        for (const peer of stageAudience) {
          peer.hypeTimer = 5;
          peer.bubble = '';
          peer.bubbleUntil = 0;
        }
        showBubble(a, a.cheers[Math.floor(Math.random() * a.cheers.length)], 3600);
        showBubble(player, '👏 Hò reo cổ vũ hết mình!!', 3200);
        return;
      }
    }
    for (const p of peers.values()) {
      if (Math.hypot(pt.x - p.x, pt.y - (p.y - 18)) < 36) {
        openPeerDrawer(p);
        return;
      }
    }
    for (const c of cats) {
      if (Math.hypot(pt.x - c.x, pt.y - (c.y - 12)) < 28) {
        openCatDrawer(c);
        return;
      }
    }
    for (const n of npcs) {
      if (Math.hypot(pt.x - n.x, pt.y - (n.y - 16)) < 34) {
        openNpcDrawer(n);
        return;
      }
    }
    // During a fireworks show, tapping the upper sky fires an extra shell toward that spot
    if (isFireworksShowRunning()) {
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.height > 0 && (e.clientY - rect.top) / rect.height < 0.55) {
        launchFireworkAt(
          (e.clientX - rect.left) / Math.max(1, rect.width),
          (e.clientY - rect.top) / rect.height
        );
        return;
      }
    }
    closeStreetDrawer();
    const clickY = Math.max(ROAD_TOP + 22, Math.min(ROAD_BOTTOM, pt.y));
    const clickBounds = getRoadBoundsAtY(clickY);
    const nextWalk = {
      x: Math.max(clickBounds.left + 14, Math.min(clickBounds.right - 14, pt.x)),
      y: clickY,
    };
    resolveStageCollision(nextWalk, 18);
    resolveFountainCollision(nextWalk, 10);
    walkTarget = nextWalk;
  });

  window.addEventListener('keydown', (e) => {
    if (!running) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    } else if ((e.code === 'KeyE' || e.code === 'Space') && activeTarget) {
      e.preventDefault();
      triggerInteract();
    } else if (e.code === 'Escape' && drawerOpen) {
      closeStreetDrawer();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  $('#btnStreetInteract')?.addEventListener('click', triggerInteract);
  $('#btnCloseStreetDrawer')?.addEventListener('click', closeStreetDrawer);

  $$('#streetTimeSwitch [data-tod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      timeMode = btn.dataset.tod;
      syncRealtimeClock();
      $$('#streetTimeSwitch [data-tod]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  $$('#streetWeatherSwitch [data-weather]').forEach((btn) => {
    btn.addEventListener('click', () => {
      weather = btn.dataset.weather;
      $$('#streetWeatherSwitch [data-weather]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  $('#btnStreetStage')?.addEventListener('click', () => {
    walkTarget = { x: EVENT_STAGE.x, y: 1696 };
    openStageDrawer();
  });

  $('#btnStreetCathedral')?.addEventListener('click', () => {
    closeStreetDrawer();
    walkTarget = { x: 610, y: 472 };
    showBubble(player, '⛪ Ngắm Nhà thờ Đức Bà & đài phun nước!', 3400);
  });

  $('#btnStreetFireworks')?.addEventListener('click', () => {
    primeFireworkAudio();
    const mode = startFireworksShow();
    if (mode === 'salute') {
      launchHappyNewYearFireworks();
    }
    showBubble(
      player,
      mode === 'salute'
        ? '🎇 Chúc mừng năm mới — Happy New Year 2027!'
        : '🎆 Happy New Year! Pháo hoa mừng năm mới rực rỡ!',
      4400
    );
  });

function renderAvatarPreview() {
  const c = $('#avatarPreviewCanvas');
  if (!c || !draftAppearance) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, c.width, c.height);

  // Subtle floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(c.width / 2, 194, 46, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c.width / 2, 186);
  ctx.scale(2.65, 2.65);
  drawAvatarFigure(ctx, 0, 0, 0, draftAppearance, worldTime * 2, false);
  ctx.restore();

  const nameEl = $('#avatarPreviewName');
  if (nameEl) nameEl.textContent = draftAppearance.displayName || getPlayerName();

  $$('#avatarGenderGroup .spine-align-btn').forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.gender === draftAppearance.gender))
  );
  $$('#avatarSkinSwatches .color-swatch-btn').forEach((b) =>
    b.classList.toggle('avatar-swatch-active', b.dataset.color === draftAppearance.skin)
  );
  $$('#avatarHairSwatches .color-swatch-btn').forEach((b) =>
    b.classList.toggle('avatar-swatch-active', b.dataset.color === draftAppearance.hairColor)
  );
  $$('#avatarShirtSwatches .color-swatch-btn').forEach((b) =>
    b.classList.toggle('avatar-swatch-active', b.dataset.color === draftAppearance.shirt)
  );
  $$('#avatarPantsSwatches .color-swatch-btn').forEach((b) =>
    b.classList.toggle('avatar-swatch-active', b.dataset.color === draftAppearance.pants)
  );
  $$('#avatarPropGroup .spine-align-btn').forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.prop === draftAppearance.prop))
  );
}

function buildSwatchButtons(containerSel, colors, onPick) {
  const host = $(containerSel);
  if (!host) return;
  host.replaceChildren(
    ...colors.map((hex) =>
      el('button', {
        type: 'button',
        className: 'color-swatch-btn',
        style: `background:${hex}`,
        dataset: { color: hex },
        'aria-label': hex,
        title: hex,
        onClick: () => onPick(hex),
      })
    )
  );
}

function openAvatarStudio() {
  draftAppearance = { ...playerAppearance };
  $('#avatarNameInput').value = draftAppearance.displayName;
  if ($('#avatarOutfitSelect')) $('#avatarOutfitSelect').value = draftAppearance.outfit;
  $('#avatarHairStyleSelect').value = draftAppearance.hairStyle;
  $('#avatarHatSelect').value = draftAppearance.hat;
  if ($('#avatarAccessorySelect')) $('#avatarAccessorySelect').value = draftAppearance.accessory;

  buildSwatchButtons('#avatarSkinSwatches', SKIN_COLORS, (hex) => {
    draftAppearance.skin = hex;
    renderAvatarPreview();
  });
  buildSwatchButtons('#avatarHairSwatches', HAIR_COLORS, (hex) => {
    draftAppearance.hairColor = hex;
    renderAvatarPreview();
  });
  buildSwatchButtons('#avatarShirtSwatches', SHIRT_COLORS, (hex) => {
    draftAppearance.shirt = hex;
    renderAvatarPreview();
  });
  buildSwatchButtons('#avatarPantsSwatches', PANTS_COLORS, (hex) => {
    draftAppearance.pants = hex;
    renderAvatarPreview();
  });

  renderAvatarPreview();
  openDialogSafe($('#dlgAvatar'));
}

  $('#btnStreetAvatarColor')?.addEventListener('click', openAvatarStudio);
  $('#avatarNameInput')?.addEventListener('input', (e) => {
    if (!draftAppearance) return;
    draftAppearance.displayName = e.target.value.slice(0, 24);
    renderAvatarPreview();
  });
  $$('#avatarGenderGroup .spine-align-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draftAppearance) return;
      draftAppearance.gender = btn.dataset.gender;
      renderAvatarPreview();
    });
  });
  $('#avatarOutfitSelect')?.addEventListener('change', (e) => {
    if (!draftAppearance) return;
    draftAppearance.outfit = e.target.value;
    renderAvatarPreview();
  });
  $('#avatarHairStyleSelect')?.addEventListener('change', (e) => {
    if (!draftAppearance) return;
    draftAppearance.hairStyle = e.target.value;
    renderAvatarPreview();
  });
  $('#avatarHatSelect')?.addEventListener('change', (e) => {
    if (!draftAppearance) return;
    draftAppearance.hat = e.target.value;
    renderAvatarPreview();
  });
  $('#avatarAccessorySelect')?.addEventListener('change', (e) => {
    if (!draftAppearance) return;
    draftAppearance.accessory = e.target.value;
    renderAvatarPreview();
  });
  $$('#avatarPropGroup .spine-align-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!draftAppearance) return;
      draftAppearance.prop = btn.dataset.prop;
      renderAvatarPreview();
    });
  });
  $('#btnAvatarRandom')?.addEventListener('click', () => {
    if (!draftAppearance) return;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    draftAppearance.gender = pick(GENDERS);
    draftAppearance.outfit = pick(OUTFITS);
    draftAppearance.skin = pick(SKIN_COLORS);
    draftAppearance.hairColor = pick(HAIR_COLORS);
    draftAppearance.hairStyle = pick(HAIR_STYLES);
    draftAppearance.shirt = pick(SHIRT_COLORS);
    draftAppearance.pants = pick(PANTS_COLORS);
    draftAppearance.hat = pick(HAT_STYLES);
    draftAppearance.accessory = pick(ACCESSORY_STYLES);
    draftAppearance.prop = pick(PROP_STYLES);
    if ($('#avatarOutfitSelect')) $('#avatarOutfitSelect').value = draftAppearance.outfit;
    $('#avatarHairStyleSelect').value = draftAppearance.hairStyle;
    $('#avatarHatSelect').value = draftAppearance.hat;
    if ($('#avatarAccessorySelect')) $('#avatarAccessorySelect').value = draftAppearance.accessory;
    renderAvatarPreview();
  });
  $('#btnAvatarSave')?.addEventListener('click', () => {
    if (!draftAppearance) return;
    playerAppearance = normalizeAppearance(draftAppearance);
    saveAppearance(playerAppearance);
    const dot = $('#streetAvatarDot');
    if (dot) dot.style.background = playerAppearance.shirt;
    broadcast({ type: 'pos', ...getLocalPresenceState() });
    realtimeClient?.trackPresence();
    if ($('#dlgAvatar')?.open) $('#dlgAvatar').close();
  });

  $$('.street-emote-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msg = btn.dataset.emote || '👋';
      showBubble(player, msg, 4500);
      broadcast({ type: 'chat', text: msg });
    });
  });

  $('#streetChatForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#streetChatInput');
    if (!input) return;
    const txt = input.value.trim();
    if (!txt) return;
    input.value = '';
    showBubble(player, txt, 5200);
    broadcast({ type: 'chat', text: txt });
  });

  window.addEventListener('beforeunload', () => {
    broadcast({ type: 'bye' });
    realtimeClient?.disconnect();
  });
}

export function startBookStreet() {
  bindStreetEvents();
  setupBroadcastChannel();
  syncRealtimeClock();
  updateOnlineBadge();
  initFireworks({ onLaunch: playFireworkLaunch, onBurst: playFireworkBurst });
  // Unlock Web Audio so the hourly bell and scheduled fireworks have sound
  primeFireworkAudio();
  const dot = $('#streetAvatarDot');
  if (dot) dot.style.background = playerAppearance.shirt;
  if (running) return;
  running = true;
  lastTs = 0;
  resumeActiveScheduledShow(new Date());
  rafId = requestAnimationFrame(loop);
}

export function stopBookStreet() {
  running = false;
  keys.clear();
  stopStageMusic();
  stopFireworks();
  stopChurchBell();
  realtimeClient?.disconnect();
  peers.clear();
  knownJoinedIds.clear();
  socialFx.length = 0;
  bellStrikes = [];
  bellSwing = 0;
  bellRingGlow = 0;
  scheduleReady = false;
  lastScheduleMs = 0;
  fireworksBtnActive = false;
  cachedFireworksBtn = $('#btnStreetFireworks');
  cachedFireworksBtn?.classList.remove('is-active');
  cachedFireworksBtn?.setAttribute('aria-pressed', 'false');
  $('#btnStreetStage')?.classList.remove('is-playing');
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  closeStreetDrawer();
}
