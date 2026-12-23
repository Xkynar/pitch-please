import { fileBadge, fileExtension, formatBytes, guessMimeType } from '../attachment';

describe('attachments', () => {
  it('reads extensions', () => {
    expect(fileExtension('Blackwaterside TAB.PDF')).toBe('pdf');
    expect(fileExtension('no-extension')).toBe('');
  });
  it('labels file types', () => {
    expect(fileBadge('a.pdf')).toBe('PDF');
    expect(fileBadge('photo.jpeg')).toBe('JPG');
    expect(fileBadge('notes')).toBe('FILE');
  });
  it('guesses MIME types when the picker gives none', () => {
    expect(guessMimeType('tab.pdf')).toBe('application/pdf');
    expect(guessMimeType('tab.pdf', 'application/octet-stream')).toBe('application/pdf');
    expect(guessMimeType('x.png', 'image/png')).toBe('image/png');
    expect(guessMimeType('x.zzz')).toBe('application/octet-stream');
  });
  it('formats sizes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(3.4 * 1024 * 1024)).toBe('3.4 MB');
    expect(formatBytes(25 * 1024 * 1024)).toBe('25 MB');
  });
});
