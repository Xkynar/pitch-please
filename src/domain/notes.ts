/**
 * Note names, MIDI numbers and frequencies.
 *
 * Strings are stored as a note name ("D", "F#", "Eb") plus a scientific-pitch
 * octave (E2 is the low string of a guitar in standard tuning). Frequencies are
 * always derived, never stored, so a custom A4 reference just works.
 */

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export type Spelling = 'sharps' | 'flats';

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Normalises user input like "f#" or "bb" to "F#" / "Bb". */
export function normaliseNoteName(note: string): string | null {
  const m = /^([A-Ga-g])(#|b)?$/.exec(note.trim());
  if (!m) return null;
  return m[1].toUpperCase() + (m[2] ?? '');
}

/** MIDI note number. C4 = 60, A4 = 69, E2 = 40. */
export function toMidi(note: string, octave: number): number | null {
  const m = /^([A-Ga-g])(#|b)?$/.exec(note.trim());
  if (!m) return null;
  let semis = LETTER_PC[m[1].toUpperCase()];
  if (m[2] === '#') semis += 1;
  if (m[2] === 'b') semis -= 1;
  // Cb4 is B3 and B#3 is C4: octave follows the letter, so no wrapping here.
  return (octave + 1) * 12 + semis;
}

export function fromMidi(midi: number, spelling: Spelling = 'sharps'): { note: string; octave: number } {
  const names = spelling === 'flats' ? FLAT_NAMES : SHARP_NAMES;
  const pc = ((midi % 12) + 12) % 12;
  return { note: names[pc], octave: Math.floor(midi / 12) - 1 };
}

/** Equal-temperament frequency in Hz. */
export function midiToHz(midi: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69) / 12);
}

export function noteToHz(note: string, octave: number, a4Hz = 440): number | null {
  const midi = toMidi(note, octave);
  return midi === null ? null : midiToHz(midi, a4Hz);
}

export function formatHz(hz: number): string {
  return hz.toFixed(2);
}

/** Shift a note by a number of semitones, keeping the requested spelling. */
export function transpose(
  note: string,
  octave: number,
  semitones: number,
  spelling: Spelling,
): { note: string; octave: number } | null {
  const midi = toMidi(note, octave);
  return midi === null ? null : fromMidi(midi + semitones, spelling);
}

export function spellingOf(note: string): Spelling {
  return note.endsWith('b') ? 'flats' : 'sharps';
}
