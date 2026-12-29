// Synthesized rink sounds, no audio files: granite rumble while a stone
// runs, the click of a take-out, broom swish, and a soft chime for points.
let ctx = null, rumble = null, rumbleGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

function noiseBuffer() {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function setRumble(level) { // 0..1, stone speed over the pebble
  if (!ctx) return;
  if (level > 0.02 && !rumble) {
    rumble = ctx.createBufferSource();
    rumble.buffer = noiseBuffer(); rumble.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    rumble.connect(filter).connect(rumbleGain).connect(ctx.destination);
    rumble.start();
  }
  if (rumbleGain) rumbleGain.gain.setTargetAtTime(level * 0.12, ctx.currentTime, 0.08);
  if (level <= 0.02 && rumble) {
    const src = rumble; rumble = null; rumbleGain = null;
    setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } }, 250);
  }
}

export function click(strength) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 4, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.07);
  gain.gain.setValueAtTime(Math.min(0.5, 0.08 + strength / 500), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + 0.1);
}

export function swish() {
  if (!ctx) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer();
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(); src.stop(ctx.currentTime + 0.18);
}

// One note per point scored, rising — a 3-ender sounds like a 3-ender.
export function chime(points) {
  if (!ctx) return;
  for (let i = 0; i < Math.max(1, points); i++) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const t = ctx.currentTime + i * 0.14;
    osc.type = 'sine'; osc.frequency.value = 660 + i * 110;
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.55);
  }
}
