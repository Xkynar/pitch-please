CREATE TABLE `favorites` (
	`tuning_id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tunings` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`instrument` text DEFAULT 'guitar-6' NOT NULL,
	`strings` text NOT NULL,
	`reference_a4_hz` real DEFAULT 440 NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
