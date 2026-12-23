CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `songs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`artist` text DEFAULT '' NOT NULL,
	`tuning_id` text,
	`capo` integer DEFAULT 0 NOT NULL,
	`key` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`tab` text DEFAULT '' NOT NULL,
	`links` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
