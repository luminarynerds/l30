"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toggleFavorite } from "@/app/actions/favorites";

interface FavoriteButtonProps {
  courseId: string;
  initialFavorited?: boolean;
}

export function FavoriteButton({ courseId, initialFavorited = false }: FavoriteButtonProps) {
  const [isFavorited, setIsFavorited] = useState(initialFavorited);
  const [isPending, startTransition] = useTransition();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await toggleFavorite(courseId);
      setIsFavorited(result.isFavorited);
    });
  };

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className={`transition-colors ${isFavorited ? "text-red-500" : "text-muted-foreground hover:text-red-500"} ${isPending ? "opacity-50" : ""}`}
    >
      <Heart className={`h-4 w-4 ${isFavorited ? "fill-current" : ""}`} />
    </button>
  );
}
