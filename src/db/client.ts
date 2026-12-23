import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseAsync, openDatabaseSync } from 'expo-sqlite';
import { Platform } from 'react-native';

import migrations from '../../drizzle/migrations';
import * as schema from './schema';

const DB_NAME = 'pitch-please.db';

let instance: ExpoSQLiteDatabase<typeof schema> | null = null;

/** Opens the database and applies pending migrations. Call once at startup, before any screen reads data. */
export async function initDb(): Promise<void> {
  if (instance) return;
  // On web the SQLite worker must finish loading before synchronous calls work.
  if (Platform.OS === 'web') await openDatabaseAsync(DB_NAME);
  // enableChangeListener lets drizzle's useLiveQuery re-render screens after writes.
  const sqlite = openDatabaseSync(DB_NAME, { enableChangeListener: true });
  const db = drizzle(sqlite, { schema });
  await migrate(db, migrations);
  instance = db;
}

export function getDb(): ExpoSQLiteDatabase<typeof schema> {
  if (!instance) throw new Error('Database not initialised. Call initDb() first.');
  return instance;
}
