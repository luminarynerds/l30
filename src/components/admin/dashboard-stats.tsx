"use client";

import {
  BookOpen,
  FileText,
  FolderOpen,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export type StatsFilter = "published" | "draft" | "modules" | "lessons" | "attention" | null;

interface DashboardStatsProps {
  stats: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    totalModules: number;
    totalLessons: number;
    lessonsByType: Record<string, number>;
    coursesNeedingAttention: number;
  };
  onFilter?: (filter: StatsFilter) => void;
  activeFilter?: StatsFilter;
}

export function DashboardStats({ stats, onFilter, activeFilter }: DashboardStatsProps) {
  const statCards = [
    {
      label: "Published",
      value: stats.publishedCourses,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
      border: "border-green-100",
      hoverBorder: "hover:border-green-300",
      filter: "published" as StatsFilter,
    },
    {
      label: "Draft",
      value: stats.draftCourses,
      icon: FileText,
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-100",
      hoverBorder: "hover:border-amber-300",
      filter: "draft" as StatsFilter,
    },
    {
      label: "Modules",
      value: stats.totalModules,
      icon: FolderOpen,
      color: "text-blue-600",
      bg: "bg-blue-50",
      border: "border-blue-100",
      hoverBorder: "hover:border-blue-300",
      filter: "modules" as StatsFilter,
    },
    {
      label: "Lessons",
      value: stats.totalLessons,
      icon: BookOpen,
      color: "text-purple-600",
      bg: "bg-purple-50",
      border: "border-purple-100",
      hoverBorder: "hover:border-purple-300",
      filter: "lessons" as StatsFilter,
    },
  ];

  const handleClick = (filter: StatsFilter) => {
    if (onFilter) {
      onFilter(activeFilter === filter ? null : filter);
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            className={`${stat.bg} ${activeFilter === stat.filter ? "ring-2 ring-primary" : stat.border} ${stat.hoverBorder} cursor-pointer transition-all`}
            onClick={() => handleClick(stat.filter)}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Lesson Types Breakdown */}
      {stats.totalLessons > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-muted-foreground">Content by Type</h3>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex flex-wrap gap-3">
              {Object.entries(stats.lessonsByType).map(([type, count]) => (
                <div
                  key={type}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 text-sm"
                >
                  <span className="capitalize">{type}</span>
                  <span className="font-semibold text-primary">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Attention Banner */}
      {stats.coursesNeedingAttention > 0 && (
        <Card
          className={`bg-amber-50 ${activeFilter === "attention" ? "ring-2 ring-primary" : "border-amber-200"} hover:border-amber-400 cursor-pointer transition-all`}
          onClick={() => handleClick("attention")}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-medium text-amber-900">
                {stats.coursesNeedingAttention} course{stats.coursesNeedingAttention !== 1 ? "s" : ""} need attention
              </p>
              <p className="text-sm text-amber-700">
                These courses have no modules or lessons yet
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
