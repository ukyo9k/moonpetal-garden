// Moonpetal Garden — tiny synthesized sounds, no audio files.
// Everything is an oscillator or a short burst of filtered noise through
// the Web Audio API, so the game needs no network and no assets.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** A short sine/triangle blip that slides from one pitch to another. */
function blip(freqFrom, freqTo, seconds, type, gainValue, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

/** A soft splash of filtered noise, for the watering can. */
function splash() {
  const ac = audio();
  if (!ac) return;
  const seconds = 0.35;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1400;
  filter.Q.value = 0.8;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.16, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() {
    blip(320, 180, 0.14, 'triangle', 0.12);
  },
  water() {
    splash();
    blip(520, 760, 0.18, 'sine', 0.05, 0.05);
  },
  harvest() {
    blip(660, 660, 0.09, 'sine', 0.12);
    blip(880, 880, 0.09, 'sine', 0.12, 0.08);
    blip(1320, 1320, 0.16, 'sine', 0.1, 0.16);
  },
  coin() {
    blip(990, 990, 0.08, 'square', 0.05);
    blip(1320, 1320, 0.14, 'square', 0.05, 0.07);
  },
  buy() {
    blip(440, 660, 0.1, 'triangle', 0.1);
  },
  error() {
    blip(160, 110, 0.18, 'sawtooth', 0.07);
  },
  weed() {
    blip(240, 90, 0.16, 'triangle', 0.1);
  },
  dawn() {
    blip(523, 523, 0.12, 'sine', 0.09);
    blip(659, 659, 0.12, 'sine', 0.09, 0.11);
    blip(784, 784, 0.22, 'sine', 0.09, 0.22);
  },
  festival() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => blip(f, f, 0.16, 'triangle', 0.1, i * 0.11));
  },
};
