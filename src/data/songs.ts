import { asc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { getDb } from '@/db/client';
import { songs, type SongRow } from '@/db/schema';
import { newId } from '@/domain/id';
import { cleanSong, isGuitarSound, type Song, type SongDraft } from '@/domain/song';

import { deleteSongAttachments } from './attachments';
import { deleteTabFile } from './tab-files';

const toSong = (r: SongRow): Song => ({
  id: r.id,
  title: r.title,
  artist: r.artist,
  tuningId: r.tuningId,
  capo: r.capo,
  key: r.key,
  notes: r.notes,
  tab: r.tab,
  tabKind: r.tabKind,
  tabFile: r.tabFile,
  tabFileName: r.tabFileName,
  guitarSound: isGuitarSound(r.guitarSound) ? r.guitarSound : 'auto',
  links: r.links,
});

const songsQuery = () => getDb().select().from(songs).orderBy(asc(songs.title));

export function useSongs(): { songs: Song[]; loaded: boolean; byId: (id: string) => Song | undefined } {
  const { data, updatedAt } = useLiveQuery(songsQuery());
  return useMemo(() => {
    const list = (data ?? []).map(toSong);
    const map = new Map(list.map((s) => [s.id, s]));
    return { songs: list, loaded: !!updatedAt, byId: (id: string) => map.get(id) };
  }, [data, updatedAt]);
}

export async function createSong(draft: SongDraft): Promise<string> {
  const id = newId();
  const now = new Date();
  await getDb().insert(songs).values({ id, ...cleanSong(draft), createdAt: now, updatedAt: now });
  return id;
}

export async function updateSong(id: string, draft: SongDraft): Promise<void> {
  const before = (await getDb().select().from(songs).where(eq(songs.id, id)))[0];
  await getDb().update(songs).set({ ...cleanSong(draft), updatedAt: new Date() }).where(eq(songs.id, id));
  // The old imported file is no longer referenced.
  if (before?.tabFile && before.tabFile !== draft.tabFile) deleteTabFile(before.tabFile);
}

export async function deleteSong(id: string): Promise<void> {
  const before = (await getDb().select().from(songs).where(eq(songs.id, id)))[0];
  await getDb().delete(songs).where(eq(songs.id, id));
  if (before?.tabFile) deleteTabFile(before.tabFile);
  await deleteSongAttachments(id);
}

/** Saves only the playback sound, e.g. when it's changed from the player. */
export async function setSongSound(id: string, guitarSound: SongDraft['guitarSound']): Promise<void> {
  await getDb().update(songs).set({ guitarSound, updatedAt: new Date() }).where(eq(songs.id, id));
}
