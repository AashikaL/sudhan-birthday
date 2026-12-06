// Synthesised audio — no mp3 files needed.
let ctx, master, musicGain, musicTimer = null, musicOn = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  // iPhone: let audio play even when the silent switch is on (Safari 16.4+)
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.35;
  musicGain.connect(master);
  return ctx;
}

function tone(freq, start, dur, { type = 'sine', vol = 0.3, out = master, attack = 0.01 } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function heartbeat() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [0, 0.28].forEach((d, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(90, t + d);
    o.frequency.exponentialRampToValueAtTime(40, t + d + 0.18);
    g.gain.setValueAtTime(i ? 0.6 : 0.9, t + d);
    g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.25);
    o.connect(g).connect(master);
    o.start(t + d);
    o.stop(t + d + 0.3);
  });
}

export function whoosh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = ctx.sampleRate * 1.2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(3000, t + 1);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.4, t + 0.6);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export function boom() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(30, t + 0.5);
  g.gain.setValueAtTime(0.8, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.7);
}

export function sparkle() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [1318, 1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.06, 0.5, { type: 'triangle', vol: 0.08 }));
}

export function pop() {
  if (!ctx) return;
  tone(660, ctx.currentTime, 0.12, { type: 'square', vol: 0.06 });
}

export function wrongBuzz() {
  if (!ctx) return;
  tone(160, ctx.currentTime, 0.3, { type: 'sawtooth', vol: 0.08 });
}

// Happy Birthday melody (public domain) — music-box style
const N = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
const SONG = [
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
  ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
  ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2.5],
];
const BASS = { 0: 130.81, 6: 98, 12: 130.81, 19: 87.31 };

export function playBirthdaySong(out, tempo = 0.42) {
  if (!ctx) return 0;
  let t = ctx.currentTime + 0.1;
  const start = t;
  SONG.forEach(([n, beats], i) => {
    const d = beats * tempo;
    tone(N[n], t, d + 0.6, { type: 'triangle', vol: 0.22, out: out || master });
    tone(N[n] * 2, t, d + 0.3, { type: 'sine', vol: 0.05, out: out || master });
    if (BASS[i]) tone(BASS[i], t, 2.2, { type: 'sine', vol: 0.18, out: out || master, attack: 0.05 });
    t += d;
  });
  return t - start;
}

// ---------------- background song (Rathinamo) + beat analyser ----------------
const SONG_URL = 'assets/music/song.mp3';
let song = null, analyser = null, freq = null, avg = 0, lastKick = 0;
const beat = { level: 0, kick: 0 }; // level 0..1 (bass energy), kick decays 1 → 0 after each beat

function ensureSong() {
  if (song) return;
  song = new Audio(SONG_URL);
  song.loop = true;
  song.preload = 'auto';
  song.crossOrigin = 'anonymous';
  const src = ctx.createMediaElementSource(song);
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.6;
  freq = new Uint8Array(analyser.frequencyBinCount);
  src.connect(analyser);
  analyser.connect(musicGain);
  musicGain.gain.value = 0.9;
}

export function startMusic() {
  if (!ctx) initAudio();
  ensureSong();
  if (ctx.state === 'suspended') ctx.resume();
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setValueAtTime(0, ctx.currentTime);
  musicGain.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
  song.play().catch(() => { musicOn = false; document.getElementById('soundBtn')?.classList.add('off'); });
  musicOn = true;
}

export function stopMusic() {
  musicOn = false;
  if (song) song.pause();
}

export const isMusicOn = () => musicOn;

// call every frame; returns { level, kick }
let prev = null, fluxAvg = 0.02;
export function getBeat(dt = 1 / 60) {
  beat.kick = Math.max(0, beat.kick - dt * 3.5);
  if (!analyser || !musicOn || song.paused) { beat.level *= 0.9; return beat; }
  analyser.getByteFrequencyData(freq);
  if (!prev) prev = new Uint8Array(freq.length);
  let e = 0, flux = 0;
  for (let i = 1; i <= 12; i++) { e += freq[i]; flux += Math.max(0, freq[i] - prev[i]); }
  prev.set(freq);
  e /= 12 * 255;
  flux /= 12 * 255;
  avg = avg * 0.97 + e * 0.03;
  fluxAvg = fluxAvg * 0.95 + flux * 0.05;
  const rel = Math.min(1, Math.max(0, (e - avg * 0.85) / (avg * 0.35 + 0.01)));
  beat.level = beat.level * 0.7 + rel * 0.3;
  const now = performance.now();
  if (flux > fluxAvg * 1.7 + 0.012 && now - lastKick > 240) { beat.kick = 1; lastKick = now; }
  return beat;
}

// ---------------- mic blow detection ----------------
export async function listenForBlow(onLevel, onBlow) {
  initAudio();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  const data = new Uint8Array(an.fftSize);
  let strong = 0, stopped = false;
  const tick = () => {
    if (stopped) return;
    an.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
    const rms = Math.sqrt(sum / data.length);
    onLevel(Math.min(1, rms * 4));
    strong = rms > 0.12 ? strong + 1 : Math.max(0, strong - 1);
    if (strong > 6) onBlow();
    requestAnimationFrame(tick);
  };
  tick();
  return () => { stopped = true; stream.getTracks().forEach((t) => t.stop()); };
}
