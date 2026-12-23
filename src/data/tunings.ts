import { asc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { getDb } from '@/db/client';
import { favorites, songs, tunings, type TuningRow } from '@/db/schema';
import { newId } from '@/domain/id';
import { findPreset, PRESET_TUNINGS } from '@/domain/presets';
import { cleanDraft, type Tuning, type TuningDraft } from '@/domain/tuning';

function rowToTuning(row: TuningRow): Tuning {
  return {
    id: row.id,
    name: row.name,
    instrument: row.instrument,
    isBuiltIn: false,
    strings: row.strings,
    referenceA4Hz: row.referenceA4Hz,
    notes: row.notes,
  };
}

const customQuery = () => getDb().select().from(tunings).orderBy(asc(tunings.name));
const favoritesQuery = () => getDb().select().from(favorites).orderBy(asc(favorites.createdAt));

export interface Library {
  presets: Tuning[];
  custom: Tuning[];
  /** Favourited tunings, in the order they were starred. */
  favorites: Tuning[];
  favoriteIds: Set<string>;
  byId: (id: string) => Tuning | undefined;
  /** False until the first read from the database has finished. */
  loaded: boolean;
}

export function useLibrary(): Library {
  const { data: customRows, updatedAt: customAt } = useLiveQuery(customQuery());
  const { data: favRows, updatedAt: favAt } = useLiveQuery(favoritesQuery());
  const loaded = !!customAt && !!favAt;

  return useMemo(() => {
    const custom = (customRows ?? []).map(rowToTuning);
    const customById = new Map(custom.map((t) => [t.id, t]));
    const byId = (id: string) => findPreset(id) ?? customById.get(id);
    const favs = (favRows ?? []).map((f) => byId(f.tuningId)).filter((t): t is Tuning => !!t);
    return {
      presets: PRESET_TUNINGS,
      custom,
      favorites: favs,
      favoriteIds: new Set(favs.map((t) => t.id)),
      byId,
      loaded,
    };
  }, [customRows, favRows, loaded]);
}

export async function createTuning(draft: TuningDraft): Promise<string> {
  const d = cleanDraft(draft);
  const id = newId();
  const now = new Date();
  await getDb().insert(tunings).values({ id, ...d, createdAt: now, updatedAt: now });
  return id;
}

export async function updateTuning(id: string, draft: TuningDraft): Promise<void> {
  if (findPreset(id)) throw new Error('Built-in tunings cannot be edited.');
  const d = cleanDraft(draft);
  await getDb().update(tunings).set({ ...d, updatedAt: new Date() }).where(eq(tunings.id, id));
}

export async function deleteTuning(id: string): Promise<void> {
  if (findPreset(id)) throw new Error('Built-in tunings cannot be deleted.');
  await getDb().delete(tunings).where(eq(tunings.id, id));
  await getDb().delete(favorites).where(eq(favorites.tuningId, id));
  // Songs keep existing, they just lose their tuning.
  await getDb().update(songs).set({ tuningId: null }).where(eq(songs.tuningId, id));
}

export async function setFavorite(id: string, on: boolean): Promise<void> {
  if (on) {
    await getDb().insert(favorites).values({ tuningId: id, createdAt: new Date() }).onConflictDoNothing();
  } else {
    await getDb().delete(favorites).where(eq(favorites.tuningId, id));
  }
}
