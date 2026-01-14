import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, BookOpen, CheckCircle2 } from "lucide-react";

interface LearningPath {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnailUrl?: string | null;
  category?: string | null;
  difficulty?: "beginner" | "intermediate" | "advanced" | null;
  estimatedHours?: number | null;
  isFeatured?: boolean | null;
  courses: Array<{
    id: string;
    course: {
      id: string;
      title: string;
    };
  }>;
}

interface Props {
  path: LearningPath;
  enrolled?: boolean;
  progress?: number;
  priority?: boolean;
}

export function LearningPathCard({ path, enrolled, progress = 0, priority = false }: Props) {
  const difficultyColors = {
    beginner: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    intermediate: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    advanced: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  return (
    <Link href={`/learning-paths/${path.slug}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
        {path.thumbnailUrl && (
          <div className="aspect-video w-full overflow-hidden rounded-t-lg relative">
            <Image
              src={path.thumbnailUrl}
              alt={path.title}
              fill
              className="object-cover"
              unoptimized
              priority={priority}
            />
          </div>
        )}
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-lg line-clamp-2">{path.title}</CardTitle>
            {enrolled && (
              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
            )}
          </div>
          <CardDescription className="line-clamp-2">
            {path.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {path.difficulty && (
              <Badge className={difficultyColors[path.difficulty]}>
                {path.difficulty}
              </Badge>
            )}
            {path.category && (
              <Badge variant="outline">{path.category}</Badge>
            )}
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <BookOpen className="h-4 w-4" />
              {path.courses.length} courses
            </span>
            {path.estimatedHours && (
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {path.estimatedHours}h
              </span>
            )}
          </div>

          {enrolled && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{progress}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
