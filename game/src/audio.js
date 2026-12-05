// Stellar Drift — all sound is synthesized with WebAudio; the game ships no
// audio files. A quiet ambient pad runs under everything, and each action has
// its own small voice: thrust rumble, scan ping, discovery chime, dock clunk.
export function createAudio() {
  return { ctx: null, muted: false, pad: null, thrustGain: null, thrustSrc: null };
}

function ensureCtx(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  audio.ctx = ctx;

  // Ambient pad: two detuned triangle waves through a slow-breathing gain.
  const padGain = ctx.createGain();
  padGain.gain.value = 0.035;
  padGain.connect(ctx.destination);
  const o1 = ctx.createOscillator();
  o1.type = "triangle"; o1.frequency.value = 55;
  const o2 = ctx.createOscillator();
  o2.type = "triangle"; o2.frequency.value = 55 * 1.5;
  const o3 = ctx.createOscillator();
  o3.type = "sine"; o3.frequency.value = 110.3;
  o1.connect(padGain); o2.connect(padGain); o3.connect(padGain);
  o1.start(); o2.start(); o3.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain); lfoGain.connect(padGain.gain);
  lfo.start();
  audio.pad = padGain;

  // Thrust: looped filtered noise, gain driven by the game loop.
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start();
  audio.thrustSrc = src;
  audio.thrustGain = gain;
  return ctx;
}

export function startAudio(audio) {
  ensureCtx(audio);
}

export function setThrust(audio, on) {
  if (!audio.ctx || !audio.thrustGain) return;
  const t = audio.ctx.currentTime;
  audio.thrustGain.gain.setTargetAtTime(on && !audio.muted ? 0.06 : 0, t, 0.08);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime;
  if (audio.pad) audio.pad.gain.setTargetAtTime(muted ? 0 : 0.035, t, 0.1);
  if (audio.thrustGain) audio.thrustGain.gain.setTargetAtTime(0, t, 0.05);
}

function blip(audio, freq, dur, type, vol, when = 0) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type; o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

export function playScanPing(audio) {
  ensureCtx(audio);
  blip(audio, 880, 0.5, "sine", 0.12);
  blip(audio, 1320, 0.6, "sine", 0.07, 0.08);
}

export function playDiscovery(audio) {
  ensureCtx(audio);
  [523, 659, 784, 1047].forEach((f, i) => blip(audio, f, 0.7, "triangle", 0.1, i * 0.09));
}

export function playDock(audio) {
  ensureCtx(audio);
  blip(audio, 180, 0.25, "square", 0.08);
  blip(audio, 120, 0.3, "square", 0.08, 0.1);
}

export function playMine(audio) {
  ensureCtx(audio);
  blip(audio, 300 + Math.random() * 120, 0.12, "sawtooth", 0.04);
}

export function playAlarm(audio) {
  ensureCtx(audio);
  blip(audio, 220, 0.4, "square", 0.07);
  blip(audio, 220, 0.4, "square", 0.07, 0.25);
}
