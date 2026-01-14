import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FileText,
  Play,
  HelpCircle,
  Headphones,
  PlayCircle,
  Puzzle,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { courses, modules, lessons } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getEnrollmentBySlug } from "@/app/actions/enrollments";
import { getCompletedLessonIds } from "@/app/actions/progress";
import { getOptionalUser } from "@/lib/auth";
import { getResourcesForLesson } from "@/app/actions/lesson-resources";
import { getLessonVariants } from "@/app/actions/lesson-variants";
import { getUserPreferences } from "@/app/actions/preferences";
import { MarkCompleteButton } from "./mark-complete-button";
import { ArticleContent } from "./article-content";
import { VideoPlayer } from "./video-player";
import { QuizContent } from "./quiz-content";
import { AudioPlayer } from "./audio-player";
import { TutorialContent } from "./tutorial-content";
import { InteractiveContent } from "./interactive-content";
import { ExternalContent } from "./external-content";
import { LessonResourcesList } from "@/components/admin/lesson-resources-manager";
import { LessonExperience } from "./lesson-experience";
import { LessonCoach } from "./lesson-coach";
import { getAllProjects } from "@/lib/projects";

function getLessonIcon(type: string | null) {
  switch (type) {
    case "video":
      return <Play className="h-5 w-5" />;
    case "audio":
      return <Headphones className="h-5 w-5" />;
    case "tutorial":
      return <PlayCircle className="h-5 w-5" />;
    case "interactive":
      return <Puzzle className="h-5 w-5" />;
    case "external":
      return <ExternalLink className="h-5 w-5" />;
    case "quiz":
      return <HelpCircle className="h-5 w-5" />;
    case "article":
    default:
      return <FileText className="h-5 w-5" />;
  }
}

function getLessonTypeLabel(type: string | null) {
  switch (type) {
    case "video":
      return "Watch";
    case "audio":
      return "Listen";
    case "tutorial":
      return "Tutorial";
    case "interactive":
      return "Practice";
    case "external":
      return "External";
    case "quiz":
      return "Quiz";
    case "article":
    default:
      return "Read";
  }
}

