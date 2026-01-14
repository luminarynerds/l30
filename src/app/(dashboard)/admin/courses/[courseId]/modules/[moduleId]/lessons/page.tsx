"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Video,
  FileText,
  HelpCircle,
  Clock,
  BookOpen,
  Loader2,
  Headphones,
  PlayCircle,
  Puzzle,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  getModuleWithLessons,
  createLesson,
  deleteLesson,
  reorderLessons,
} from "@/app/actions/courses";

type LessonType = "video" | "article" | "audio" | "tutorial" | "quiz" | "interactive" | "external";

interface Lesson {
  id: string;
  title: string;
  type: LessonType | null;
  durationMinutes: number | null;
  order: number | null;
}

interface Module {
  id: string;
  title: string;
  courseId: string;
  course: { id: string; title: string };
  lessons: Lesson[];
}

const lessonTypeConfig: Record<LessonType, { icon: typeof Video; label: string; variant: "default" | "secondary" | "outline" }> = {
  video: { icon: Video, label: "Watch", variant: "default" },
  article: { icon: FileText, label: "Read", variant: "secondary" },
  audio: { icon: Headphones, label: "Listen", variant: "secondary" },
  tutorial: { icon: PlayCircle, label: "Tutorial", variant: "default" },
  quiz: { icon: HelpCircle, label: "Quiz", variant: "outline" },
  interactive: { icon: Puzzle, label: "Practice", variant: "default" },
  external: { icon: ExternalLink, label: "External", variant: "outline" },
};

export default function AdminLessonsPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;
  const moduleId = params.moduleId as string;

  const [module, setModule] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonType, setNewLessonType] = useState<LessonType>("article");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadModule = useCallback(async () => {
    setLoading(true);
    const data = await getModuleWithLessons(moduleId);
    setModule(data);
    setLoading(false);
  }, [moduleId]);

  useEffect(() => {
    loadModule();
  }, [loadModule]);

  async function handleCreateLesson() {
    if (!newLessonTitle.trim()) return;
    startTransition(async () => {
      await createLesson(moduleId, newLessonTitle.trim(), newLessonType);
      setNewLessonTitle("");
      setNewLessonType("article");
      setShowAddForm(false);
      await loadModule();
    });
  }

  async function handleDeleteLesson(lessonId: string) {
    startTransition(async () => {
      await deleteLesson(lessonId);
      setDeleteConfirm(null);
      await loadModule();
    });
  }

  async function handleReorder(lessonId: string, direction: "up" | "down") {
    startTransition(async () => {
      await reorderLessons(moduleId, lessonId, direction);
      await loadModule();
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!module) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Module not found</p>
        <Link href="/admin/courses">
          <Button variant="link">Back to Courses</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground flex-wrap">
        <Link href="/admin/courses" className="hover:text-foreground">Admin</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/admin/courses" className="hover:text-foreground">Courses</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/admin/courses/${courseId}/modules`} className="hover:text-foreground">
          {module.course.title}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/admin/courses/${courseId}/modules`} className="hover:text-foreground">
          Modules
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">{module.title}</span>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Lessons</span>
      </nav>

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Lesson Management</h1>
            <p className="text-muted-foreground">
              {module.title} - {module.lessons.length} lessons
            </p>
          </div>
        </div>
        <Button className="gap-2" onClick={() => setShowAddForm(true)}>
          <Plus className="h-4 w-4" />
          Add Lesson
        </Button>
      </div>

      {showAddForm && (
        <div className="border rounded-lg p-4 bg-muted/30 space-y-4">
          <h3 className="font-semibold">New Lesson</h3>
          <div className="flex gap-4 items-end flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-1 block">Title</label>
              <Input
                placeholder="Enter lesson title"
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateLesson()}
              />
            </div>
            <div className="min-w-[150px]">
              <label className="text-sm font-medium mb-1 block">Type</label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={newLessonType}
                onChange={(e) => setNewLessonType(e.target.value as LessonType)}
              >
                <option value="article">Read (Article)</option>
                <option value="video">Watch (Video)</option>
                <option value="audio">Listen (Audio)</option>
                <option value="tutorial">Tutorial</option>
                <option value="interactive">Practice (Interactive)</option>
                <option value="quiz">Quiz</option>
                <option value="external">External Link</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreateLesson} disabled={isPending || !newLessonTitle.trim()}>
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create"}
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {module.lessons.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <BookOpen className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground">No lessons yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add your first lesson to get started</p>
          <Button className="mt-4 gap-2" onClick={() => setShowAddForm(true)}>
            <Plus className="h-4 w-4" />
            Add Lesson
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {module.lessons.map((lesson, index) => {
            const typeConfig = lesson.type ? lessonTypeConfig[lesson.type] : lessonTypeConfig.article;
            const TypeIcon = typeConfig.icon;
            const isFirst = index === 0;
            const isLast = index === module.lessons.length - 1;

            return (
              <div
                key={lesson.id}
                className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors group"
              >
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={isFirst || isPending}
                    onClick={() => handleReorder(lesson.id, "up")}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={isLast || isPending}
                    onClick={() => handleReorder(lesson.id, "down")}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{lesson.title}</h3>
                    <Badge variant={typeConfig.variant}>
                      <TypeIcon className="h-3 w-3 mr-1" />
                      {typeConfig.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {lesson.durationMinutes || 0} min
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href={`/admin/courses/${courseId}/modules/${moduleId}/lessons/${lesson.id}`}>
                    <Button variant="outline" size="sm" className="gap-1">
                      <Pencil className="h-3 w-3" />
                      Edit
                    </Button>
                  </Link>
                  {deleteConfirm === lesson.id ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleDeleteLesson(lesson.id)}
                      >
                        {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Confirm"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteConfirm(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 text-destructive hover:text-destructive"
                      onClick={() => setDeleteConfirm(lesson.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
