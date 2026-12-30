/* =====================================================================
   Notestory — Built-in Book Street Stage Music Engine (Web Audio API)
   100% offline, zero external MP3 dependencies.
   Upgraded with a DynamicsCompressor limiter, warm bassline, layered
   chords, expressive lead plucks, soft percussion pulse, and proper
   browser AudioContext unlock/resume handling for crystal-clear audio.
   ===================================================================== */

export const STAGE_TRACKS = {
  acoustic: {
    id: 'acoustic',
    label: 'Sài Gòn Sáng (Acoustic)',
    bpm: 88,
    wave: 'triangle',
    bass: [130.81, 110.0, 87.31, 98.0],
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0],  // G6
    ],
    melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0,
             523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25],
  },
  tet: {
    id: 'tet',
    label: 'Xuân Đường Sách (Lễ hội Tết)',
    style: 'tet',
    bpm: 96,
    wave: 'triangle',
    // Warm Vietnamese pentatonic spring melody (C - D - E - G - A)
    bass: [130.81, 146.83, 196.0, 130.81],
    chords: [
      [261.63, 329.63, 392.0], // C
      [293.66, 392.0, 440.0],  // Dm/G color
      [392.0, 493.88, 587.33], // G
      [261.63, 329.63, 392.0], // C
    ],
    melody: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
             523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 783.99, 523.25],
  },
  lofi: {
    id: 'lofi',
    label: 'Mưa Chiều (Lo-Fi)',
    bpm: 74,
    wave: 'sine',
    bass: [146.83, 98.0, 130.81, 110.0],
    chords: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
    ],
    melody: [587.33, 523.25, 493.88, 392.0, 440.0, 523.25, 392.0, 329.63,
             440.0, 523.25, 587.33, 659.25, 523.25, 493.88, 440.0, 392.0],
  },
  piano: {
    id: 'piano',
    label: 'Đêm Đường Sách (Piano)',
    style: 'piano',
    bpm: 68,
    wave: 'sine',
    bass: [110.0, 87.31, 130.81, 98.0],
    chords: [
      [220.0, 261.63, 329.63, 440.0],  // Am
      [174.61, 220.0, 261.63, 349.23], // F
      [261.63, 329.63, 392.0, 523.25], // C
      [196.0, 246.94, 293.66, 392.0],  // G
    ],
    melody: [659.25, 523.25, 440.0, 523.25, 587.33, 493.88, 392.0, 440.0,
             659.25, 783.99, 659.25, 523.25, 587.33, 523.25, 493.88, 440.0],
  },
  piano_morning: {
    id: 'piano_morning',
    label: 'Nắng Sớm Quận 1 (Piano Sáng Tác)',
    style: 'piano',
    bpm: 82,
    wave: 'triangle',
    // Lyrical F-major morning waltz with flowing broken chords
    bass: [87.31, 110.0, 116.54, 130.81, 146.83, 116.54, 98.0, 130.81],
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [261.63, 329.63, 392.0, 440.0],  // C6
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 349.23, 392.0, 466.16], // C7sus4
    ],
    arp: [0, 1, 2, 3, 4, 3, 2, 1],
    melody: [
      0, 440.0, 523.25, 659.25, 698.46, 659.25, 523.25, 0,
      587.33, 698.46, 880.0, 783.99, 659.25, 0, 523.25, 587.33,
      698.46, 880.0, 1046.5, 880.0, 783.99, 698.46, 587.33, 0,
      523.25, 587.33, 698.46, 783.99, 880.0, 783.99, 698.46, 659.25,
    ],
  },
  piano_nocturne: {
    id: 'piano_nocturne',
    label: 'Trăng Lên Đường Sách (Piano Nocturne)',
    style: 'piano',
    bpm: 64,
    wave: 'sine',
    // Lush D-flat major nocturne gliding over black keys
    bass: [69.3, 116.54, 92.5, 103.83, 87.31, 116.54, 77.78, 103.83],
    chords: [
      [138.59, 174.61, 207.65, 261.63, 311.13], // Dbmaj9
      [116.54, 138.59, 174.61, 207.65],         // Bbm7
      [185.0, 233.08, 277.18, 349.23],          // Gbmaj7
      [207.65, 277.18, 311.13, 349.23],         // Ab7sus4
      [174.61, 207.65, 261.63, 311.13],         // Fm7
      [116.54, 138.59, 174.61, 207.65],         // Bbm7
      [155.56, 185.0, 233.08, 277.18],          // Ebm7
      [207.65, 261.63, 311.13, 369.99],         // Ab7
    ],
    arp: [0, 1, 2, 3, 4, 3, 2, 1],
    melody: [
      0, 349.23, 415.3, 554.37, 622.25, 554.37, 466.16, 415.3,
      466.16, 554.37, 622.25, 698.46, 622.25, 554.37, 466.16, 0,
      523.25, 622.25, 698.46, 830.61, 698.46, 622.25, 554.37, 466.16,
      415.3, 466.16, 554.37, 622.25, 554.37, 466.16, 415.3, 0,
    ],
  },
  groove_saigon: {
    id: 'groove_saigon',
    label: 'Sài Gòn Groove (Funk)',
    style: 'groove',
    bpm: 108,
    wave: 'triangle',
    melodyWave: 'sawtooth',
    melodyFilter: 1550,
    melodyEcho: true,
    // Slap-style E-minor funk with a brass-like lead hook
    bass: [82.41, 82.41, 110.0, 110.0, 82.41, 130.81, 123.47, 123.47],
    chords: [
      [164.81, 196.0, 246.94, 293.66, 369.99], // Em9
      [164.81, 196.0, 246.94, 293.66],         // Em7
      [220.0, 277.18, 329.63, 392.0, 493.88],  // A9
      [220.0, 277.18, 329.63, 392.0],          // A7
      [164.81, 196.0, 246.94, 293.66, 369.99], // Em9
      [261.63, 329.63, 392.0, 493.88],         // Cmaj7
      [246.94, 311.13, 369.99, 440.0],         // B7
      [246.94, 311.13, 369.99, 440.0],         // B7 turnaround
    ],
    melody: [
      659.25, 0, 783.99, 659.25, 0, 880.0, 783.99, 0,
      659.25, 0, 739.99, 880.0, 987.77, 880.0, 0, 783.99,
      659.25, 0, 783.99, 0, 880.0, 783.99, 659.25, 0,
      739.99, 0, 659.25, 587.33, 493.88, 587.33, 659.25, 0,
    ],
    // 16-step bar grids
    kick:    [1, 0, 0, 0, 0, 0, 0.78, 0, 0, 0, 1, 0, 0, 0.74, 0, 0],
    snare:   [0, 0, 0, 0, 0.92, 0, 0, 0, 0, 0, 0, 0, 0.96, 0, 0, 0],
    clap:    [0, 0, 0, 0, 0.6, 0, 0, 0, 0, 0, 0, 0, 0.65, 0, 0, 0],
    hat:     [0.7, 0, 0.42, 0.3, 0.68, 0, 0.4, 0, 0.7, 0, 0.42, 0.3, 0.7, 0, 0.42, 0],
    openHat: [0, 0, 0, 0, 0, 0, 0, 0.65, 0, 0, 0, 0, 0, 0, 0, 0.6],
    bassPat: [1, 0, 0, 0.82, 0, 0, 0.9, 0, 0.82, 0, 0, 0.9, 0, 0, 1, 0],
    bassOct: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    stabs:   [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0],
    pluck: true,
  },
  groove_disco: {
    id: 'groove_disco',
    label: 'Đường Sách Lên Đèn (Nu-Disco)',
    style: 'groove',
    bpm: 114,
    wave: 'triangle',
    melodyWave: 'triangle',
    melodyFilter: 3400,
    melodyEcho: false,
    // Four-on-the-floor nu-disco with octave bass and shimmering chord stabs
    bass: [110.0, 87.31, 130.81, 98.0, 110.0, 87.31, 146.83, 82.41],
    chords: [
      [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
      [174.61, 220.0, 261.63, 329.63],        // Fmaj7
      [261.63, 329.63, 392.0, 493.88],        // Cmaj7
      [196.0, 246.94, 293.66, 329.63],        // G6
      [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
      [174.61, 220.0, 261.63, 329.63],        // Fmaj7
      [293.66, 349.23, 440.0, 523.25, 659.25],// Dm9
      [164.81, 196.0, 246.94, 293.66],        // Em7
    ],
    melody: [
      659.25, 0, 880.0, 783.99, 659.25, 0, 523.25, 659.25,
      783.99, 0, 659.25, 587.33, 493.88, 587.33, 783.99, 0,
      880.0, 0, 1046.5, 987.77, 880.0, 783.99, 659.25, 0,
      698.46, 0, 659.25, 587.33, 659.25, 783.99, 987.77, 0,
    ],
    kick:    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0.55, 0, 0, 0, 0, 0, 0, 0, 0.6, 0, 0, 0],
    clap:    [0, 0, 0, 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0, 0],
    hat:     [0.55, 0, 0, 0, 0.5, 0, 0, 0, 0.55, 0, 0, 0, 0.5, 0, 0, 0],
    openHat: [0, 0, 0.8, 0, 0, 0, 0.85, 0, 0, 0, 0.8, 0, 0, 0, 0.85, 0.5],
    bassPat: [1, 0, 0.8, 0, 1, 0, 0.82, 0, 1, 0, 0.8, 0, 1, 0, 0.84, 0.9],
    bassOct: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
    stabs:   [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    pluck: true,
  },
  tet_spring: {
    id: 'tet_spring',
    label: 'Mai Vàng Khoe Sắc (Nhạc Xuân Rộn Ràng)',
    style: 'tet',
    bpm: 118,
    wave: 'triangle',
    // Bright G-major pentatonic spring festival tune with đàn tranh plucks & bells
    bass: [98.0, 82.41, 130.81, 146.83, 98.0, 82.41, 110.0, 146.83],
    chords: [
      [196.0, 246.94, 293.66, 392.0],  // G
      [164.81, 196.0, 246.94, 293.66], // Em7
      [261.63, 293.66, 329.63, 392.0], // Cadd9
      [293.66, 392.0, 440.0, 587.33],  // Dsus4
      [196.0, 246.94, 293.66, 392.0],  // G
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [293.66, 369.99, 440.0, 523.25], // D7
    ],
    arp: [0, 1, 2, 3, 2, 1, 2, 3],
    melody: [
      587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 493.88,
      587.33, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      783.99, 880.0, 987.77, 1174.66, 987.77, 880.0, 783.99, 659.25,
      587.33, 659.25, 783.99, 880.0, 880.0, 783.99, 659.25, 0,
    ],
  },
  tet_fireworks: {
    id: 'tet_fireworks',
    label: 'Giao Thừa Pháo Hoa (Tết Hân Hoan)',
    style: 'tet',
    bpm: 122,
    wave: 'triangle',
    // Sparkling D-major pentatonic New Year's Eve celebration
    bass: [73.42, 123.47, 98.0, 110.0, 73.42, 123.47, 82.41, 110.0],
    chords: [
      [293.66, 369.99, 440.0, 587.33], // D
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 392.0],  // G
      [220.0, 277.18, 329.63, 440.0],  // A
      [293.66, 369.99, 440.0, 587.33], // D
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 277.18, 329.63, 392.0],  // A7
    ],
    arp: [0, 1, 2, 3, 2, 1, 2, 3],
    melody: [
      739.99, 880.0, 1174.66, 880.0, 987.77, 880.0, 739.99, 659.25,
      587.33, 659.25, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25,
      739.99, 880.0, 1174.66, 1318.51, 1174.66, 987.77, 880.0, 739.99,
      659.25, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25, 587.33,
    ],
  },
};

