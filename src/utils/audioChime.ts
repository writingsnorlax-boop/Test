/**
 * ============================================================================
 * FEATURE: Web Audio Focus Completion Chime (`src/utils/audioChime.ts`)
 * ============================================================================
 * What this feature is about:
 * Synthesizes a clean, gentle harmonic chime using the browser's native Web
 * Audio API without relying on external MP3/WAV asset files. Plays when a
 * Countdown Timer session completes.
 *
 * Different Use Cases:
 * 1. Audio Unlocking on User Gesture: `unlockAudioContext()` resumes any
 *    suspended AudioContext when the user clicks "Start" on the timer so the
 *    browser allows playback when a long 25–60 minute countdown finishes.
 * 2. Countdown Completion Alert: `playCompletionChime()` plays a pleasant
 *    three-note warm bell progression (C5 -> E5 -> G5) signaling focus end.
 * 3. Sound Test / Preview: Allows users to test the chime volume/tone directly
 *    from the Focus Timer card if desired.
 * ============================================================================
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function unlockAudioContext(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export function playCompletionChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    // Warm resonant triad: C5 (523.25Hz), E5 (659.25Hz), G5 (783.99Hz)
    const notes = [
      { freq: 523.25, delay: 0, duration: 0.55 },
      { freq: 659.25, delay: 0.16, duration: 0.6 },
      { freq: 783.99, delay: 0.32, duration: 0.9 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delay);

      gain.gain.setValueAtTime(0.0001, now + note.delay);
      gain.gain.exponentialRampToValueAtTime(0.18, now + note.delay + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.delay + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.delay);
      osc.stop(now + note.delay + note.duration + 0.05);
    }
  } catch {
    // Fail silently if audio hardware is unavailable
  }
}
