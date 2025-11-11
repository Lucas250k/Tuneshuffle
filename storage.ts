import { type Song, type InsertSong, type Playlist, type InsertPlaylist, type ListeningStats, type InsertListeningStats, type SongWithStats, type PlaylistWithSongs } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Songs
  getSongs(): Promise<Song[]>;
  getSongById(id: string): Promise<Song | undefined>;
  createSong(song: InsertSong): Promise<Song>;
  deleteSong(id: string): Promise<void>;

  // Playlists
  getPlaylists(): Promise<Playlist[]>;
  getPlaylistById(id: string): Promise<Playlist | undefined>;
  createPlaylist(playlist: InsertPlaylist): Promise<Playlist>;
  deletePlaylist(id: string): Promise<void>;
  addSongToPlaylist(playlistId: string, songId: string): Promise<void>;
  addSongsToPlaylist(playlistId: string, songIds: string[]): Promise<void>;
  removeSongFromPlaylist(playlistId: string, songId: string): Promise<void>;
  
  // Listening Stats
  getListeningStats(songId: string): Promise<ListeningStats | undefined>;
  updateListeningStats(songId: string, timeListened: number): Promise<void>;
  incrementPlayCount(songId: string): Promise<void>;
  getTopSongs(limit: number): Promise<SongWithStats[]>;
}

export class MemStorage implements IStorage {
  private songs: Map<string, Song>;
  private playlists: Map<string, Playlist>;
  private listeningStats: Map<string, ListeningStats>;

  constructor() {
    this.songs = new Map();
    this.playlists = new Map();
    this.listeningStats = new Map();
  }

  // Songs
  async getSongs(): Promise<Song[]> {
    return Array.from(this.songs.values());
  }

  async getSongById(id: string): Promise<Song | undefined> {
    return this.songs.get(id);
  }

  async createSong(insertSong: InsertSong): Promise<Song> {
    const id = randomUUID();
    const song: Song = { ...insertSong, id };
    this.songs.set(id, song);
    
    // Initialize listening stats for new song
    const statsId = randomUUID();
    this.listeningStats.set(id, {
      id: statsId,
      songId: id,
      playCount: 0,
      totalTimeListened: 0,
    });
    
    return song;
  }

  async deleteSong(id: string): Promise<void> {
    this.songs.delete(id);
    this.listeningStats.delete(id);
    
    // Remove from all playlists
    for (const playlist of Array.from(this.playlists.values())) {
      playlist.songIds = playlist.songIds.filter((songId: string) => songId !== id);
    }
  }

  // Playlists
  async getPlaylists(): Promise<Playlist[]> {
    return Array.from(this.playlists.values());
  }

  async getPlaylistById(id: string): Promise<Playlist | undefined> {
    return this.playlists.get(id);
  }

  async createPlaylist(insertPlaylist: InsertPlaylist): Promise<Playlist> {
    const id = randomUUID();
    const playlist: Playlist = { 
      ...insertPlaylist, 
      id,
      songIds: insertPlaylist.songIds || []
    };
    this.playlists.set(id, playlist);
    return playlist;
  }

  async deletePlaylist(id: string): Promise<void> {
    this.playlists.delete(id);
  }

  async addSongToPlaylist(playlistId: string, songId: string): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error("Playlist not found");
    }
    
    if (!playlist.songIds.includes(songId)) {
      playlist.songIds.push(songId);
    }
  }

  async addSongsToPlaylist(playlistId: string, songIds: string[]): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error("Playlist not found");
    }
    
    for (const songId of songIds) {
      if (!playlist.songIds.includes(songId)) {
        playlist.songIds.push(songId);
      }
    }
  }

  async removeSongFromPlaylist(playlistId: string, songId: string): Promise<void> {
    const playlist = this.playlists.get(playlistId);
    if (!playlist) {
      throw new Error("Playlist not found");
    }
    
    playlist.songIds = playlist.songIds.filter((id) => id !== songId);
  }

  // Listening Stats
  async getListeningStats(songId: string): Promise<ListeningStats | undefined> {
    return this.listeningStats.get(songId);
  }

  async updateListeningStats(songId: string, timeListened: number): Promise<void> {
    const stats = this.listeningStats.get(songId);
    if (stats) {
      // Only increment play count if this is the first update for this song
      // (subsequent updates just accumulate time)
      stats.totalTimeListened += timeListened;
    } else {
      // First time tracking this song counts as one play
      const id = randomUUID();
      this.listeningStats.set(songId, {
        id,
        songId,
        playCount: 1,
        totalTimeListened: timeListened,
      });
    }
  }

  async incrementPlayCount(songId: string): Promise<void> {
    const stats = this.listeningStats.get(songId);
    if (stats) {
      stats.playCount += 1;
    } else {
      const id = randomUUID();
      this.listeningStats.set(songId, {
        id,
        songId,
        playCount: 1,
        totalTimeListened: 0,
      });
    }
  }

  async getTopSongs(limit: number): Promise<SongWithStats[]> {
    const songsWithStats: SongWithStats[] = [];
    
    for (const song of Array.from(this.songs.values())) {
      const stats = this.listeningStats.get(song.id);
      if (stats && stats.playCount > 0) {
        songsWithStats.push({
          ...song,
          playCount: stats.playCount,
          totalTimeListened: stats.totalTimeListened,
        });
      }
    }
    
    // Sort by play count, then by total time listened
    songsWithStats.sort((a, b) => {
      if (b.playCount !== a.playCount) {
        return b.playCount - a.playCount;
      }
      return b.totalTimeListened - a.totalTimeListened;
    });
    
    return songsWithStats.slice(0, limit);
  }
}

export const storage = new MemStorage();
