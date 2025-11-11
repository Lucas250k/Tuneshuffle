import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { parseFile } from "music-metadata";
import path from "path";
import fs from "fs";
import { insertSongSchema, insertPlaylistSchema } from "@shared/schema";

const uploadsDir = path.join(process.cwd(), "uploads");
const artDir = path.join(uploadsDir, "art");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(artDir)) {
  fs.mkdirSync(artDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    },
  }),
  fileFilter: (req, file, cb) => {
    // Check file extension first (more reliable for mobile uploads)
    const hasValidExtension = file.originalname.match(/\.(mp3|wav|ogg|m4a)$/i);
    
    if (hasValidExtension) {
      cb(null, true);
    } else {
      // If no valid extension, check MIME type as fallback
      const allowedMimes = ["audio/mpeg", "audio/wav", "audio/ogg", "audio/mp3", "audio/mp4", "audio/x-m4a", "audio/m4a"];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        console.log(`Rejected file: ${file.originalname}, MIME type: ${file.mimetype}`);
        cb(new Error("Invalid file type. Only MP3, M4A, WAV, and OGG audio files are allowed."));
      }
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve uploaded files
  app.use("/uploads", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  });
  app.use("/uploads", express.static(uploadsDir));

  // Get all songs
  app.get("/api/songs", async (req, res) => {
    try {
      const songs = await storage.getSongs();
      res.json(songs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch songs" });
    }
  });

  // Get song by ID
  app.get("/api/songs/:id", async (req, res) => {
    try {
      const song = await storage.getSongById(req.params.id);
      if (!song) {
        return res.status(404).json({ error: "Song not found" });
      }
      res.json(song);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch song" });
    }
  });

  // Upload song
  app.post("/api/songs/upload", upload.single("audio"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const filePath = req.file.path;
      const metadata = await parseFile(filePath);

      // Extract album art if available
      let albumArtUrl = null;
      if (metadata.common.picture && metadata.common.picture.length > 0) {
        const picture = metadata.common.picture[0];
        // Limit to 2MB to avoid performance issues
        if (picture.data.length < 2 * 1024 * 1024) {
          const baseName = path.basename(req.file.filename, path.extname(req.file.filename));
          const ext = picture.format === 'image/png' ? 'png' : 'jpg';
          const artFileName = `${baseName}-cover.${ext}`;
          const artFilePath = path.join(artDir, artFileName);
          
          fs.writeFileSync(artFilePath, picture.data);
          albumArtUrl = `/uploads/art/${artFileName}`;
        }
      }

      const song = await storage.createSong({
        title: metadata.common.title || req.file.originalname.replace(/\.[^/.]+$/, ""),
        artist: metadata.common.artist || "Unknown Artist",
        duration: metadata.format.duration || 0,
        fileUrl: `/uploads/${req.file.filename}`,
        fileName: req.file.filename,
        albumArtUrl,
      });

      res.json(song);
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload song" });
    }
  });

  // Delete song
  app.delete("/api/songs/:id", async (req, res) => {
    try {
      const song = await storage.getSongById(req.params.id);
      if (!song) {
        return res.status(404).json({ error: "Song not found" });
      }

      // Delete audio file
      const filePath = path.join(uploadsDir, song.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      // Delete album art if exists
      if (song.albumArtUrl) {
        const artFileName = song.albumArtUrl.replace('/uploads/art/', '');
        const artFilePath = path.join(artDir, artFileName);
        if (fs.existsSync(artFilePath)) {
          fs.unlinkSync(artFilePath);
        }
      }

      await storage.deleteSong(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete song" });
    }
  });

  // Get all playlists with songs
  app.get("/api/playlists", async (req, res) => {
    try {
      const playlists = await storage.getPlaylists();
      const playlistsWithSongs = await Promise.all(
        playlists.map(async (playlist) => {
          const songs = await Promise.all(
            playlist.songIds.map((id) => storage.getSongById(id))
          );
          return {
            ...playlist,
            songs: songs.filter((song) => song !== undefined),
          };
        })
      );
      res.json(playlistsWithSongs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch playlists" });
    }
  });

  // Create playlist
  app.post("/api/playlists", async (req, res) => {
    try {
      const result = insertPlaylistSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid playlist data" });
      }

      const playlist = await storage.createPlaylist(result.data);
      res.json(playlist);
    } catch (error) {
      res.status(500).json({ error: "Failed to create playlist" });
    }
  });

  // Delete playlist
  app.delete("/api/playlists/:id", async (req, res) => {
    try {
      const playlist = await storage.getPlaylistById(req.params.id);
      if (!playlist) {
        return res.status(404).json({ error: "Playlist not found" });
      }

      await storage.deletePlaylist(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete playlist" });
    }
  });

  // Add song to playlist
  app.post("/api/playlists/:id/songs", async (req, res) => {
    try {
      const { songId } = req.body;
      if (!songId) {
        return res.status(400).json({ error: "Song ID is required" });
      }

      const playlist = await storage.getPlaylistById(req.params.id);
      if (!playlist) {
        return res.status(404).json({ error: "Playlist not found" });
      }

      const song = await storage.getSongById(songId);
      if (!song) {
        return res.status(404).json({ error: "Song not found" });
      }

      await storage.addSongToPlaylist(req.params.id, songId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to add song to playlist" });
    }
  });

  // Batch add songs to playlist
  app.post("/api/playlists/:id/songs/batch", async (req, res) => {
    try {
      const { songIds } = req.body;
      if (!Array.isArray(songIds) || songIds.length === 0) {
        return res.status(400).json({ error: "Song IDs array is required" });
      }

      const playlist = await storage.getPlaylistById(req.params.id);
      if (!playlist) {
        return res.status(404).json({ error: "Playlist not found" });
      }

      // Verify all songs exist
      for (const songId of songIds) {
        const song = await storage.getSongById(songId);
        if (!song) {
          return res.status(404).json({ error: `Song ${songId} not found` });
        }
      }

      await storage.addSongsToPlaylist(req.params.id, songIds);
      res.json({ success: true, count: songIds.length });
    } catch (error) {
      res.status(500).json({ error: "Failed to add songs to playlist" });
    }
  });

  // Remove song from playlist
  app.delete("/api/playlists/:id/songs/:songId", async (req, res) => {
    try {
      const playlist = await storage.getPlaylistById(req.params.id);
      if (!playlist) {
        return res.status(404).json({ error: "Playlist not found" });
      }

      await storage.removeSongFromPlaylist(req.params.id, req.params.songId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove song from playlist" });
    }
  });

  // Track listening stats
  app.post("/api/listening-stats", async (req, res) => {
    try {
      const { songId, timeListened } = req.body;
      if (!songId || typeof timeListened !== "number") {
        return res.status(400).json({ error: "Invalid data" });
      }

      const song = await storage.getSongById(songId);
      if (!song) {
        return res.status(404).json({ error: "Song not found" });
      }

      await storage.updateListeningStats(songId, timeListened);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update listening stats" });
    }
  });

  // Increment play count (called when a song starts playing)
  app.post("/api/listening-stats/play", async (req, res) => {
    try {
      const { songId } = req.body;
      if (!songId) {
        return res.status(400).json({ error: "Song ID is required" });
      }

      const song = await storage.getSongById(songId);
      if (!song) {
        return res.status(404).json({ error: "Song not found" });
      }

      await storage.incrementPlayCount(songId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to increment play count" });
    }
  });

  // Get top songs (Wrapped)
  app.get("/api/wrapped", async (req, res) => {
    try {
      const topSongs = await storage.getTopSongs(5);
      res.json(topSongs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch top songs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
