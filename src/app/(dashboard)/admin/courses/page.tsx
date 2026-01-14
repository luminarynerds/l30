import Link from "next/link";
import { Plus, BookOpen, FileEdit, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCoursesWithStructure, getAdminDashboardStats } from "@/app/actions/courses";
import { AdminCoursesClient } from "@/components/admin/admin-courses-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminCoursesPage() {
  const [courses, stats] = await Promise.all([
    getCoursesWithStructure(),
    getAdminDashboardStats(),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Course Management</h1>
            <p className="text-muted-foreground">
              {stats.totalCourses} courses with {stats.totalLessons} lessons
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <a href="/api/admin/export?type=users" download>
                  Export Users CSV
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="/api/admin/export?type=enrollments" download>
                  Export Enrollments CSV
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Link href="/admin/courses/templates">
            <Button variant="outline" className="gap-2">
              <FileEdit className="h-4 w-4" />
              Templates
            </Button>
          </Link>
          <Link href="/admin/courses/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Course
            </Button>
          </Link>
        </div>
      </div>

      {/* Client-side interactive components */}
      <AdminCoursesClient courses={courses} stats={stats} />
    </div>
  );
}
