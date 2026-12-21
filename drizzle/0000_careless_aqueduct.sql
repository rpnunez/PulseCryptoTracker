CREATE TABLE `captures` (
	`id` integer PRIMARY KEY NOT NULL,
	`finished` integer NOT NULL,
	`report` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `observations` (
	`symbol` text NOT NULL,
	`minute` integer NOT NULL,
	`venue` text NOT NULL,
	`price` real NOT NULL,
	`volume` real NOT NULL,
	`inputs` text NOT NULL,
	`stage` text NOT NULL,
	`score` integer,
	`recorded` integer NOT NULL,
	PRIMARY KEY(`minute`, `symbol`)
);
--> statement-breakpoint
CREATE TABLE `outcomes` (
	`ticker` text PRIMARY KEY NOT NULL,
	`symbol` text NOT NULL,
	`opens` integer NOT NULL,
	`closes` integer NOT NULL,
	`target` real,
	`result` text NOT NULL,
	`settled` integer NOT NULL,
	`recorded` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `result_close` ON `outcomes` (`closes`);--> statement-breakpoint
CREATE TABLE `quotes` (
	`ticker` text NOT NULL,
	`minute` integer NOT NULL,
	`symbol` text NOT NULL,
	`bid` real,
	`ask` real,
	`recorded` integer NOT NULL,
	PRIMARY KEY(`minute`, `symbol`, `ticker`)
);
