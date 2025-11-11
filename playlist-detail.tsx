import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Play, Trash2, Loader2, Search, ArrowUpDown, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PlaylistWithSongs, Song } from "@shared/schema";

interface PlaylistDetailProps {
  onPlaySong: (song: Song, queue: Song[]) => void;
}

export default function PlaylistDetail({ onPlaySong }: PlaylistDetailProps) {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"title" | "artist" | "duration">("title");

  const { data: playlists = [], isLoading } = useQuery<PlaylistWithSongs[]>({
    queryKey: ["/api/playlists"],
  });

  const playlist = playlists.find((p) => p.id === id);

  const removeSongFromPlaylist = useMutation({
    mutationFn: async (songId: string) => {
      return await apiRequest("DELETE", `/api/playlists/${id}/songs/${songId}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
      toast({
        title: "Song removed",
        description: "Song has been removed from the playlist.",
      });
    },
  });

  const filteredAndSortedSongs = useMemo(() => {
    if (!playlist) return [];
    
    let filtered = playlist.songs.filter((song) => {
      const query = searchQuery.toLowerCase();
      return (
        song.title.toLowerCase().includes(query) ||
        song.artist.toLowerCase().includes(query)
      );
    });

    return filtered.sort((a, b) => {
      if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      } else if (sortBy === "artist") {
        return a.artist.localeCompare(b.artist);
      } else {
        return a.duration - b.duration;
      }
    });
  }, [playlist, searchQuery, sortBy]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getTotalDuration = () => {
    if (!playlist) return "0 min";
    const total = playlist.songs.reduce((acc, song) => acc + song.duration, 0);
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    return hours > 0 ? `${hours}h ${mins}min` : `${mins} min`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <p className="text-lg text-muted-foreground mb-4">Playlist not found</p>
        <Button onClick={() => navigate("/playlists")} data-testid="button-back-to-playlists">
          <ArrowLeft className="h-4 w-4" />
          Back to Playlists
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-32">
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {/* Header */}
        <div className="flex items-start gap-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/playlists")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold mb-2" data-testid="text-playlist-name">{playlist.name}</h1>
            <p className="text-muted-foreground">
              {playlist.songs.length} {playlist.songs.length === 1 ? "song" : "songs"} • {getTotalDuration()}
            </p>
          </div>
          {playlist.songs.length > 0 && (
            <Button onClick={() => onPlaySong(playlist.songs[0], playlist.songs)} data-testid="button-play-all">
              <Play className="h-4 w-4" />
              Play All
            </Button>
          )}
        </div>

        {/* Search and Sort */}
        {playlist.songs.length > 0 && (
          <div className="flex gap-4 flex-wrap">
            <div className="relative flex-1 min-w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search in playlist..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-48" data-testid="select-sort">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="title">Sort by Title</SelectItem>
                <SelectItem value="artist">Sort by Artist</SelectItem>
                <SelectItem value="duration">Sort by Duration</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Empty State */}
        {playlist.songs.length === 0 && (
          <div className="border-2 border-dashed rounded-lg p-12 text-center">
            <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No songs in this playlist</h3>
            <p className="text-muted-foreground mb-4">
              Go back to playlists to add songs
            </p>
            <Button onClick={() => navigate("/playlists")} variant="outline" data-testid="button-back-empty">
              <ArrowLeft className="h-4 w-4" />
              Back to Playlists
            </Button>
          </div>
        )}

        {/* No Results */}
        {playlist.songs.length > 0 && filteredAndSortedSongs.length === 0 && (
          <div className="border-2 border-dashed rounded-lg p-12 text-center">
            <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No songs found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search query
            </p>
          </div>
        )}

        {/* Songs List */}
        {filteredAndSortedSongs.length > 0 && (
          <div className="space-y-2">
            {filteredAndSortedSongs.map((song, index) => (
              <Card key={song.id} className="p-4 hover-elevate" data-testid={`card-song-${song.id}`}>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-muted-foreground w-6">{index + 1}</span>
                  {song.albumArtUrl ? (
                    <img
                      src={song.albumArtUrl}
                      alt={`${song.title} cover`}
                      className="h-12 w-12 rounded object-cover flex-shrink-0"
                      data-testid={`img-album-art-${song.id}`}
                    />
                  ) : (
                    <div className="h-12 w-12 rounded bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0">
                      <Music className="h-6 w-6 text-primary" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate" data-testid={`text-song-title-${song.id}`}>{song.title}</p>
                    <p className="text-sm text-muted-foreground truncate" data-testid={`text-song-artist-${song.id}`}>
                      {song.artist}
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground">{formatDuration(song.duration)}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onPlaySong(song, filteredAndSortedSongs)}
                    data-testid={`button-play-${song.id}`}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeSongFromPlaylist.mutate(song.id)}
                    data-testid={`button-remove-${song.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
