import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Song schema
export const songs = pgTable("songs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  duration: real("duration").notNull(), // in seconds
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  albumArtUrl: text("album_art_url"),
});

export const insertSongSchema = createInsertSchema(songs).omit({
  id: true,
});

export type InsertSong = z.infer<typeof insertSongSchema>;
export type Song = typeof songs.$inferSelect;

// Playlist schema
export const playlists = pgTable("playlists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  songIds: text("song_ids").array().notNull().default(sql`ARRAY[]::text[]`),
});

export const insertPlaylistSchema = createInsertSchema(playlists).omit({
  id: true,
});

export type InsertPlaylist = z.infer<typeof insertPlaylistSchema>;
export type Playlist = typeof playlists.$inferSelect;

// Listening stats schema
export const listeningStats = pgTable("listening_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  songId: text("song_id").notNull(),
  playCount: integer("play_count").notNull().default(0),
  totalTimeListened: real("total_time_listened").notNull().default(0), // in seconds
});

export const insertListeningStatsSchema = createInsertSchema(listeningStats).omit({
  id: true,
});

export type InsertListeningStats = z.infer<typeof insertListeningStatsSchema>;
export type ListeningStats = typeof listeningStats.$inferSelect;

// Extended types for frontend
export type SongWithStats = Song & {
  playCount: number;
  totalTimeListened: number;
};

export type PlaylistWithSongs = Playlist & {
  songs: Song[];
};
