import { Suspense } from "react";
import {
  getOverviewStats,
  getCourseStats,
  getRecentActivity,
  getEnrollmentsByStatus,
  getTopLearners,
  getUpcomingDueDates,
} from "@/app/actions/reports";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Users,
  BookOpen,
  GraduationCap,
  TrendingUp,
  Clock,
  Trophy,
  Calendar,
  BarChart3,
} from "lucide-react";
import { ReportExports } from "./report-exports";

function OverviewStatsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="h-4 w-24 bg-muted animate-pulse rounded" />
            <div className="h-4 w-4 bg-muted animate-pulse rounded" />
          </CardHeader>
          <CardContent>
            <div className="h-8 w-16 bg-muted animate-pulse rounded mb-2" />
            <div className="h-3 w-20 bg-muted animate-pulse rounded" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

async function OverviewStats() {
  const overview = await getOverviewStats();

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Total Learners</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{overview.totalUsers}</div>
          <p className="text-xs text-muted-foreground">Registered users</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
          <BookOpen className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{overview.totalCourses}</div>
          <p className="text-xs text-muted-foreground">Published courses</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Enrollments</CardTitle>
          <GraduationCap className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{overview.totalEnrollments}</div>
          <p className="text-xs text-muted-foreground">
            {overview.completedEnrollments} completed
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{overview.completionRate}%</div>
          <Progress value={overview.completionRate} className="mt-2 h-1.5" />
        </CardContent>
      </Card>
    </div>
  );
}

async function CoursePerformance() {
  const courseStats = await getCourseStats();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Course Performance
        </CardTitle>
        <CardDescription>Top courses by enrollment</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {courseStats.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No course data available yet
            </p>
          ) : (
            courseStats.map((course) => (
              <div key={course.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium truncate max-w-[200px]">
                    {course.title}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {course.enrollmentCount} enrolled
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={course.completionRate} className="flex-1 h-2" />
                  <span className="text-xs text-muted-foreground w-12 text-right">
                    {course.completionRate}%
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

async function EnrollmentStatus() {
  const statusStats = await getEnrollmentsByStatus();
  const statusMap = Object.fromEntries(statusStats.map(s => [s.status, s.count]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5" />
          Enrollment Status
        </CardTitle>
        <CardDescription>Current enrollment breakdown</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm">Active</span>
            </div>
            <span className="font-medium">{statusMap.active || 0}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-sm">Completed</span>
            </div>
            <span className="font-medium">{statusMap.completed || 0}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-400" />
              <span className="text-sm">Dropped</span>
            </div>
            <span className="font-medium">{statusMap.dropped || 0}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

async function TopLearners() {
  const topLearners = await getTopLearners(5);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Top Learners
        </CardTitle>
        <CardDescription>Most active in the last 30 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {topLearners.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No activity data yet
            </p>
          ) : (
            topLearners.map((learner, index) => (
              <div key={learner.userId} className="flex items-center gap-3">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {learner.userName || learner.userEmail}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {learner.totalMinutes} min · {learner.totalLessons} lessons · {learner.activeDays} days
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

async function UpcomingDueDates() {
  const upcomingDue = await getUpcomingDueDates(5);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Upcoming Due Dates
        </CardTitle>
        <CardDescription>Courses with approaching deadlines</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {upcomingDue.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No upcoming deadlines
            </p>
          ) : (
            upcomingDue.map((enrollment) => {
              const dueDate = enrollment.dueDate ? new Date(enrollment.dueDate) : null;
              const daysUntilDue = dueDate
                ? Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                : null;
              const isUrgent = daysUntilDue !== null && daysUntilDue <= 3;

              return (
                <div key={enrollment.id} className="flex items-center gap-3">
                  <Clock className={`h-4 w-4 ${isUrgent ? "text-red-500" : "text-muted-foreground"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {enrollment.userName || enrollment.userEmail}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {enrollment.courseTitle}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={isUrgent ? "destructive" : "secondary"} className="text-xs">
                      {daysUntilDue === 0 ? "Today" : daysUntilDue === 1 ? "Tomorrow" : `${daysUntilDue} days`}
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {enrollment.progress}% done
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}

async function ActivityChart() {
  const activity = await getRecentActivity(14);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Learning Activity (Last 14 Days)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No activity data in the selected period
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-end gap-1 h-32">
              {activity.map((day, i) => {
                const maxMinutes = Math.max(...activity.map(a => a.totalMinutes || 0), 1);
                const height = ((day.totalMinutes || 0) / maxMinutes) * 100;
                return (
                  <div
                    key={i}
                    className="flex-1 bg-primary/80 rounded-t hover:bg-primary transition-colors"
                    style={{ height: `${Math.max(height, 2)}%` }}
                    title={`${day.date}: ${day.totalMinutes} min, ${day.activeUsers} users`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{activity[0]?.date?.toLocaleDateString?.() || ""}</span>
              <span>{activity[activity.length - 1]?.date?.toLocaleDateString?.() || ""}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="h-5 w-32 bg-muted animate-pulse rounded" />
        <div className="h-4 w-48 bg-muted animate-pulse rounded" />
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-8 bg-muted animate-pulse rounded" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground mt-2">
          Track learning progress and engagement across your organization
        </p>
      </div>

      <Suspense fallback={<OverviewStatsSkeleton />}>
        <OverviewStats />
      </Suspense>

      <div className="grid gap-6 lg:grid-cols-2">
        <Suspense fallback={<CardSkeleton />}>
          <CoursePerformance />
        </Suspense>

        <Suspense fallback={<CardSkeleton />}>
          <EnrollmentStatus />
        </Suspense>

        <Suspense fallback={<CardSkeleton />}>
          <TopLearners />
        </Suspense>

        <Suspense fallback={<CardSkeleton />}>
          <UpcomingDueDates />
        </Suspense>
      </div>

      <Suspense fallback={<CardSkeleton />}>
        <ActivityChart />
      </Suspense>

      <div className="border-t pt-8">
        <h2 className="text-2xl font-bold tracking-tight mb-6">Detailed Reports</h2>
        <ReportExports />
      </div>
    </div>
  );
}
