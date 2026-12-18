// File: js/engine/sfx.js
// Summary: Procedural Web Audio SFX synthesizer for countdown (3-2-1-FIGHT!)
//          and warrior combat impacts with zero external audio assets.

let audioCtx = null;

function getCtx() {
  if (audioCtx) return audioCtx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    audioCtx = new AudioCtx();
  } catch {
    return null;
  }
  return audioCtx;
}

export function unlockAudio() {
  const ctx = getCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function playTone(type, freqStart, freqEnd, dur, vol = 0.14, delay = 0) {
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function playNoise(dur, vol = 0.12, highpass = 600, delay = 0) {
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + delay;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(highpass, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

export function playSfx(name) {
  try {
    switch (name) {
      case 'count':
        playTone('triangle', 520, 480, 0.14, 0.16);
        break;
      case 'fight':
        playTone('sawtooth', 520, 880, 0.18, 0.16);
        playTone('triangle', 780, 1040, 0.24, 0.18, 0.06);
        break;
      case 'chomp':
        playNoise(0.07, 0.12, 900);
        playTone('sawtooth', 260, 95, 0.08, 0.11);
        break;
      case 'snap':
        playNoise(0.11, 0.18, 450);
        playTone('triangle', 180, 48, 0.16, 0.22);
        playTone('square', 95, 40, 0.14, 0.10, 0.02);
        break;
      case 'quills':
        playTone('sawtooth', 880, 320, 0.09, 0.10);
        playTone('sawtooth', 1120, 420, 0.09, 0.09, 0.03);
        playNoise(0.08, 0.10, 1800);
        break;
      case 'boing':
        playTone('sine', 190, 520, 0.14, 0.16);
        playTone('triangle', 520, 260, 0.12, 0.10, 0.10);
        break;
      case 'sting':
        playTone('sawtooth', 620, 980, 0.08, 0.10);
        playTone('square', 980, 240, 0.10, 0.11, 0.06);
        break;
      case 'charge':
        playTone('triangle', 220, 460, 0.18, 0.13);
        break;
      case 'evade':
        playTone('sine', 420, 880, 0.11, 0.10);
        break;
      case 'hit':
        playTone('triangle', 220, 85, 0.09, 0.13);
        break;
      case 'ko':
        playTone('sawtooth', 320, 65, 0.32, 0.18);
        playNoise(0.22, 0.14, 300);
        break;
      case 'win':
        playTone('triangle', 523, 523, 0.12, 0.15, 0);
        playTone('triangle', 659, 659, 0.12, 0.15, 0.11);
        playTone('triangle', 784, 1046, 0.28, 0.18, 0.22);
        break;
    }
  } catch {
    // Ignore audio errors if blocked
  }
}
