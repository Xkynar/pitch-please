import type { Tuning, TuningString } from './tuning';

/** Parses "D2 A2 D3 G3 A3 D4" (low to high). */
function s(spec: string): TuningString[] {
  return spec.split(' ').map((tok) => {
    const m = /^([A-G][#b]?)(-?\d)$/.exec(tok);
    if (!m) throw new Error(`Bad preset note ${tok}`);
    return { note: m[1], octave: Number(m[2]) };
  });
}

function preset(slug: string, name: string, spec: string, notes = ''): Tuning {
  return {
    id: `preset:${slug}`,
    name,
    instrument: 'guitar-6',
    isBuiltIn: true,
    strings: s(spec),
    referenceA4Hz: 440,
    notes,
  };
}

export const PRESET_TUNINGS: Tuning[] = [
  preset('standard', 'Standard', 'E2 A2 D3 G3 B3 E4'),
  preset('half-step-down', 'Half-step down', 'Eb2 Ab2 Db3 Gb3 Bb3 Eb4', 'Every string a semitone below standard.'),
  preset('whole-step-down', 'Whole-step down', 'D2 G2 C3 F3 A3 D4', 'Every string a whole step below standard.'),
  preset('drop-d', 'Drop D', 'D2 A2 D3 G3 B3 E4', 'Standard with the low E dropped a whole step.'),
  preset('double-drop-d', 'Double drop D', 'D2 A2 D3 G3 B3 D4', 'Both E strings dropped to D.'),
  preset('drop-c', 'Drop C', 'C2 G2 C3 F3 A3 D4', 'Drop D, a whole step lower.'),
  preset('dadgad', 'DADGAD', 'D2 A2 D3 G3 A3 D4', 'Dsus4. Celtic and folk staple.'),
  preset('open-d', 'Open D', 'D2 A2 D3 F#3 A3 D4', 'Strummed open, it rings a D major chord.'),
  preset('open-g', 'Open G', 'D2 G2 D3 G3 B3 D4', 'Also written DGDGBD. Strummed open, a G major chord.'),
  preset('open-e', 'Open E', 'E2 B2 E3 G#3 B3 E4', 'Strummed open, an E major chord.'),
  preset('open-a', 'Open A', 'E2 A2 E3 A3 C#4 E4', 'Strummed open, an A major chord.'),
  preset('open-c', 'Open C', 'C2 G2 C3 G3 C4 E4', 'Also written CGCGCE. Strummed open, a C major chord.'),
];

export function findPreset(id: string): Tuning | undefined {
  return PRESET_TUNINGS.find((t) => t.id === id);
}

export const STANDARD = PRESET_TUNINGS[0];
