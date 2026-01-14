"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Globe, Clock, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { updateLanguagePreferences } from "@/app/actions/preferences";

export default function LanguagePage() {
  const [language, setLanguage] = useState("en");
  const [timezone, setTimezone] = useState("America/New_York");
  const [saved, setSaved] = useState(false);

  const handleLanguageChange = async (newLanguage: string) => {
    setLanguage(newLanguage);
    const result = await updateLanguagePreferences({ language: newLanguage });
    if (result.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const handleTimezoneChange = async (newTimezone: string) => {
    setTimezone(newTimezone);
    const result = await updateLanguagePreferences({ timezone: newTimezone });
    if (result.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const languages = [
    { value: "en", label: "English", native: "English" },
    { value: "es", label: "Spanish", native: "Espa??ol" },
    { value: "fr", label: "French", native: "Fran??ais" },
    { value: "de", label: "German", native: "Deutsch" },
    { value: "zh", label: "Chinese", native: "??????" },
  ];

  const timezones = [
    { value: "America/New_York", label: "Eastern Time (ET)" },
    { value: "America/Chicago", label: "Central Time (CT)" },
    { value: "America/Denver", label: "Mountain Time (MT)" },
    { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
    { value: "Europe/London", label: "Greenwich Mean Time (GMT)" },
    { value: "Europe/Paris", label: "Central European Time (CET)" },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/settings" className="hover:text-foreground">Settings</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Language & Region</span>
      </nav>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Globe className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Language & Region</h1>
          <p className="text-muted-foreground">Set your preferred language and timezone</p>
        </div>
      </div>

      {/* Language */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Language</CardTitle>
          </div>
          <CardDescription>Choose the language for the interface</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-1 gap-2">
            {languages.map((lang) => (
              <button
                key={lang.value}
                onClick={() => handleLanguageChange(lang.value)}
                className={`p-3 rounded-lg border-2 transition-all text-left flex items-center justify-between ${
                  language === lang.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div>
                  <p className="font-medium">{lang.label}</p>
                  <p className="text-sm text-muted-foreground">{lang.native}</p>
                </div>
                {language === lang.value && (
                  <div className="w-2 h-2 rounded-full bg-primary" />
                )}
              </button>
            ))}
          </div>
          {saved && (
            <div className="flex items-center gap-2 text-sm text-green-600 pt-2">
              <Check className="h-4 w-4" />
              Saved
            </div>
          )}
        </CardContent>
      </Card>

      {/* Timezone */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Timezone</CardTitle>
          </div>
          <CardDescription>Set your local timezone for scheduling</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <select
            value={timezone}
            onChange={(e) => handleTimezoneChange(e.target.value)}
            className="w-full px-3 py-2 border rounded-md text-sm bg-background"
          >
            {timezones.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
          {saved && (
            <div className="flex items-center gap-2 text-sm text-green-600 pt-2">
              <Check className="h-4 w-4" />
              Saved
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
