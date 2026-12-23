/** A file kept with a song for reference (a PDF tab, a photo of a chord sheet...). */
export interface Attachment {
  id: string;
  songId: string;
  /** Stored file name inside the app's attachments folder. */
  file: string;
  /** The original file name, shown to the user. */
  name: string;
  mimeType: string;
  size: number;
  createdAt: Date;
}

export function fileExtension(name: string): string {
  const m = /\.([a-z0-9]{1,8})$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : '';
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  heic: 'image/heic',
  txt: 'text/plain',
  gp: 'application/octet-stream',
};

/** The picker's MIME type when it gave one, otherwise a guess from the extension. */
export function guessMimeType(name: string, given?: string | null): string {
  if (given && given !== 'application/octet-stream') return given;
  return MIME_BY_EXT[fileExtension(name)] ?? given ?? 'application/octet-stream';
}

/** Short label for the file's type badge, e.g. "PDF", "JPG". */
export function fileBadge(name: string): string {
  const ext = fileExtension(name);
  if (ext === 'jpeg') return 'JPG';
  return ext ? ext.slice(0, 4).toUpperCase() : 'FILE';
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}
