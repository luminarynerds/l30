"use client";

import { useState, useEffect, useTransition, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  List,
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  BookOpen,
  Loader2,
  X,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getCourseWithModules,
  createModule,
  updateModule,
  deleteModule,
  reorderModules,
} from "@/app/actions/courses";

type ModuleWithLessons = {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  order: number | null;
  lessons: {
    id: string;
    title: string;
    type: "video" | "article" | "quiz" | null;
  }[];
};

type Course = {
  id: string;
  title: string;
  slug: string;
  modules: ModuleWithLessons[];
};

export default function ModulesPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleWithLessons | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const [formData, setFormData] = useState({ title: "", description: "" });

  const loadCourse = useCallback(async () => {
    const data = await getCourseWithModules(courseId);
    setCourse(data as Course | null);
    setIsLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleCreate = () => {
    if (!formData.title.trim()) return;
    startTransition(async () => {
      await createModule(courseId, formData.title, formData.description || undefined);
      setFormData({ title: "", description: "" });
      setShowAddForm(false);
      await loadCourse();
    });
  };

  const handleUpdate = () => {
    if (!editingModule || !formData.title.trim()) return;
    startTransition(async () => {
      await updateModule(editingModule.id, formData.title, formData.description || undefined);
      setEditingModule(null);
      setFormData({ title: "", description: "" });
      await loadCourse();
    });
  };

  const handleDelete = (moduleId: string) => {
    startTransition(async () => {
      await deleteModule(moduleId);
      setDeleteConfirm(null);
      await loadCourse();
    });
  };

  const handleReorder = (moduleId: string, direction: "up" | "down") => {
    startTransition(async () => {
      await reorderModules(courseId, moduleId, direction);
      await loadCourse();
    });
  };

  const startEdit = (mod: ModuleWithLessons) => {
    setEditingModule(mod);
    setFormData({ title: mod.title, description: mod.description || "" });
    setShowAddForm(false);
  };

  const cancelEdit = () => {
    setEditingModule(null);
    setFormData({ title: "", description: "" });
  };

  const startAdd = () => {
    setShowAddForm(true);
    setEditingModule(null);
    setFormData({ title: "", description: "" });
  };

  const cancelAdd = () => {
    setShowAddForm(false);
    setFormData({ title: "", description: "" });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="space-y-6">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="h-4 w-4" />
          <Link href="/admin/courses" className="hover:text-foreground">Training Admin</Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground">Course Not Found</span>
        </nav>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Course not found</p>
            <Link href="/admin/courses">
              <Button className="mt-4">Back to Courses</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/dashboard" className="hover:text-foreground">Support</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/admin/courses" className="hover:text-foreground">Training Admin</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">{course.title}</span>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Modules</span>
      </nav>

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <List className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Module Management</h1>
            <p className="text-muted-foreground">{course.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/admin/courses">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <Button onClick={startAdd} className="gap-2" disabled={showAddForm}>
            <Plus className="h-4 w-4" />
            Add Module
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <List className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">{course.modules.length}</div>
            <p className="text-sm text-muted-foreground">Total Modules</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <BookOpen className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">
              {course.modules.reduce((acc, m) => acc + m.lessons.length, 0)}
            </div>
            <p className="text-sm text-muted-foreground">Total Lessons</p>
          </CardContent>
        </Card>
      </div>

      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add New Module</CardTitle>
            <CardDescription>Create a new module for this course</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter module title"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (optional)</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter module description"
                rows={3}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={cancelAdd} disabled={isPending}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={isPending || !formData.title.trim()}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Create Module
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {course.modules.length === 0 && !showAddForm ? (
          <Card>
            <CardContent className="py-12 text-center">
              <List className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-muted-foreground">No modules yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add modules to organize your course content
              </p>
              <Button onClick={startAdd} className="mt-4 gap-2">
                <Plus className="h-4 w-4" />
                Add Module
              </Button>
            </CardContent>
          </Card>
        ) : (
          course.modules.map((mod, index) => (
            <Card key={mod.id} className="group">
              {editingModule?.id === mod.id ? (
                <CardContent className="p-4 space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Title</label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Enter module title"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description (optional)</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Enter module description"
                      rows={3}
                      className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={cancelEdit} disabled={isPending}>
                      Cancel
                    </Button>
                    <Button onClick={handleUpdate} disabled={isPending || !formData.title.trim()}>
                      {isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              ) : deleteConfirm === mod.id ? (
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-destructive">Delete this module?</p>
                      <p className="text-sm text-muted-foreground">
                        This will also delete {mod.lessons.length} lesson(s). This action cannot be undone.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteConfirm(null)}
                        disabled={isPending}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(mod.id)}
                        disabled={isPending}
                      >
                        {isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              ) : (
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => handleReorder(mod.id, "up")}
                        disabled={index === 0 || isPending}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => handleReorder(mod.id, "down")}
                        disabled={index === course.modules.length - 1 || isPending}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-muted-foreground">
                          Module {index + 1}
                        </span>
                      </div>
                      <h3 className="font-semibold mb-1">{mod.title}</h3>
                      {mod.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {mod.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          {mod.lessons.length} lesson{mod.lessons.length !== 1 ? "s" : ""}
                        </Badge>
                        <Link
                          href={`/admin/courses/${courseId}/modules/${mod.id}/lessons`}
                          className="text-sm text-primary hover:underline"
                        >
                          Manage Lessons
                        </Link>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => startEdit(mod)}
                        disabled={isPending}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteConfirm(mod.id)}
                        disabled={isPending}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
