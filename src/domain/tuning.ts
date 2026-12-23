import { midiToHz, normaliseNoteName, toMidi, type Spelling } from './notes';

export type Instrument = 'guitar-6';

/** One string, stored low to high. */
export interface TuningString {
  note: string; // "D", "F#", "Eb"
  octave: number; // scientific pitch, E2 = low E on a standard guitar
}

export interface Tuning {
  id: string;
  name: string;
  instrument: Instrument;
  isBuiltIn: boolean;
  /** Low string first. A 6-string guitar has strings[0] = string 6. */
  strings: TuningString[];
  referenceA4Hz: number;
  notes: string;
}

export type TuningDraft = Pick<Tuning, 'name' | 'instrument' | 'strings' | 'referenceA4Hz' | 'notes'>;

export const STRING_COUNT: Record<Instrument, number> = { 'guitar-6': 6 };

/** Lowest and highest note a string may be tuned to (C1 to E5). Wide on purpose. */
export const MIN_MIDI = 24;
export const MAX_MIDI = 76;
export const MIN_A4 = 400;
export const MAX_A4 = 480;
export const MAX_NAME_LENGTH = 40;

export function stringNumber(indexLowToHigh: number, total: number): number {
  return total - indexLowToHigh;
}

export function stringHz(s: TuningString, a4Hz: number): number {
  const midi = toMidi(s.note, s.octave);
  return midi === null ? NaN : midiToHz(midi, a4Hz);
}

/** "DADGAD" style compact label. */
export function shortLabel(strings: TuningString[]): string {
  return strings.map((s) => s.note).join(' ');
}

export function tuningSpelling(strings: TuningString[]): Spelling {
  return strings.some((s) => s.note.endsWith('b')) ? 'flats' : 'sharps';
}

/** Same pitches, ignoring enharmonic spelling and name. */
export function samePitches(a: TuningString[], b: TuningString[]): boolean {
  return a.length === b.length && a.every((s, i) => toMidi(s.note, s.octave) === toMidi(b[i].note, b[i].octave));
}

export type DraftErrors = Partial<Record<'name' | 'referenceA4Hz' | 'strings', string>> & {
  stringIndex?: number;
};

export function validateDraft(d: TuningDraft): DraftErrors {
  const errors: DraftErrors = {};
  const name = d.name.trim();
  if (!name) errors.name = 'Give the tuning a name.';
  else if (name.length > MAX_NAME_LENGTH) errors.name = `Keep the name under ${MAX_NAME_LENGTH} characters.`;

  if (!Number.isFinite(d.referenceA4Hz) || d.referenceA4Hz < MIN_A4 || d.referenceA4Hz > MAX_A4) {
    errors.referenceA4Hz = `A4 must be between ${MIN_A4} and ${MAX_A4} Hz.`;
  }

  if (d.strings.length !== STRING_COUNT[d.instrument]) {
    errors.strings = `A ${d.instrument} needs ${STRING_COUNT[d.instrument]} strings.`;
  } else {
    d.strings.forEach((s, i) => {
      if (errors.strings) return;
      const midi = normaliseNoteName(s.note) === null ? null : toMidi(s.note, s.octave);
      if (midi === null || !Number.isInteger(s.octave)) {
        errors.strings = `String ${stringNumber(i, d.strings.length)} has an invalid note.`;
        errors.stringIndex = i;
      } else if (midi < MIN_MIDI || midi > MAX_MIDI) {
        errors.strings = `String ${stringNumber(i, d.strings.length)} is out of range.`;
        errors.stringIndex = i;
      }
    });
  }
  return errors;
}

export function isValid(errors: DraftErrors): boolean {
  return !errors.name && !errors.referenceA4Hz && !errors.strings;
}

/** Trims and normalises a draft before saving. */
export function cleanDraft(d: TuningDraft): TuningDraft {
  return {
    ...d,
    name: d.name.trim(),
    notes: d.notes.trim(),
    strings: d.strings.map((s) => ({ note: normaliseNoteName(s.note) ?? s.note, octave: s.octave })),
  };
}

/** Semitones each string moves to get from one tuning to another (low to high). */
export function semitoneOffsets(from: TuningString[], to: TuningString[]): (number | null)[] {
  return to.map((s, i) => {
    const a = from[i] ? toMidi(from[i].note, from[i].octave) : null;
    const b = toMidi(s.note, s.octave);
    return a === null || b === null ? null : b - a;
  });
}

export function formatOffset(n: number | null): string {
  if (n === null) return '?';
  if (n === 0) return '·';
  return n > 0 ? `+${n}` : `−${-n}`;
}
