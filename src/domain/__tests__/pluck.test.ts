import { noteToHz } from '../notes';
import { centsOff, detectPitch, rms } from '../pitch';
import { renderPluck } from '../pluck';

const SR = 44100;

describe('renderPluck', () => {
  it.each(['C2', 'D2', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4', 'A4', 'E5'])('is in tune at %s (within 1 cent)', (name) => {
    const hz = noteToHz(name.slice(0, -1), Number(name.slice(-1)))!;
    const out = renderPluck(hz, SR, { seconds: 1 });
    // Skip the noisy attack.
    const r = detectPitch(out.subarray(4410, 4410 + 4096), SR);
    expect(r).not.toBeNull();
    expect(Math.abs(centsOff(r!.hz, hz))).toBeLessThan(1);
  });

  it('decays like a plucked string', () => {
    const out = renderPluck(110, SR, { seconds: 2 });
    const early = rms(out.subarray(2000, 6000));
    const late = rms(out.subarray(SR * 1.5, SR * 1.5 + 4000));
    expect(late).toBeLessThan(early * 0.5);
    expect(late).toBeGreaterThan(0);
  });

  it('stays within range', () => {
    const out = renderPluck(82.41, SR);
    expect(Math.max(...Array.from(out, Math.abs))).toBeLessThanOrEqual(0.81);
  });
});
