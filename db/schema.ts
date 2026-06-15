import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const movies = pgTable("movies", {
  id: text().primaryKey(),
  title: text().notNull(),
  cast: text().default("").notNull(),
  description: text().default("").notNull(),
  totalChunks: integer("total_chunks").notNull(),
  fileType: text("file_type").default("video/mp4").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const ads = pgTable("ads", {
  id: serial().primaryKey(),
  position: text().notNull().unique(),
  targetUrl: text("target_url").notNull(),
  imageKey: text("image_key").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});
