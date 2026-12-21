CREATE TABLE `samples` (
	`slot` integer NOT NULL,
	`series` text NOT NULL,
	`symbol` text NOT NULL,
	`ticker` text,
	`expires` integer,
	`target` real,
	`spot` text,
	`depth` text,
	`status` text NOT NULL,
	`recorded` integer NOT NULL,
	PRIMARY KEY(`slot`, `series`)
);
--> statement-breakpoint
CREATE INDEX `sample_symbol_time` ON `samples` (`symbol`,`slot`);