let audioCtx = null;
let masterGain = null;
let compressor = null;
let noiseBuffer = null;
let playing = false;
let timerId = null;
let stepIdx = 0;
let currentTrackId = 'acoustic';
let currentVolume = 0.72;
let onStateChangeCb = null;

function ensureNoiseBuffer(ctx) {
  if (noiseBuffer) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.42);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  noiseBuffer = buf;
  return buf;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
    compressor.knee.setValueAtTime(18, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(4, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(currentVolume, audioCtx.currentTime);

    masterGain.connect(compressor);
    compressor.connect(audioCtx.destination);
    ensureNoiseBuffer(audioCtx);
  }
  return audioCtx;
}

function notify() {
  if (typeof onStateChangeCb === 'function') {
    onStateChangeCb(getStageAudioState());
  }
}

function playNote(freq, startAt, dur, wave, gainPeak, filterHz = 2400) {
  if (!audioCtx || !masterGain) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = wave;
  osc.frequency.setValueAtTime(freq, startAt);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterHz, startAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  osc.start(startAt);
  osc.stop(startAt + dur + 0.06);
}

function playSoftShaker(startAt, peak = 0.08) {
  if (!audioCtx || !masterGain || !noiseBuffer) return;
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer;
  const hp = audioCtx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(4200, startAt);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, startAt);
  g.gain.linearRampToValueAtTime(peak, startAt + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.065);
  src.connect(hp);
  hp.connect(g);
  g.connect(masterGain);
  src.start(startAt);
}

