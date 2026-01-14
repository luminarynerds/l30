"use client";

import Link from "next/link";
import { Search, SlidersHorizontal, ChevronRight, ArrowLeft, Eye, Copy, Sparkles, BookOpen, Heart, Shield, Users, Briefcase, Brain, Clock, List, GraduationCap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const templates = [
  {
    id: "1",
    title: "Circulation Services Fundamentals",
    description: "Essential training for circulation desk staff covering checkout, returns, holds, and...",
    difficulty: "beginner",
    modules: 4,
    lessons: 12,
    duration: "3h",
    tags: ["circulation", "customer service", "desk operations"],
    icon: BookOpen,
    color: "bg-blue-500",
  },
  {
    id: "2",
    title: "Customer Service Excellence",
    description: "Comprehensive training on providing exceptional service to library patrons of all...",
    difficulty: "beginner",
    modules: 4,
    lessons: 13,
    duration: "4h",
    tags: ["customer service", "communication", "soft skills"],
    icon: Heart,
    color: "bg-emerald-500",
  },
  {
    id: "3",
    title: "Workplace Safety & Compliance",
    description: "Essential safety training covering emergency procedures, ergonomics, and compliance...",
    difficulty: "beginner",
    modules: 3,
    lessons: 10,
    duration: "2h",
    tags: ["safety", "compliance", "emergency"],
    icon: Shield,
    color: "bg-amber-500",
  },
  {
    id: "4",
    title: "Library Technology Essentials",
    description: "Introduction to library technology systems, equipment, and digital services.",
    difficulty: "beginner",
    modules: 4,
    lessons: 12,
    duration: "3h",
    tags: ["technology", "computers", "digital services"],
    icon: Sparkles,
    color: "bg-blue-500",
  },
  {
    id: "5",
    title: "Cataloging Fundamentals",
    description: "Introduction to cataloging principles, MARC records, and metadata standards.",
    difficulty: "intermediate",
    modules: 4,
    lessons: 12,
    duration: "5h",
    tags: ["cataloging", "metadata", "MARC"],
    icon: List,
    color: "bg-orange-500",
  },
  {
    id: "6",
    title: "Reference Services Training",
    description: "Comprehensive training for reference desk staff covering research assistance and...",
    difficulty: "intermediate",
    modules: 4,
    lessons: 12,
    duration: "4h",
    tags: ["reference", "research", "reader's advisory"],
    icon: BookOpen,
    color: "bg-teal-500",
  },
  {
    id: "7",
    title: "New Employee Onboarding",
    description: "Complete orientation for new library staff covering policies, culture, and essential...",
    difficulty: "beginner",
    modules: 4,
    lessons: 12,
    duration: "4h",
    tags: ["onboarding", "orientation", "new hire"],
    icon: Briefcase,
    color: "bg-blue-500",
  },
  {
    id: "8",
    title: "Collection Development Basics",
    description: "Training on building and maintaining library collections including selection, weeding, an...",
    difficulty: "intermediate",
    modules: 4,
    lessons: 12,
    duration: "4h",
    tags: ["collection development", "selection", "weeding"],
    icon: List,
    color: "bg-orange-500",
  },
  {
    id: "9",
    title: "Self-Care & Burnout Prevention",
    description: "You matter. This course helps you recognize burnout early and build sustainable work...",
    difficulty: "beginner",
    modules: 5,
    lessons: 10,
    duration: "2h",
    tags: ["wellness", "self-care", "burnout"],
    icon: Heart,
    color: "bg-rose-500",
  },
  {
    id: "10",
    title: "Supporting Neurodivergent Patrons",
    description: "Every brain works differently. Learn how to make our library welcoming for ALL minds ...",
    difficulty: "beginner",
    modules: 5,
    lessons: 10,
    duration: "2.5h",
    tags: ["accessibility", "neurodiversity", "autism"],
    icon: Brain,
    color: "bg-blue-500",
  },
  {
    id: "11",
    title: "Neurodivergent-Friendly Workplace Practices",
    description: "Make your library a place where ALL staff can thrive - including those with different...",
    difficulty: "intermediate",
    modules: 5,
    lessons: 10,
    duration: "2h",
    tags: ["workplace", "neurodiversity", "management"],
    icon: Users,
    color: "bg-orange-500",
  },
  {
    id: "12",
    title: "Managing Compassion Fatigue",
    description: "You care deeply about patrons. That's beautiful - and it can also drain you. Learn t...",
    difficulty: "intermediate",
    modules: 5,
    lessons: 10,
    duration: "2h",
    tags: ["wellness", "compassion fatigue", "emotional labor"],
    icon: Heart,
    color: "bg-emerald-500",
  },
];

const difficultyColors = {
  beginner: "success",
  intermediate: "warning",
  advanced: "destructive",
} as const;

export default function TemplatesPage() {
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
        <span className="text-foreground">templates</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <GraduationCap className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Course Templates</h1>
            <p className="text-muted-foreground">Pre-built course structures to jumpstart your training development</p>
          </div>
        </div>
        <Link href="/admin/courses/new">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Start from Scratch
          </Button>
        </Link>
      </div>

      {/* Info Card */}
      <Card className="bg-amber-50 border-amber-100">
        <CardContent className="p-4 flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-amber-900">Get Started Quickly with Templates</h4>
            <p className="text-sm text-amber-700">
              Each template includes pre-defined modules, lessons, and learning objectives. Select a template to create a new course, then customize it for your library&apos;s needs.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search templates..." className="pl-10" />
        </div>
        <Button variant="outline" className="gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </Button>
      </div>

      {/* Count */}
      <p className="text-sm text-muted-foreground">{templates.length} templates available</p>

      {/* Template Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => (
          <Card key={template.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <CardContent className="p-5">
              {/* Header with icon and badge */}
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${template.color}`}>
                  <template.icon className="h-5 w-5 text-white" />
                </div>
                <Badge variant={difficultyColors[template.difficulty as keyof typeof difficultyColors]}>
                  {template.difficulty.charAt(0).toUpperCase() + template.difficulty.slice(1)}
                </Badge>
              </div>

              {/* Title and description */}
              <h3 className="font-semibold text-lg mb-2">{template.title}</h3>
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                {template.description}
              </p>

              {/* Stats */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1">
                  <BookOpen className="h-4 w-4" />
                  {template.modules} modules
                </span>
                <span className="flex items-center gap-1">
                  <List className="h-4 w-4" />
                  {template.lessons} lessons
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {template.duration}
                </span>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {template.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 bg-muted rounded text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 gap-2">
                  <Eye className="h-4 w-4" />
                  Preview
                </Button>
                <Button className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700">
                  <Copy className="h-4 w-4" />
                  Use Template
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
