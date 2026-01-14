"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, FileText, List, ChevronRight, HelpCircle, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { createCourse } from "@/app/actions/courses";
import { useTransition } from "react";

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

export default function NewCoursePage() {
  const [activeTab, setActiveTab] = useState<"details" | "modules">("details");
  const [formData, setFormData] = useState({
    title: "",
    category: "ILS Basics",
    difficulty: "beginner",
    description: "",
  });
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    const form = new FormData();
    form.append("title", formData.title);
    form.append("category", formData.category);
    form.append("difficulty", formData.difficulty);
    form.append("description", formData.description);

    startTransition(() => {
      createCourse(form);
    });
  };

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
        <span className="text-foreground">new</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Create New Course</h1>
            <p className="text-muted-foreground">Add a new course to your library catalog</p>
          </div>
        </div>
        <Link href="/admin/courses">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <FileText className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">New</div>
            <p className="text-sm text-muted-foreground">Course Status</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <FileText className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">0</div>
            <p className="text-sm text-muted-foreground">Changes</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <BookOpen className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">-</div>
            <p className="text-sm text-muted-foreground">Form Progress</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <FileText className="h-5 w-5 text-blue-500 mb-2" />
            <div className="text-2xl font-bold">*</div>
            <p className="text-sm text-muted-foreground">Required Fields</p>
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
              <h2 className="text-xl font-bold">Create New Course</h2>
            </div>
            <p className="text-muted-foreground">Configure course details and organize learning modules</p>
          </div>

          {/* Tabs */}
          <div className="border-b mb-6">
            <div className="flex gap-6">
              <button
                onClick={() => setActiveTab("details")}
                className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "details"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Course Details
                </span>
              </button>
              <button
                onClick={() => setActiveTab("modules")}
                className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "modules"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2">
                  <List className="h-4 w-4" />
                  Modules
                </span>
              </button>
            </div>
          </div>

          {/* Form Content */}
          {activeTab === "details" && (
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
              </div>

              <div className="space-y-2 max-w-xs">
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
                <label className="text-sm font-medium">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter course description"
                  rows={4}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
                />
              </div>

              {/* Save Button */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Link href="/admin/courses">
                  <Button variant="outline">Cancel</Button>
                </Link>
                <Button
                  onClick={handleSubmit}
                  disabled={isPending || !formData.title.trim()}
                  className="gap-2"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isPending ? "Creating..." : "Create Course"}
                </Button>
              </div>
            </div>
          )}

          {activeTab === "modules" && (
            <div className="text-center py-12 text-muted-foreground">
              <List className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No modules yet</p>
              <p className="text-sm mt-1">Add modules to organize your course content</p>
              <Button className="mt-4">Add Module</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Help Card */}
      <Card className="bg-blue-50 border-blue-100">
        <CardContent className="p-4 flex items-start gap-3">
          <HelpCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-blue-900">Course Editor Help</h4>
            <p className="text-sm text-blue-700">
              Use this form to create a new course in your library catalog.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