function playKickPulse(startAt, peak = 0.22) {
  if (!audioCtx || !masterGain) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(118, startAt);
  osc.frequency.exponentialRampToValueAtTime(42, startAt + 0.14);
  g.gain.setValueAtTime(0.0001, startAt);
  g.gain.linearRampToValueAtTime(peak, startAt + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.18);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(startAt);
  osc.stop(startAt + 0.2);
}

/* ---------- Genre instrument voices (reuse masterGain / limiter) ---------- */

function playNoiseBurst(startAt, dur, peak, filterType, freq, q = 0.8, buf = null, dest = null) {
  if (!audioCtx || !masterGain) return;
  const out = dest || masterGain;
  const src = audioCtx.createBufferSource();
  src.buffer = buf || noiseBuffer;
  if (!src.buffer) return;
  const filter = audioCtx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, startAt);
  filter.Q.setValueAtTime(q, startAt);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, startAt);
  g.gain.linearRampToValueAtTime(peak, startAt + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(out);
  src.start(startAt);
  src.stop(startAt + dur + 0.03);
}

function playSnare(startAt, peak = 0.14) {
  playNoiseBurst(startAt, 0.135, peak, 'bandpass', 1750, 0.8);
  playNoiseBurst(startAt, 0.06, peak * 0.45, 'highpass', 4200, 0.6);
  if (!audioCtx || !masterGain) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(195, startAt);
  osc.frequency.exponentialRampToValueAtTime(120, startAt + 0.07);
  g.gain.setValueAtTime(0.0001, startAt);
  g.gain.linearRampToValueAtTime(peak * 0.55, startAt + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.085);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(startAt);
  osc.stop(startAt + 0.1);
}

function playClap(startAt, peak = 0.11) {
  playNoiseBurst(startAt, 0.028, peak, 'bandpass', 1350, 1.4);
  playNoiseBurst(startAt + 0.011, 0.03, peak * 0.85, 'bandpass', 1450, 1.4);
  playNoiseBurst(startAt + 0.022, 0.03, peak * 0.9, 'bandpass', 1300, 1.3);
  playNoiseBurst(startAt + 0.034, 0.15, peak * 0.8, 'bandpass', 1250, 1.1);
}

