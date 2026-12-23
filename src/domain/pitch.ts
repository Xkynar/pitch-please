/**
 * Pitch detection for the tuner: YIN (de Cheveigné & Kawahara, 2002).
 *
 * Time-domain, so it copes with guitar strings whose harmonics are louder than the
 * fundamental (the low strings), which fools simple FFT peak picking.
 */

export interface PitchResult {
  hz: number;
  /** 0..1, how periodic the signal is. Above ~0.85 is a clean note. */
  clarity: number;
}

export interface YinOptions {
  /** Lowest pitch to look for. 60 Hz covers a low B on a 6-string in drop tunings. */
  minHz?: number;
  maxHz?: number;
  /** YIN absolute threshold. Lower is stricter. */
  threshold?: number;
  /** Ignore buffers quieter than this RMS (0..1). */
  minRms?: number;
}

/**
 * Downsamples by averaging each group of `factor` samples (a cheap low-pass).
 * Guitar fundamentals sit below ~1.2 kHz, so 44.1 kHz / 4 = 11 kHz loses nothing
 * the detector needs and makes YIN ~16x cheaper, which matters on the JS thread.
 */
export function decimate(src: ArrayLike<number>, factor: number): Float32Array {
  const n = Math.floor(src.length / factor);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const base = i * factor;
    for (let k = 0; k < factor; k++) sum += src[base + k];
    out[i] = sum / factor;
  }
  return out;
}

export function rms(buf: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
}

/**
 * Detects the fundamental of `buf`. Returns null for silence or noise.
 * The buffer should hold at least two periods of the lowest pitch (2048 samples at 44.1 kHz covers ~43 Hz).
 */
export function detectPitch(buf: ArrayLike<number>, sampleRate: number, opts: YinOptions = {}): PitchResult | null {
  const { minHz = 60, maxHz = 1200, threshold = 0.15, minRms = 0.004 } = opts;
  if (rms(buf) < minRms) return null;

  const maxTau = Math.min(Math.floor(sampleRate / minHz), Math.floor(buf.length / 2));
  const minTau = Math.max(2, Math.floor(sampleRate / maxHz));
  const window = buf.length - maxTau;
  if (maxTau <= minTau || window <= 0) return null;

  // Step 2: difference function. Step 3: cumulative mean normalised difference.
  const d = new Float32Array(maxTau + 1);
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const delta = buf[i] - buf[i + tau];
      sum += delta * delta;
    }
    running += sum;
    d[tau] = running === 0 ? 1 : (sum * tau) / running;
  }

  // Step 4: first dip under the threshold, then walk to its local minimum.
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (d[t] < threshold) {
      while (t + 1 <= maxTau && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) return null;

  // Step 5: parabolic interpolation for sub-sample accuracy.
  let better = tau;
  if (tau > 1 && tau < maxTau) {
    const a = d[tau - 1];
    const b = d[tau];
    const c = d[tau + 1];
    const denom = a + c - 2 * b;
    if (denom !== 0) better = tau + (a - c) / (2 * denom);
  }

  return { hz: sampleRate / better, clarity: Math.max(0, Math.min(1, 1 - d[tau])) };
}

/** Cents from `target` to `hz`. +100 is a semitone sharp. */
export function centsOff(hz: number, target: number): number {
  return 1200 * Math.log2(hz / target);
}

/** Index of the string whose target is closest to `hz` (in cents). */
export function nearestString(hz: number, targets: number[]): number {
  let best = 0;
  let bestDist = Infinity;
  targets.forEach((t, i) => {
    const dist = Math.abs(centsOff(hz, t));
    if (dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  });
  return best;
}

/** Within this many cents counts as in tune. */
export const IN_TUNE_CENTS = 5;

/**
 * Smooths a stream of readings: median of the last few, and drops octave jumps
 * (a common YIN error on decaying low strings) unless they persist.
 */
export class PitchSmoother {
  private history: number[] = [];
  constructor(private size = 5) {}

  push(hz: number): number {
    const last = this.history[this.history.length - 1];
    if (last !== undefined) {
      const ratio = hz / last;
      const octaveJump = Math.abs(ratio - 2) < 0.06 || Math.abs(ratio - 0.5) < 0.03;
      // Reset on a real note change (> ~1.5 semitones), keep history otherwise.
      if (!octaveJump && Math.abs(centsOff(hz, last)) > 150) this.history = [];
    }
    this.history.push(hz);
    if (this.history.length > this.size) this.history.shift();
    const sorted = [...this.history].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  reset() {
    this.history = [];
  }
}

/**
 * What the app runs: YIN on a 4x downsampled copy to find the pitch cheaply, then a
 * narrow search on the full-rate signal around that period for sub-cent accuracy
 * (the coarse grid alone drifts a few cents on high notes).
 */
export function detectPitchFast(buf: ArrayLike<number>, sampleRate: number, factor = 4, opts: YinOptions = {}): PitchResult | null {
  const coarse = detectPitch(decimate(buf, factor), sampleRate / factor, opts);
  if (!coarse) return null;

  const period = sampleRate / coarse.hz;
  const lo = Math.max(2, Math.floor(period - factor * 1.5));
  const hi = Math.ceil(period + factor * 1.5);
  const window = Math.min(2048, buf.length - hi - 1);
  if (window < 256) return coarse;

  // Raw difference function over the narrow band of lags; its minimum is the period.
  const d: number[] = [];
  for (let tau = lo - 1; tau <= hi + 1; tau++) {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const delta = buf[i] - buf[i + tau];
      sum += delta * delta;
    }
    d.push(sum);
  }
  let best = 1;
  for (let i = 2; i < d.length - 1; i++) if (d[i] < d[best]) best = i;
  const a = d[best - 1];
  const b = d[best];
  const c = d[best + 1];
  const denom = a + c - 2 * b;
  const tau = lo - 1 + best + (denom !== 0 ? (a - c) / (2 * denom) : 0);
  return { hz: sampleRate / tau, clarity: coarse.clarity };
}
