// Original sound effects, synthesised live with WebAudio — no audio files.
// Each effect is a tiny oscillator/noise recipe; the pickup chime climbs in
// pitch with the combo so a hot streak sounds like one.

export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      const length = Math.floor(context.sampleRate * 0.4);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, seconds, type, volume, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
    source.stop(start + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(880, 320, 0.09, 'square', 0.045);
    },
    rockBreak() {
      noise(0.22, 0.22, 900);
      tone(220, 60, 0.18, 'triangle', 0.12);
    },
    pickup(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 12));
      tone(base, base * 1.5, 0.12, 'sine', 0.14);
      tone(base * 2, base * 2.4, 0.1, 'sine', 0.05, 0.03);
    },
    powerup() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, freq, 0.12, 'triangle', 0.1, i * 0.07));
    },
    hit() {
      noise(0.35, 0.3, 500);
      tone(160, 40, 0.35, 'sawtooth', 0.16);
    },
    waveClear() {
      [392, 523, 659].forEach((freq, i) => tone(freq, freq * 1.01, 0.16, 'triangle', 0.1, i * 0.09));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, freq * 0.94, 0.3, 'triangle', 0.12, i * 0.16));
    },
    click() {
      tone(660, 660, 0.05, 'sine', 0.08);
    },
  };
}
