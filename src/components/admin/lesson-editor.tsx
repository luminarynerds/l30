"use client";

import { useState, useTransition, useEffect } from "react";
import {
  FileText,
  Video,
  Headphones,
  HelpCircle,
  GraduationCap,
  Gamepad2,
  ExternalLink,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetBody,
  SheetFooter,
} from "@/components/ui/sheet";
import { updateLesson, deleteLesson, type LessonType } from "@/app/actions/courses";

const lessonTypes: { value: LessonType; label: string; icon: React.ElementType; description: string }[] = [
  { value: "article", label: "Article", icon: FileText, description: "Text/markdown content" },
  { value: "video", label: "Video", icon: Video, description: "YouTube, Vimeo, etc." },
  { value: "audio", label: "Audio", icon: Headphones, description: "Podcast or narration" },
  { value: "quiz", label: "Quiz", icon: HelpCircle, description: "Knowledge check" },
  { value: "tutorial", label: "Tutorial", icon: GraduationCap, description: "Step-by-step guide" },
  { value: "interactive", label: "Interactive", icon: Gamepad2, description: "Hands-on exercise" },
  { value: "external", label: "External", icon: ExternalLink, description: "External link" },
];

interface Lesson {
  id: string;
  title: string;
  type: LessonType | null;
  content: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
  externalUrl: string | null;
  durationMinutes: number | null;
  estimatedReadTime: number | null;
  isFreePreview: boolean | null;
}

interface LessonEditorProps {
  lesson: Lesson | null;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function LessonEditor({ lesson, open, onClose, onSaved }: LessonEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);
  const [formData, setFormData] = useState<{
    title: string;
    type: LessonType;
    content: string;
    videoUrl: string;
    audioUrl: string;
    externalUrl: string;
    durationMinutes: number;
    estimatedReadTime: number;
    isFreePreview: boolean;
  }>({
    title: "",
    type: "article",
    content: "",
    videoUrl: "",
    audioUrl: "",
    externalUrl: "",
    durationMinutes: 0,
    estimatedReadTime: 0,
    isFreePreview: false,
  });

  // Update form when lesson changes
  useEffect(() => {
    if (lesson) {
      setFormData({
        title: lesson.title || "",
        type: lesson.type || "article",
        content: lesson.content || "",
        videoUrl: lesson.videoUrl || "",
        audioUrl: lesson.audioUrl || "",
        externalUrl: lesson.externalUrl || "",
        durationMinutes: lesson.durationMinutes || 0,
        estimatedReadTime: lesson.estimatedReadTime || 0,
        isFreePreview: lesson.isFreePreview || false,
      });
    }
  }, [lesson]);

  const handleSave = () => {
    if (!lesson) return;

    startTransition(async () => {
      await updateLesson(lesson.id, {
        title: formData.title,
        type: formData.type,
        content: formData.content || null,
        videoUrl: formData.videoUrl || null,
        audioUrl: formData.audioUrl || null,
        externalUrl: formData.externalUrl || null,
        durationMinutes: formData.durationMinutes,
        estimatedReadTime: formData.estimatedReadTime || null,
        isFreePreview: formData.isFreePreview,
      });
      onSaved?.();
      onClose();
    });
  };

  const handleDelete = async () => {
    if (!lesson) return;
    if (!confirm("Delete this lesson? This cannot be undone.")) return;

    setIsDeleting(true);
    await deleteLesson(lesson.id);
    onSaved?.();
    onClose();
  };

  const currentType = lessonTypes.find((t) => t.value === formData.type);
  const TypeIcon = currentType?.icon || FileText;

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="w-full max-w-xl">
        <SheetHeader>
          <div className="flex items-center gap-2">
            <TypeIcon className="h-5 w-5 text-primary" />
            <SheetTitle>Edit Lesson</SheetTitle>
          </div>
          <SheetDescription>
            Make changes to the lesson content and settings
          </SheetDescription>
        </SheetHeader>

        <SheetBody>
          <div className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Lesson title"
              />
            </div>

            {/* Type Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Lesson Type</label>
              <div className="grid grid-cols-2 gap-2">
                {lessonTypes.map((type) => {
                  const Icon = type.icon;
                  const isSelected = formData.type === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: type.value })}
                      className={`flex items-center gap-2 p-3 rounded-lg border text-left transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border hover:border-muted-foreground/50 hover:bg-muted/50"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <div>
                        <div className="text-sm font-medium">{type.label}</div>
                        <div className="text-xs text-muted-foreground">{type.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Type-specific fields */}
            {formData.type === "article" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Content (Markdown)</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write your lesson content in markdown..."
                  rows={12}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Supports markdown formatting including headers, lists, code blocks, and links
                </p>
              </div>
            )}

            {formData.type === "video" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Video URL</label>
                <Input
                  value={formData.videoUrl}
                  onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                  placeholder="https://youtube.com/watch?v=..."
                />
                <p className="text-xs text-muted-foreground">
                  YouTube, Vimeo, or Cloudflare Stream URL
                </p>
              </div>
            )}

            {formData.type === "audio" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Audio URL</label>
                <Input
                  value={formData.audioUrl}
                  onChange={(e) => setFormData({ ...formData, audioUrl: e.target.value })}
                  placeholder="https://example.com/audio.mp3"
                />
              </div>
            )}

            {formData.type === "external" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">External URL</label>
                <Input
                  value={formData.externalUrl}
                  onChange={(e) => setFormData({ ...formData, externalUrl: e.target.value })}
                  placeholder="https://example.com/resource"
                />
              </div>
            )}

            {formData.type === "quiz" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm text-amber-800">
                  Quiz configuration is managed in the full lesson editor.
                  <br />
                  <span className="text-xs text-amber-600">
                    Use the &quot;Edit Details&quot; option from the menu to configure quiz questions.
                  </span>
                </p>
              </div>
            )}

            {(formData.type === "tutorial" || formData.type === "interactive") && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                <p className="text-sm text-blue-800">
                  {formData.type === "tutorial" ? "Tutorial steps" : "Interactive configuration"} is managed in the full lesson editor.
                  <br />
                  <span className="text-xs text-blue-600">
                    Use the &quot;Edit Details&quot; option from the menu for advanced configuration.
                  </span>
                </p>
              </div>
            )}

            {/* Duration */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Duration (minutes)</label>
                <Input
                  type="number"
                  min={0}
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) || 0 })}
                />
              </div>
              {formData.type === "article" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Read Time (minutes)</label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.estimatedReadTime}
                    onChange={(e) => setFormData({ ...formData, estimatedReadTime: parseInt(e.target.value) || 0 })}
                  />
                </div>
              )}
            </div>

            {/* Free Preview Toggle */}
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <div className="font-medium text-sm">Free Preview</div>
                <div className="text-xs text-muted-foreground">
                  Allow non-enrolled users to view this lesson
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, isFreePreview: !formData.isFreePreview })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  formData.isFreePreview ? "bg-primary" : "bg-muted"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    formData.isFreePreview ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </SheetBody>

        <SheetFooter>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting || isPending}
            className="mr-auto"
          >
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </Button>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isPending || !formData.title.trim()} className="gap-2">
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