function playHat(startAt, open = false, peak = 0.055) {
  playNoiseBurst(startAt, open ? 0.17 : 0.038, peak, 'highpass', 7600, 0.7);
  if (open) playNoiseBurst(startAt, 0.09, peak * 0.5, 'bandpass', 9800, 2.2);
}

function playWoodblock(startAt, freq = 820, peak = 0.09) {
  if (!audioCtx || !masterGain) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startAt);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.62, startAt + 0.05);
  g.gain.setValueAtTime(0.0001, startAt);
  g.gain.linearRampToValueAtTime(peak, startAt + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.075);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(startAt);
  osc.stop(startAt + 0.09);
}

function playGrooveBass(freq, startAt, dur, peak = 0.26) {
  if (!audioCtx || !masterGain) return;
  const sub = audioCtx.createOscillator();
  const bite = audioCtx.createOscillator();
  const biteGain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  const g = audioCtx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(freq, startAt);
  bite.type = 'sawtooth';
  bite.frequency.setValueAtTime(freq, startAt);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(520, startAt);
  filter.Q.setValueAtTime(3, startAt);
  biteGain.gain.setValueAtTime(0.34, startAt);
  g.gain.setValueAtTime(0.0001, startAt);
  g.gain.linearRampToValueAtTime(peak, startAt + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  sub.connect(g);
  bite.connect(filter);
  filter.connect(biteGain);
  biteGain.connect(g);
  g.connect(masterGain);
  sub.start(startAt);
  bite.start(startAt);
  sub.stop(startAt + dur + 0.04);
  bite.stop(startAt + dur + 0.04);
}

function playEpianoNote(freq, startAt, dur, peak) {
  playNote(freq, startAt, dur, 'sine', peak, 2600);
  playNote(freq * 2, startAt, dur * 0.5, 'triangle', peak * 0.24, 3600);
}

function playPianoNote(freq, startAt, dur, peak) {
  playNote(freq, startAt, dur, 'triangle', peak, 2800);
  playNote(freq * 2, startAt, dur * 0.55, 'sine', peak * 0.26, 4200);
  playNote(freq * 3, startAt, dur * 0.3, 'sine', peak * 0.065, 5000);
}

function playBell(freq, startAt, dur, peak) {
  playNote(freq, startAt, dur, 'sine', peak, 6200);
  playNote(freq * 2, startAt, dur * 0.7, 'triangle', peak * 0.18, 6200);
  playNote(freq * 2.76, startAt, dur * 0.45, 'sine', peak * 0.2, 7200);
}

/* ---------- Original generic groove for acoustic / lo-fi tracks ---------- */

function scheduleClassicBeat(track, now, beatSec) {
  const barIdx = Math.floor(stepIdx / 4) % track.chords.length;

  // Warm bass root & soft pulse every bar
  if (stepIdx % 4 === 0) {
    const bassFreq = track.bass[barIdx] || 130.81;
    playNote(bassFreq, now, beatSec * 3.6, 'sine', 0.34, 480);
    playKickPulse(now, 0.24);

    // Rich layered chord pad
    const chord = track.chords[barIdx];
    chord.forEach((f, idx) => {
      playNote(f, now + idx * 0.032, beatSec * 3.7, track.wave, 0.16, 1800);
    });
  } else if (stepIdx % 4 === 2) {
    // Gentle mid-bar chord re-strum / acoustic brush
    const chord = track.chords[barIdx];
    chord.slice(1).forEach((f, idx) => {
      playNote(f, now + idx * 0.025, beatSec * 1.5, 'triangle', 0.11, 2100);
    });
  }

  // Soft hi-hat/shaker on offbeats
  if (stepIdx % 2 === 1) {
    playSoftShaker(now, 0.075);
  }

  // Expressive melody lead pluck + gentle octave shimmer
  const melFreq = track.melody[stepIdx % track.melody.length];
  if (melFreq) {
    const accented = stepIdx % 2 === 0;
    playNote(melFreq, now, beatSec * (accented ? 1.35 : 0.8), 'triangle', accented ? 0.22 : 0.13, 3000);
    if (accented && stepIdx % 4 === 0) {
      playNote(melFreq * 2, now + 0.015, beatSec * 0.9, 'sine', 0.06, 4000);
    }
  }
}

/* ---------- Piano: left-hand bass + flowing eighth-note arpeggios + melody ---------- */

function schedulePianoBeat(track, now, beatSec) {
  const barIdx = Math.floor(stepIdx / 4) % track.chords.length;
  const beatInBar = stepIdx % 4;
  const chord = track.chords[barIdx];
  const bassFreq = track.bass[barIdx] || chord[0] / 2;
  const arp = track.arp || [0, 1, 2, 3, 2, 1, 2, 3];

  // Left hand: warm root on beat 1, gentle fifth on beat 3, plus soft pedal pad
  if (beatInBar === 0) {
    playNote(bassFreq, now, beatSec * 3.8, 'sine', 0.24, 520);
    playNote(bassFreq * 2, now + 0.012, beatSec * 3.4, 'triangle', 0.09, 900);
    chord.forEach((f, idx) => playNote(f, now + idx * 0.04, beatSec * 3.8, 'sine', 0.038, 1500));
  } else if (beatInBar === 2) {
    playNote(bassFreq * 1.5, now, beatSec * 1.9, 'sine', 0.14, 560);
    playNote(bassFreq * 2, now + 0.01, beatSec * 1.6, 'triangle', 0.06, 900);
  }

  // Right hand: two flowing eighth notes per beat
  for (let j = 0; j < 2; j++) {
    const step8 = (beatInBar * 2 + j) % arp.length;
    const ci = arp[step8];
    const noteFreq = ci >= chord.length ? chord[ci - chord.length] * 2 : chord[ci];
    const isDown = step8 === 0;
    playPianoNote(
      noteFreq,
      now + j * beatSec * 0.5 + (j ? 0.006 : 0),
      beatSec * (isDown ? 2.1 : 1.35),
      isDown ? 0.16 : j === 1 ? 0.105 : 0.13
    );
  }

  // Lyrical melody on top
  const melFreq = track.melody[stepIdx % track.melody.length];
  if (melFreq) {
    playPianoNote(melFreq, now + 0.014, beatSec * 1.9, 0.185);
    if (beatInBar === 0) {
      playPianoNote(melFreq * 2, now + 0.03, beatSec * 1.2, 0.05);
    }
    if (beatInBar === 2 && barIdx % 2 === 1) {
      // Tender off-beat answer note
      playPianoNote(melFreq, now + beatSec * 0.5, beatSec * 0.9, 0.075);
    }
  }
}

/* ---------- Groove: 16-step funk / nu-disco drum, bass, EP stabs & lead ---------- */

function scheduleGrooveBeat(track, now, beatSec) {
  const barIdx = Math.floor(stepIdx / 4) % track.chords.length;
  const gBase = (stepIdx % 4) * 4;
  const chord = track.chords[barIdx];
  const bassRoot = track.bass[barIdx] || chord[0] / 2;
  const beatDur = beatSec / 4;
  const kick = track.kick || [0.9, 0, 0, 0, 0, 0, 0.6, 0, 0, 0, 0.8, 0, 0, 0, 0, 0];
  const snare = track.snare || [0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0.95, 0, 0, 0];
  const clap = track.clap || [];
  const hat = track.hat || [0.7, 0, 0.45, 0.3, 0.7, 0, 0.45, 0, 0.7, 0, 0.45, 0.3, 0.7, 0, 0.45, 0];
  const openHat = track.openHat || [];
  const bassPat = track.bassPat || [1, 0, 0, 0.8, 0, 0, 0.9, 0, 0.8, 0, 0, 0.9, 0, 0, 1, 0];
  const bassOct = track.bassOct || [];
  const stabs = track.stabs || [];

  for (let i = 0; i < 4; i++) {
    const g = gBase + i;
    const t = now + i * beatDur;
    if (kick[g]) playKickPulse(t, 0.24 * kick[g]);
    if (snare[g]) playSnare(t, 0.13 * snare[g]);
    if (clap[g]) playClap(t, 0.105 * clap[g]);
    if (hat[g]) playHat(t, false, 0.052 * hat[g]);
    if (openHat[g]) playHat(t, true, 0.06 * openHat[g]);
    if (stabs[g]) {
      chord.slice(0, 4).forEach((f, idx) => {
        playEpianoNote(f, t + idx * 0.007, beatSec * 0.36, 0.075 * stabs[g]);
      });
    }
    if (bassPat[g]) {
      const long = g % 4 === 0;
      const f = bassRoot * (bassOct[g] ? 2 : 1);
      playGrooveBass(f, t, beatSec * (long ? 0.42 : 0.24), (long ? 0.27 : 0.22) * bassPat[g]);
    }
    if (track.pluck && (g === 2 || g === 10)) {
      const f = chord[(g === 2 ? 1 : 2) % chord.length] * 2;
      playNote(f, t, beatSec * 0.42, 'triangle', 0.055, 3600);
    }
  }

  // Soft pad on bar downbeats
  if (stepIdx % 4 === 0) {
    chord.forEach((f, idx) => playNote(f, now + idx * 0.03, beatSec * 3.6, 'sine', 0.045, 1500));
  }

  // Groovy lead hook on quarter notes with octave sparkle
  const melFreq = track.melody[stepIdx % track.melody.length];
  if (melFreq) {
    const wave = track.melodyWave || 'triangle';
    const filt = track.melodyFilter || 2600;
    playNote(melFreq, now, beatSec * (stepIdx % 2 === 0 ? 1.05 : 0.62), wave, 0.135, filt);
    if (stepIdx % 4 === 0) {
      playNote(melFreq * 2, now + 0.012, beatSec * 0.44, 'sine', 0.055, 4200);
    }
    if (track.melodyEcho && stepIdx % 2 === 1) {
      playNote(melFreq * 2, now + beatSec * 0.5, beatSec * 0.34, 'sine', 0.05, 4200);
    }
  }
}

/* ---------- Tết: festive drums, bouncy bass, đàn tranh plucks, bells & pentatonic lead ---------- */

function scheduleTetBeat(track, now, beatSec) {
  const barIdx = Math.floor(stepIdx / 4) % track.chords.length;
  const beatInBar = stepIdx % 4;
  const chord = track.chords[barIdx];
  const bassRoot = track.bass[barIdx] || chord[0] / 2;

  // Festive rhythm: warm kick, claps/tách tách, woodblock & 16th pick-up fills
  if (beatInBar === 0) {
    playKickPulse(now, 0.24);
    playKickPulse(now + beatSec * 0.5, 0.11);
  } else if (beatInBar === 2) {
    playKickPulse(now, 0.21);
  } else {
    playClap(now, 0.105);
    playWoodblock(now + beatSec * 0.5, beatInBar === 1 ? 820 : 980, 0.075);
  }
  playSoftShaker(now + beatSec * 0.5, 0.06);
  if (beatInBar === 3) {
    playClap(now + beatSec * 0.75, 0.06);
    playWoodblock(now + beatSec * 0.75, 1080, 0.06);
  }

  // Bouncy root-fifth bass
  if (beatInBar === 0) {
    playNote(bassRoot, now, beatSec * 1.2, 'triangle', 0.3, 500);
    playNote(bassRoot, now, beatSec * 1.1, 'sine', 0.24, 400);
  } else if (beatInBar === 2) {
    playNote(bassRoot, now, beatSec * 0.9, 'triangle', 0.24, 500);
    playNote(bassRoot * 1.5, now + beatSec * 0.5, beatSec * 0.45, 'triangle', 0.16, 620);
  } else {
    playNote(bassRoot * 1.5, now + beatSec * 0.5, beatSec * 0.45, 'triangle', 0.15, 620);
  }

  // Bright plucked đàn tranh broken chords (two eighth notes per beat)
  const arp = track.arp || [0, 1, 2, 3, 2, 1, 2, 3];
  for (let j = 0; j < 2; j++) {
    const step8 = (beatInBar * 2 + j) % arp.length;
    const ci = arp[step8];
    const noteFreq = (ci >= chord.length ? chord[ci - chord.length] * 2 : chord[ci]) * 2;
    playNote(noteFreq, now + j * beatSec * 0.5, beatSec * 0.62, 'triangle', j === 0 ? 0.1 : 0.075, 4200);
  }

  // Glockenspiel / chuông sparkle on downbeats
  if (beatInBar === 0) {
    playBell(chord[0] * 2, now + 0.01, beatSec * 1.4, 0.075);
    playBell(chord[Math.min(2, chord.length - 1)] * 2, now + beatSec * 0.5, beatSec * 0.9, 0.05);
    chord.forEach((f, idx) => playNote(f, now + idx * 0.03, beatSec * 3.4, 'sine', 0.04, 1600));
  } else if (beatInBar === 2 && track.bells !== false) {
    playBell(chord[chord.length - 1] * 2, now, beatSec * 1.05, 0.055);
  }

  // Singing pentatonic melody with octave shimmer & gentle echoes
  const melFreq = track.melody[stepIdx % track.melody.length];
  if (melFreq) {
    const long = beatInBar === 0 || melFreq >= 880;
    playNote(melFreq, now + 0.008, beatSec * (long ? 1.1 : 0.82), 'triangle', 0.185, 3800);
    playNote(melFreq * 2, now + 0.008, beatSec * 0.5, 'sine', 0.055, 5200);
    if (stepIdx % 4 === 0) playBell(melFreq * 2, now + 0.012, beatSec * 1.2, 0.045);
    if (barIdx % 2 === 1 && (beatInBar === 1 || beatInBar === 3)) {
      playNote(melFreq, now + beatSec * 0.5, beatSec * 0.38, 'triangle', 0.07, 3200);
    }
  }
}

function scheduleBeat() {
  if (!playing || !audioCtx) return;
  const track = STAGE_TRACKS[currentTrackId] || STAGE_TRACKS.acoustic;
  const beatSec = 60 / track.bpm;
  const now = audioCtx.currentTime + 0.01;

  if (track.style === 'piano') schedulePianoBeat(track, now, beatSec);
  else if (track.style === 'groove') scheduleGrooveBeat(track, now, beatSec);
  else if (track.style === 'tet') scheduleTetBeat(track, now, beatSec);
  else scheduleClassicBeat(track, now, beatSec);

  stepIdx = (stepIdx + 1) % 32;
  timerId = setTimeout(scheduleBeat, beatSec * 1000);
}

export function onStageAudioChange(cb) {
  onStateChangeCb = cb;
}

export function getStageAudioState() {
  const track = STAGE_TRACKS[currentTrackId] || STAGE_TRACKS.acoustic;
  return {
    playing,
    trackId: currentTrackId,
    trackLabel: track.label,
    volume: currentVolume,
    ctxState: audioCtx ? audioCtx.state : 'idle',
  };
}

export function isStageMusicPlaying() {
  return playing;
}

export function getStageTrackId() {
  return currentTrackId;
}

export function getStageVolume() {
  return currentVolume;
}

export function setStageTrack(trackId) {
  if (!STAGE_TRACKS[trackId]) return;
  currentTrackId = trackId;
  stepIdx = 0;
  if (playing && audioCtx && audioCtx.state === 'running') {
    if (timerId) clearTimeout(timerId);
    scheduleBeat();
  }
  notify();
}

export function setStageVolume(vol) {
  const v = Math.max(0, Math.min(1, Number(vol)));
  currentVolume = Number.isFinite(v) ? v : 0.72;
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(currentVolume, audioCtx.currentTime, 0.03);
  }
  notify();
}

