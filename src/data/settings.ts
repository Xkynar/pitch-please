import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { getDb } from '@/db/client';
import { settings } from '@/db/schema';

export const SETTING_TUNER_TUNING = 'tuner.tuningId';

export function useSetting(key: string): { value: string | undefined; loaded: boolean } {
  const { data, updatedAt } = useLiveQuery(getDb().select().from(settings).where(eq(settings.key, key)), [key]);
  return { value: data?.[0]?.value, loaded: !!updatedAt };
}

export async function setSetting(key: string, value: string): Promise<void> {
  await getDb().insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}
