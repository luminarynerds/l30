"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, X, CheckSquare, Square, Eye, EyeOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardStats, type StatsFilter } from "@/components/admin/dashboard-stats";
import { CourseTree } from "@/components/admin/course-tree";
import { bulkPublishCourses, bulkUnpublishCourses, bulkDeleteCourses } from "@/app/actions/admin-bulk";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { CourseWithStructure } from "@/app/actions/courses";

interface AdminCoursesClientProps {
  courses: CourseWithStructure[];
  stats: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    totalModules: number;
    totalLessons: number;
    lessonsByType: Record<string, number>;
    coursesNeedingAttention: number;
  };
}

const filterLabels: Record<NonNullable<StatsFilter>, string> = {
  published: "Published courses",
  draft: "Draft courses",
  modules: "All modules expanded",
  lessons: "All lessons expanded",
  attention: "Courses needing attention",
};

export function AdminCoursesClient({ courses, stats }: AdminCoursesClientProps) {
  const [activeFilter, setActiveFilter] = useState<StatsFilter>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const router = useRouter();

  const filteredCourses = useMemo(() => {
    let result = courses;

    // Apply status filter
    if (activeFilter === "published") {
      result = result.filter((c) => c.isPublished);
    } else if (activeFilter === "draft") {
      result = result.filter((c) => !c.isPublished);
    } else if (activeFilter === "attention") {
      result = result.filter((c) => c.modules.length === 0);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((course) => {
        // Check course title
        if (course.title.toLowerCase().includes(query)) return true;
        // Check module titles
        if (course.modules.some((m) => m.title.toLowerCase().includes(query))) return true;
        // Check lesson titles
        if (
          course.modules.some((m) =>
            m.lessons.some((l) => l.title.toLowerCase().includes(query))
          )
        ) return true;
        return false;
      });
    }

    return result;
  }, [courses, activeFilter, searchQuery]);

  // For modules/lessons filter, we expand all instead of filtering
  const shouldExpandAll = activeFilter === "modules" || activeFilter === "lessons";

  const handleFilter = (filter: StatsFilter) => {
    setActiveFilter(filter);
  };

  const clearFilter = () => {
    setActiveFilter(null);
    setSearchQuery("");
  };

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    if (selectionMode) {
      setSelectedCourses(new Set());
    }
  };

  const toggleCourseSelection = (courseId: string) => {
    setSelectedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) {
        next.delete(courseId);
      } else {
        next.add(courseId);
      }
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedCourses(new Set(filteredCourses.map((c) => c.id)));
  };

  const deselectAll = () => {
    setSelectedCourses(new Set());
  };

  const handleBulkPublish = () => {
    const ids = Array.from(selectedCourses);
    startTransition(async () => {
      try {
        const result = await bulkPublishCourses(ids);
        toast.success(`Published ${result.count} course(s)`);
        setSelectedCourses(new Set());
        router.refresh();
      } catch (error) {
        toast.error("Failed to publish courses", {
          description: error instanceof Error ? error.message : "An error occurred",
        });
      }
    });
  };

  const handleBulkUnpublish = () => {
    const ids = Array.from(selectedCourses);
    startTransition(async () => {
      try {
        const result = await bulkUnpublishCourses(ids);
        toast.success(`Unpublished ${result.count} course(s)`);
        setSelectedCourses(new Set());
        router.refresh();
      } catch (error) {
        toast.error("Failed to unpublish courses", {
          description: error instanceof Error ? error.message : "An error occurred",
        });
      }
    });
  };

  const handleBulkDelete = () => {
    setDeleteDialogOpen(true);
  };

  const confirmBulkDelete = () => {
    const ids = Array.from(selectedCourses);
    startTransition(async () => {
      try {
        const result = await bulkDeleteCourses(ids);
        toast.success(`Deleted ${result.count} course(s)`);
        setSelectedCourses(new Set());
        setDeleteDialogOpen(false);
        router.refresh();
      } catch (error) {
        toast.error("Failed to delete courses", {
          description: error instanceof Error ? error.message : "An error occurred",
        });
      }
    });
  };

  return (
    <>
      {/* Dashboard Stats */}
      <DashboardStats stats={stats} onFilter={handleFilter} activeFilter={activeFilter} />

      {/* Bulk Actions Bar */}
      <div className="flex items-center justify-between gap-4 p-3 bg-muted/50 rounded-lg border">
        <div className="flex items-center gap-3">
          <Button
            variant={selectionMode ? "default" : "outline"}
            size="sm"
            onClick={toggleSelectionMode}
            className="gap-2"
          >
            {selectionMode ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
            {selectionMode ? "Exit Selection" : "Select Courses"}
          </Button>
          {selectionMode && (
            <>
              <Button variant="ghost" size="sm" onClick={selectAllVisible}>
                Select All ({filteredCourses.length})
              </Button>
              {selectedCourses.size > 0 && (
                <Button variant="ghost" size="sm" onClick={deselectAll}>
                  Deselect All
                </Button>
              )}
              <span className="text-sm text-muted-foreground">
                {selectedCourses.size} selected
              </span>
            </>
          )}
        </div>
        {selectionMode && selectedCourses.size > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkPublish}
              disabled={isPending}
              className="gap-2"
            >
              <Eye className="h-4 w-4" />
              Publish
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkUnpublish}
              disabled={isPending}
              className="gap-2"
            >
              <EyeOff className="h-4 w-4" />
              Unpublish
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              disabled={isPending}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {/* Search and Filter Status */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses, modules, or lessons..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {(activeFilter || searchQuery) && (
          <div className="flex items-center gap-2">
            {activeFilter && (
              <Badge variant="secondary" className="gap-1">
                {filterLabels[activeFilter]}
                <button onClick={() => setActiveFilter(null)} className="ml-1 hover:text-foreground">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {searchQuery && (
              <Badge variant="outline" className="gap-1">
                &quot;{searchQuery}&quot;
                <button onClick={() => setSearchQuery("")} className="ml-1 hover:text-foreground">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            <Button variant="ghost" size="sm" onClick={clearFilter}>
              Clear all
            </Button>
          </div>
        )}
      </div>

      {/* Course Tree */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          {activeFilter && activeFilter !== "modules" && activeFilter !== "lessons"
            ? filterLabels[activeFilter]
            : "All Courses"}
          {filteredCourses.length !== courses.length && (
            <span className="text-muted-foreground font-normal ml-2">
              ({filteredCourses.length} of {courses.length})
            </span>
          )}
        </h2>
        <CourseTree
          courses={filteredCourses}
          expandAll={shouldExpandAll}
          selectionMode={selectionMode}
          selectedCourses={selectedCourses}
          onToggleSelection={toggleCourseSelection}
        />
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedCourses.size} course(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the selected courses
              and all their modules and lessons.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
