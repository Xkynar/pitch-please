import { asc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { useMemo } from 'react';
import { Platform } from 'react-native';

import { getDb } from '@/db/client';
import { songAttachments, type SongAttachmentRow } from '@/db/schema';
import { fileExtension, guessMimeType, type Attachment } from '@/domain/attachment';
import { newId } from '@/domain/id';

/** Attachments live in <documents>/attachments/, so they survive app updates and aren't cleared like the cache. */
function attachmentsDir(): Directory {
  const dir = new Directory(Paths.document, 'attachments');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

const attachmentFile = (a: Pick<Attachment, 'file'>) => new File(attachmentsDir(), a.file);

const toAttachment = (r: SongAttachmentRow): Attachment => ({ ...r });

export function useAttachments(songId: string): Attachment[] {
  const { data } = useLiveQuery(
    getDb().select().from(songAttachments).where(eq(songAttachments.songId, songId)).orderBy(asc(songAttachments.createdAt)),
    [songId],
  );
  return useMemo(() => (data ?? []).map(toAttachment), [data]);
}

/** Lets the user pick one or more files of any type and keeps copies with the song. Returns how many were added. */
export async function addAttachments(songId: string): Promise<number> {
  if (Platform.OS === 'web') throw new Error('Attaching files works in the Android and iOS app.');
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: true });
  if (res.canceled || !res.assets?.length) return 0;
  const dir = attachmentsDir();
  let added = 0;
  for (const asset of res.assets) {
    const ext = fileExtension(asset.name);
    const stored = ext ? `${newId()}.${ext}` : newId();
    const target = new File(dir, stored);
    new File(asset.uri).copy(target);
    await getDb()
      .insert(songAttachments)
      .values({
        id: newId(),
        songId,
        file: stored,
        name: asset.name,
        mimeType: guessMimeType(asset.name, asset.mimeType),
        size: asset.size ?? target.size ?? 0,
        createdAt: new Date(Date.now() + added),
      });
    added++;
  }
  return added;
}

/** Opens the file in the phone's viewer (a PDF reader, the gallery...), or the share sheet if none fits. */
export async function openAttachment(a: Attachment): Promise<void> {
  const f = attachmentFile(a);
  if (!f.exists) throw new Error('The file is missing.');
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: f.contentUri,
        type: a.mimeType,
        flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
      });
      return;
    } catch {
      // No app can view this type: fall through to the share sheet.
    }
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('Opening files is not available here.');
  await Sharing.shareAsync(f.uri, { mimeType: a.mimeType, dialogTitle: a.name, UTI: a.mimeType === 'application/pdf' ? 'com.adobe.pdf' : undefined });
}

/** Shares a copy, e.g. to save it to Drive or send it. */
export async function shareAttachment(a: Attachment): Promise<void> {
  await Sharing.shareAsync(attachmentFile(a).uri, { mimeType: a.mimeType, dialogTitle: a.name });
}

function deleteStoredFile(file: string) {
  try {
    const f = attachmentFile({ file });
    if (f.exists) f.delete();
  } catch {
    // Already gone; nothing else references it.
  }
}

export async function deleteAttachment(a: Attachment): Promise<void> {
  await getDb().delete(songAttachments).where(eq(songAttachments.id, a.id));
  deleteStoredFile(a.file);
}

/** Removes every attachment of a song (when the song is deleted). */
export async function deleteSongAttachments(songId: string): Promise<void> {
  const rows = await getDb().select().from(songAttachments).where(eq(songAttachments.songId, songId));
  await getDb().delete(songAttachments).where(eq(songAttachments.songId, songId));
  rows.forEach((r) => deleteStoredFile(r.file));
}
