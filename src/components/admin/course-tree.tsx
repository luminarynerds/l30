"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { duplicateCourse, deleteCourse, deleteModule, deleteLesson } from "@/app/actions/admin";
import {
  ChevronRight,
  ChevronDown,
  BookOpen,
  FolderOpen,
  Folder,
  FileText,
  Video,
  Headphones,
  HelpCircle,
  Gamepad2,
  ExternalLink,
  GraduationCap,
  MoreVertical,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Copy,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { LessonEditor } from "@/components/admin/lesson-editor";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type { CourseWithStructure } from "@/app/actions/courses";

const lessonTypeIcons: Record<string, React.ElementType> = {
  article: FileText,
  video: Video,
  audio: Headphones,
  quiz: HelpCircle,
  tutorial: GraduationCap,
  interactive: Gamepad2,
  external: ExternalLink,
};

const lessonTypeLabels: Record<string, string> = {
  article: "Article",
  video: "Video",
  audio: "Audio",
  quiz: "Quiz",
  tutorial: "Tutorial",
  interactive: "Interactive",
  external: "External",
};

type LessonData = CourseWithStructure["modules"][number]["lessons"][number];

interface CourseTreeProps {
  courses: CourseWithStructure[];
  expandAll?: boolean;
  selectionMode?: boolean;
  selectedCourses?: Set<string>;
  onToggleSelection?: (courseId: string) => void;
}

export function CourseTree({
  courses,
  expandAll = false,
  selectionMode = false,
  selectedCourses = new Set(),
  onToggleSelection,
}: CourseTreeProps) {
  const [expandedCourses, setExpandedCourses] = useState<Set<string>>(() =>
    expandAll ? new Set(courses.map((c) => c.id)) : new Set()
  );
  const [expandedModules, setExpandedModules] = useState<Set<string>>(() =>
    expandAll ? new Set(courses.flatMap((c) => c.modules.map((m) => m.id))) : new Set()
  );
  const [selectedLesson, setSelectedLesson] = useState<LessonData | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isDuplicating, setIsDuplicating] = useState<string | null>(null);
  const [duplicateDialogCourse, setDuplicateDialogCourse] = useState<{ id: string; title: string } | null>(null);
  const router = useRouter();

  // Handle expandAll changes
  useEffect(() => {
    if (expandAll) {
      setExpandedCourses(new Set(courses.map((c) => c.id)));
      setExpandedModules(new Set(courses.flatMap((c) => c.modules.map((m) => m.id))));
    }
  }, [expandAll, courses]);

  const openDuplicateDialog = (courseId: string, title: string) => {
    setDuplicateDialogCourse({ id: courseId, title });
  };

  const closeDuplicateDialog = () => {
    setDuplicateDialogCourse(null);
  };

  const handleDuplicateCourse = async () => {
    if (!duplicateDialogCourse) return;
    const { id: courseId, title } = duplicateDialogCourse;
    setIsDuplicating(courseId);
    closeDuplicateDialog();
    try {
      const newCourse = await duplicateCourse(courseId);
      router.refresh();
      toast.success(`Course duplicated`, {
        description: `"${title}" has been copied as "${newCourse.title}"`,
      });
    } catch (error) {
      console.error("Failed to duplicate course:", error);
      toast.error("Failed to duplicate course", {
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      });
    } finally {
      setIsDuplicating(null);
    }
  };

  const handleDeleteCourse = async (courseId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) return;
    setIsDeleting(courseId);
    try {
      await deleteCourse(courseId);
      router.refresh();
    } catch (error) {
      console.error("Failed to delete course:", error);
    } finally {
      setIsDeleting(null);
    }
  };

  const handleDeleteModule = async (moduleId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete module "${title}"? This cannot be undone.`)) return;
    setIsDeleting(moduleId);
    try {
      await deleteModule(moduleId);
      router.refresh();
    } catch (error) {
      console.error("Failed to delete module:", error);
    } finally {
      setIsDeleting(null);
    }
  };

  const handleDeleteLesson = async (lessonId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete lesson "${title}"? This cannot be undone.`)) return;
    setIsDeleting(lessonId);
    try {
      await deleteLesson(lessonId);
      router.refresh();
    } catch (error) {
      console.error("Failed to delete lesson:", error);
    } finally {
      setIsDeleting(null);
    }
  };

  const toggleCourse = (courseId: string) => {
    setExpandedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) {
        next.delete(courseId);
      } else {
        next.add(courseId);
      }
      return next;
    });
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedCourses(new Set(courses.map((c) => c.id)));
    setExpandedModules(new Set(courses.flatMap((c) => c.modules.map((m) => m.id))));
  };

  const handleCollapseAll = () => {
    setExpandedCourses(new Set());
    setExpandedModules(new Set());
  };

  const openLessonEditor = (lesson: LessonData) => {
    setSelectedLesson(lesson);
    setEditorOpen(true);
  };

  const closeLessonEditor = () => {
    setEditorOpen(false);
    setSelectedLesson(null);
  };

  const handleLessonSaved = () => {
    router.refresh();
  };

  if (courses.length === 0) {
    return (
      <div className="text-center py-16 border rounded-lg bg-muted/20">
        <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground/40" />
        <h3 className="font-semibold mb-1">No courses yet</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Create your first course to start building training content
        </p>
        <Link href="/admin/courses/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Course
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {/* Expand/Collapse Controls */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-muted-foreground">
            {courses.length} course{courses.length !== 1 ? "s" : ""}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleExpandAll}>
              Expand All
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCollapseAll}>
              Collapse All
            </Button>
          </div>
        </div>

        {/* Course Tree */}
        <div className="border rounded-lg divide-y">
          {courses.map((course) => (
            <CourseNode
              key={course.id}
              course={course}
              isExpanded={expandedCourses.has(course.id)}
              expandedModules={expandedModules}
              onToggleCourse={() => toggleCourse(course.id)}
              onToggleModule={toggleModule}
              onEditLesson={openLessonEditor}
              onDuplicate={() => openDuplicateDialog(course.id, course.title)}
              onDelete={() => handleDeleteCourse(course.id, course.title)}
              onDeleteModule={handleDeleteModule}
              onDeleteLesson={handleDeleteLesson}
              isDeleting={isDeleting}
              isDuplicating={isDuplicating === course.id}
              router={router}
              selectionMode={selectionMode}
              isSelected={selectedCourses.has(course.id)}
              onToggleSelection={onToggleSelection}
            />
          ))}
        </div>
      </div>

      {/* Lesson Editor Slide-out */}
      <LessonEditor
        lesson={selectedLesson}
        open={editorOpen}
        onClose={closeLessonEditor}
        onSaved={handleLessonSaved}
      />

      {/* Duplicate Course Confirmation Dialog */}
      <Dialog open={!!duplicateDialogCourse} onOpenChange={(open) => !open && closeDuplicateDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplicate Course</DialogTitle>
            <DialogDescription>
              Create a copy of &quot;{duplicateDialogCourse?.title}&quot;? This will duplicate all modules and lessons.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={closeDuplicateDialog}>
              Cancel
            </Button>
            <Button onClick={handleDuplicateCourse}>
              <Copy className="h-4 w-4 mr-2" />
              Duplicate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface CourseNodeProps {
  course: CourseWithStructure;
  isExpanded: boolean;
  expandedModules: Set<string>;
  onToggleCourse: () => void;
  onToggleModule: (moduleId: string) => void;
  onEditLesson: (lesson: LessonData) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onDeleteModule: (moduleId: string, title: string) => void;
  onDeleteLesson: (lessonId: string, title: string) => void;
  isDeleting: string | null;
  isDuplicating: boolean;
  router: ReturnType<typeof useRouter>;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: (courseId: string) => void;
}

function CourseNode({
  course,
  isExpanded,
  expandedModules,
  onToggleCourse,
  onToggleModule,
  onEditLesson,
  onDuplicate,
  onDelete,
  onDeleteModule,
  onDeleteLesson,
  isDeleting,
  isDuplicating,
  router,
  selectionMode = false,
  isSelected = false,
  onToggleSelection,
}: CourseNodeProps) {
  const totalLessons = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const hasNoContent = course.modules.length === 0;

  return (
    <div>
      {/* Course Header */}
      <div className="flex items-center gap-2 p-3 hover:bg-muted/50 transition-colors group">
        {selectionMode && (
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggleSelection?.(course.id)}
            className="shrink-0"
          />
        )}
        <button
          onClick={onToggleCourse}
          className="p-1 hover:bg-muted rounded transition-colors"
          aria-label={isExpanded ? "Collapse" : "Expand"}
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        <BookOpen className="h-5 w-5 text-primary shrink-0" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">{course.title}</span>
            <Badge variant={course.isPublished ? "success" : "warning"} className="shrink-0">
              {course.isPublished ? "Published" : "Draft"}
            </Badge>
            {hasNoContent && (
              <Badge variant="destructive" className="shrink-0 gap-1">
                <AlertCircle className="h-3 w-3" />
                Empty
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
            <span>{course.modules.length} modules</span>
            <span className="w-1 h-1 rounded-full bg-muted-foreground/50" />
            <span>{totalLessons} lessons</span>
            {course.durationMinutes && typeof course.durationMinutes === 'number' && course.durationMinutes > 0 && (
              <>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/50" />
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {course.durationMinutes >= 60
                    ? `${(course.durationMinutes / 60).toFixed(1)}h`
                    : `${course.durationMinutes}m`}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => router.push(`/courses/${course.slug}`)}
            title="Preview"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/admin/courses/${course.id}`)}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/admin/courses/${course.id}/modules`)}>
                <FolderOpen className="h-4 w-4 mr-2" />
                Manage Modules
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/courses/${course.slug}`)}>
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onDuplicate} disabled={isDuplicating}>
                <Copy className="h-4 w-4 mr-2" />
                {isDuplicating ? "Duplicating..." : "Duplicate"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete} disabled={isDeleting === course.id}>
                <Trash2 className="h-4 w-4 mr-2" />
                {isDeleting === course.id ? "Deleting..." : "Delete"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Modules */}
      {isExpanded && (
        <div className="bg-muted/20">
          {course.modules.length === 0 ? (
            <div className="pl-12 pr-4 py-4 text-sm text-muted-foreground flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              No modules yet
              <Link href={`/admin/courses/${course.id}/modules`}>
                <Button variant="outline" size="sm" className="ml-2 h-7 gap-1">
                  <Plus className="h-3 w-3" />
                  Add Module
                </Button>
              </Link>
            </div>
          ) : (
            course.modules.map((module) => (
              <ModuleNode
                key={module.id}
                module={module}
                courseId={course.id}
                isExpanded={expandedModules.has(module.id)}
                onToggle={() => onToggleModule(module.id)}
                onEditLesson={onEditLesson}
                onDeleteModule={onDeleteModule}
                onDeleteLesson={onDeleteLesson}
                isDeleting={isDeleting}
                router={router}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface ModuleNodeProps {
  module: CourseWithStructure["modules"][number];
  courseId: string;
  isExpanded: boolean;
  onToggle: () => void;
  onEditLesson: (lesson: LessonData) => void;
  onDeleteModule: (moduleId: string, title: string) => void;
  onDeleteLesson: (lessonId: string, title: string) => void;
  isDeleting: string | null;
  router: ReturnType<typeof useRouter>;
}

function ModuleNode({ module, courseId, isExpanded, onToggle, onEditLesson, onDeleteModule, onDeleteLesson, isDeleting, router }: ModuleNodeProps) {
  return (
    <div>
      {/* Module Header */}
      <div className="flex items-center gap-2 pl-8 pr-4 py-2 hover:bg-muted/50 transition-colors group">
        <button
          onClick={onToggle}
          className="p-1 hover:bg-muted rounded transition-colors"
          aria-label={isExpanded ? "Collapse" : "Expand"}
        >
          {isExpanded ? (
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
          )}
        </button>

        {isExpanded ? (
          <FolderOpen className="h-4 w-4 text-amber-600 shrink-0" />
        ) : (
          <Folder className="h-4 w-4 text-amber-600 shrink-0" />
        )}

        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium truncate">{module.title}</span>
          <span className="text-xs text-muted-foreground ml-2">
            ({module.lessons.length} lesson{module.lessons.length !== 1 ? "s" : ""})
          </span>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => router.push(`/admin/courses/${courseId}/modules/${module.id}/lessons`)}
              >
                <Pencil className="h-4 w-4 mr-2" />
                Edit Module
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`/admin/courses/${courseId}/modules/${module.id}/lessons?action=new`)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Lesson
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onDeleteModule(module.id, module.title)}
                disabled={isDeleting === module.id}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {isDeleting === module.id ? "Deleting..." : "Delete"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Lessons */}
      {isExpanded && (
        <div>
          {module.lessons.length === 0 ? (
            <div className="pl-20 pr-4 py-2 text-xs text-muted-foreground">
              No lessons yet
            </div>
          ) : (
            module.lessons.map((lesson) => (
              <LessonNode
                key={lesson.id}
                lesson={lesson}
                courseId={courseId}
                moduleId={module.id}
                onEdit={() => onEditLesson(lesson)}
                onDelete={() => onDeleteLesson(lesson.id, lesson.title)}
                isDeleting={isDeleting === lesson.id}
                router={router}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface LessonNodeProps {
  lesson: LessonData;
  courseId: string;
  moduleId: string;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
  router: ReturnType<typeof useRouter>;
}

function LessonNode({ lesson, onEdit, onDelete, isDeleting }: LessonNodeProps) {
  const Icon = lessonTypeIcons[lesson.type || "article"] || FileText;
  const typeLabel = lessonTypeLabels[lesson.type || "article"] || "Article";

  return (
    <div className="flex items-center gap-2 pl-16 pr-4 py-1.5 hover:bg-muted/50 transition-colors group">
      <button
        onClick={onEdit}
        className="flex items-center gap-2 flex-1 min-w-0 text-left"
      >
        <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <span className="text-sm truncate flex-1">{lesson.title}</span>
      </button>
      <Badge variant="outline" className="text-xs shrink-0 h-5">
        {typeLabel}
      </Badge>
      {lesson.durationMinutes && lesson.durationMinutes > 0 && (
        <span className="text-xs text-muted-foreground">{lesson.durationMinutes}m</span>
      )}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={onEdit} className="p-1 hover:bg-muted rounded" title="Edit">
          <Pencil className="h-3 w-3 text-muted-foreground" />
        </button>
        <button
          onClick={onDelete}
          disabled={isDeleting}
          className="p-1 hover:bg-red-100 rounded text-muted-foreground hover:text-red-600"
          title="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
