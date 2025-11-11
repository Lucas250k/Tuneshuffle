import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Music, Clock, Headphones, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { SongWithStats } from "@shared/schema";

export default function Wrapped() {
  const { data: topSongs = [], isLoading } = useQuery<SongWithStats[]>({
    queryKey: ["/api/wrapped"],
  });

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const totalTimeListened = topSongs.reduce((acc, song) => acc + song.totalTimeListened, 0);
  const totalPlays = topSongs.reduce((acc, song) => acc + song.playCount, 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-32">
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {/* Hero */}
        <div className="text-center space-y-4 py-12">
          <div className="inline-flex items-center gap-2 text-primary">
            <TrendingUp className="h-8 w-8" />
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Your Music Wrapped
          </h1>
          <p className="text-lg text-muted-foreground">
            Discover your top tracks and listening habits
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Listening Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-time">{formatTime(totalTimeListened)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Plays</CardTitle>
              <Headphones className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-plays">{totalPlays}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Songs</CardTitle>
              <Music className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{topSongs.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Top 5 Songs */}
        <div>
          <h2 className="text-2xl font-bold mb-6">Your Top 5 Most Played</h2>
          {topSongs.length === 0 ? (
            <div className="border-2 border-dashed rounded-lg p-12 text-center">
              <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No listening data yet</h3>
              <p className="text-muted-foreground">
                Start playing some music to see your top tracks here
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {topSongs.map((song, index) => (
                <Card key={song.id} className="overflow-hidden hover-elevate" data-testid={`card-top-song-${index + 1}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="relative">
                        <div className="h-24 w-24 rounded-lg bg-gradient-to-br from-primary via-primary/80 to-primary/60 flex items-center justify-center flex-shrink-0">
                          <Music className="h-10 w-10 text-primary-foreground" />
                        </div>
                        <Badge
                          variant="default"
                          className="absolute -top-2 -right-2 h-8 w-8 rounded-full flex items-center justify-center p-0"
                        >
                          #{index + 1}
                        </Badge>
                      </div>
                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <h3 className="font-bold text-lg truncate" data-testid={`text-song-title-${index + 1}`}>{song.title}</h3>
                          <p className="text-sm text-muted-foreground truncate" data-testid={`text-song-artist-${index + 1}`}>
                            {song.artist}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Plays</p>
                            <p className="font-semibold" data-testid={`text-play-count-${index + 1}`}>{song.playCount}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Time Listened</p>
                            <p className="font-semibold" data-testid={`text-time-listened-${index + 1}`}>
                              {formatTime(song.totalTimeListened)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
