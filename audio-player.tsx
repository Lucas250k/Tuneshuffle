import { useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Shuffle, Volume2, Music, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { Song } from "@shared/schema";

interface AudioPlayerProps {
  currentSong: Song | null;
  queue: Song[];
  isPlaying: boolean;
  isShuffle: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleShuffle: () => void;
  onTimeUpdate: (currentTime: number) => void;
  onEnded: () => void;
}

export function AudioPlayer({
  currentSong,
  queue,
  isPlaying,
  isShuffle,
  onPlayPause,
  onNext,
  onPrevious,
  onToggleShuffle,
  onTimeUpdate,
  onEnded,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(75);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const previousSongId = useRef<string | null>(null);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play();
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current && currentSong && currentSong.id !== previousSongId.current) {
      previousSongId.current = currentSong.id;
      audioRef.current.load();
      setCurrentTime(0);
      if (isPlayingRef.current) {
        audioRef.current.play();
      }
    }
  }, [currentSong?.id]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    if ('mediaSession' in navigator && currentSong) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.title,
        artist: currentSong.artist,
        artwork: [
          { src: '/favicon.png', sizes: '512x512', type: 'image/png' },
        ],
      });

      const handlePlay = () => {
        if (!isPlaying) {
          onPlayPause();
        }
      };

      const handlePause = () => {
        if (isPlaying) {
          onPlayPause();
        }
      };

      navigator.mediaSession.setActionHandler('play', handlePlay);
      navigator.mediaSession.setActionHandler('pause', handlePause);
      navigator.mediaSession.setActionHandler('previoustrack', onPrevious);
      navigator.mediaSession.setActionHandler('nexttrack', onNext);
    }

    return () => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('previoustrack', null);
        navigator.mediaSession.setActionHandler('nexttrack', null);
      }
    };
  }, [currentSong, isPlaying, onPlayPause, onNext, onPrevious]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const time = audioRef.current.currentTime;
      setCurrentTime(time);
      onTimeUpdate(time);
    }
  };

  const handleSeek = (value: number[]) => {
    if (audioRef.current && currentSong) {
      const newTime = value[0];
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!currentSong) {
    return (
      <div className="fixed bottom-0 left-0 right-0 h-24 bg-card border-t border-card-border px-6 flex items-center justify-center z-50">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Music className="h-5 w-5" />
          <p className="text-sm">No song selected</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={currentSong.fileUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={onEnded}
      />
      
      {/* Fullscreen Player */}
      {isFullscreen && (
        <div className="fixed inset-0 bg-background z-[100] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setIsFullscreen(false)}
              data-testid="button-close-fullscreen"
            >
              <X className="h-5 w-5" />
            </Button>
            <h2 className="text-sm font-medium">Now Playing</h2>
            <div className="w-10" />
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto">
            {/* Album Art */}
            <div className="w-full max-w-md aspect-square rounded-lg bg-gradient-to-br from-primary/30 via-primary/10 to-primary/5 flex items-center justify-center mb-8 shadow-2xl">
              <Music className="h-32 w-32 text-primary" />
            </div>

            {/* Song Info */}
            <div className="text-center mb-8 w-full max-w-md">
              <h1 className="text-3xl font-bold mb-2" data-testid="text-fullscreen-song-title">{currentSong.title}</h1>
              <p className="text-xl text-muted-foreground" data-testid="text-fullscreen-song-artist">{currentSong.artist}</p>
            </div>

            {/* Progress Bar */}
            <div className="w-full max-w-md mb-8">
              <Slider
                value={[currentTime]}
                max={currentSong.duration}
                step={1}
                onValueChange={handleSeek}
                className="mb-2"
                data-testid="slider-fullscreen-progress"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(currentSong.duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-6 mb-8">
              <Button
                size="icon"
                variant="ghost"
                onClick={onToggleShuffle}
                className={isShuffle ? "toggle-elevate toggle-elevated" : ""}
                data-testid="button-fullscreen-shuffle"
              >
                <Shuffle className="h-5 w-5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-12 w-12"
                onClick={onPrevious}
                disabled={queue.length === 0}
                data-testid="button-fullscreen-previous"
              >
                <SkipBack className="h-6 w-6" />
              </Button>
              <Button
                size="icon"
                variant="default"
                className="h-16 w-16"
                onClick={onPlayPause}
                data-testid="button-fullscreen-play-pause"
              >
                {isPlaying ? <Pause className="h-8 w-8" /> : <Play className="h-8 w-8 ml-1" />}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-12 w-12"
                onClick={onNext}
                disabled={queue.length === 0}
                data-testid="button-fullscreen-next"
              >
                <SkipForward className="h-6 w-6" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                data-testid="button-fullscreen-volume-icon"
              >
                <Volume2 className="h-5 w-5" />
              </Button>
            </div>

            {/* Volume Control */}
            <div className="w-full max-w-md flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-muted-foreground" />
              <Slider
                value={[volume]}
                max={100}
                step={1}
                onValueChange={(value) => setVolume(value[0])}
                className="flex-1"
                data-testid="slider-fullscreen-volume"
              />
              <span className="text-sm text-muted-foreground w-12 text-right">{volume}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Mini Player Bar */}
      <div className="fixed bottom-0 left-0 right-0 h-24 bg-card border-t border-card-border px-6 z-50">
        <div className="flex items-center justify-between h-full gap-6">
          {/* Song Info */}
          <div 
            className="flex items-center gap-4 min-w-0 w-64 cursor-pointer hover-elevate active-elevate-2 p-2 -m-2 rounded-lg"
            onClick={() => setIsFullscreen(true)}
            data-testid="button-expand-player"
          >
            <div className="h-14 w-14 rounded-md bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0">
              <Music className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-sm truncate" data-testid="text-current-song-title">{currentSong.title}</p>
              <p className="text-xs text-muted-foreground truncate" data-testid="text-current-song-artist">{currentSong.artist}</p>
            </div>
            <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </div>

          {/* Controls */}
          <div className="flex-1 max-w-2xl">
            <div className="flex items-center justify-center gap-3 mb-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={onPrevious}
                disabled={queue.length === 0}
                data-testid="button-previous"
              >
                <SkipBack className="h-5 w-5" />
              </Button>
              <Button
                size="icon"
                variant="default"
                className="h-10 w-10"
                onClick={onPlayPause}
                data-testid="button-play-pause"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={onNext}
                disabled={queue.length === 0}
                data-testid="button-next"
              >
                <SkipForward className="h-5 w-5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={onToggleShuffle}
                className={isShuffle ? "toggle-elevate toggle-elevated" : ""}
                data-testid="button-shuffle"
              >
                <Shuffle className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-10 text-right">
                {formatTime(currentTime)}
              </span>
              <Slider
                value={[currentTime]}
                max={currentSong.duration}
                step={1}
                onValueChange={handleSeek}
                className="flex-1"
                data-testid="slider-progress"
              />
              <span className="text-xs text-muted-foreground w-10">
                {formatTime(currentSong.duration)}
              </span>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-3 w-64 justify-end">
            <Volume2 className="h-4 w-4 text-muted-foreground" />
            <Slider
              value={[volume]}
              max={100}
              step={1}
              onValueChange={(value) => setVolume(value[0])}
              className="w-24"
              data-testid="slider-volume"
            />
          </div>
        </div>
      </div>
    </>
  );
}
