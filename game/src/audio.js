// Bramblewick Garden — all sound is synthesized with WebAudio: no audio
// files, no network, just oscillators and filtered noise.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.1, freq = 1800, when = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() {
    tone(320, 0.09, 'triangle', 0.14, 0, 180);
    noise(0.06, 0.05, 900);
  },
  water() {
    noise(0.35, 0.12, 2400);
    noise(0.25, 0.07, 1200, 0.08);
  },
  harvest() {
    tone(523, 0.12, 'sine', 0.12);
    tone(659, 0.12, 'sine', 0.12, 0.07);
    tone(784, 0.2, 'sine', 0.12, 0.14);
  },
  coin() {
    tone(988, 0.09, 'square', 0.05);
    tone(1319, 0.16, 'square', 0.05, 0.06);
  },
  error() {
    tone(140, 0.16, 'sawtooth', 0.06, 0, 110);
  },
  pest() {
    tone(220, 0.12, 'sawtooth', 0.05, 0, 330);
  },
  buy() {
    tone(440, 0.1, 'triangle', 0.1);
    tone(587, 0.14, 'triangle', 0.1, 0.06);
  },
  day() {
    [523, 587, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, i * 0.09));
  },
  festival() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.13));
  },
  click() {
    tone(700, 0.05, 'triangle', 0.06);
  },
};
