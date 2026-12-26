// Paper sounds, synthesised: a rustle when a region unfolds, a soft chime for crease stars.
// Created lazily on the first key press or click, as browsers require a gesture for audio.

let ctx = null;

function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function paperRustle() {
  const ac = ensureAudio();
  if (!ac) return;
  const len = ac.sampleRate * 0.45;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(900, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2600, ac.currentTime + 0.4);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.22, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.45);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export function starChime() {
  const ac = ensureAudio();
  if (!ac) return;
  [880, 1318].forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const t = ac.currentTime + i * 0.09;
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}
