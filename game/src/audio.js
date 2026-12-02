// Tiny synthesized sounds: short oscillator blips through WebAudio, no
// audio files. Each action has its own little two-note shape; nothing here
// loads over the network.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = undefined;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context || null;
  }

  function blip(frequency, when, length, type, gainValue) {
    const audio = ensure();
    if (!audio || muted) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audio.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(gainValue, audio.currentTime + when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + when + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(audio.currentTime + when);
    oscillator.stop(audio.currentTime + when + length + 0.05);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      blip(220, 0, 0.12, 'triangle', 0.12);
      blip(330, 0.07, 0.14, 'triangle', 0.1);
    },
    water() {
      blip(520, 0, 0.1, 'sine', 0.09);
      blip(660, 0.09, 0.1, 'sine', 0.09);
      blip(780, 0.18, 0.12, 'sine', 0.07);
    },
    harvest() {
      blip(523, 0, 0.1, 'triangle', 0.12);
      blip(659, 0.08, 0.1, 'triangle', 0.12);
      blip(784, 0.16, 0.18, 'triangle', 0.12);
    },
    buy() {
      blip(880, 0, 0.08, 'square', 0.05);
      blip(1174, 0.07, 0.12, 'square', 0.05);
    },
    day() {
      blip(392, 0, 0.14, 'sine', 0.1);
      blip(523, 0.12, 0.2, 'sine', 0.1);
    },
    invalid() {
      blip(140, 0, 0.12, 'sawtooth', 0.05);
    },
  };
}
