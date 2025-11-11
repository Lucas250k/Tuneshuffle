import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Music, Trash2, Loader2, Play, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Playlist, PlaylistWithSongs, Song } from "@shared/schema";

interface PlaylistsProps {
  onPlaySong: (song: Song, queue: Song[]) => void;
}

export default function Playlists({ onPlaySong }: PlaylistsProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [selectedPlaylist, setSelectedPlaylist] = useState<string | null>(null);
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: playlists = [], isLoading: playlistsLoading } = useQuery<PlaylistWithSongs[]>({
    queryKey: ["/api/playlists"],
  });

  const { data: songs = [] } = useQuery<Song[]>({
    queryKey: ["/api/songs"],
  });

  const createPlaylist = useMutation({
    mutationFn: async (name: string) => {
      return await apiRequest("POST", "/api/playlists", { name, songIds: [] });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
      setIsCreateOpen(false);
      setNewPlaylistName("");
      toast({
        title: "Playlist created",
        description: "Your new playlist has been created successfully.",
      });
    },
  });

  const deletePlaylist = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/playlists/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
      toast({
        title: "Playlist deleted",
        description: "The playlist has been removed.",
      });
    },
  });

  const addSongsToPlaylist = useMutation({
    mutationFn: async ({ playlistId, songIds }: { playlistId: string; songIds: string[] }) => {
      if (songIds.length === 1) {
        return await apiRequest("POST", `/api/playlists/${playlistId}/songs`, { songId: songIds[0] });
      } else {
        return await apiRequest("POST", `/api/playlists/${playlistId}/songs/batch`, { songIds });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
      setSelectedPlaylist(null);
      setSelectedSongIds([]);
      setIsAddDialogOpen(false);
      toast({
        title: variables.songIds.length === 1 ? "Song added" : "Songs added",
        description: `${variables.songIds.length} ${variables.songIds.length === 1 ? "song" : "songs"} added to the playlist.`,
      });
    },
  });

  const handleCreatePlaylist = () => {
    if (newPlaylistName.trim()) {
      createPlaylist.mutate(newPlaylistName.trim());
    }
  };

  const handleAddSongs = () => {
    if (selectedPlaylist && selectedSongIds.length > 0) {
      addSongsToPlaylist.mutate({ playlistId: selectedPlaylist, songIds: selectedSongIds });
    }
  };

  const toggleSongSelection = (songId: string) => {
    setSelectedSongIds((prev) =>
      prev.includes(songId)
        ? prev.filter((id) => id !== songId)
        : [...prev, songId]
    );
  };

  const selectAllSongs = (playlist: PlaylistWithSongs) => {
    const availableSongs = songs.filter(
      (song) => !playlist.songs.some((ps) => ps.id === song.id)
    );
    setSelectedSongIds(availableSongs.map((s) => s.id));
  };

  const clearSelection = () => {
    setSelectedSongIds([]);
  };

  const openAddDialog = (playlistId: string) => {
    setSelectedPlaylist(playlistId);
    setSelectedSongIds([]);
    setIsAddDialogOpen(true);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getTotalDuration = (songs: Song[]) => {
    const total = songs.reduce((acc, song) => acc + song.duration, 0);
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    return hours > 0 ? `${hours}h ${mins}min` : `${mins} min`;
  };

  if (playlistsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-32">
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Playlists</h1>
            <p className="text-muted-foreground mt-1">
              {playlists.length} {playlists.length === 1 ? "playlist" : "playlists"}
            </p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-playlist">
                <Plus className="h-4 w-4" />
                Create Playlist
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Playlist</DialogTitle>
              </DialogHeader>
              <Input
                placeholder="Playlist name"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreatePlaylist()}
                data-testid="input-playlist-name"
              />
              <DialogFooter>
                <Button onClick={handleCreatePlaylist} disabled={!newPlaylistName.trim()} data-testid="button-submit-playlist">
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Empty State */}
        {playlists.length === 0 && (
          <div className="border-2 border-dashed rounded-lg p-12 text-center">
            <List className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No playlists yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first playlist to organize your music
            </p>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-playlist-empty">
              <Plus className="h-4 w-4" />
              Create Playlist
            </Button>
          </div>
        )}

        {/* Playlists */}
        {playlists.map((playlist) => (
          <Card key={playlist.id} data-testid={`card-playlist-${playlist.id}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
              <Link href={`/playlists/${playlist.id}`} className="flex-1 min-w-0 cursor-pointer hover-elevate active-elevate-2 -m-2 p-2 rounded-lg">
                <CardTitle className="text-2xl" data-testid={`text-playlist-name-${playlist.id}`}>{playlist.name}</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {playlist.songs.length} {playlist.songs.length === 1 ? "song" : "songs"}
                  {playlist.songs.length > 0 && ` • ${getTotalDuration(playlist.songs)}`}
                </p>
              </Link>
              <div className="flex items-center gap-2">
                {playlist.songs.length > 0 && (
                  <Button
                    variant="default"
                    onClick={() => onPlaySong(playlist.songs[0], playlist.songs)}
                    data-testid={`button-play-playlist-${playlist.id}`}
                  >
                    <Play className="h-4 w-4" />
                    Play All
                  </Button>
                )}
                <Dialog open={isAddDialogOpen && selectedPlaylist === playlist.id} onOpenChange={(open) => {
                  if (!open) {
                    setIsAddDialogOpen(false);
                    setSelectedPlaylist(null);
                    setSelectedSongIds([]);
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button variant="outline" onClick={() => openAddDialog(playlist.id)} data-testid={`button-add-song-${playlist.id}`}>
                      <Plus className="h-4 w-4" />
                      Add Songs
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl h-[90vh] flex flex-col">
                    <DialogHeader className="flex-shrink-0">
                      <DialogTitle>Add Songs to {playlist.name}</DialogTitle>
                      <p className="text-sm text-muted-foreground">
                        {selectedSongIds.length} selected
                      </p>
                    </DialogHeader>
                    <div className="flex gap-2 mb-4 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => selectAllSongs(playlist)}
                        data-testid="button-select-all"
                      >
                        Select All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearSelection}
                        disabled={selectedSongIds.length === 0}
                        data-testid="button-clear-selection"
                      >
                        Clear Selection
                      </Button>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
                      {songs
                        .filter((song) => !playlist.songs.some((ps) => ps.id === song.id))
                        .map((song) => (
                          <div
                            key={song.id}
                            className="flex items-center gap-3 p-3 rounded-lg hover-elevate"
                            data-testid={`item-available-song-${song.id}`}
                          >
                            <Checkbox
                              checked={selectedSongIds.includes(song.id)}
                              onCheckedChange={() => toggleSongSelection(song.id)}
                              data-testid={`checkbox-song-${song.id}`}
                            />
                            <div className="h-10 w-10 rounded bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0">
                              <Music className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{song.title}</p>
                              <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                            </div>
                            <span className="text-sm text-muted-foreground">{formatDuration(song.duration)}</span>
                          </div>
                        ))}
                    </div>
                    <DialogFooter className="flex-shrink-0 mt-4">
                      <Button
                        onClick={handleAddSongs}
                        disabled={selectedSongIds.length === 0 || addSongsToPlaylist.isPending}
                        data-testid="button-confirm-add-songs"
                      >
                        {addSongsToPlaylist.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Adding...
                          </>
                        ) : (
                          `Add ${selectedSongIds.length} ${selectedSongIds.length === 1 ? "Song" : "Songs"}`
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deletePlaylist.mutate(playlist.id)}
                  data-testid={`button-delete-playlist-${playlist.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
