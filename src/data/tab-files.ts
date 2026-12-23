import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

import { newId } from '@/domain/id';
import { isSupportedTabFile, tabFileExtension } from '@/domain/song';

/** Imported tabs live in <documents>/tabs/, so they survive app updates and aren't cleared like the cache. */
function tabsDir(): Directory {
  const dir = new Directory(Paths.document, 'tabs');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export type ImportResult =
  | { status: 'ok'; tabFile: string; tabFileName: string }
  | { status: 'canceled' }
  | { status: 'unsupported'; name: string };

/** Lets the user pick a tab file and copies it into the app. */
export async function importTabFile(): Promise<ImportResult> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return { status: 'canceled' };
  const asset = res.assets[0];
  if (!isSupportedTabFile(asset.name)) return { status: 'unsupported', name: asset.name };
  const stored = `${newId()}.${tabFileExtension(asset.name)}`;
  const picked = new File(asset.uri);
  picked.copy(new File(tabsDir(), stored));
  return { status: 'ok', tabFile: stored, tabFileName: asset.name };
}

export function tabFile(name: string): File {
  return new File(tabsDir(), name);
}

export async function readTabFileBase64(name: string): Promise<string> {
  const bytes = await tabFile(name).bytes();
  return bytesToBase64(bytes);
}

export async function readTabFileText(name: string): Promise<string> {
  return tabFile(name).text();
}

export function deleteTabFile(name: string) {
  try {
    const f = tabFile(name);
    if (f.exists) f.delete();
  } catch {
    // A missing file is fine; nothing else references it.
  }
}

export const TAB_FILE_HINT = `Guitar Pro (.gp3 to .gp7, .gpx), MusicXML (.musicxml, .xml, .mxl) or alphaTex.`;

/** Base64 without relying on Buffer; chunks keep String.fromCharCode's argument list small. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}
