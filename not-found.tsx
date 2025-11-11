import { Music } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="text-center space-y-6">
        <Music className="h-16 w-16 mx-auto text-muted-foreground" />
        <div>
          <h1 className="text-4xl font-bold mb-2">404</h1>
          <p className="text-muted-foreground">Page not found</p>
        </div>
        <Button asChild>
          <Link href="/">Go to Library</Link>
        </Button>
      </div>
    </div>
  );
}
