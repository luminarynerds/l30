"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, List, ChevronRight, HelpCircle, ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { getCourseById, updateCourse, deleteCourse } from "@/app/actions/courses";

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
  params: Promise<{ courseId: string }>;
}

export default function EditCoursePage({ params }: PageProps) {
  const router = useRouter();
  const [courseId, setCourseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    category: "ILS Basics",
    difficulty: "beginner",
    description: "",
    thumbnailUrl: "",
    tags: "",
    isPublished: false,
  });
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    params.then(({ courseId }) => {
      setCourseId(courseId);
      getCourseById(courseId).then((course) => {
        if (course) {
          setFormData({
            title: course.title,
            slug: course.slug,
            category: course.category,
            difficulty: course.difficulty || "beginner",
            description: course.description || "",
            thumbnailUrl: course.thumbnailUrl || "",
            tags: course.tags?.join(", ") || "",
            isPublished: course.isPublished ?? false,
          });
        }
        setLoading(false);
      });
    });
  }, [params]);

  const handleSubmit = () => {
    if (!courseId) return;
    const form = new FormData();
    form.append("title", formData.title);
    form.append("slug", formData.slug);
    form.append("category", formData.category);
    form.append("difficulty", formData.difficulty);
    form.append("description", formData.description);
    form.append("thumbnailUrl", formData.thumbnailUrl);
    form.append("tags", formData.tags);
    form.append("isPublished", formData.isPublished.toString());

    startTransition(() => {
      updateCourse(courseId, form);
    });
  };

  const handleDelete = async () => {
    if (!courseId) return;
    if (!confirm("Are you sure you want to delete this course? This action cannot be undone.")) {
      return;
    }
    setIsDeleting(true);
    await deleteCourse(courseId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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
        <Link href="/admin/courses" className="hover:text-foreground">Training Admin</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Edit Course</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Edit Course</h1>
            <p className="text-muted-foreground">Update course details and settings</p>
          </div>
        </div>
        <Link href="/admin/courses">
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
            <h3 className="font-medium">Course Status</h3>
            <p className="text-sm text-muted-foreground">
              {formData.isPublished ? "This course is published and visible to learners" : "This course is a draft and not visible to learners"}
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

      {/* Status Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <FileText className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">{formData.isPublished ? "Published" : "Draft"}</div>
            <p className="text-sm text-muted-foreground">Course Status</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <FileText className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">Editing</div>
            <p className="text-sm text-muted-foreground">Mode</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <BookOpen className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">{formData.category}</div>
            <p className="text-sm text-muted-foreground">Category</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <FileText className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold capitalize">{formData.difficulty}</div>
            <p className="text-sm text-muted-foreground">Difficulty</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Form Card */}
      <Card>
        {/* Section Header */}
        <div className="border-b px-6 py-4">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="h-4 w-4" />
            <span className="font-medium">Course Details</span>
          </div>
        </div>

        <CardContent className="p-6">
          {/* Inner Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <BookOpen className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-bold">Edit Course</h2>
            </div>
            <p className="text-muted-foreground">Update course details and organize learning modules</p>
          </div>

          {/* Form Content */}
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Course Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter course title"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Slug</label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="course-url-slug"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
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
              <label className="text-sm font-medium">Tags (comma-separated)</label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="tag1, tag2, tag3"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter course description"
                rows={4}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              />
            </div>

            {/* Manage Modules Link */}
            <div className="pt-4 border-t">
              <Link href={`/admin/courses/${courseId}/modules`}>
                <Button variant="outline" className="gap-2">
                  <List className="h-4 w-4" />
                  Manage Modules & Lessons
                </Button>
              </Link>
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
                Delete Course
              </Button>
              <div className="flex gap-3">
                <Link href="/admin/courses">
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

      {/* Help Card */}
      <Card className="bg-blue-50 border-blue-100">
        <CardContent className="p-4 flex items-start gap-3">
          <HelpCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-blue-900">Course Editor Help</h4>
            <p className="text-sm text-blue-700">
              Use this form to update course details. Toggle the publish switch to make the course visible to learners.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
