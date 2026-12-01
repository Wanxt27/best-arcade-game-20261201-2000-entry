// NEON COMET — Arcade Rush: synthesized sound effects.
// One job: every sound is a WebAudio oscillator, built in code —
// no audio files, no network. The context starts on the first
// player gesture, so the game stays silent until it is played.

export function createSoundBank() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  // Unlock audio from a user gesture (key press or click).
  function unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  // One short tone: frequency slides from `from` to `to` over `seconds`.
  function tone(from, to, seconds, type, volume, delay = 0) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, from), start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    // Pickup blip: pitch climbs with the combo multiplier.
    pickup(combo) {
      const base = 520 + combo * 90;
      tone(base, base * 1.6, 0.12, 'sine', 0.16);
      tone(base * 2, base * 2.4, 0.08, 'triangle', 0.06, 0.02);
    },
    rainbow() {
      [660, 830, 990, 1320].forEach((freq, i) => {
        tone(freq, freq * 1.1, 0.14, 'sine', 0.12, i * 0.06);
      });
    },
    // Short-range pulse blast zap.
    zap() {
      tone(900, 120, 0.22, 'sawtooth', 0.14);
      tone(1800, 300, 0.12, 'square', 0.05);
    },
    // Collision thud: low boom plus a noise-like low square burst.
    thud() {
      tone(160, 38, 0.35, 'sine', 0.3);
      tone(90, 45, 0.25, 'square', 0.1);
    },
    // Near-miss tick.
    closeCall() {
      tone(1200, 1500, 0.06, 'sine', 0.08);
    },
    // Wave fanfare: a rising four-note arpeggio.
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        tone(freq, freq, 0.16, 'triangle', 0.14, i * 0.09);
      });
    },
    // Game-over jingle: a slow descending line.
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => {
        tone(freq, freq * 0.94, 0.3, 'triangle', 0.15, i * 0.18);
      });
    },
  };
}
