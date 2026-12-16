CREATE TABLE `achievements` (
	`player_id` text NOT NULL,
	`achievement_id` text NOT NULL,
	`run_id` text NOT NULL,
	`earned_at` integer NOT NULL,
	PRIMARY KEY(`player_id`, `achievement_id`),
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `goal_progress` (
	`player_id` text NOT NULL,
	`goal_id` text NOT NULL,
	`period_key` text NOT NULL,
	`progress` integer NOT NULL,
	`target` integer NOT NULL,
	`completed_at` integer,
	PRIMARY KEY(`player_id`, `goal_id`, `period_key`),
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `lesson_progress` (
	`player_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`best_score` integer NOT NULL,
	`stars` integer NOT NULL,
	`completed_at` integer,
	PRIMARY KEY(`player_id`, `lesson_id`),
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`nickname` text NOT NULL,
	`save_code_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`last_seen_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_save_code_hash_unique` ON `players` (`save_code_hash`);--> statement-breakpoint
CREATE INDEX `players_last_seen` ON `players` (`last_seen_at`);--> statement-breakpoint
CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`player_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`passage_id` text NOT NULL,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	`status` text NOT NULL,
	`wpm` real,
	`accuracy` real,
	`score` integer,
	`keystrokes` text,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `runs_player_finished` ON `runs` (`player_id`,`status`,`finished_at`);--> statement-breakpoint
CREATE INDEX `runs_started` ON `runs` (`started_at`);