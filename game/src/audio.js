// The Last Light of Gull Rock — all sound is synthesized with WebAudio.
// No audio files ship with the game; every effect is a few oscillators
// shaped by a gain envelope, so the game stays silent until the player
// first clicks (browsers block audio before a gesture anyway).

function tone(ctx, { freq = 440, to = null, dur = 0.12, type = 'sine', vol = 0.15, when = 0 }) {
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A short burst of filtered noise — used for the flint spark and the rain hiss.
function noiseBurst(ctx, { dur = 0.2, vol = 0.12, freq = 2400, when = 0 }) {
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.audioAllowed = false; // set only by a real user gesture
  }

  // Called from a pointer/key gesture: from here on the context may exist.
  allowAudio() {
    this.audioAllowed = true;
    this.ensureContext();
  }

  // Creating the context before any gesture leaves it suspended and logs a
  // warning in the console, so nothing here creates one until allowAudio.
  ensureContext() {
    if (!this.audioAllowed) return;
    if (!this.ctx) {
      // No window in a headless Node test — stay silent instead of throwing.
      const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _play(fn) {
    if (this.muted) return;
    this.ensureContext();
    if (this.ctx) fn(this.ctx);
  }

  click()  { this._play((c) => tone(c, { freq: 660, to: 520, dur: 0.07, type: 'triangle', vol: 0.10 })); }
  step()   { this._play((c) => tone(c, { freq: 140, to: 90, dur: 0.06, type: 'sine', vol: 0.05 })); }
  pickup() { this._play((c) => { tone(c, { freq: 520, dur: 0.09, vol: 0.12 }); tone(c, { freq: 780, dur: 0.14, vol: 0.12, when: 0.08 }); }); }
  unlock() { this._play((c) => { tone(c, { freq: 300, to: 180, dur: 0.16, type: 'square', vol: 0.07 }); tone(c, { freq: 880, dur: 0.12, vol: 0.10, when: 0.14 }); }); }
  door()   { this._play((c) => { tone(c, { freq: 180, to: 110, dur: 0.25, type: 'sawtooth', vol: 0.06 }); noiseBurst(c, { dur: 0.18, vol: 0.05, freq: 700 }); }); }
  squawk() { this._play((c) => { tone(c, { freq: 1400, to: 900, dur: 0.09, type: 'square', vol: 0.06 }); tone(c, { freq: 1600, to: 1000, dur: 0.09, type: 'square', vol: 0.06, when: 0.11 }); }); }
  spark()  { this._play((c) => { noiseBurst(c, { dur: 0.12, vol: 0.16, freq: 3200 }); tone(c, { freq: 2400, to: 300, dur: 0.1, type: 'sawtooth', vol: 0.05, when: 0.02 }); }); }
  fanfare(){ this._play((c) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(c, { freq: f, dur: 0.32, vol: 0.11, when: i * 0.13 }));
  }); }
  lose()   { this._play((c) => { tone(c, { freq: 392, to: 370, dur: 0.3, vol: 0.10 }); tone(c, { freq: 311, to: 294, dur: 0.5, vol: 0.10, when: 0.28 }); }); }
}

export const sounds = new SoundBank();
