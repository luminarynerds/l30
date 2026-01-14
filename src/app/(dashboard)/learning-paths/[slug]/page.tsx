import { getLearningPath, getLearningPathProgress } from "@/app/actions/learning-paths";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EnrollButton } from "./enroll-button";
import { Clock, BookOpen, CheckCircle2, Circle, Lock } from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function LearningPathPage({ params }: Props) {
  const { slug } = await params;
  const [path, enrollment] = await Promise.all([
    getLearningPath(slug),
    getLearningPath(slug).then(p => p ? getLearningPathProgress(p.id) : null),
  ]);

  if (!path) {
    notFound();
  }

  const totalCourses = path.courses.length;
  const totalLessons = path.courses.reduce((acc, pc) => {
    return acc + pc.course.modules.reduce((mAcc, m) => mAcc + m.lessons.length, 0);
  }, 0);

  const difficultyColors = {
    beginner: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    intermediate: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    advanced: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">{path.title}</h1>
            <p className="text-muted-foreground text-lg">{path.description}</p>
          </div>
          <EnrollButton pathId={path.id} enrolled={!!enrollment} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {path.difficulty && (
            <Badge className={difficultyColors[path.difficulty]}>
              {path.difficulty}
            </Badge>
          )}
          {path.category && (
            <Badge variant="outline">{path.category}</Badge>
          )}
          <span className="text-sm text-muted-foreground flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {path.estimatedHours || 0} hours
          </span>
          <span className="text-sm text-muted-foreground flex items-center gap-1">
            <BookOpen className="h-4 w-4" />
            {totalCourses} courses, {totalLessons} lessons
          </span>
        </div>

        {enrollment && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Your progress</span>
              <span className="font-medium">{enrollment.progress ?? 0}%</span>
            </div>
            <Progress value={enrollment.progress ?? 0} className="h-2" />
          </div>
        )}
      </div>

      {/* Course List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Courses in this path</h2>
        <div className="space-y-3">
          {path.courses.map((pc, index) => {
            const course = pc.course;
            const lessonCount = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
            const isLocked = !enrollment && index > 0;

            return (
              <Card key={pc.id} className={isLocked ? "opacity-60" : ""}>
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">
                          {enrollment ? (
                            <Link href={`/courses/${course.slug}`} className="hover:underline">
                              {course.title}
                            </Link>
                          ) : (
                            course.title
                          )}
                        </CardTitle>
                        {isLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
                        {!pc.isRequired && (
                          <Badge variant="outline" className="text-xs">Optional</Badge>
                        )}
                      </div>
                      <CardDescription>{course.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 pl-16">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{lessonCount} lessons</span>
                    <span>{course.durationMinutes || 0} min</span>
                    {course.difficulty && (
                      <Badge variant="secondary" className="text-xs">
                        {course.difficulty}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Empty state */}
      {path.courses.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No courses have been added to this learning path yet.</p>
        </div>
      )}
    </div>
  );
}
