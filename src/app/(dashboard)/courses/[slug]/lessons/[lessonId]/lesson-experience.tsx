"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Sparkles,
  BookOpen,
  Headphones,
  Image as ImageIcon,
  Pause,
  Play,
  Timer,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ArticleContent } from "./article-content";
import type { LessonVariant } from "@/app/actions/lesson-variants";
import { updateAccessibilitySettings } from "@/app/actions/preferences";
import type { FocusMode, BackgroundSound } from "@/app/actions/preferences";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

type LessonViewData = {
  id: string;
  title: string;
  type: string | null;
  summary: string | null;
  visualAidUrl: string | null;
  sensoryNotes: string | null;
  preferredBreakInterval: number | null;
  transcript: string | null;
};

type LessonExperienceProps = {
  lesson: LessonViewData;
  variants: LessonVariant[];
  preferences: {
    focusMode: FocusMode;
    dyslexiaFont: boolean;
    backgroundSound: BackgroundSound;
    sessionTimerMinutes: number;
  };
  summaryContent?: string;
  deepContent: React.ReactNode;
  listenContent?: React.ReactNode;
  visualContent?: React.ReactNode;
};

const BACKGROUND_SOUND_MAP: Record<BackgroundSound, string> = {
  off: "",
  brown_noise: "https://cdn.liblearn.com/audio/brown-noise.mp3",
  library: "https://cdn.liblearn.com/audio/library-ambience.mp3",
  rain: "https://cdn.liblearn.com/audio/rain-soft.mp3",
};

