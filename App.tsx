import { useState, useRef } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AudioPlayer } from "@/components/audio-player";
import { QueuePanel } from "@/components/queue-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ListMusic } from "lucide-react";
import Library from "@/pages/library";
import Playlists from "@/pages/playlists";
import PlaylistDetail from "@/pages/playlist-detail";
import Wrapped from "@/pages/wrapped";
import NotFound from "@/pages/not-found";
import type { Song } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

function Router() {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [shuffleHistory, setShuffleHistory] = useState<string[]>([]);
  const lastTrackedSecond = useRef<number>(0);
  const accumulatedTime = useRef<number>(0);
  const { toast } = useToast();

  const trackListening = useMutation({
    mutationFn: async ({ songId, timeListened }: { songId: string; timeListened: number }) => {
      return await apiRequest("POST", "/api/listening-stats", { songId, timeListened });
    },
  });

  const incrementPlayCount = useMutation({
    mutationFn: async (songId: string) => {
      return await apiRequest("POST", "/api/listening-stats/play", { songId });
    },
  });

  const uploadSong = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/songs/upload", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Upload failed");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/songs"] });
      toast({
        title: "Upload successful",
        description: "Your music has been uploaded.",
      });
    },
    onError: () => {
      toast({
        title: "Upload failed",
        description: "There was an error uploading your music.",
        variant: "destructive",
      });
    },
  });

  const handlePlaySong = (song: Song, newQueue: Song[]) => {
    // Flush any remaining time from previous song
    if (currentSong && accumulatedTime.current > 0) {
      trackListening.mutate({ songId: currentSong.id, timeListened: accumulatedTime.current });
    }
    
    setCurrentSong(song);
    setQueue(newQueue);
    setIsPlaying(true);
    setCurrentIndex(newQueue.findIndex((s) => s.id === song.id));
    setShuffleHistory([]);
    lastTrackedSecond.current = 0;
    accumulatedTime.current = 0;
    incrementPlayCount.mutate(song.id);
  };

  const handlePlayFromQueue = (index: number) => {
    // Flush any remaining time from previous song
    if (currentSong && accumulatedTime.current > 0) {
      trackListening.mutate({ songId: currentSong.id, timeListened: accumulatedTime.current });
    }
    
    setCurrentIndex(index);
    setCurrentSong(queue[index]);
    setIsPlaying(true);
    lastTrackedSecond.current = 0;
    accumulatedTime.current = 0;
    incrementPlayCount.mutate(queue[index].id);
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    if (queue.length === 0) return;
    
    // Flush any remaining time from current song
    if (currentSong && accumulatedTime.current > 0) {
      trackListening.mutate({ songId: currentSong.id, timeListened: accumulatedTime.current });
    }
    
    let nextIndex;
    if (isShuffle) {
      // Add current song to history
      const newHistory = currentSong 
        ? [...shuffleHistory, currentSong.id]
        : shuffleHistory;
      
      // Keep history at most 10 songs or 20% of queue size (minimum 1 to avoid immediate repeats)
      const maxHistorySize = Math.min(10, Math.max(1, Math.floor(queue.length * 0.2)));
      const trimmedHistory = newHistory.slice(-maxHistorySize);
      
      // If we've played most of the queue, reset history to avoid getting stuck
      const availableSongs = queue.filter(song => !trimmedHistory.includes(song.id));
      
      if (availableSongs.length === 0) {
        // All songs in history, reset and pick any song
        setShuffleHistory([]);
        nextIndex = Math.floor(Math.random() * queue.length);
      } else {
        // Pick a random song from available songs
        const randomAvailableIndex = Math.floor(Math.random() * availableSongs.length);
        const selectedSong = availableSongs[randomAvailableIndex];
        nextIndex = queue.findIndex(s => s.id === selectedSong.id);
        setShuffleHistory(trimmedHistory);
      }
    } else {
      nextIndex = (currentIndex + 1) % queue.length;
    }
    
    setCurrentIndex(nextIndex);
    setCurrentSong(queue[nextIndex]);
    setIsPlaying(true);
    lastTrackedSecond.current = 0;
    accumulatedTime.current = 0;
    incrementPlayCount.mutate(queue[nextIndex].id);
  };

  const handlePrevious = () => {
    if (queue.length === 0) return;
    
    // Flush any remaining time from current song
    if (currentSong && accumulatedTime.current > 0) {
      trackListening.mutate({ songId: currentSong.id, timeListened: accumulatedTime.current });
    }
    
    const prevIndex = currentIndex === 0 ? queue.length - 1 : currentIndex - 1;
    setCurrentIndex(prevIndex);
    setCurrentSong(queue[prevIndex]);
    setIsPlaying(true);
    lastTrackedSecond.current = 0;
    accumulatedTime.current = 0;
    incrementPlayCount.mutate(queue[prevIndex].id);
  };

  const handleToggleShuffle = () => {
    setIsShuffle(!isShuffle);
    // Clear shuffle history when toggling shuffle off
    if (isShuffle) {
      setShuffleHistory([]);
    }
  };

  const handleTimeUpdate = (currentTime: number) => {
    if (!currentSong) return;
    
    const currentSecond = Math.floor(currentTime);
    
    // Initialize tracking on first update
    if (lastTrackedSecond.current === 0 && currentSecond > 0) {
      lastTrackedSecond.current = currentSecond;
      return;
    }
    
    const timeDelta = currentSecond - lastTrackedSecond.current;
    
    // Detect seeks: if time jumped more than 3 seconds, it's likely a seek
    if (timeDelta > 3 || timeDelta < 0) {
      lastTrackedSecond.current = currentSecond;
      accumulatedTime.current = 0; // Reset accumulated time on seek
      return;
    }
    
    // Accumulate continuous playback time
    if (timeDelta > 0) {
      accumulatedTime.current += timeDelta;
      lastTrackedSecond.current = currentSecond;
      
      // Report in 5-second batches
      if (accumulatedTime.current >= 5) {
        trackListening.mutate({ songId: currentSong.id, timeListened: accumulatedTime.current });
        accumulatedTime.current = 0;
      }
    }
  };

  const handleEnded = () => {
    handleNext();
  };

  const handleUpload = async (files: FileList) => {
    setIsUploading(true);
    const promises = Array.from(files).map(async (file) => {
      const formData = new FormData();
      formData.append("audio", file);
      return uploadSong.mutateAsync(formData);
    });
    
    try {
      await Promise.all(promises);
    } finally {
      setIsUploading(false);
    }
  };

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1">
          <header className="flex items-center justify-between p-4 border-b border-border">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setIsQueueOpen(!isQueueOpen)}
                className={isQueueOpen ? "toggle-elevate toggle-elevated" : ""}
                data-testid="button-toggle-queue"
              >
                <ListMusic className="h-5 w-5" />
              </Button>
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-hidden relative">
            <div className={isQueueOpen ? "mr-80" : ""}>
              <Switch>
                <Route path="/">
                  <Library onPlaySong={handlePlaySong} onUpload={handleUpload} isUploading={isUploading} />
                </Route>
                <Route path="/playlists">
                  <Playlists onPlaySong={handlePlaySong} />
                </Route>
                <Route path="/playlists/:id">
                  <PlaylistDetail onPlaySong={handlePlaySong} />
                </Route>
                <Route path="/wrapped">
                  <Wrapped />
                </Route>
                <Route component={NotFound} />
              </Switch>
            </div>
            <QueuePanel
              currentSong={currentSong}
              queue={queue}
              currentIndex={currentIndex}
              onPlaySong={handlePlayFromQueue}
              isOpen={isQueueOpen}
              onClose={() => setIsQueueOpen(false)}
            />
          </main>
        </div>
      </div>
      <AudioPlayer
        currentSong={currentSong}
        queue={queue}
        isPlaying={isPlaying}
        isShuffle={isShuffle}
        onPlayPause={handlePlayPause}
        onNext={handleNext}
        onPrevious={handlePrevious}
        onToggleShuffle={handleToggleShuffle}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
