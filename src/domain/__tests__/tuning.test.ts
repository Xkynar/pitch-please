import { PRESET_TUNINGS, STANDARD } from '../presets';
import { cleanDraft, isValid, samePitches, semitoneOffsets, validateDraft, type TuningDraft } from '../tuning';

const draft = (over: Partial<TuningDraft> = {}): TuningDraft => ({
  name: 'Test',
  instrument: 'guitar-6',
  strings: STANDARD.strings,
  referenceA4Hz: 440,
  notes: '',
  ...over,
});

describe('presets', () => {
  it('are all valid six-string tunings with unique ids and pitches', () => {
    const ids = new Set<string>();
    PRESET_TUNINGS.forEach((t) => {
      expect(isValid(validateDraft(t))).toBe(true);
      expect(ids.has(t.id)).toBe(false);
      ids.add(t.id);
    });
    PRESET_TUNINGS.forEach((a, i) =>
      PRESET_TUNINGS.slice(i + 1).forEach((b) => expect(samePitches(a.strings, b.strings)).toBe(false)),
    );
  });

  it('describes DADGAD as offsets from standard', () => {
    const dadgad = PRESET_TUNINGS.find((t) => t.name === 'DADGAD')!;
    expect(semitoneOffsets(STANDARD.strings, dadgad.strings)).toEqual([-2, 0, 0, 0, -2, -2]);
  });
});

describe('validateDraft', () => {
  it('accepts a good draft', () => {
    expect(isValid(validateDraft(draft()))).toBe(true);
  });

  it('requires a name', () => {
    expect(validateDraft(draft({ name: '   ' })).name).toBeDefined();
  });

  it('bounds the A4 reference', () => {
    expect(validateDraft(draft({ referenceA4Hz: 432 })).referenceA4Hz).toBeUndefined();
    expect(validateDraft(draft({ referenceA4Hz: 300 })).referenceA4Hz).toBeDefined();
    expect(validateDraft(draft({ referenceA4Hz: NaN })).referenceA4Hz).toBeDefined();
  });

  it('flags bad strings with their index', () => {
    const strings = STANDARD.strings.map((s) => ({ ...s }));
    strings[1] = { note: 'Q', octave: 2 };
    const e = validateDraft(draft({ strings }));
    expect(e.strings).toMatch(/String 5/);
    expect(e.stringIndex).toBe(1);
    expect(validateDraft(draft({ strings: strings.slice(0, 5) })).strings).toBeDefined();
    const tooHigh = STANDARD.strings.map((s) => ({ ...s }));
    tooHigh[5] = { note: 'C', octave: 7 };
    expect(validateDraft(draft({ strings: tooHigh })).stringIndex).toBe(5);
  });

  it('cleans drafts before saving', () => {
    const strings = STANDARD.strings.map((s) => ({ ...s, note: s.note.toLowerCase() }));
    const c = cleanDraft(draft({ name: '  My tuning ', notes: ' hi ', strings }));
    expect(c.name).toBe('My tuning');
    expect(c.notes).toBe('hi');
    expect(c.strings[0].note).toBe('E');
  });
});
