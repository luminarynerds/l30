"use client";

import { useCallback, useEffect, useState, useTransition, lazy, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  Save,
  X,
  Video,
  FileText,
  HelpCircle,
  BookOpen,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getLessonById, updateLesson } from "@/app/actions/courses";
import { LessonResourcesManager } from "@/components/admin/lesson-resources-manager";
import { LessonVariantsManager } from "@/components/admin/lesson-variants-manager";
import { Textarea } from "@/components/ui/textarea";
import type { QuizData } from "@/components/admin/quiz-builder";

const MarkdownEditor = lazy(() => import("@/components/admin/markdown-editor").then(m => ({ default: m.MarkdownEditor })));
const QuizBuilder = lazy(() => import("@/components/admin/quiz-builder").then(m => ({ default: m.QuizBuilder })));

function EditorSkeleton() {
  return (
    <div className="border rounded-md p-4 min-h-[400px] animate-pulse bg-muted/30">
      <div className="flex items-center gap-2 mb-4">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Loading editor...</span>
      </div>
    </div>
  );
}

type LessonType = "video" | "article" | "quiz";

interface Lesson {
  id: string;
  title: string;
  type: LessonType | null;
  content: string | null;
  videoUrl: string | null;
  summary: string | null;
  sensoryNotes: string | null;
  audioNarrationUrl: string | null;
  visualAidUrl: string | null;
  preferredBreakInterval: number | null;
  estimatedReadTime: number | null;
  durationMinutes: number | null;
  moduleId: string;
  module: {
    id: string;
    title: string;
    courseId: string;
    course: { id: string; title: string };
  };
}

const lessonTypeConfig: Record<LessonType, { icon: typeof Video; label: string }> = {
  video: { icon: Video, label: "Video" },
  article: { icon: FileText, label: "Article" },
  quiz: { icon: HelpCircle, label: "Quiz" },
};

