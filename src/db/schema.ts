import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import type { GuitarSound, TabKind } from '@/domain/song';
import type { Instrument, TuningString } from '@/domain/tuning';

/** Custom tunings only. Presets live in code (src/domain/presets.ts). */
export const tunings = sqliteTable('tunings', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  instrument: text('instrument').$type<Instrument>().notNull().default('guitar-6'),
  /** JSON array of { note, octave }, low string first. */
  strings: text('strings', { mode: 'json' }).$type<TuningString[]>().notNull(),
  referenceA4Hz: real('reference_a4_hz').notNull().default(440),
  notes: text('notes').notNull().default(''),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});

/** Favourites can point at a preset id ("preset:dadgad") or a custom tuning id. */
export const favorites = sqliteTable('favorites', {
  tuningId: text('tuning_id').primaryKey(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export type TuningRow = typeof tunings.$inferSelect;

export const songs = sqliteTable('songs', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  artist: text('artist').notNull().default(''),
  /** Preset id ("preset:dadgad") or custom tuning id. Null if its tuning was deleted. */
  tuningId: text('tuning_id'),
  capo: integer('capo').notNull().default(0),
  key: text('key').notNull().default(''),
  notes: text('notes').notNull().default(''),
  /** Plain-text tab or chord chart, shown in a monospace font. */
  tab: text('tab').notNull().default(''),
  /** How `tab` / `tabFile` should be shown: plain text, alphaTex source, or an imported file. */
  tabKind: text('tab_kind').$type<TabKind>().notNull().default('text'),
  /** Imported tab file, stored in the app's documents folder (file name only). */
  tabFile: text('tab_file'),
  /** The imported file's original name, for display. */
  tabFileName: text('tab_file_name'),
  /** Guitar sound for playback: 'auto' or a General MIDI program number. */
  guitarSound: text('guitar_sound').$type<GuitarSound>().notNull().default('auto'),
  links: text('links', { mode: 'json' }).$type<string[]>().notNull().default([]),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});

/** Small key/value store for app state, e.g. the tuning selected in the tuner. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type SongRow = typeof songs.$inferSelect;

/** Files kept with a song (PDF tabs, photos...). The files live in <documents>/attachments/. */
export const songAttachments = sqliteTable('song_attachments', {
  id: text('id').primaryKey(),
  songId: text('song_id').notNull(),
  file: text('file').notNull(),
  name: text('name').notNull(),
  mimeType: text('mime_type').notNull().default('application/octet-stream'),
  size: integer('size').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export type SongAttachmentRow = typeof songAttachments.$inferSelect;
