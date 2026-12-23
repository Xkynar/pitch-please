import { fromMidi, midiToHz, noteToHz, normaliseNoteName, toMidi, transpose } from '../notes';

describe('notes', () => {
  it('maps note names to MIDI numbers', () => {
    expect(toMidi('A', 4)).toBe(69);
    expect(toMidi('C', 4)).toBe(60);
    expect(toMidi('E', 2)).toBe(40);
    expect(toMidi('Eb', 2)).toBe(39);
    expect(toMidi('D#', 2)).toBe(39);
    // Octave follows the letter: Cb4 is B3, B#3 is C4.
    expect(toMidi('Cb', 4)).toBe(59);
    expect(toMidi('B#', 3)).toBe(60);
    expect(toMidi('H', 2)).toBeNull();
  });

  it('round-trips MIDI with either spelling', () => {
    expect(fromMidi(39, 'flats')).toEqual({ note: 'Eb', octave: 2 });
    expect(fromMidi(39, 'sharps')).toEqual({ note: 'D#', octave: 2 });
    for (let m = 24; m <= 76; m++) {
      const { note, octave } = fromMidi(m, 'flats');
      expect(toMidi(note, octave)).toBe(m);
    }
  });

  it('computes equal-tempered frequencies', () => {
    expect(midiToHz(69)).toBe(440);
    expect(noteToHz('E', 2)).toBeCloseTo(82.41, 2);
    expect(noteToHz('D', 2)).toBeCloseTo(73.42, 2);
    expect(noteToHz('E', 4)).toBeCloseTo(329.63, 2);
    expect(noteToHz('A', 4, 432)).toBe(432);
  });

  it('transposes across octave boundaries', () => {
    expect(transpose('C', 3, -1, 'sharps')).toEqual({ note: 'B', octave: 2 });
    expect(transpose('B', 2, 1, 'flats')).toEqual({ note: 'C', octave: 3 });
    expect(transpose('E', 2, -2, 'sharps')).toEqual({ note: 'D', octave: 2 });
    expect(transpose('F#', 3, 0, 'flats')).toEqual({ note: 'Gb', octave: 3 });
  });

  it('normalises user input', () => {
    expect(normaliseNoteName(' f# ')).toBe('F#');
    expect(normaliseNoteName('bb')).toBe('Bb');
    expect(normaliseNoteName('x')).toBeNull();
  });
});
