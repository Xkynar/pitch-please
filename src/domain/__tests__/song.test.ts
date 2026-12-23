import { cleanSong, emptySong, hasPlayableTab, isAlphaTexFile, isGuitarSound, isSupportedTabFile, parseLinks, songIsValid, validateSong } from '../song';

describe('songs', () => {
  it('needs a title', () => {
    expect(validateSong(emptySong(null)).title).toBeDefined();
    expect(songIsValid(validateSong({ ...emptySong('preset:dadgad'), title: 'Blackwaterside' }))).toBe(true);
  });
  it('bounds the capo', () => {
    expect(validateSong({ ...emptySong(null), title: 'x', capo: 13 }).capo).toBeDefined();
    expect(validateSong({ ...emptySong(null), title: 'x', capo: 5 }).capo).toBeUndefined();
  });
  it('checks links', () => {
    expect(validateSong({ ...emptySong(null), title: 'x', links: ['https://a.b/c'] }).links).toBeUndefined();
    expect(validateSong({ ...emptySong(null), title: 'x', links: ['not a link'] }).links).toBeDefined();
    expect(parseLinks(' https://a \n\n https://b ')).toEqual(['https://a', 'https://b']);
  });
  it('needs a file when the tab is a file', () => {
    expect(validateSong({ ...emptySong(null), title: 'x', tabKind: 'file' }).tab).toBeDefined();
    expect(validateSong({ ...emptySong(null), title: 'x', tabKind: 'file', tabFile: 'a.gp5' }).tab).toBeUndefined();
  });
  it('knows which files the player opens', () => {
    expect(isSupportedTabFile('Song.GP5')).toBe(true);
    expect(isSupportedTabFile('lead.musicxml')).toBe(true);
    expect(isSupportedTabFile('notes.pdf')).toBe(false);
    expect(isAlphaTexFile('riff.atex')).toBe(true);
    expect(hasPlayableTab({ tabKind: 'alphatex', tab: '  ', tabFile: null })).toBe(false);
    expect(hasPlayableTab({ tabKind: 'alphatex', tab: '0.6', tabFile: null })).toBe(true);
  });
  it('cleans before saving', () => {
    const c = cleanSong({ ...emptySong(null), title: ' T ', tab: 'e|--0--|\n\n', links: [' ', 'https://x '] });
    expect(c.title).toBe('T');
    expect(c.tab).toBe('e|--0--|');
    expect(c.links).toEqual(['https://x']);
  });
});

describe('guitar sound', () => {
  it('new songs use the sound from the file', () => {
    expect(emptySong(null).guitarSound).toBe('auto');
  });
  it('recognises the supported sounds only', () => {
    expect(isGuitarSound('29')).toBe(true);
    expect(isGuitarSound('auto')).toBe(true);
    expect(isGuitarSound('0')).toBe(false);
    expect(isGuitarSound(undefined)).toBe(false);
  });
});
