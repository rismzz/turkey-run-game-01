// Gobble Dash — Turkey Escape: synthesised sound. One clear job: every
// effect and the little banjo-ish menu tune, made with WebAudio alone —
// no audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function gobble() {
    // Two quick clucks: the turkey's signature sound.
    tone(520, 0.07, 'square', 0.10, 340);
    setTimeout(() => tone(620, 0.08, 'square', 0.10, 380), 90);
  }

  const sounds = {
    jump() { tone(280, 0.16, 'sine', 0.14, 640); },
    dash() { tone(700, 0.12, 'sawtooth', 0.08, 1400); },
    corn() { tone(880, 0.09, 'sine', 0.12, 1320); gobble(); },
    hide() { tone(440, 0.2, 'triangle', 0.12, 220); },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.18, 60);
      tone(90, 0.3, 'square', 0.14, 40);
    },
    stage() { tone(523, 0.12, 'triangle', 0.12); setTimeout(() => tone(784, 0.18, 'triangle', 0.12), 120); },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.12), i * 170));
    },
    escaped() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.13), i * 130));
      setTimeout(gobble, 560);
    },
  };

  return {
    play(name) {
      if (sounds[name]) sounds[name]();
    },
    setMuted(m) {
      muted = m;
      if (m) this.stopMusic();
    },
    isMuted() { return muted; },
    unlock() { ensure(); },
    startMusic() {
      if (muted || musicTimer) return;
      ensure();
      // A cheerful plucky loop: C - F - G - C, one note per beat.
      const notes = [523, 659, 784, 659, 587, 698, 880, 698];
      let i = 0;
      musicTimer = setInterval(() => {
        if (muted) return;
        tone(notes[i % notes.length], 0.22, 'triangle', 0.05);
        i++;
      }, 240);
    },
    stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    },
  };
}
