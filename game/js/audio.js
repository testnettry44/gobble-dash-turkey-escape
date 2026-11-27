// audio.js — all sounds synthesized with WebAudio. No audio files.

let actx = null;
let muted = false;
let alarmTimer = null;

export function ensureAudio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; }
  }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
  if (muted || !actx) return;
  const t0 = actx.currentTime + delay;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.12, delay = 0, low = 400) {
  if (muted || !actx) return;
  const t0 = actx.currentTime + delay;
  const len = Math.floor(actx.sampleRate * dur);
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = actx.createBufferSource(); src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low;
  const g = actx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(actx.destination);
  src.start(t0);
}

export const sfx = {
  jump() { tone(280, 0.22, 'sine', 0.2, 620); },
  doubleJump() { tone(360, 0.2, 'triangle', 0.2, 880); },
  land() { noise(0.08, 0.08, 0, 300); },
  pickup() { tone(880, 0.1, 'sine', 0.16, 1320); tone(1320, 0.12, 'sine', 0.12, 1760, 0.07); },
  feather() { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.12, 'triangle', 0.15, null, i * 0.07)); },
  pie() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'sine', 0.16, null, i * 0.09)); },
  stumble() { noise(0.25, 0.2, 0, 500); tone(160, 0.25, 'sawtooth', 0.12, 70); },
  hurt() { tone(220, 0.3, 'sawtooth', 0.18, 90); noise(0.2, 0.14, 0, 900); },
  hide() { tone(500, 0.25, 'sine', 0.1, 300); },
  gobble() {
    // classic gobble: rapid low warble
    for (let i = 0; i < 5; i++) tone(180 + (i % 2) * 60, 0.09, 'square', 0.09, 140, i * 0.09);
    tone(140, 0.25, 'square', 0.08, 90, 0.45);
  },
  alarm() { tone(980, 0.14, 'square', 0.07, 980); tone(740, 0.14, 'square', 0.07, 740, 0.16); },
  caught() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.16, f * 0.9, i * 0.26));
    noise(0.5, 0.1, 0.2, 400);
  },
  escape() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'triangle', 0.16, null, i * 0.12));
    tone(1046, 0.7, 'sine', 0.12, null, 0.6);
  },
  click() { tone(700, 0.06, 'sine', 0.1); },
};

// Alarm loop while the farmer is dangerously close; call every frame.
export function updateAlarm(close) {
  if (!actx || muted) return;
  const now = performance.now();
  if (close && (!alarmTimer || now - alarmTimer > 650)) { alarmTimer = now; sfx.alarm(); }
}
