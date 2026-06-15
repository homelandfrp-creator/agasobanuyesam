CREATE TABLE "ads" (
	"id" serial PRIMARY KEY,
	"position" text NOT NULL UNIQUE,
	"target_url" text NOT NULL,
	"image_key" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "movies" (
	"id" text PRIMARY KEY,
	"title" text NOT NULL,
	"cast" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"total_chunks" integer NOT NULL,
	"file_type" text DEFAULT 'video/mp4' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
