"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useTransition } from "react";
import { Clock, Heart } from "lucide-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDuration } from "@/lib/utils";
import { toggleFavorite } from "@/app/actions/favorites";

interface CourseCardProps {
  course: {
    id: string;
    slug: string;
    title: string;
    description: string;
    thumbnailUrl?: string | null;
    category: string;
    difficulty: "beginner" | "intermediate" | "advanced";
    durationMinutes: number;
    tags?: string[] | null;
  };
  initialFavorited?: boolean;
  priority?: boolean;
}

const difficultyColors = {
  beginner: "success",
  intermediate: "warning",
  advanced: "destructive",
} as const;

export function CourseCard({ course, initialFavorited = false, priority = false }: CourseCardProps) {
  const [isFavorited, setIsFavorited] = useState(initialFavorited);
  const [isPending, startTransition] = useTransition();

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await toggleFavorite(course.id);
      setIsFavorited(result.isFavorited);
    });
  };

  return (
    <Link href={`/courses/${course.slug}`}>
      <Card className="group h-full overflow-hidden transition-shadow hover:shadow-lg">
        <div className="aspect-video bg-muted relative overflow-hidden">
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt={course.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform"
              unoptimized
              priority={priority}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
          )}
        </div>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">{course.category}</span>
            <button
              onClick={handleFavorite}
              disabled={isPending}
              className={`transition-colors ${isFavorited ? "text-red-500" : "text-muted-foreground hover:text-red-500"} ${isPending ? "opacity-50" : ""}`}
            >
              <Heart className={`h-4 w-4 ${isFavorited ? "fill-current" : ""}`} />
            </button>
          </div>
          <h3 className="font-semibold line-clamp-2 mb-2 group-hover:text-primary transition-colors">
            {course.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2">{course.description}</p>
          {course.tags && course.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {course.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2 py-0.5 bg-muted rounded-full text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </CardContent>
        <CardFooter className="p-4 pt-0 flex items-center justify-between">
          <div className="flex items-center gap-1 text-muted-foreground text-sm">
            <Clock className="h-4 w-4" />
            <span>{formatDuration(course.durationMinutes)}</span>
          </div>
          <Badge variant={difficultyColors[course.difficulty]}>{course.difficulty}</Badge>
        </CardFooter>
      </Card>
    </Link>
  );
}
