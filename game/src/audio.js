// audio.js — all sounds synthesized with WebAudio. No audio files.
let audioCtx = null, audioMuted = false;

function audioInit() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
}
function audioTone(freq0, freq1, dur, type, vol) {
  if (!audioCtx || audioMuted) return;
  try {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq0, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), audioCtx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.2, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* silent */ }
}
function audioNoise(dur, vol) {
  if (!audioCtx || audioMuted) return;
  try {
    const len = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
    src.buffer = buf; g.gain.value = vol || 0.25;
    src.connect(g); g.connect(audioCtx.destination); src.start();
  } catch (e) { /* silent */ }
}
function sfxKick(power) { audioTone(160, 60, 0.09, 'triangle', 0.25 + power * 0.2); }
function sfxPass() { audioTone(300, 180, 0.06, 'sine', 0.12); }
function sfxWhistle(long) {
  audioTone(2300, 2300, long ? 0.7 : 0.18, 'square', 0.10);
  if (long) setTimeout(() => audioTone(2300, 2300, 0.5, 'square', 0.10), 250);
}
function sfxCheer() { audioNoise(1.4, 0.35); audioTone(520, 780, 0.5, 'sine', 0.08); }
function sfxGoal() { sfxCheer(); sfxWhistle(false); }
