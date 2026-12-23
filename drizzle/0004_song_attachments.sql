CREATE TABLE `song_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`song_id` text NOT NULL,
	`file` text NOT NULL,
	`name` text NOT NULL,
	`mime_type` text DEFAULT 'application/octet-stream' NOT NULL,
	`size` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