export function playTestChime() {
  const ctx = ensureContext();
  if (!ctx) return;
  const trigger = () => {
    const t = ctx.currentTime;
    playNote(523.25, t, 0.35, 'triangle', 0.25, 2800);
    playNote(659.25, t + 0.09, 0.4, 'triangle', 0.25, 2800);
    playNote(783.99, t + 0.18, 0.55, 'sine', 0.28, 3200);
  };
  if (ctx.state === 'suspended') {
    ctx.resume().then(trigger).catch(() => {});
  } else {
    trigger();
  }
}

export function startStageMusic() {
  const ctx = ensureContext();
  if (!ctx) return false;
  if (playing) return true;
  playing = true;
  if (timerId) {
    clearTimeout(timerId);
    timerId = null;
  }
  const beginLoop = () => {
    if (!playing) return;
    if (timerId) clearTimeout(timerId);
    scheduleBeat();
    notify();
  };
  if (ctx.state === 'suspended') {
    ctx.resume().then(beginLoop).catch(() => {
      notify();
    });
  } else {
    beginLoop();
  }
  notify();
  return true;
}

export function stopStageMusic() {
  playing = false;
  if (timerId) {
    clearTimeout(timerId);
    timerId = null;
  }
  notify();
}

export function toggleStageMusic() {
  if (playing) {
    stopStageMusic();
    return false;
  }
  return startStageMusic();
}