async function getCourseAndLesson(slug: string, lessonId: string) {
  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.slug, slug))
    .limit(1);

  if (!course) return null;

  const courseModules = await db
    .select()
    .from(modules)
    .where(eq(modules.courseId, course.id))
    .orderBy(asc(modules.order));

  const allLessons: Array<{
    lesson: typeof lessons.$inferSelect;
    module: typeof modules.$inferSelect;
  }> = [];

  for (const mod of courseModules) {
    const moduleLessons = await db
      .select()
      .from(lessons)
      .where(eq(lessons.moduleId, mod.id))
      .orderBy(asc(lessons.order));
    moduleLessons.forEach((lesson) => allLessons.push({ lesson, module: mod }));
  }

  const currentIndex = allLessons.findIndex((l) => l.lesson.id === lessonId);
  if (currentIndex === -1) return null;

  const current = allLessons[currentIndex];
  const prev = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const next = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  return {
    course,
    lesson: current.lesson,
    module: current.module,
    prevLesson: prev?.lesson || null,
    nextLesson: next?.lesson || null,
    totalLessons: allLessons.length,
    currentIndex: currentIndex + 1,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;

  const user = await getOptionalUser();
  if (!user) {
    redirect(`/courses/${slug}`);
  }

  const enrollment = await getEnrollmentBySlug(slug);
  if (!enrollment || enrollment.userId !== user.id) {
    redirect(`/courses/${slug}`);
  }

  const data = await getCourseAndLesson(slug, lessonId);
  if (!data) {
    notFound();
  }

  const { course, lesson, module: lessonModule, prevLesson, nextLesson, totalLessons, currentIndex } = data;
  const completedLessonIds = await getCompletedLessonIds(course.id);
  const isCompleted = completedLessonIds.includes(lesson.id);
  const resources = await getResourcesForLesson(lesson.id);
  const variants = await getLessonVariants(lesson.id);
  const userPreferences = await getUserPreferences();
  const summaryVariant = variants.find((variant) => variant.type === "summary");
  const summaryContent = lesson.summary || summaryVariant?.content || undefined;
  const focusPreferences = {
    focusMode: userPreferences?.focusMode ?? "default",
    dyslexiaFont: userPreferences?.dyslexiaFont ?? false,
    backgroundSound: userPreferences?.backgroundSound ?? "off",
    sessionTimerMinutes: userPreferences?.sessionTimerMinutes ?? 25,
  };
  const lessonViewData = {
    id: lesson.id,
    title: lesson.title,
    type: lesson.type,
    summary: lesson.summary,
    visualAidUrl: lesson.visualAidUrl,
    sensoryNotes: lesson.sensoryNotes,
    preferredBreakInterval: lesson.preferredBreakInterval,
    transcript: lesson.transcript,
  };

let deepContent: ReactNode | null = null;
let listenContent: ReactNode | undefined;

  switch (lesson.type) {
    case "video":
      deepContent = (
        <VideoPlayer
          videoUrl={lesson.videoUrl}
          title={lesson.title}
          lessonId={lesson.id}
        />
      );
      break;
    case "audio":
      deepContent = (
        <AudioPlayer
          audioUrl={lesson.audioUrl}
          title={lesson.title}
          lessonId={lesson.id}
          transcript={lesson.transcript}
          thumbnailUrl={lesson.thumbnailUrl}
        />
      );
      break;
    case "tutorial":
      deepContent = <TutorialContent tutorialSteps={lesson.tutorialSteps} lessonId={lesson.id} />;
      break;
    case "interactive":
      deepContent = (
        <InteractiveContent
          interactiveConfig={lesson.interactiveConfig}
          content={lesson.content}
          lessonId={lesson.id}
        />
      );
      break;
    case "external":
      deepContent = (
        <ExternalContent
          externalUrl={lesson.externalUrl}
          content={lesson.content}
          title={lesson.title}
          lessonId={lesson.id}
        />
      );
      break;
    case "quiz":
      deepContent = <QuizContent content={lesson.content} lessonId={lesson.id} />;
      break;
    case "article":
    default:
      deepContent = <ArticleContent content={lesson.content || ""} />;
      if (lesson.audioNarrationUrl) {
        listenContent = (
          <AudioPlayer
            audioUrl={lesson.audioNarrationUrl}
            title={lesson.title}
            lessonId={lesson.id}
            transcript={lesson.transcript}
            thumbnailUrl={lesson.thumbnailUrl}
          />
        );
      }
      break;
  }

  if (!deepContent) {
    deepContent = (
      <div className="text-center py-12 text-muted-foreground">
        <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No content available for this lesson.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href={`/courses/${slug}`} className="hover:text-foreground">
          {course.title}
        </Link>
        <span>/</span>
        <span>{lessonModule.title}</span>
        <span>/</span>
        <span className="text-foreground">{lesson.title}</span>
      </div>

      {/* Lesson Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            {getLessonIcon(lesson.type)}
            <h1 className="text-2xl font-bold">{lesson.title}</h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Badge variant="secondary">{getLessonTypeLabel(lesson.type)}</Badge>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {lesson.type === "article" && lesson.estimatedReadTime
                ? `${lesson.estimatedReadTime} min read`
                : `${lesson.durationMinutes} min`}
            </span>
            <span>
              Lesson {currentIndex} of {totalLessons}
            </span>
          </div>
        </div>
        <MarkCompleteButton lessonId={lesson.id} isCompleted={isCompleted} />
      </div>

      {/* Lesson Content */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <LessonExperience
            lesson={lessonViewData}
            variants={variants}
            preferences={focusPreferences}
            summaryContent={summaryContent}
            deepContent={deepContent}
            listenContent={listenContent}
          />
        </CardContent>
      </Card>

      {/* Resources */}
      {resources.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <LessonResourcesList resources={resources} />
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4">
        {prevLesson ? (
          <Link
            href={`/courses/${slug}/lessons/${prevLesson.id}`}
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous Lesson
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          <Link
            href={`/courses/${slug}/lessons/${nextLesson.id}`}
            className={buttonVariants()}
          >
            Next Lesson
            <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        ) : (
          <Link
            href={`/courses/${slug}`}
            className={buttonVariants()}
          >
            Back to Course
            <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        )}
      </div>

      {/* Reflection coach */}
      <LessonCoach lessonTitle={lesson.title} lessonSummary={summaryContent} />

      {/* Hands-on projects for this module */}
      {course.slug === "ai-literacy-libraries" &&
        lessonModule.title === "Demo Lab: Sensory Support" && (() => {
          const projects = getAllProjects();
          const ids = new Set([
            "video-to-learning-app",
            "custom-trading-card-creator",
            "gemini-95",
          ]);
          const related = projects.filter((project) => ids.has(project.id));
          if (related.length === 0) {
            return null;
          }
          return (
            <div className="mt-4 space-y-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Puzzle className="h-4 w-4" />
                Hands-on projects to try
              </h2>
              <p className="text-xs text-muted-foreground">
                Use these LibLearn projects as live demos or breakout activities
                after this lesson. Each one opens as its own app with a
                ready-made session plan.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {related.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="rounded-lg border bg-card/70 p-3 text-xs hover:bg-muted/40 transition-colors"
                  >
                    <p className="font-semibold line-clamp-2">
                      {project.metadata.name}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground line-clamp-3">
                      {project.metadata.description}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          );
        })()}
    </div>
  );
}
