"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Route,
  ArrowLeft,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { createLearningPath } from "@/app/actions/learning-paths-admin";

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

export default function NewLearningPathPage() {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    difficulty: "beginner",
    estimatedHours: 0,
    thumbnailUrl: "",
  });
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    const form = new FormData();
    form.append("title", formData.title);
    form.append("description", formData.description);
    form.append("category", formData.category);
    form.append("difficulty", formData.difficulty);
    form.append("estimatedHours", formData.estimatedHours.toString());
    form.append("thumbnailUrl", formData.thumbnailUrl);

    startTransition(() => {
      createLearningPath(form);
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
        <Link href="/admin/learning-paths" className="hover:text-foreground">Learning Paths</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">New</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Route className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Create Learning Path</h1>
            <p className="text-muted-foreground">Add a new learning path to guide learners</p>
          </div>
        </div>
        <Link href="/admin/learning-paths">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
      </div>

      {/* Main Form Card */}
      <Card>
        <div className="border-b px-6 py-4">
          <div className="flex items-center gap-2 text-primary">
            <Route className="h-4 w-4" />
            <span className="font-medium">Path Details</span>
          </div>
        </div>

        <CardContent className="p-6">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <Route className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-bold">Create New Learning Path</h2>
            </div>
            <p className="text-muted-foreground">
              Define the path details. After creating, you can add courses to build the learning sequence.
            </p>
          </div>

          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title *</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter path title"
                />
              </div>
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
            </div>

            <div className="grid md:grid-cols-2 gap-6">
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
              <label className="text-sm font-medium">Description *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter path description"
                rows={4}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              />
            </div>

            {/* Save Button */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Link href="/admin/learning-paths">
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button
                onClick={handleSubmit}
                disabled={isPending || !formData.title.trim() || !formData.description.trim()}
                className="gap-2"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {isPending ? "Creating..." : "Create Learning Path"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