/* =====================================================================
   Fireworks sound effects (whoosh on launch + boom/crackle on burst)
   ===================================================================== */

let burstNoiseBuffer = null;

function getBurstNoise(ctx) {
  if (burstNoiseBuffer) return burstNoiseBuffer;
  const len = Math.floor(ctx.sampleRate * 1.1);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.4);
  }
  burstNoiseBuffer = buf;
  return buf;
}

/** Call from a user gesture to unlock / resume audio for fireworks. */
export function primeFireworkAudio() {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

/** Soft rising whoosh when a firework rocket lifts off. */
export function playFireworkLaunch() {
  if (!audioCtx || !masterGain || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  // Noise whoosh sweeping upward
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.setValueAtTime(1.6, t);
  bp.frequency.setValueAtTime(700, t);
  bp.frequency.exponentialRampToValueAtTime(2300, t + 0.45);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.045, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  src.connect(bp);
  bp.connect(g);
  g.connect(masterGain);
  src.start(t);
  src.stop(t + 0.6);

  // Rising whistle
  const osc = audioCtx.createOscillator();
  const og = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(760, t);
  osc.frequency.exponentialRampToValueAtTime(1860, t + 0.5);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.linearRampToValueAtTime(0.022, t + 0.16);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
  osc.connect(og);
  og.connect(masterGain);
  osc.start(t);
  osc.stop(t + 0.6);
}

/** Boom + airy pop + crackling tail when a shell bursts. */
export function playFireworkBurst(scale = 1, type = 'peony') {
  if (!audioCtx || !masterGain || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime + 0.01;
  const vol = Math.min(1.35, Math.max(0.6, Number(scale) || 1));
  const buf = getBurstNoise(audioCtx);

  // Deep chest-thumping boom
  const boom = audioCtx.createOscillator();
  const bg = audioCtx.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(165, t);
  boom.frequency.exponentialRampToValueAtTime(42, t + 0.32);
  bg.gain.setValueAtTime(0.0001, t);
  bg.gain.linearRampToValueAtTime(0.2 * vol, t + 0.012);
  bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  boom.connect(bg);
  bg.connect(masterGain);
  boom.start(t);
  boom.stop(t + 0.45);

  // Airy body pop
  const popSrc = audioCtx.createBufferSource();
  popSrc.buffer = buf;
  const popF = audioCtx.createBiquadFilter();
  popF.type = 'bandpass';
  popF.frequency.setValueAtTime(900 + Math.random() * 500, t);
  popF.Q.setValueAtTime(0.7, t);
  const popG = audioCtx.createGain();
  popG.gain.setValueAtTime(0.0001, t);
  popG.gain.linearRampToValueAtTime(0.11 * vol, t + 0.008);
  popG.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  popSrc.connect(popF);
  popF.connect(popG);
  popG.connect(masterGain);
  popSrc.start(t);

  // Sparkling crackle tail
  const crackle = audioCtx.createBufferSource();
  crackle.buffer = buf;
  const cf = audioCtx.createBiquadFilter();
  cf.type = 'highpass';
  cf.frequency.setValueAtTime(3400, t);
  const cg = audioCtx.createGain();
  cg.gain.setValueAtTime(0.0001, t + 0.04);
  cg.gain.linearRampToValueAtTime(0.05 * vol, t + 0.1);
  cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
  crackle.connect(cf);
  cf.connect(cg);
  cg.connect(masterGain);
  crackle.start(t + 0.03);
  crackle.stop(t + 0.95);
}

/* =====================================================================
   Notre-Dame Cathedral bronze bell (inharmonic partials, offline synth)
   ===================================================================== */

/** Seconds between consecutive hourly chimes (shared with visual swing). */
export const CHURCH_BELL_STRIKE_SEC = 1.3;

// [frequency ratio to prime, relative partial gain, decay seconds]
const BELL_PARTIALS = [
  [0.5, 0.5, 5.4],     // hum
  [1.0, 1.0, 3.8],     // prime
  [1.183, 0.46, 2.7],  // tierce (minor third)
  [1.506, 0.3, 2.3],   // quint
  [2.0, 0.62, 2.5],    // nominal
  [2.514, 0.24, 1.8],  // deciem
  [2.662, 0.2, 1.55],  // undeciem
  [3.011, 0.19, 1.4],  // duodeciem
  [4.166, 0.14, 1.05],
  [5.433, 0.1, 0.8],
  [6.796, 0.07, 0.6],
];

const activeBellSessions = new Set();
let bellSessionGen = 0;

function strikeChurchBell(ctx, t, primeHz, peak, out) {
  // Bronze partials, each with a slightly detuned twin for natural beating
  for (const [ratio, gainMul, decay] of BELL_PARTIALS) {
    for (const [detune, weight] of [
      [1, 0.62],
      [1.0023, 0.38],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(primeHz * ratio * detune, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak * gainMul * weight, t + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + decay + 0.08);
    }
  }
  // Clapper clang + low body resonance
  playNoiseBurst(t, 0.055, peak * 0.34, 'bandpass', 2500, 1.5, null, out);
  playNoiseBurst(t, 0.018, peak * 0.22, 'highpass', 5200, 0.8, null, out);

  const body = ctx.createOscillator();
  const bodyG = ctx.createGain();
  body.type = 'sine';
  body.frequency.setValueAtTime(primeHz * 0.5, t);
  body.frequency.exponentialRampToValueAtTime(primeHz * 0.42, t + 0.4);
  bodyG.gain.setValueAtTime(0.0001, t);
  bodyG.gain.linearRampToValueAtTime(peak * 0.7, t + 0.02);
  bodyG.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  body.connect(bodyG);
  bodyG.connect(out);
  body.start(t);
  body.stop(t + 1.5);
}

/** Silence and cancel any cathedral chimes that are ringing / scheduled. */
export function stopChurchBell() {
  bellSessionGen++;
  if (!activeBellSessions.size) return;
  const now = audioCtx ? audioCtx.currentTime : 0;
  const stale = [...activeBellSessions];
  activeBellSessions.clear();
  for (const session of stale) {
    try {
      if (session.gain && audioCtx) {
        session.gain.gain.cancelScheduledValues(now);
        session.gain.gain.setValueAtTime(session.gain.gain.value || 0.0001, now);
        session.gain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
      }
    } catch {
      /* node may already be gone */
    }
  }
  setTimeout(() => {
    for (const session of stale) {
      try {
        session.gain.disconnect();
      } catch {
        /* ignore */
      }
    }
  }, 150);
}

/**
 * Ring the cathedral bell `count` times (e.g. 1..12 for the real hour).
 * Schedules every strike on the Web Audio clock; safe to call outside a gesture.
 * Any previous ringing is cancelled first.
 */
export function ringChurchBell(count = 1, options = {}) {
  const ctx = ensureContext();
  if (!ctx) return 0;
  stopChurchBell();
  const gen = bellSessionGen;
  const strikes = Math.max(1, Math.min(24, Math.floor(Number(count) || 1)));
  const interval = Math.max(0.6, Number(options.intervalSec) || CHURCH_BELL_STRIKE_SEC);
  const startDelay = Math.max(0, Number(options.startDelay) || 0.05);
  const primeHz = Number(options.primeHz) || 261.63; // deep C4 bronze bell
  const peak = Number(options.peak) || 0.135;
  const requestedAt = performance.now();
  const fire = () => {
    if (gen !== bellSessionGen) return;
    if (!audioCtx || !masterGain || audioCtx.state !== 'running') return;
    // Route the whole ring through one gain bus so leaving the street can cut it off cleanly
    const bus = audioCtx.createGain();
    bus.gain.setValueAtTime(1, audioCtx.currentTime);
    bus.connect(masterGain);
    activeBellSessions.add({ gain: bus });
    const t0 = audioCtx.currentTime + startDelay;
    for (let i = 0; i < strikes; i++) {
      const t = t0 + i * interval;
      const accent = i === 0 ? 1.08 : i === strikes - 1 ? 1.04 : 1;
      strikeChurchBell(audioCtx, t, primeHz, peak * accent, bus);
    }
  };
  if (ctx.state === 'running') {
    fire();
  } else if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        // Avoid a surprise delayed chime burst if audio only unlocked much later
        if (performance.now() - requestedAt < 1500) fire();
      })
      .catch(() => {});
  }
  return strikes;
}