export function LessonExperience({
  lesson,
  variants,
  preferences,
  summaryContent,
  deepContent,
  listenContent,
  visualContent,
}: LessonExperienceProps) {
  const initialTab =
    preferences.focusMode === "quick_scan" &&
    (summaryContent || lesson.summary || variants.some((v) => v.type === "summary"))
      ? "summary"
      : "content";

  const [activeTab, setActiveTab] = useState(initialTab);
  const [localFocusMode, setLocalFocusMode] = useState<FocusMode>(preferences.focusMode);
  const [dyslexiaEnabled, setDyslexiaEnabled] = useState(preferences.dyslexiaFont);
  const [backgroundSound, setBackgroundSound] = useState<BackgroundSound>(preferences.backgroundSound);
  const [timerSeconds, setTimerSeconds] = useState(preferences.sessionTimerMinutes * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const summaryVariant = useMemo(
    () => variants.find((variant) => variant.type === "summary"),
    [variants]
  );
  const visualVariant = useMemo(
    () => variants.find((variant) => variant.type === "visual"),
    [variants]
  );

  const computedSummary =
    summaryContent || lesson.summary || summaryVariant?.content || "No summary available yet.";
  const hasSummary = Boolean(computedSummary);
  const hasAudioTab = Boolean(listenContent);
  const fallbackVisual =
    visualContent ||
    (lesson.visualAidUrl ? (
      <div className="rounded-lg border bg-muted/30 p-4">
        <Image
          src={lesson.visualAidUrl}
          alt={`${lesson.title} visual aid`}
          width={1024}
          height={768}
          className="w-full rounded-md object-contain"
        />
      </div>
    ) : null);

  const hasVisualTab = Boolean(fallbackVisual || visualVariant?.content);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSeconds <= 0) {
      setTimerRunning(false);
      return;
    }
    const interval = setInterval(() => {
      setTimerSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  useEffect(() => {
    if (!timerRunning && timerSeconds === 0) {
      const timeout = setTimeout(() => {
        setTimerSeconds(preferences.sessionTimerMinutes * 60);
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [timerRunning, timerSeconds, preferences.sessionTimerMinutes]);

  const timerMinutes = Math.floor(timerSeconds / 60)
    .toString()
    .padStart(2, "0");
  const timerRemainSeconds = (timerSeconds % 60).toString().padStart(2, "0");

  const tabs = [
    hasSummary && { id: "summary", label: "Quick Scan", icon: Sparkles },
    { id: "content", label: "Deep Dive", icon: BookOpen },
    hasAudioTab && { id: "audio", label: "Listen", icon: Headphones },
    hasVisualTab && { id: "visual", label: "Visual", icon: ImageIcon },
  ].filter(Boolean) as Array<{ id: string; label: string; icon: typeof Sparkles }>;

  const handleSavePreferences = () => {
    startSaving(async () => {
      try {
        await updateAccessibilitySettings({
          focusMode: localFocusMode,
          dyslexiaFont: dyslexiaEnabled,
          backgroundSound,
          sessionTimerMinutes: preferences.sessionTimerMinutes,
        });
        setSaveMessage("Saved!");
        setTimeout(() => setSaveMessage(null), 2000);
      } catch {
        setSaveMessage("Save failed");
        setTimeout(() => setSaveMessage(null), 3000);
      }
    });
  };

  return (
    <div className="space-y-4">
      {lesson.sensoryNotes && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
          {lesson.sensoryNotes}
        </div>
      )}

      <div className="flex flex-wrap gap-3 items-center justify-between rounded-md border px-4 py-3 bg-muted/40">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors",
                  activeTab === tab.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "summary") {
                    setLocalFocusMode("quick_scan");
                  } else if (tab.id === "content") {
                    setLocalFocusMode("deep_dive");
                  }
                }}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 text-sm items-center">
          <div className="flex items-center gap-2">
            <span>Dyslexia-friendly text</span>
            <Switch checked={dyslexiaEnabled} onCheckedChange={setDyslexiaEnabled} />
          </div>
          <div className="flex items-center gap-2">
            <span>Background sound</span>
            <Select value={backgroundSound} onValueChange={(value) => setBackgroundSound(value as BackgroundSound)}>
              <SelectTrigger className="h-8 w-32 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="off">Off</SelectItem>
                <SelectItem value="brown_noise">Brown noise</SelectItem>
                <SelectItem value="library">Library</SelectItem>
                <SelectItem value="rain">Rain</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4" />
            <span className="font-mono text-sm">
              {timerMinutes}:{timerRemainSeconds}
            </span>
            <button
              className="text-primary text-sm font-medium flex items-center gap-1"
              onClick={() => setTimerRunning((prev) => !prev)}
            >
              {timerRunning ? (
                <>
                  <Pause className="h-3 w-3" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" /> Start
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        {lesson.preferredBreakInterval ? (
          <span>
            Recommended break every {lesson.preferredBreakInterval} minutes. Use the timer to stay paced.
          </span>
        ) : (
          <span>Adjust the view and pacing however you need—this is your space.</span>
        )}
        <div className="flex items-center gap-2">
          {saveMessage && (
            <span className="flex items-center gap-1 text-primary">
              <Check className="h-3 w-3" />
              {saveMessage}
            </span>
          )}
          <button
            onClick={handleSavePreferences}
            className={cn(
              "text-primary font-medium hover:underline",
              isSaving && "opacity-60 pointer-events-none"
            )}
          >
            {isSaving ? "Saving..." : "Save as default"}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "rounded-lg border bg-card px-4 py-4",
          dyslexiaEnabled && "tracking-wide leading-relaxed text-lg"
        )}
      >
        {activeTab === "summary" && hasSummary && <ArticleContent content={computedSummary} />}

        {activeTab === "content" && <div className="space-y-4">{deepContent}</div>}

        {activeTab === "audio" && hasAudioTab && <div className="space-y-4">{listenContent}</div>}

        {activeTab === "visual" && hasVisualTab && (
          <div className="space-y-4">
            {fallbackVisual}
            {!fallbackVisual && visualVariant?.content && <ArticleContent content={visualVariant.content} />}
            {fallbackVisual && visualVariant?.content && <ArticleContent content={visualVariant.content} />}
          </div>
        )}
      </div>

      {BACKGROUND_SOUND_MAP[backgroundSound] && (
        <audio src={BACKGROUND_SOUND_MAP[backgroundSound]} autoPlay loop className="hidden" />
      )}
    </div>
  );
}
