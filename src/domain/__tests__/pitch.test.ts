import { noteToHz } from '../notes';
import { centsOff, decimate, detectPitch, detectPitchFast, nearestString, PitchSmoother } from '../pitch';

const SR = 44100;

/** A plucked-string-like tone: fundamental plus strong harmonics, slight decay and noise. */
function tone(hz: number, n = 4096, harmonics = [1, 1.6, 1.2, 0.8, 0.5]) {
  const buf = new Float32Array(n);
  let seed = 1;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    harmonics.forEach((a, k) => (v += a * Math.sin(2 * Math.PI * hz * (k + 1) * t)));
    buf[i] = (v / 5) * Math.exp(-t * 2) + noise();
  }
  return buf;
}

describe('detectPitch', () => {
  const strings = ['D2', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4', 'C2'];
  it.each(strings)('finds %s within 2 cents, despite loud harmonics', (name) => {
    const hz = noteToHz(name.slice(0, -1), Number(name.slice(-1)))!;
    const r = detectPitch(tone(hz), SR);
    expect(r).not.toBeNull();
    expect(Math.abs(centsOff(r!.hz, hz))).toBeLessThan(2);
    expect(r!.clarity).toBeGreaterThan(0.8);
  });

  it('sees a slightly flat string as flat', () => {
    const target = 110;
    const r = detectPitch(tone(target * Math.pow(2, -12 / 1200)), SR)!;
    expect(centsOff(r.hz, target)).toBeCloseTo(-12, 0);
  });

  it('ignores silence and noise', () => {
    expect(detectPitch(new Float32Array(4096), SR)).toBeNull();
    let seed = 7;
    const noise = Float32Array.from({ length: 4096 }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.5);
    expect(detectPitch(noise, SR)).toBeNull();
  });
});

describe('nearestString', () => {
  it('picks the closest target', () => {
    const dadgad = [73.42, 110, 146.83, 196, 220, 293.66];
    expect(nearestString(108, dadgad)).toBe(1);
    expect(nearestString(75, dadgad)).toBe(0);
    expect(nearestString(215, dadgad)).toBe(4);
  });
});

describe('PitchSmoother', () => {
  it('rejects a one-off octave jump', () => {
    const s = new PitchSmoother(5);
    [110, 110.2, 109.9, 220, 110.1].forEach((v) => s.push(v));
    expect(s.push(110)).toBeCloseTo(110, 0);
  });
  it('follows a real note change at once', () => {
    const s = new PitchSmoother(5);
    [110, 110, 110].forEach((v) => s.push(v));
    expect(s.push(147)).toBe(147);
  });
});

describe('decimated detection (what the app runs)', () => {
  /** Bright tone with 12 harmonics, so aliasing from the cheap low-pass would show up. */
  const bright = (hz: number) => tone(hz, 4096, Array.from({ length: 12 }, (_, k) => 1 / (k + 1)));
  it.each([73.42, 82.41, 110, 146.83, 196, 246.94, 329.63, 659.25])('finds %f Hz within 1 cent', (hz) => {
    expect(decimate(bright(hz), 4).length).toBe(1024);
    const r = detectPitchFast(bright(hz), SR);
    expect(r).not.toBeNull();
    expect(Math.abs(centsOff(r!.hz, hz))).toBeLessThan(1);
  });
});