export default function AdminLessonEditorPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;
  const moduleId = params.moduleId as string;
  const lessonId = params.lessonId as string;

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [hasChanges, setHasChanges] = useState(false);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<LessonType>("article");
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [estimatedReadTime, setEstimatedReadTime] = useState<number | null>(null);
  const [summary, setSummary] = useState("");
  const [sensoryNotes, setSensoryNotes] = useState("");
  const [audioNarrationUrl, setAudioNarrationUrl] = useState("");
  const [visualAidUrl, setVisualAidUrl] = useState("");
  const [preferredBreakInterval, setPreferredBreakInterval] = useState<number | null>(null);
  const [content, setContent] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [quizData, setQuizData] = useState<QuizData>({ questions: [], passingScore: 70 });

  const loadLesson = useCallback(async () => {
    setLoading(true);
    const data = await getLessonById(lessonId);
    if (data) {
      setLesson(data as Lesson);
      setTitle(data.title);
      setType((data.type as LessonType) || "article");
      setDurationMinutes(data.durationMinutes || 0);
      setEstimatedReadTime(data.estimatedReadTime ?? null);
      setSummary(data.summary || "");
      setSensoryNotes(data.sensoryNotes || "");
      setAudioNarrationUrl(data.audioNarrationUrl || "");
      setVisualAidUrl(data.visualAidUrl || "");
      setPreferredBreakInterval(
        typeof data.preferredBreakInterval === "number" ? data.preferredBreakInterval : null
      );
      setContent(data.content || "");
      setVideoUrl(data.videoUrl || "");
      // Parse quiz data from JSON content
      if (data.type === "quiz" && data.content) {
        try {
          setQuizData(JSON.parse(data.content));
        } catch {
          setQuizData({ questions: [], passingScore: 70 });
        }
      }
    }
    setLoading(false);
  }, [lessonId]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  function handleFieldChange<T>(setter: (val: T) => void, value: T) {
    setter(value);
    setHasChanges(true);
  }

  async function handleSave() {
    startTransition(async () => {
      // Serialize quiz data to JSON for storage
      const contentToSave = type === "article"
        ? content
        : type === "quiz"
          ? JSON.stringify(quizData)
          : null;

      await updateLesson(lessonId, {
        title,
        type,
        durationMinutes,
        estimatedReadTime: estimatedReadTime,
        summary: summary || null,
        sensoryNotes: sensoryNotes || null,
        audioNarrationUrl: audioNarrationUrl || null,
        visualAidUrl: visualAidUrl || null,
        preferredBreakInterval: preferredBreakInterval ?? null,
        content: contentToSave,
        videoUrl: type === "video" ? videoUrl : null,
      });
      setHasChanges(false);
      router.push(`/admin/courses/${courseId}/modules/${moduleId}/lessons`);
    });
  }

  function handleCancel() {
    router.push(`/admin/courses/${courseId}/modules/${moduleId}/lessons`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Lesson not found</p>
        <Link href={`/admin/courses/${courseId}/modules/${moduleId}/lessons`}>
          <Button variant="link">Back to Lessons</Button>
        </Link>
      </div>
    );
  }

  const TypeIcon = lessonTypeConfig[type].icon;

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground flex-wrap">
        <Link href="/admin/courses" className="hover:text-foreground">Admin</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/admin/courses" className="hover:text-foreground">Courses</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/admin/courses/${courseId}/modules`} className="hover:text-foreground">
          {lesson.module.course.title}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/admin/courses/${courseId}/modules`} className="hover:text-foreground">
          Modules
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/admin/courses/${courseId}/modules/${moduleId}/lessons`} className="hover:text-foreground">
          {lesson.module.title}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href={`/admin/courses/${courseId}/modules/${moduleId}/lessons`} className="hover:text-foreground">
          Lessons
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Edit Lesson</span>
      </nav>

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Edit Lesson</h1>
            <p className="text-muted-foreground">{lesson.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleCancel} disabled={isPending}>
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isPending || !hasChanges}>
            {isPending ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-1" />
            )}
            Save
          </Button>
        </div>
      </div>

      <div className="grid gap-6 max-w-3xl">
        <div className="space-y-4 border rounded-lg p-6">
          <h2 className="font-semibold text-lg">Basic Information</h2>

          <div>
            <label className="text-sm font-medium mb-1 block">Title</label>
            <Input
              value={title}
              onChange={(e) => handleFieldChange(setTitle, e.target.value)}
              placeholder="Lesson title"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Type</label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={type}
                onChange={(e) => handleFieldChange(setType, e.target.value as LessonType)}
              >
                <option value="article">Article</option>
                <option value="video">Video</option>
                <option value="quiz">Quiz</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Duration (minutes)</label>
              <Input
                type="number"
                min={0}
                value={durationMinutes}
                onChange={(e) => handleFieldChange(setDurationMinutes, parseInt(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Badge variant="secondary">
              <TypeIcon className="h-3 w-3 mr-1" />
              {lessonTypeConfig[type].label}
            </Badge>
          </div>
        </div>

        <div className="space-y-4 border rounded-lg p-6">
          <h2 className="font-semibold text-lg">Content</h2>

          {type === "video" && (
            <div>
              <label className="text-sm font-medium mb-1 block">Video URL</label>
              <Input
                value={videoUrl}
                onChange={(e) => handleFieldChange(setVideoUrl, e.target.value)}
                placeholder="https://stream.cloudflare.com/..."
              />
              <p className="text-xs text-muted-foreground mt-1">
                Enter the Cloudflare Stream URL or other video hosting URL
              </p>
            </div>
          )}

          {type === "article" && (
            <div>
              <label className="text-sm font-medium mb-2 block">Content (Markdown)</label>
              <Suspense fallback={<EditorSkeleton />}>
                <MarkdownEditor
                  value={content}
                  onChange={(value) => handleFieldChange(setContent, value)}
                  placeholder="Write your article content in Markdown..."
                />
              </Suspense>
            </div>
          )}

          {type === "quiz" && (
            <div>
              <label className="text-sm font-medium mb-2 block">Quiz Questions</label>
              <Suspense fallback={<EditorSkeleton />}>
                <QuizBuilder
                  value={quizData}
                  onChange={(value) => handleFieldChange(setQuizData, value)}
                />
              </Suspense>
            </div>
          )}
        </div>

        <div className="space-y-4 border rounded-lg p-6">
          <h2 className="font-semibold text-lg">Focus & Accessibility</h2>
          <p className="text-sm text-muted-foreground">
            These fields feed the learner focus modes, summaries, and break recommendations.
          </p>

          <div className="grid gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Quick Scan Summary</label>
              <Textarea
                value={summary}
                onChange={(e) => handleFieldChange(setSummary, e.target.value)}
                placeholder="Write a 2-3 sentence actionable summary."
                rows={3}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Sensory Notes</label>
              <Textarea
                value={sensoryNotes}
                onChange={(e) => handleFieldChange(setSensoryNotes, e.target.value)}
                placeholder="Mention when to pause, sensory considerations, or accessibility cues."
                rows={2}
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Estimated Read Time (min)</label>
                <Input
                  type="number"
                  min={0}
                  value={estimatedReadTime ?? ""}
                  onChange={(e) =>
                    handleFieldChange(
                      setEstimatedReadTime,
                      e.target.value === "" ? null : parseInt(e.target.value) || 0
                    )
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Break Interval (min)</label>
                <Input
                  type="number"
                  min={0}
                  value={preferredBreakInterval ?? ""}
                  onChange={(e) =>
                    handleFieldChange(
                      setPreferredBreakInterval,
                      e.target.value === "" ? null : parseInt(e.target.value) || 0
                    )
                  }
                  placeholder="e.g. 7"
                />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Audio Narration URL</label>
                <Input
                  value={audioNarrationUrl}
                  onChange={(e) => handleFieldChange(setAudioNarrationUrl, e.target.value)}
                  placeholder="Optional narration audio file"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Visual Aid URL</label>
                <Input
                  value={visualAidUrl}
                  onChange={(e) => handleFieldChange(setVisualAidUrl, e.target.value)}
                  placeholder="Optional image or diagram URL"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 border rounded-lg p-6">
          <h2 className="font-semibold text-lg">Supplementary Resources</h2>
          <p className="text-sm text-muted-foreground">
            Add downloadable files, links, and other resources for this lesson.
          </p>
          <LessonResourcesManager lessonId={lessonId} />
        </div>

        <div className="space-y-4 border rounded-lg p-6">
          <LessonVariantsManager lessonId={lessonId} />
        </div>
      </div>
    </div>
  );
}
