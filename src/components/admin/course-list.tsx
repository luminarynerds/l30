"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileEdit, MoreVertical, Clock, Plus, Pencil, Copy, Archive, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const difficultyColors = {
  beginner: "success",
  intermediate: "warning",
  advanced: "destructive",
} as const;

interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced" | null;
  durationMinutes: number | null;
  isPublished: boolean | null;
}

interface CourseListProps {
  courses: Course[];
}

export function CourseList({ courses }: CourseListProps) {
  const router = useRouter();

  if (courses.length === 0) {
    return (
      <div className="text-center py-12 border rounded-lg">
        <FileEdit className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
        <p className="text-muted-foreground">No courses yet</p>
        <p className="text-sm text-muted-foreground mt-1">Create your first course to get started</p>
        <Link href="/admin/courses/new">
          <Button className="mt-4 gap-2">
            <Plus className="h-4 w-4" />
            New Course
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {courses.map((course) => (
        <div
          key={course.id}
          className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors group"
        >
          <input type="checkbox" className="mt-1 rounded border-muted-foreground/30" />

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold mb-1">{course.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {course.description}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={course.isPublished ? "success" : "warning"}>
                {course.isPublished ? "Published" : "Draft"}
              </Badge>
              {course.difficulty && (
                <Badge variant={difficultyColors[course.difficulty]}>
                  {course.difficulty.charAt(0).toUpperCase() + course.difficulty.slice(1)}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-muted-foreground/50" />
                {course.category}
              </span>
              {course.durationMinutes && typeof course.durationMinutes === 'number' && course.durationMinutes > 0 && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {course.durationMinutes >= 60
                    ? `${(course.durationMinutes / 60).toFixed(1)}h`
                    : `${course.durationMinutes}m`}
                </span>
              )}
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-2 rounded-md opacity-0 group-hover:opacity-100 hover:bg-muted transition-all">
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/admin/courses/${course.id}`)}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => console.log("Duplicate", course.id)}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => console.log("Archive", course.id)}>
                <Archive className="h-4 w-4 mr-2" />
                Archive
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => console.log("Delete", course.id)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ))}
    </div>
  );
}
