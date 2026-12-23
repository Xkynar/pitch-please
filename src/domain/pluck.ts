/**
 * Plucked-string synthesis (Karplus-Strong with the usual Jaffe-Smith extensions):
 * a noise burst circulates in a tuned delay line with a gentle low-pass, which is
 * physically close to a vibrating string, so it sounds like a guitar rather than a beep.
 *
 * Tuning is exact: the averaging filter's half-sample delay is compensated and the
 * fractional part of the period is handled by a first-order all-pass filter.
 */
export interface PluckOptions {
  seconds?: number;
  /** Seconds for the note to fall by 60 dB at 110 Hz; higher notes ring a little shorter. */
  decay?: number;
  /** 0..1, where along the string it's picked (0.13 is near the bridge, bright). */
  pickPosition?: number;
  /** 0..1, how bright the attack is. */
  brightness?: number;
  /** Seed for the noise burst, so results are repeatable. */
  seed?: number;
}

export function renderPluck(hz: number, sampleRate: number, opts: PluckOptions = {}): Float32Array<ArrayBuffer> {
  const { seconds = 2.5, decay = 4, pickPosition = 0.18, brightness = 0.6, seed = 12345 } = opts;
  const n = Math.floor(seconds * sampleRate);
  const out = new Float32Array(n);

  // Loop delay = period - 0.5 (averaging filter) = N whole samples + fractional all-pass delay.
  const period = sampleRate / hz;
  let N = Math.floor(period - 0.5);
  let frac = period - 0.5 - N;
  if (frac < 0.1) {
    // Keep the all-pass delay in its well-behaved range.
    N -= 1;
    frac += 1;
  }
  const apC = (1 - frac) / (1 + frac);

  // Per-period loss so the note decays over `decay` seconds (shorter for higher notes).
  const t60 = decay * Math.pow(110 / hz, 0.35);
  const loss = Math.pow(10, -3 / (t60 * hz));

  // Excitation: low-passed noise burst, comb-filtered for pick position.
  let s = seed >>> 0 || 1;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const line = new Float32Array(N);
  let lp = 0;
  const a = 0.2 + 0.75 * brightness;
  for (let i = 0; i < N; i++) {
    lp += a * (rand() - lp);
    line[i] = lp;
  }
  const P = Math.max(1, Math.round(N * pickPosition));
  const excite = Float32Array.from(line);
  for (let i = 0; i < N; i++) line[i] = excite[i] - (i >= P ? excite[i - P] : 0);
  let mean = 0;
  for (let i = 0; i < N; i++) mean += line[i];
  mean /= N;
  let peak = 0;
  for (let i = 0; i < N; i++) {
    line[i] -= mean;
    peak = Math.max(peak, Math.abs(line[i]));
  }
  if (peak > 0) for (let i = 0; i < N; i++) line[i] /= peak;

  let idx = 0;
  let prev = 0; // previous delay-line output, for the 2-tap average
  let apX = 0; // all-pass state
  let apY = 0;
  for (let t = 0; t < n; t++) {
    const x = line[idx];
    const avg = 0.5 * (x + prev) * loss;
    prev = x;
    const y = apC * avg + apX - apC * apY;
    apX = avg;
    apY = y;
    line[idx] = y;
    out[t] = x;
    idx = idx + 1 === N ? 0 : idx + 1;
  }

  // Short fade-in/out to avoid clicks, then normalise.
  const fadeIn = Math.min(n, Math.floor(sampleRate * 0.002));
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  const fadeOut = Math.min(n, Math.floor(sampleRate * 0.05));
  for (let i = 0; i < fadeOut; i++) out[n - 1 - i] *= i / fadeOut;
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(out[i]));
  if (max > 0) for (let i = 0; i < n; i++) out[i] *= 0.8 / max;
  return out;
}
