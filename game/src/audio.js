// Procedural sound, no audio files: granite rumble on pebbled ice, broom
// swish while sweeping, the clack of a takeout, and end-of-end chimes.

let ctx = null, master = null, rumble = null, swish = null, muted = false;

function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { return false; }
  return true;
}

function noiseBuffer() {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function loopNoise(freq, type, gain) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(filter); filter.connect(g); g.connect(master); src.start();
  return { src, filter, gain: g, level: gain };
}

export function unlockAudio() { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

// Continuous beds driven each frame: stone speed and sweeping effort.
export function setBeds(speed, sweeping) {
  if (!ctx || muted) return;
  if (!rumble) rumble = loopNoise(320, 'lowpass', 0.16);
  if (!swish) swish = loopNoise(2600, 'bandpass', 0.10);
  const t = ctx.currentTime;
  rumble.gain.gain.setTargetAtTime(Math.min(0.16, speed / 2600), t, 0.08);
  rumble.filter.frequency.setTargetAtTime(220 + speed * 0.9, t, 0.1);
  swish.gain.gain.setTargetAtTime(sweeping > 0 ? 0.09 : 0, t, 0.05);
}

export function clack(strength) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = 'sine';
  osc.frequency.setValueAtTime(1900 + Math.min(1400, strength * 4), t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const g = ctx.createGain();
  g.gain.setValueAtTime(Math.min(0.5, 0.12 + strength / 500), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + 0.13);
}

export function chime(good) {
  if (!ensure() || muted) return;
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((f, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + 0.42);
  });
}

export function releaseWhoosh() {
  if (!ensure() || muted) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer();
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
  filter.frequency.setValueAtTime(500, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.25);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); src.stop(ctx.currentTime + 0.32);
}
