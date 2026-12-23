/** text: plain text/ASCII tab. alphatex: alphaTex source in `tab`. file: an imported Guitar Pro / MusicXML file. */
export type TabKind = 'text' | 'alphatex' | 'file';

/** File types alphaTab can open. */
export const TAB_FILE_EXTENSIONS = ['gp', 'gp3', 'gp4', 'gp5', 'gpx', 'gp7', 'musicxml', 'xml', 'mxl', 'alphatex', 'atex', 'tex'] as const;

export function tabFileExtension(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : '';
}

export const isSupportedTabFile = (name: string) => (TAB_FILE_EXTENSIONS as readonly string[]).includes(tabFileExtension(name));

/** alphaTex files are text and load through alphaTab's tex() rather than its binary importers. */
export const isAlphaTexFile = (name: string) => ['alphatex', 'atex', 'tex'].includes(tabFileExtension(name));

/** Guitar sound for tab playback: 'auto' keeps the file's own instruments, otherwise a General MIDI guitar program. */
export type GuitarSound = 'auto' | '24' | '25' | '27' | '29' | '30';

export const GUITAR_SOUNDS: { value: GuitarSound; label: string }[] = [
  { value: 'auto', label: 'From file' },
  { value: '24', label: 'Nylon' },
  { value: '25', label: 'Steel acoustic' },
  { value: '27', label: 'Clean electric' },
  { value: '29', label: 'Overdrive' },
  { value: '30', label: 'Distortion' },
];

export const isGuitarSound = (v: unknown): v is GuitarSound => GUITAR_SOUNDS.some((g) => g.value === v);

export interface Song {
  id: string;
  title: string;
  artist: string;
  tuningId: string | null;
  capo: number;
  key: string;
  notes: string;
  /** Plain text tab/chords (kind text) or alphaTex source (kind alphatex). */
  tab: string;
  tabKind: TabKind;
  /** Stored file name of an imported tab (kind file). */
  tabFile: string | null;
  tabFileName: string | null;
  /** Instrument used when the tab plays back. */
  guitarSound: GuitarSound;
  links: string[];
}

export type SongDraft = Omit<Song, 'id'>;

export const MAX_CAPO = 12;

export const emptySong = (tuningId: string | null): SongDraft => ({
  title: '',
  artist: '',
  tuningId,
  capo: 0,
  key: '',
  notes: '',
  tab: '',
  tabKind: 'text',
  tabFile: null,
  tabFileName: null,
  guitarSound: 'auto',
  links: [],
});

export type SongErrors = Partial<Record<'title' | 'capo' | 'links' | 'tab', string>>;

export function validateSong(d: SongDraft): SongErrors {
  const e: SongErrors = {};
  if (!d.title.trim()) e.title = 'Give the song a title.';
  if (!Number.isInteger(d.capo) || d.capo < 0 || d.capo > MAX_CAPO) e.capo = `Capo must be 0 to ${MAX_CAPO}.`;
  const bad = d.links.find((l) => l.trim() && !/^https?:\/\/\S+$/i.test(l.trim()));
  if (bad) e.links = `Not a web link: ${bad}`;
  if (d.tabKind === 'file' && !d.tabFile) e.tab = 'Import a tab file, or switch the tab to text.';
  return e;
}

export const songIsValid = (e: SongErrors) => !e.title && !e.capo && !e.links && !e.tab;

export function cleanSong(d: SongDraft): SongDraft {
  return {
    ...d,
    title: d.title.trim(),
    artist: d.artist.trim(),
    key: d.key.trim(),
    notes: d.notes.trim(),
    tab: d.tab.replace(/\s+$/, ''),
    links: d.links.map((l) => l.trim()).filter(Boolean),
  };
}

/** Whether the song has a tab that the alphaTab player can show. */
export const hasPlayableTab = (s: Pick<Song, 'tabKind' | 'tab' | 'tabFile'>) =>
  (s.tabKind === 'alphatex' && s.tab.trim().length > 0) || (s.tabKind === 'file' && !!s.tabFile);

/** Links typed one per line in the editor. */
export const parseLinks = (text: string) => text.split(/\n+/).map((l) => l.trim()).filter(Boolean);

export function matchesSong(s: Song, q: string): boolean {
  const n = q.trim().toLowerCase();
  return !n || s.title.toLowerCase().includes(n) || s.artist.toLowerCase().includes(n);
}
