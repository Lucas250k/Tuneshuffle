import { Music, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Song } from "@shared/schema";

interface QueuePanelProps {
  currentSong: Song | null;
  queue: Song[];
  currentIndex: number;
  onPlaySong: (index: number) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function QueuePanel({
  currentSong,
  queue,
  currentIndex,
  onPlaySong,
  isOpen,
  onClose,
}: QueuePanelProps) {
  if (!isOpen) return null;

  const upNext = queue.slice(currentIndex + 1);

  return (
    <div className="fixed right-0 top-0 bottom-24 w-80 bg-card border-l border-card-border z-40 flex flex-col" data-testid="panel-queue">
      <div className="flex items-center justify-between p-4 border-b border-card-border">
        <h2 className="font-semibold">Queue</h2>
        <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-queue">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Now Playing */}
          {currentSong && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Now Playing</h3>
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center flex-shrink-0">
                      <Music className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate" data-testid="text-queue-current-title">{currentSong.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{currentSong.artist}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Up Next */}
          {upNext.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">
                Up Next ({upNext.length})
              </h3>
              <div className="space-y-2">
                {upNext.map((song, index) => {
                  const actualIndex = currentIndex + 1 + index;
                  return (
                    <div
                      key={`${song.id}-${actualIndex}`}
                      className="flex items-center gap-3 p-2 rounded-lg hover-elevate cursor-pointer"
                      onClick={() => onPlaySong(actualIndex)}
                      data-testid={`item-queue-song-${index}`}
                    >
                      <span className="text-xs text-muted-foreground w-6">{index + 1}</span>
                      <div className="h-10 w-10 rounded bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0">
                        <Music className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{song.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!currentSong && upNext.length === 0 && (
            <div className="text-center py-12">
              <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">No songs in queue</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
