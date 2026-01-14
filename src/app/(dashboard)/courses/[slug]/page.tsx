import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Clock, BookOpen, Award, Play, CheckCircle, FileText, HelpCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { formatDuration } from "@/lib/utils";
import { getCourseBySlug } from "@/app/actions/courses";
import { getEnrollmentBySlug } from "@/app/actions/enrollments";
import { getCompletedLessonIds } from "@/app/actions/progress";
import { EnrollButton } from "./enroll-button";

function getLessonIcon(type: string | null) {
  switch (type) {
    case "video":
      return <Play className="h-4 w-4" />;
    case "quiz":
      return <HelpCircle className="h-4 w-4" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);

  if (!course) {
    notFound();
  }

  const enrollment = await getEnrollmentBySlug(slug);
  const completedLessonIds = enrollment ? await getCompletedLessonIds(course.id) : [];

  const totalLessons = course.modules.reduce(
    (acc, m) => acc + m.lessons.length,
    0
  );
  const completedLessons = completedLessonIds.length;
  const progress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

  const firstLesson = course.modules[0]?.lessons[0];
  const nextLesson = course.modules
    .flatMap((m) => m.lessons)
    .find((l) => !completedLessonIds.includes(l.id)) || firstLesson;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Course Header */}
      <div className="space-y-6">
        {course.thumbnailUrl && (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
            <Image
              src={course.thumbnailUrl}
              alt={course.title}
              fill
              className="object-cover"
              priority
            />
          </div>
        )}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Badge variant="outline">{course.category}</Badge>
            <Badge
              variant={
                course.difficulty === "beginner"
                  ? "success"
                  : course.difficulty === "intermediate"
                  ? "warning"
                  : "destructive"
              }
            >
              {course.difficulty}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold mb-3">{course.title}</h1>
          <p className="text-muted-foreground text-lg">{course.description}</p>

          <div className="flex items-center gap-6 mt-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatDuration(course.durationMinutes || 0)}
            </span>
            <span className="flex items-center gap-1">
              <BookOpen className="h-4 w-4" />
              {totalLessons} lessons
            </span>
            <span className="flex items-center gap-1">
              <Award className="h-4 w-4" />
              Certificate included
            </span>
          </div>
        </div>
      </div>

      {/* Enrollment / Progress Card */}
      <Card>
        <CardContent className="p-6">
          {!enrollment ? (
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Ready to start learning?</h3>
                <p className="text-sm text-muted-foreground">
                  Enroll now and begin your training
                </p>
              </div>
              <EnrollButton courseId={course.id} />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Your Progress</span>
                <span className="text-sm text-muted-foreground">
                  {completedLessons}/{totalLessons} lessons
                </span>
              </div>
              <Progress value={progress} />
              {nextLesson ? (
                <Link
                  href={`/courses/${slug}/lessons/${nextLesson.id}`}
                  className={buttonVariants({ className: "w-full" })}
                >
                  {progress === 0 ? "Start Learning" : "Continue Learning"}
                </Link>
              ) : (
                <Button className="w-full" disabled>
                  Course Completed
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Course Content */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Course Content</h2>
        <p className="text-sm text-muted-foreground">
          {course.modules.length} modules &bull; {totalLessons} lessons &bull; {formatDuration(course.durationMinutes || 0)} total
        </p>
        {course.modules.map((module, index) => {
          const moduleCompletedCount = module.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
          const isModuleComplete = moduleCompletedCount === module.lessons.length && module.lessons.length > 0;
          return (
            <Card key={module.id}>
              <Collapsible defaultOpen={index === 0}>
                <CardHeader className="pb-3">
                  <CollapsibleTrigger className="text-left">
                    <div className="flex items-center gap-3">
                      {isModuleComplete && <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />}
                      <div className="flex-1">
                        <CardTitle className="text-base">
                          Module {index + 1}: {module.title}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          {moduleCompletedCount}/{module.lessons.length} lessons completed
                        </p>
                      </div>
                    </div>
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <ul className="space-y-1">
                      {module.lessons.map((lesson) => {
                        const isCompleted = completedLessonIds.includes(lesson.id);
                        const canAccess = !!enrollment;
                        return (
                          <li
                            key={lesson.id}
                            className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            {canAccess ? (
                              <Link
                                href={`/courses/${slug}/lessons/${lesson.id}`}
                                className="flex items-center gap-3 flex-1"
                              >
                                {isCompleted ? (
                                  <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                                ) : (
                                  <span className="text-muted-foreground shrink-0">
                                    {getLessonIcon(lesson.type)}
                                  </span>
                                )}
                                <span className={isCompleted ? "text-muted-foreground line-through" : ""}>
                                  {lesson.title}
                                </span>
                                <Badge variant="secondary" className="text-xs ml-auto shrink-0">
                                  {lesson.type}
                                </Badge>
                              </Link>
                            ) : (
                              <div className="flex items-center gap-3 flex-1 opacity-60">
                                <span className="text-muted-foreground shrink-0">
                                  {getLessonIcon(lesson.type)}
                                </span>
                                <span>{lesson.title}</span>
                                <Badge variant="secondary" className="text-xs ml-auto shrink-0">
                                  {lesson.type}
                                </Badge>
                              </div>
                            )}
                            <span className="text-sm text-muted-foreground ml-4 shrink-0">
                              {lesson.durationMinutes} min
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
