import { type EffectStyleId } from "./preferences";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

/**
 * Tactile ceramic/wood ratchet click synchronized to slice boundary crossings.
 */
export function playTickSound(speedRatio = 0.5): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, speedRatio));
  const freq = 520 + clamped * 360;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.026);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1250 + clamped * 600, now);
  filter.Q.setValueAtTime(2.2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.08 + clamped * 0.03, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.036);
}

/**
 * Subtle mechanical release sound when pressing the hub or spin button.
 */
export function playSpinStartSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * Soft harmonic chime when the wheel settles on a winner.
 */
export function playWinChime(style: EffectStyleId): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes =
    style === "minimal"
      ? [523.25, 783.99]
      : style === "aurora"
      ? [523.25, 659.25, 783.99, 987.77]
      : style === "firework"
      ? [587.33, 739.99, 880, 1174.66]
      : [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, index) => {
    const start = now + index * 0.068;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = index === notes.length - 1 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.085 - index * 0.008, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.56);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 0.6);
  });
}
