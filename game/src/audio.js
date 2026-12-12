// Live WebAudio tones: wind, bell, bite. No audio files, no network.
let ctx = null;
export function tone(freq, dur = 0.16, type = "sine", gain = 0.05) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* silent is fine */ }
}
export const sfx = {
  step: () => tone(190 + Math.random() * 40, 0.07, "triangle", 0.02),
  gear: () => { tone(660, 0.14); setTimeout(() => tone(990, 0.2), 90); },
  bell: () => tone(1320, 0.7, "sine", 0.07),
  bite: () => tone(110, 0.25, "sawtooth", 0.06),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35), i * 140)),
};
