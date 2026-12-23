ALTER TABLE `songs` ADD `tab_kind` text DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE `songs` ADD `tab_file` text;--> statement-breakpoint
ALTER TABLE `songs` ADD `tab_file_name` text;