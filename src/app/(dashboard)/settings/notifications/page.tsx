"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Bell, Mail, MessageSquare, Award, Clock, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { updateNotificationPreferences } from "@/app/actions/preferences";

export default function NotificationsPage() {
  const [emailCourseUpdates, setEmailCourseUpdates] = useState(true);
  const [emailNewCourses, setEmailNewCourses] = useState(true);
  const [emailDigest, setEmailDigest] = useState(false);
  const [pushReminders, setPushReminders] = useState(true);
  const [pushAchievements, setPushAchievements] = useState(true);
  const [pushDeadlines, setPushDeadlines] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleNotificationChange = async (
    setter: (value: boolean) => void,
    newValue: boolean
  ) => {
    setter(newValue);

    const result = await updateNotificationPreferences({
      email: {
        courseUpdates: emailCourseUpdates,
        newCourses: emailNewCourses,
        weeklyDigest: emailDigest,
      },
      push: {
        reminders: pushReminders,
        achievements: pushAchievements,
        deadlines: pushDeadlines,
      },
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
        <Link href="/settings" className="hover:text-foreground">Settings</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Notifications</span>
      </nav>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Bell className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Choose what updates you receive</p>
        </div>
      </div>

      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Email Notifications</CardTitle>
          </div>
          <CardDescription>Manage emails sent to your inbox</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Course updates</p>
              <p className="text-sm text-muted-foreground">Updates to courses you&apos;re enrolled in</p>
            </div>
            <Switch checked={emailCourseUpdates} onCheckedChange={(v) => handleNotificationChange(setEmailCourseUpdates, v)} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">New courses</p>
              <p className="text-sm text-muted-foreground">Notifications when new courses are published</p>
            </div>
            <Switch checked={emailNewCourses} onCheckedChange={(v) => handleNotificationChange(setEmailNewCourses, v)} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Weekly digest</p>
              <p className="text-sm text-muted-foreground">Summary of your learning activity</p>
            </div>
            <Switch checked={emailDigest} onCheckedChange={(v) => handleNotificationChange(setEmailDigest, v)} />
          </div>
          {saved && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <Check className="h-4 w-4" />
              Saved
            </div>
          )}
        </CardContent>
      </Card>

      {/* Push Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Push Notifications</CardTitle>
          </div>
          <CardDescription>Notifications in your browser or mobile app</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Learning reminders</p>
                <p className="text-sm text-muted-foreground">Daily reminders to continue learning</p>
              </div>
            </div>
            <Switch checked={pushReminders} onCheckedChange={(v) => handleNotificationChange(setPushReminders, v)} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Achievements</p>
                <p className="text-sm text-muted-foreground">When you earn badges or certificates</p>
              </div>
            </div>
            <Switch checked={pushAchievements} onCheckedChange={(v) => handleNotificationChange(setPushAchievements, v)} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Deadlines</p>
                <p className="text-sm text-muted-foreground">Reminders for required training deadlines</p>
              </div>
            </div>
            <Switch checked={pushDeadlines} onCheckedChange={(v) => handleNotificationChange(setPushDeadlines, v)} />
          </div>
          {saved && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <Check className="h-4 w-4" />
              Saved
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
