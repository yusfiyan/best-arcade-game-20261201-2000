// Every sound is synthesized with WebAudio — no audio files, no network.
// A soft pentatonic pluck loop hums underneath; dashes whoosh, embers chime,
// bats screech, and the wave fanfare and game-over line are tiny melodies.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let musicStep = 0;
  const PLUCKS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume();
  }

  function tone(freq, dur, type, volume, when = 0, slideTo = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise(dur, volume, fromFreq, toFreq) {
    if (!context || muted) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(fromFreq, start);
    filter.frequency.exponentialRampToValueAtTime(toFreq, start + dur);
    filter.Q.value = 1.2;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + dur);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    dash() { noise(0.22, 0.5, 900, 2400); tone(320, 0.18, 'sine', 0.18, 0, 640); },
    ember(combo) {
      const base = 660 * (1 + 0.06 * Math.min(combo, 5));
      tone(base, 0.16, 'sine', 0.28);
      tone(base * 1.5, 0.22, 'sine', 0.16, 0.05);
    },
    gold() {
      tone(880, 0.14, 'triangle', 0.3);
      tone(1174.66, 0.14, 'triangle', 0.3, 0.07);
      tone(1567.98, 0.28, 'triangle', 0.26, 0.14);
    },
    scare() { tone(1400, 0.3, 'sawtooth', 0.16, 0, 320); noise(0.18, 0.25, 2400, 500); },
    hit() { tone(160, 0.3, 'square', 0.32, 0, 55); noise(0.25, 0.4, 500, 120); },
    wave() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.22, i * 0.09));
    },
    gameOver() {
      [392, 329.63, 261.63, 196].forEach((freq, i) => tone(freq, 0.42, 'triangle', 0.24, i * 0.22));
    },
    // One quiet pluck every half second while playing, walking the pentatonic.
    music(dt, playing) {
      if (!context || muted || !playing) return;
      musicTimer += dt;
      if (musicTimer < 0.5) return;
      musicTimer -= 0.5;
      musicStep += 1;
      const pick = PLUCKS[(musicStep * 7 + 3) % PLUCKS.length];
      tone(pick, 0.5, 'sine', 0.05);
    },
  };
}
