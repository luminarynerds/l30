"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Play,
  Compass,
  Trophy,
  Settings,
  Flame,
  ChevronDown,
  Clock,
  Coffee,
  BookOpen,
  Sparkles,
  Wrench,
  Route,
  BarChart3,
  Home,
  Users,
  Code2,
  FolderKanban,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { NotificationDropdown } from "@/components/notifications/notification-dropdown";

interface CurrentCourse {
  title: string;
  slug: string;
  currentModule: number;
  totalModules: number;
  minutesLeft: number;
}

interface LearningGoals {
  dailyProgress: number;
  dailyGoal: number;
  weeklyProgress: number;
  weeklyGoal: number;
  streakDays: number;
  lessonsToday: number;
  lessonsThisWeek: number;
}

interface SidebarProps {
  user: { role?: string | null; name?: string | null };
  currentCourse?: CurrentCourse | null;
  learningGoals?: LearningGoals | null;
  hideStreak?: boolean;
}

const defaultGoals: LearningGoals = {
  dailyProgress: 0,
  dailyGoal: 30,
  weeklyProgress: 0,
  weeklyGoal: 150,
  streakDays: 0,
  lessonsToday: 0,
  lessonsThisWeek: 0,
};

export function Sidebar({ user, currentCourse, learningGoals, hideStreak = false }: SidebarProps) {
  const pathname = usePathname();
  const [tiredModeOpen, setTiredModeOpen] = useState(false);
  const [showProgressSection, setShowProgressSection] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const goals = learningGoals ?? defaultGoals;
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const dailyPercent = goals.dailyGoal > 0 ? Math.round((goals.dailyProgress / goals.dailyGoal) * 100) : 0;

  return (
    <aside className="sidebar w-64 border-r bg-card flex flex-col h-screen sticky top-0 overflow-y-auto">
      {/* Logo */}
      <div className="p-5 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg">LibLearn</span>
          </div>
          <NotificationDropdown />
        </div>
      </div>

      {/* Progress Section - Toggle via button */}
      {!hideStreak && (
        <div className="p-4 border-b space-y-3">
          <button
            onClick={() => setShowProgressSection(!showProgressSection)}
            className="flex items-center gap-2 w-full px-0 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            aria-label={showProgressSection ? 'Hide progress section' : 'Show progress section'}
            aria-expanded={showProgressSection}
          >
            <Flame
              className={cn(
                "h-4 w-4",
                goals.streakDays > 0 ? "text-orange-500" : "text-muted-foreground/30"
              )}
            />
            <span className="uppercase tracking-wider">Goal & Streak</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 ml-auto transition-transform",
                showProgressSection && "rotate-180"
              )}
            />
          </button>
          {showProgressSection && (
            <div className="space-y-3 mt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame
                className={cn(
                  "h-5 w-5",
                  goals.streakDays > 0 ? "text-orange-500" : "text-muted-foreground/30"
                )}
              />
              <span className="font-medium">
                {goals.streakDays > 0 ? `${goals.streakDays} day streak` : "Start a streak!"}
              </span>
            </div>
            {goals.streakDays > 0 && (
              <span className="text-xs text-muted-foreground">🔥</span>
            )}
          </div>

          {/* Daily Goal Progress */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Today&apos;s goal</span>
              <span className="font-medium">
                {goals.dailyProgress}/{goals.dailyGoal} min
              </span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${Math.min(dailyPercent, 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {dailyPercent >= 100
                ? "🎉 Goal reached!"
                : `${goals.dailyGoal - goals.dailyProgress} min to go`}
            </p>
          </div>

          {/* Low energy helper */}
          <div>
            <button
              onClick={() => setTiredModeOpen(!tiredModeOpen)}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <Coffee className="h-4 w-4" />
              <span>Low energy today?</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 ml-auto transition-transform",
                  tiredModeOpen && "rotate-180"
                )}
              />
            </button>

            {tiredModeOpen && (
              <div className="mt-2 p-3 rounded-lg bg-muted/50 space-y-2">
                <p className="text-xs text-muted-foreground mb-2">
                  That&apos;s okay. Try one of these:
                </p>
                <Link
                  href="/courses?duration=short"
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground py-1"
                >
                  <Sparkles className="h-4 w-4" />
                  5-minute micro-lesson
                </Link>
                <Link
                  href="/courses?type=review"
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground py-1"
                >
                  <BookOpen className="h-4 w-4" />
                  Just review my notes
                </Link>
                <button
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground py-1 w-full text-left"
                  onClick={() => setTiredModeOpen(false)}
                >
                  <Clock className="h-4 w-4" />
                  Take the day off
                </button>
              </div>
            )}
          </div>
            </div>
          )}
        </div>
      )}

      {/* Continue Learning - Primary CTA */}
      {currentCourse && (
        <div className="p-4 border-b">
          <Link
            href={`/courses/${currentCourse.slug}`}
            className="block p-4 rounded-xl bg-primary/5 border-2 border-primary/20 hover:border-primary/40 hover:bg-primary/10 transition-all group"
          >
            <div className="flex items-center gap-2 text-primary mb-2">
              <Play className="h-4 w-4" />
              <span className="text-sm font-semibold uppercase tracking-wide">Continue</span>
            </div>
            <h3 className="font-medium text-sm mb-1 group-hover:text-primary transition-colors">
              {currentCourse.title}
            </h3>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>Module {currentCourse.currentModule} of {currentCourse.totalModules}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                ~{currentCourse.minutesLeft} min
              </span>
            </div>
          </Link>
        </div>
      )}

      {/* Main Navigation */}
      <nav className="p-4 space-y-1">
        <Link
          href="/dashboard"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/dashboard")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Home className="h-5 w-5" />
          Dashboard
        </Link>

        <Link
          href="/courses"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/courses")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Compass className="h-5 w-5" />
          Explore Courses
        </Link>

        <Link
          href="/learning-paths"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/learning-paths")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Route className="h-5 w-5" />
          Learning Paths
        </Link>

        <Link
          href="/achievements"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/achievements")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Trophy className="h-5 w-5" />
          Achievements
          {goals.lessonsThisWeek > 0 && (
            <span className="ml-auto text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
              {goals.lessonsThisWeek} this week
            </span>
          )}
        </Link>

        <Link
          href="/sandbox"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/sandbox")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Code2 className="h-5 w-5" />
          Sandbox
          <span className="ml-auto text-xs bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full">
            New
          </span>
        </Link>

        <Link
          href="/projects"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/projects")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <FolderKanban className="h-5 w-5" />
          Projects
        </Link>

        <button
          onClick={() => setToolsOpen(!toolsOpen)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors w-full text-muted-foreground hover:text-foreground hover:bg-muted"
          aria-expanded={toolsOpen}
        >
          <Sparkles className="h-5 w-5" />
          Tools
          <ChevronDown
            className={cn(
              "h-4 w-4 ml-auto transition-transform",
              toolsOpen && "rotate-180"
            )}
          />
        </button>
        {toolsOpen && (
          <div className="space-y-1 pl-2">
            <Link
              href="/workshop"
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive("/workshop")
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Sparkles className="h-4 w-4" />
              Workshop Mode
            </Link>

            <Link
              href="/learning-labs"
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive("/learning-labs")
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Sparkles className="h-4 w-4" />
              Learning Labs
            </Link>
          </div>
        )}

        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive("/settings")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Settings className="h-5 w-5" />
          Settings
        </Link>
      </nav>

      <div className="flex-1" />

      {/* Admin Links - Collapsible */}
      {(user?.role === "admin" || true) && (
        <div className="p-4 border-t space-y-1">
          <button
            onClick={() => setAdminOpen(!adminOpen)}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-expanded={adminOpen}
          >
            <Wrench className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Admin</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 ml-auto transition-transform",
                adminOpen && "rotate-180"
              )}
            />
          </button>
          {adminOpen && (
            <div className="space-y-1 pl-2">
              <Link
                href="/admin/courses"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive("/admin/courses")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Wrench className="h-4 w-4" />
                Manage Courses
              </Link>
              <Link
                href="/admin/learning-paths"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive("/admin/learning-paths")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Route className="h-4 w-4" />
                Learning Paths
              </Link>
              <Link
                href="/admin/users"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive("/admin/users")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Users className="h-4 w-4" />
                Manage Users
              </Link>
              <Link
                href="/admin/reports"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive("/admin/reports")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <BarChart3 className="h-4 w-4" />
                Reports
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Minimal User Section */}
      <div className="p-4 border-t">
        <Link
          href="/profile"
          className="flex items-center gap-3 hover:bg-muted rounded-lg p-2 -m-2 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-sm font-medium">
            {user.name?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.name || "User"}</p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
