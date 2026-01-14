import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  ArrowRight,
  Flame,
  Trophy,
  Sparkles,
  Settings,
  Headphones,
  FileText,
  ChevronDown,
  ClipboardCheck,
  Calendar,
  FolderKanban,
} from "lucide-react";
import {
  getDashboardStats,
  getRecommendedCourses,
  getCurrentCourseDetail,
  getNextMilestone,
  getRecentCompletion,
  getUserDisplayName,
  getAssignedCourses,
  getDashboardPreferences,
} from "@/app/actions/dashboard";
import { getLearningGoals } from "@/app/actions/activity";
import { getAllProjects } from "@/lib/projects";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "last week";
  return `${Math.floor(days / 7)} weeks ago`;
}

async function safeCall<T>(
  fn: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("Dashboard data fetch error:", error);
    return fallback;
  }
}

export default async function DashboardPage() {
  const [
    currentCourse,
    milestone,
    recentCompletion,
    learningGoalsData,
    stats,
    recommendedCourses,
    userName,
    assignedCourses,
    preferences,
  ] = await Promise.all([
    safeCall(getCurrentCourseDetail, null),
    safeCall(getNextMilestone, null),
    safeCall(getRecentCompletion, null),
    safeCall(getLearningGoals, null),
    safeCall(getDashboardStats, { completed: 0, inProgress: 0, certifications: 0 }),
    safeCall(() => getRecommendedCourses(3), []),
    safeCall(getUserDisplayName, null),
    safeCall(getAssignedCourses, []),
    safeCall(getDashboardPreferences, { hideStreak: false }),
  ]);

  const learningGoals = learningGoalsData ?? {
    streakDays: 0,
    dailyProgress: 0,
    weeklyProgress: 0,
  };

  const hasActivity = stats.completed > 0 || stats.inProgress > 0;
  const greeting = getGreeting();
  const showStreak = !preferences.hideStreak && learningGoals.streakDays > 0;
  const projects = getAllProjects();
  const pinnedProjects = projects.slice(0, 3);

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-4">
      {/* Calm Header */}
      <header className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium text-foreground">
            {greeting}{userName ? `, ${userName}` : ""}.
          </h1>
          <p className="text-muted-foreground">
            {currentCourse
              ? "Ready to pick up where you left off?"
              : hasActivity
                ? "Welcome back. Your learning is here whenever you need it."
                : "Your learning journey starts here."}
          </p>
        </div>
        <Link href="/settings">
          <Button variant="ghost" size="icon" className="text-muted-foreground">
            <Settings className="h-5 w-5" />
          </Button>
        </Link>
      </header>

      {/* Hero Card - Continue Learning or Welcome */}
      {currentCourse ? (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BookOpen className="h-4 w-4" />
                <span>Continue where you left off</span>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl font-semibold">{currentCourse.title}</h2>
                <p className="text-muted-foreground">{currentCourse.currentModuleName}</p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary motion-safe:transition-all motion-safe:duration-500"
                    style={{ width: `${currentCourse.progress}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {currentCourse.completedLessons} of {currentCourse.totalLessons} lessons complete
                </p>
              </div>

              <Link
                href={
                  currentCourse.nextLessonId
                    ? `/courses/${currentCourse.slug}/lessons/${currentCourse.nextLessonId}`
                    : `/courses/${currentCourse.slug}`
                }
              >
                <Button className="w-full sm:w-auto gap-2">
                  Resume Learning
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Streak & Milestone Footer */}
            {(showStreak || milestone) && (
              <div className="px-6 py-4 bg-muted/30 border-t flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                {showStreak && (
                  <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                    <Flame className="h-4 w-4" />
                    <span>{learningGoals.streakDays} day streak</span>
                  </div>
                )}
                {milestone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Trophy className="h-4 w-4" />
                    <span>
                      {milestone.lessonsRemaining === 1
                        ? "1 lesson to certificate"
                        : `${milestone.lessonsRemaining} lessons to certificate`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Welcome to your learning space</h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                This is your quiet corner for growth. No deadlines. No pressure.
                Just learning at your own pace.
              </p>
            </div>
            <Link href="/courses">
              <Button className="gap-2">
                Find something to learn
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Assigned Training - Gentle, not punitive */}
      {assignedCourses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium">Assigned to you</p>
          </div>
          <div className="grid gap-3">
            {assignedCourses.map((course) => (
              <Link key={course.courseId} href={`/courses/${course.slug}`}>
                <Card className="hover:bg-muted/30 motion-safe:transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{course.title}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                          <span>{course.progress}% complete</span>
                          {course.dueDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {course.isOverdue ? (
                                <span className="text-amber-600 dark:text-amber-400">
                                  Whenever you can
                                </span>
                              ) : course.daysUntilDue !== null && course.daysUntilDue <= 7 ? (
                                <span>
                                  {course.daysUntilDue === 0
                                    ? "Due today"
                                    : course.daysUntilDue === 1
                                      ? "Due tomorrow"
                                      : `${course.daysUntilDue} days left`}
                                </span>
                              ) : (
                                <span>
                                  Due {course.dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </div>
                    {course.progress > 0 && (
                      <div className="mt-3 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary motion-safe:transition-all"
                          style={{ width: `${course.progress}%` }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions - Concrete options */}
      {hasActivity && (
        <div className="space-y-3">
          <p className="text-sm font-medium">Quick actions</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/courses?type=audio">
              <Button variant="outline" className="gap-2">
                <Headphones className="h-4 w-4" />
                Listen to a lesson
              </Button>
            </Link>
            <Link href="/courses?type=article">
              <Button variant="outline" className="gap-2">
                <FileText className="h-4 w-4" />
                Read an article
              </Button>
            </Link>
            <Link href="/courses">
              <Button variant="outline" className="gap-2">
                <BookOpen className="h-4 w-4" />
                Browse all courses
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Pinned Projects - Lightweight entry points to sandboxes */}
      {pinnedProjects.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium">Pinned projects</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {pinnedProjects.map((project) => (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="hover:bg-muted/40 motion-safe:transition-colors">
                  <CardContent className="p-3 space-y-1">
                    <p className="text-xs font-semibold line-clamp-2">
                      {project.metadata.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground line-clamp-3">
                      {project.metadata.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Milestone & Recent Win - Only show if there's something to celebrate */}
      {(milestone || recentCompletion) && (
        <div className="grid sm:grid-cols-2 gap-4">
          {milestone && (
            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Next Milestone
                </div>
                <div>
                  <p className="font-medium">{milestone.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {milestone.lessonsRemaining} lesson{milestone.lessonsRemaining !== 1 ? "s" : ""} away
                  </p>
                </div>
                <Link href={`/courses/${milestone.courseSlug}`}>
                  <Button variant="ghost" size="sm" className="gap-1 -ml-2">
                    View course
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {recentCompletion && (
            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="h-4 w-4 text-green-500" />
                  Recent Win
                </div>
                <div>
                  <p className="font-medium line-clamp-1">
                    {recentCompletion.type === "course" ? "Completed " : "Finished "}
                    {recentCompletion.title}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatTimeAgo(recentCompletion.completedAt)}
                  </p>
                </div>
                <Link href="/achievements">
                  <Button variant="ghost" size="sm" className="gap-1 -ml-2">
                    See achievements
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Recommended Courses - Only for new users without a current course */}
      {!currentCourse && recommendedCourses.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Suggested for you</h3>
          <div className="grid gap-3">
            {recommendedCourses.map((course) => (
              <Link key={course.id} href={`/courses/${course.slug}`}>
                <Card className="hover:bg-muted/30 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{course.title}</p>
                      <p className="text-sm text-muted-foreground">{course.category}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Gentle Stats - Collapsed by default, only show if there's data */}
      {hasActivity && (
        <details className="group">
          <summary className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer hover:text-foreground motion-safe:transition-colors list-none">
            <ChevronDown className="h-4 w-4 motion-safe:transition-transform group-open:rotate-180" />
            Your learning journey
          </summary>
          <div className="mt-4 pl-6 space-y-2 text-sm">
            {learningGoals.weeklyProgress > 0 && (
              <p>
                <span className="text-muted-foreground">This week:</span>{" "}
                <span className="font-medium">{learningGoals.weeklyProgress} minutes</span>
              </p>
            )}
            {stats.completed > 0 && (
              <p>
                <span className="text-muted-foreground">Courses completed:</span>{" "}
                <span className="font-medium">{stats.completed}</span>
              </p>
            )}
            {stats.certifications > 0 && (
              <p>
                <span className="text-muted-foreground">Certificates earned:</span>{" "}
                <span className="font-medium">{stats.certifications}</span>
              </p>
            )}
            {stats.inProgress > 0 && (
              <p>
                <span className="text-muted-foreground">In progress:</span>{" "}
                <span className="font-medium">{stats.inProgress}</span>
              </p>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
