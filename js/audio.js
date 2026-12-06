// Tiny WebAudio sound kit — no assets needed.
let ctx = null, muted = localStorage.getItem('cg-muted') === '1';
const loops = {};

function ac() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() { ac(); }
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  localStorage.setItem('cg-muted', m ? '1' : '0');
  if (m) Object.keys(loops).forEach(stopLoop);
}

export function beep(freq = 660, dur = 0.12, type = 'sine', vol = 0.15, when = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  const t = a.currentTime + when;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  tap: () => beep(520, 0.06, 'triangle', 0.08),
  ding: () => { beep(880, 0.25, 'sine', 0.15); beep(1320, 0.35, 'sine', 0.1, 0.08); },
  cash: () => { beep(1200, 0.08, 'square', 0.06); beep(1600, 0.2, 'square', 0.06, 0.07); },
  bad: () => beep(180, 0.25, 'sawtooth', 0.08),
  door: () => { beep(740, 0.18, 'sine', 0.1); beep(990, 0.25, 'sine', 0.08, 0.12); },
  click: () => beep(300, 0.04, 'square', 0.06),
  pop: () => beep(420, 0.09, 'sine', 0.12),
};

function noiseBuffer(a) {
  const b = a.createBuffer(1, a.sampleRate * 1.5, a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

// Looping noise for grinder / steam. kind: 'grind' | 'steam' | 'brew'
export function startLoop(kind) {
  if (muted || loops[kind]) return;
  const a = ac(); if (!a) return;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a); src.loop = true;
  const f = a.createBiquadFilter();
  const g = a.createGain();
  if (kind === 'grind') { f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; g.gain.value = 0.08; }
  else if (kind === 'steam') { f.type = 'highpass'; f.frequency.value = 2500; g.gain.value = 0.05; }
  else { f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0.04; }
  src.connect(f).connect(g).connect(a.destination);
  src.start();
  loops[kind] = { src, g };
}
export function stopLoop(kind) {
  const l = loops[kind];
  if (!l) return;
  try { l.src.stop(); } catch (e) { /* already stopped */ }
  delete loops[kind];
}
