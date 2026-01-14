"use client";

import Link from "next/link";
import {
  ChevronRight,
  Moon,
  Sun,
  Monitor,
  Type,
  Eye,
  Zap,
  Flame,
  Sparkles,
  BookOpen,
  Headphones,
  Timer,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useTheme } from "@/components/providers/theme-provider";

export default function AppearancePage() {
  const {
    theme,
    setTheme,
    fontSize,
    setFontSize,
    reducedMotion,
    setReducedMotion,
    highContrast,
    setHighContrast,
    hideStreak,
    setHideStreak,
    focusMode,
    setFocusMode,
    dyslexiaFont,
    setDyslexiaFont,
    backgroundSound,
    setBackgroundSound,
    sessionTimerMinutes,
    setSessionTimerMinutes,
  } = useTheme();

  const themes = [
    { value: "light" as const, label: "Light", icon: Sun, description: "Light background with dark text" },
    { value: "dark" as const, label: "Dark", icon: Moon, description: "Dark background with light text" },
    { value: "system" as const, label: "System", icon: Monitor, description: "Follow your device settings" },
  ];

  const fontSizes = [
    { value: "small" as const, label: "Small", size: "14px" },
    { value: "medium" as const, label: "Medium", size: "16px" },
    { value: "large" as const, label: "Large", size: "18px" },
  ];

  const focusModes = [
    { value: "default" as const, label: "Balanced", description: "Standard pacing and content view", icon: Sparkles },
    { value: "quick_scan" as const, label: "Quick Scan", description: "Summaries and highlights first", icon: BookOpen },
    { value: "deep_dive" as const, label: "Deep Dive", description: "Full content with fewer interruptions", icon: Headphones },
  ];

  const soundOptions = [
    { value: "off" as const, label: "Off" },
    { value: "brown_noise" as const, label: "Brown noise" },
    { value: "library" as const, label: "Library ambience" },
    { value: "rain" as const, label: "Rain" },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/settings" className="hover:text-foreground">Settings</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Appearance</span>
      </nav>

      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Moon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Appearance</h1>
          <p className="text-muted-foreground">Customize how LibLearn looks</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Theme</CardTitle>
          <CardDescription>Select your preferred color scheme</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {themes.map((t) => (
              <button
                key={t.value}
                onClick={() => setTheme(t.value)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  theme === t.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <t.icon className={`h-5 w-5 mb-2 ${theme === t.value ? "text-primary" : "text-muted-foreground"}`} />
                <p className="font-medium text-sm">{t.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{t.description}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Type className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Font Size</CardTitle>
          </div>
          <CardDescription>Adjust the text size for better readability</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            {fontSizes.map((f) => (
              <button
                key={f.value}
                onClick={() => setFontSize(f.value)}
                className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                  fontSize === f.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <p className="font-medium" style={{ fontSize: f.size }}>{f.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{f.size}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Accessibility</CardTitle>
          </div>
          <CardDescription>Adjust settings for a more comfortable experience</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-muted-foreground" />
                <p className="font-medium text-sm">Reduced Motion</p>
              </div>
              <p className="text-xs text-muted-foreground">Minimize animations and transitions</p>
            </div>
            <Switch checked={reducedMotion} onCheckedChange={setReducedMotion} />
          </div>
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-muted-foreground" />
                  <p className="font-medium text-sm">High Contrast</p>
                </div>
                <p className="text-xs text-muted-foreground">Increase contrast for better visibility</p>
              </div>
              <Switch checked={highContrast} onCheckedChange={setHighContrast} />
            </div>
          </div>
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-muted-foreground" />
                  <p className="font-medium text-sm">Hide Streak Counter</p>
                </div>
                <p className="text-xs text-muted-foreground">Don&apos;t show learning streak on dashboard</p>
              </div>
              <Switch checked={hideStreak} onCheckedChange={setHideStreak} />
            </div>
          </div>
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-muted-foreground" />
                  <p className="font-medium text-sm">Dyslexia-friendly text</p>
                </div>
                <p className="text-xs text-muted-foreground">Use wider spacing and fonts optimized for readability</p>
              </div>
              <Switch checked={dyslexiaFont} onCheckedChange={setDyslexiaFont} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Focus Preferences</CardTitle>
          </div>
          <CardDescription>Control how lessons pace and present content</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <p className="text-sm font-medium mb-2">Focus Mode</p>
            <div className="grid md:grid-cols-3 gap-3">
              {focusModes.map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => setFocusMode(mode.value)}
                  className={`p-4 rounded-lg border-2 text-left transition-colors ${
                    focusMode === mode.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                  }`}
                >
                  <mode.icon className={`h-5 w-5 mb-2 ${focusMode === mode.value ? "text-primary" : "text-muted-foreground"}`} />
                  <p className="font-medium text-sm">{mode.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{mode.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-muted-foreground" />
                  <p className="font-medium text-sm">Background sound</p>
                </div>
                <p className="text-xs text-muted-foreground">Play ambient audio during lessons for easier focus</p>
              </div>
              <Select value={backgroundSound} onValueChange={(value) => setBackgroundSound(value as typeof soundOptions[number]["value"])}>
                <SelectTrigger className="h-8 w-40 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {soundOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-muted-foreground" />
                    <p className="font-medium text-sm">Focus timer length</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Set how long focus sessions last before suggesting a break</p>
                </div>
                <span className="text-sm font-medium">{sessionTimerMinutes} min</span>
              </div>
              <Slider
                className="mt-3"
                min={10}
                max={45}
                step={5}
                value={[sessionTimerMinutes]}
                onValueChange={([value]) => setSessionTimerMinutes(value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
