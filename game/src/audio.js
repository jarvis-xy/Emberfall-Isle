// Sound with no files: short WebAudio blips for chops, pickups, building,
// bites and the dawn chime. Nothing loads over the network.
export function createAudio() {
  let context = null;
  let muted = false;
  function ensure() {
    if (!context) {
      try { context = new (window.AudioContext || window.webkitAudioContext)(); } catch { context = null; }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }
  function tone(freq, duration, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }
  return {
    chop() { tone(180, 0.09, 'triangle', 0.12, 90); },
    pickup() { tone(660, 0.12, 'sine', 0.09, 990); },
    build() { tone(220, 0.18, 'square', 0.06, 330); tone(440, 0.18, 'sine', 0.06); },
    hurt() { tone(140, 0.25, 'sawtooth', 0.12, 70); },
    wolfDown() { tone(320, 0.2, 'triangle', 0.1, 120); },
    eat() { tone(520, 0.1, 'sine', 0.08, 700); },
    dawn() { tone(523, 0.3, 'sine', 0.07); tone(784, 0.4, 'sine', 0.05); },
    toggleMute() { muted = !muted; return muted; },
  };
}
