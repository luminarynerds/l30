"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Settings, Bell, Moon, Globe, Shield, User, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { updateLearningPreferences } from "@/app/actions/preferences";

const settingsSections = [
  {
    title: "Profile",
    description: "Manage your name, email, and avatar",
    icon: User,
    href: "/dashboard/profile",
  },
  {
    title: "Notifications",
    description: "Choose what updates you receive",
    icon: Bell,
    href: "/settings/notifications",
  },
  {
    title: "Appearance",
    description: "Dark mode, font size, and display options",
    icon: Moon,
    href: "/settings/appearance",
  },
  {
    title: "Language & Region",
    description: "Set your preferred language and timezone",
    icon: Globe,
    href: "/settings/language",
  },
  {
    title: "Privacy & Security",
    description: "Password, two-factor authentication, sessions",
    icon: Shield,
    href: "/settings/privacy",
  },
];

const dailyGoalOptions = [
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "60 minutes" },
];

export default function SettingsPage() {
  const [dailyGoal, setDailyGoal] = useState(30);
  const [streakReminders, setStreakReminders] = useState(true);
  const [lowEnergyMode, setLowEnergyMode] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    const result = await updateLearningPreferences({
      dailyGoalMinutes: dailyGoal,
      streakReminders,
      lowEnergyMode,
    });

    if (result.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Settings</span>
      </nav>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Settings className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account and preferences</p>
        </div>
      </div>

      {/* Settings List */}
      <div className="space-y-2">
        {settingsSections.map((section) => (
          <Link key={section.title} href={section.href}>
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-2 rounded-lg bg-muted">
                  <section.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">{section.title}</h3>
                  <p className="text-sm text-muted-foreground">{section.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Learning Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Learning Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Daily goal</p>
              <p className="text-sm text-muted-foreground">Minutes of learning per day</p>
            </div>
            <select
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="px-3 py-1.5 border rounded-md text-sm bg-background"
            >
              {dailyGoalOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Streak reminders</p>
              <p className="text-sm text-muted-foreground">Get notified to maintain your streak</p>
            </div>
            <Switch checked={streakReminders} onCheckedChange={setStreakReminders} />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Low energy mode</p>
              <p className="text-sm text-muted-foreground">Show shorter content options by default</p>
            </div>
            <Switch checked={lowEnergyMode} onCheckedChange={setLowEnergyMode} />
          </div>

          <div className="pt-4 border-t flex items-center justify-between">
            <button
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 transition-colors"
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved
                </>
              ) : (
                "Save preferences"
              )}
            </button>
            {saved && (
              <span className="text-sm text-green-600">Preferences updated successfully</span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
