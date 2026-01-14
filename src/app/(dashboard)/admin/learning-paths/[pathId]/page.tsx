"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Route,
  ArrowLeft,
  Loader2,
  Trash2,
  Plus,
  ChevronUp,
  ChevronDown,
  X,
  Search,
  BookOpen,
  GripVertical,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  getLearningPathDetails,
  updateLearningPath,
  deleteLearningPath,
  addCourseToPath,
  removeCourseFromPath,
  reorderPathCourses,
  getAvailableCoursesForPath,
  togglePathCourseRequired,
} from "@/app/actions/learning-paths-admin";

type PathDetails = Awaited<ReturnType<typeof getLearningPathDetails>>;
type AvailableCourse = Awaited<ReturnType<typeof getAvailableCoursesForPath>>[number];

const categories = [
  "ILS Basics",
  "Wellness",
  "Workplace",
  "Accessibility",
  "Customer Service",
  "Intellectual Freedom",
  "Safety",
  "Communications",
  "Technology",
  "Leadership",
  "Cataloging",
  "Programming",
];

const difficulties = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

interface PageProps {
  params: Promise<{ pathId: string }>;
}

export default function EditLearningPathPage({ params }: PageProps) {
  const router = useRouter();
  const [pathId, setPathId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [path, setPath] = useState<PathDetails | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    description: "",
    category: "",
    difficulty: "beginner",
    estimatedHours: 0,
    thumbnailUrl: "",
    isPublished: false,
    isFeatured: false,
  });
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);

  // Add course modal
  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [availableCourses, setAvailableCourses] = useState<AvailableCourse[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<AvailableCourse[]>([]);
  const [courseSearch, setCourseSearch] = useState("");
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [addingCourse, setAddingCourse] = useState(false);

  useEffect(() => {
    params.then(({ pathId }) => {
      setPathId(pathId);
      loadPath(pathId);
    });
  }, [params]);

  useEffect(() => {
    if (courseSearch) {
      const q = courseSearch.toLowerCase();
      setFilteredCourses(
        availableCourses.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.category?.toLowerCase().includes(q)
        )
      );
    } else {
      setFilteredCourses(availableCourses);
    }
  }, [availableCourses, courseSearch]);

  const loadPath = async (id: string) => {
    setLoading(true);
    try {
      const data = await getLearningPathDetails(id);
      setPath(data);
      setFormData({
        title: data.title,
        slug: data.slug,
        description: data.description || "",
        category: data.category || "",
        difficulty: data.difficulty || "beginner",
        estimatedHours: data.estimatedHours || 0,
        thumbnailUrl: data.thumbnailUrl || "",
        isPublished: data.isPublished ?? false,
        isFeatured: data.isFeatured ?? false,
      });
    } catch (error) {
      console.error("Failed to load learning path:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (!pathId) return;
    const form = new FormData();
    form.append("title", formData.title);
    form.append("slug", formData.slug);
    form.append("description", formData.description);
    form.append("category", formData.category);
    form.append("difficulty", formData.difficulty);
    form.append("estimatedHours", formData.estimatedHours.toString());
    form.append("thumbnailUrl", formData.thumbnailUrl);
    form.append("isPublished", formData.isPublished.toString());
    form.append("isFeatured", formData.isFeatured.toString());

    startTransition(async () => {
      await updateLearningPath(pathId, form);
    });
  };

  const handleDelete = async () => {
    if (!pathId) return;
    if (!confirm("Are you sure you want to delete this learning path? This action cannot be undone.")) {
      return;
    }
    setIsDeleting(true);
    await deleteLearningPath(pathId);
  };

  const openAddCourseModal = async () => {
    if (!pathId) return;
    setAddCourseOpen(true);
    setLoadingCourses(true);
    setCourseSearch("");
    try {
      const courses = await getAvailableCoursesForPath(pathId);
      setAvailableCourses(courses);
      setFilteredCourses(courses);
    } catch (error) {
      console.error("Failed to load courses:", error);
    } finally {
      setLoadingCourses(false);
    }
  };

  const handleAddCourse = async (courseId: string) => {
    if (!pathId) return;
    setAddingCourse(true);
    try {
      await addCourseToPath(pathId, courseId);
      await loadPath(pathId);
      setAddCourseOpen(false);
    } catch (error) {
      console.error("Failed to add course:", error);
    } finally {
      setAddingCourse(false);
    }
  };

  const handleRemoveCourse = async (courseId: string) => {
    if (!pathId) return;
    if (!confirm("Remove this course from the learning path?")) return;
    try {
      await removeCourseFromPath(pathId, courseId);
      await loadPath(pathId);
    } catch (error) {
      console.error("Failed to remove course:", error);
    }
  };

  const handleMoveCourse = async (index: number, direction: "up" | "down") => {
    if (!pathId || !path) return;
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= path.courses.length) return;

    const newOrder = [...path.courses];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(newIndex, 0, moved);

    const courseIds = newOrder.map((c) => c.courseId);
    try {
      await reorderPathCourses(pathId, courseIds);
      await loadPath(pathId);
    } catch (error) {
      console.error("Failed to reorder courses:", error);
    }
  };

  const handleToggleRequired = async (courseId: string, currentValue: boolean) => {
    if (!pathId) return;
    try {
      await togglePathCourseRequired(pathId, courseId, !currentValue);
      await loadPath(pathId);
    } catch (error) {
      console.error("Failed to toggle required:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!path) {
    return (
      <div className="text-center py-24">
        <p className="text-muted-foreground">Learning path not found</p>
        <Link href="/admin/learning-paths">
          <Button variant="outline" className="mt-4">
            Back to Learning Paths
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/dashboard" className="hover:text-foreground">Support</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/admin/learning-paths" className="hover:text-foreground">Learning Paths</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Edit</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Route className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Edit Learning Path</h1>
            <p className="text-muted-foreground">Update path details and manage courses</p>
          </div>
        </div>
        <Link href="/admin/learning-paths">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
      </div>

      {/* Publish Toggle */}
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <h3 className="font-medium">Path Status</h3>
            <p className="text-sm text-muted-foreground">
              {formData.isPublished ? "This path is published and visible to learners" : "This path is a draft and not visible to learners"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{formData.isPublished ? "Published" : "Draft"}</span>
            <Switch
              checked={formData.isPublished}
              onCheckedChange={(checked) => setFormData({ ...formData, isPublished: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Main Form Card */}
      <Card>
        <div className="border-b px-6 py-4">
          <div className="flex items-center gap-2 text-primary">
            <Route className="h-4 w-4" />
            <span className="font-medium">Path Details</span>
          </div>
        </div>

        <CardContent className="p-6">
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter path title"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Slug</label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="path-url-slug"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Difficulty Level</label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {difficulties.map((diff) => (
                    <option key={diff.value} value={diff.value}>{diff.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Estimated Hours</label>
                <Input
                  type="number"
                  min={0}
                  value={formData.estimatedHours}
                  onChange={(e) => setFormData({ ...formData, estimatedHours: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Thumbnail URL</label>
              <Input
                value={formData.thumbnailUrl}
                onChange={(e) => setFormData({ ...formData, thumbnailUrl: e.target.value })}
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter path description"
                rows={4}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between gap-3 pt-4 border-t">
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting}
                className="gap-2"
              >
                {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
                <Trash2 className="h-4 w-4" />
                Delete Path
              </Button>
              <div className="flex gap-3">
                <Link href="/admin/learning-paths">
                  <Button variant="outline">Cancel</Button>
                </Link>
                <Button
                  onClick={handleSubmit}
                  disabled={isPending || !formData.title.trim()}
                  className="gap-2"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Courses Section */}
      <Card>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="h-4 w-4" />
            <span className="font-medium">Courses in Path ({path.courses.length})</span>
          </div>
          <Button onClick={openAddCourseModal} size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Add Course
          </Button>
        </div>

        <CardContent className="p-6">
          {path.courses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No courses in this path yet</p>
              <p className="text-sm mt-1">Add courses to build your learning path</p>
              <Button onClick={openAddCourseModal} className="mt-4 gap-2">
                <Plus className="h-4 w-4" />
                Add First Course
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {path.courses.map((pathCourse, index) => (
                <div
                  key={pathCourse.id}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex flex-col gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => handleMoveCourse(index, "up")}
                      disabled={index === 0}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => handleMoveCourse(index, "down")}
                      disabled={index === path.courses.length - 1}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground w-6">
                    {index + 1}.
                  </span>
                  <div className="flex-1">
                    <p className="font-medium">{pathCourse.course.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {pathCourse.course.category && (
                        <Badge variant="outline" className="text-xs">
                          {pathCourse.course.category}
                        </Badge>
                      )}
                      <Badge
                        variant={pathCourse.course.isPublished ? "default" : "secondary"}
                        className={`text-xs ${pathCourse.course.isPublished ? "bg-green-500" : ""}`}
                      >
                        {pathCourse.course.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Required</span>
                      <Switch
                        checked={pathCourse.isRequired ?? true}
                        onCheckedChange={() => handleToggleRequired(pathCourse.courseId, pathCourse.isRequired ?? true)}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-red-600"
                      onClick={() => handleRemoveCourse(pathCourse.courseId)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Course Modal */}
      <Dialog open={addCourseOpen} onOpenChange={setAddCourseOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Add Course to Path</DialogTitle>
            <DialogDescription>
              Select a course to add to this learning path
            </DialogDescription>
          </DialogHeader>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search courses..."
              className="pl-10"
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {loadingCourses ? (
              <div className="py-8 text-center">
                <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                {courseSearch ? "No courses match your search" : "No available courses to add"}
              </div>
            ) : (
              filteredCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="font-medium">{course.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {course.category && (
                        <Badge variant="outline" className="text-xs">
                          {course.category}
                        </Badge>
                      )}
                      {course.difficulty && (
                        <Badge variant="outline" className="text-xs capitalize">
                          {course.difficulty}
                        </Badge>
                      )}
                      <Badge
                        variant={course.isPublished ? "default" : "secondary"}
                        className={`text-xs ${course.isPublished ? "bg-green-500" : ""}`}
                      >
                        {course.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleAddCourse(course.id)}
                    disabled={addingCourse}
                  >
                    {addingCourse ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </>
                    )}
                  </Button>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
