CREATE TABLE `leaderboard` (
	`board_id` text NOT NULL,
	`player_id` text NOT NULL,
	`score` integer NOT NULL,
	`run_id` text NOT NULL,
	`hidden` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`board_id`, `run_id`),
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leaderboard_visible` ON `leaderboard` (`board_id`,`player_id`) WHERE "leaderboard"."hidden" = 0;--> statement-breakpoint
CREATE INDEX `leaderboard_rank` ON `leaderboard` (`board_id`,`hidden`,`score`);--> statement-breakpoint
CREATE INDEX `leaderboard_player` ON `leaderboard` (`player_id`);--> statement-breakpoint
ALTER TABLE `runs` ADD `flags` text;--> statement-breakpoint
ALTER TABLE `runs` ADD `review` text;