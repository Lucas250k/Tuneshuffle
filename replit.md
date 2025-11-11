# Music Player App

A beautiful, full-featured music player application with playlist management, playback controls, and personalized listening analytics.

## Features

### Core Functionality
- **Music Library**: Upload and manage your audio files (MP3, M4A, WAV, OGG) with search and sort capabilities
- **Playlist Management**: Create, edit, and organize custom playlists with multi-select batch adding
- **Advanced Playback**: Full player controls including play/pause, skip forward/backward, intelligent shuffle mode (avoids recently played songs), volume control, and seek functionality
- **Listening Analytics**: Track play counts and total listening time for each song
- **Wrapped Dashboard**: View your top 5 most-played songs with detailed statistics

### User Interface
- Modern, polished design with Inter font
- Sidebar navigation for easy access to Library, Playlists, and Wrapped
- Bottom audio player bar with song info, controls, and volume slider
- Responsive grid layouts for song and playlist displays
- Dark mode support with theme toggle
- Beautiful empty states and loading indicators
- Smooth animations and hover interactions

## Project Structure

### Frontend (`client/`)
- **App.tsx**: Main application component with routing and player state management
- **Pages**:
  - `library.tsx`: Music library with upload and song grid
  - `playlists.tsx`: Playlist creation, management, and song organization
  - `wrapped.tsx`: Top 5 songs dashboard with listening statistics
- **Components**:
  - `app-sidebar.tsx`: Navigation sidebar
  - `audio-player.tsx`: Bottom player bar with full controls
  - `theme-toggle.tsx`: Light/dark mode switcher
- **UI Components**: Shadcn UI library (buttons, cards, dialogs, sliders, etc.)

### Backend (`server/`)
- **routes.ts**: API endpoints for songs, playlists, and listening stats
- **storage.ts**: In-memory storage implementation
- File upload handling with Multer
- Audio metadata extraction with music-metadata

### Shared (`shared/`)
- **schema.ts**: TypeScript types and Zod schemas for Song, Playlist, and ListeningStats

## API Endpoints

### Songs
- `GET /api/songs` - Get all songs
- `POST /api/songs/upload` - Upload audio file(s)
- `GET /api/songs/:id` - Get song by ID
- `DELETE /api/songs/:id` - Delete song

### Playlists
- `GET /api/playlists` - Get all playlists with songs
- `POST /api/playlists` - Create new playlist
- `DELETE /api/playlists/:id` - Delete playlist
- `POST /api/playlists/:id/songs` - Add song to playlist
- `POST /api/playlists/:id/songs/batch` - Add multiple songs to playlist at once
- `DELETE /api/playlists/:id/songs/:songId` - Remove song from playlist

### Listening Stats
- `POST /api/listening-stats` - Track listening time
- `GET /api/wrapped` - Get top 5 most-played songs

## Data Models

### Song
- id, title, artist, duration, fileUrl, fileName

### Playlist
- id, name, songIds (array)

### ListeningStats
- id, songId, playCount, totalTimeListened

## Tech Stack
- **Frontend**: React, TypeScript, Wouter, TanStack Query, Shadcn UI, Tailwind CSS
- **Backend**: Express.js, Multer (file uploads), music-metadata (audio parsing)
- **Storage**: In-memory (MemStorage)
- **Styling**: Tailwind CSS with custom design tokens, Inter font

## User Preferences
- Dark mode support with persistent theme selection
- Intelligent shuffle mode that avoids recently played songs (tracks last 20% of queue, capped at 10 songs minimum 1)
- Automatic listening time tracking (updates every 5 seconds of playback)

## Recent Changes (November 11, 2025)
- Added M4A file format support alongside MP3, WAV, and OGG
- Implemented search and sort functionality in library (filter by title/artist, sort by multiple criteria)
- Added multi-select UI with checkboxes for batch adding songs to playlists
- Created batch API endpoint for adding multiple songs to playlists efficiently
- Improved shuffle algorithm to avoid repeating recently played songs (maintains history, even for small queues)
- Initial implementation with complete MVP features
- Responsive design with mobile support
- Comprehensive data tracking for Wrapped feature
