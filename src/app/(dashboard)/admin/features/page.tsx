"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Settings, Check, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  getOrganizationFeatures,
  updateFeatureToggle,
  updateFeatureArray,
  updateFeatureDefaults,
  type OrganizationFeatures,
} from "@/app/actions/organization-features";

export default function FeaturesPage() {
  const [features, setFeatures] = useState<OrganizationFeatures | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadFeatures();
  }, []);

  const loadFeatures = async () => {
    setLoading(true);
    const result = await getOrganizationFeatures();
    setFeatures(result);
    setLoading(false);
  };

  const handleToggle = async (featureName: string, value: boolean) => {
    if (!features) return;

    setSaving(true);
    const result = await updateFeatureToggle(featureName as any, value);

    if (result.success) {
      setFeatures({
        ...features,
        [featureName]: value,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-muted-foreground">Loading features...</p>
      </div>
    );
  }

  if (!features) {
    return (
      <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
        <AlertCircle className="h-5 w-5 text-red-600" />
        <p className="text-red-700">Failed to load organization features</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/admin" className="hover:text-foreground">
          Admin
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Features</span>
      </nav>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Settings className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Feature Management</h1>
          <p className="text-muted-foreground">Control which features are available to users</p>
        </div>
      </div>

      {/* Save Feedback */}
      {saved && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
          <Check className="h-5 w-5 text-green-600" />
          <p className="text-green-700">Settings saved successfully</p>
        </div>
      )}

      {/* Core Features */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Core Features</CardTitle>
          <CardDescription>Enable or disable major features for your organization</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">Gamification</p>
              <p className="text-sm text-muted-foreground">Achievements, badges, streaks, and points</p>
            </div>
            <Switch
              checked={features.gamificationEnabled}
              onCheckedChange={(value) => handleToggle("gamificationEnabled", value)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">Notifications</p>
              <p className="text-sm text-muted-foreground">Email and push notifications</p>
            </div>
            <Switch
              checked={features.notificationsEnabled}
              onCheckedChange={(value) => handleToggle("notificationsEnabled", value)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">Training & Courses</p>
              <p className="text-sm text-muted-foreground">Learning paths and course enrollment</p>
            </div>
            <Switch
              checked={features.trainingEnabled}
              onCheckedChange={(value) => handleToggle("trainingEnabled", value)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">Focus Modes</p>
              <p className="text-sm text-muted-foreground">Quick Scan, Deep Dive, and other focus modes</p>
            </div>
            <Switch
              checked={features.focusModesEnabled}
              onCheckedChange={(value) => handleToggle("focusModesEnabled", value)}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">Accessibility Features</p>
              <p className="text-sm text-muted-foreground">Dyslexia font, high contrast, reduced motion</p>
            </div>
            <Switch
              checked={features.accessibilityEnabled}
              onCheckedChange={(value) => handleToggle("accessibilityEnabled", value)}
              disabled={saving}
            />
          </div>
        </CardContent>
      </Card>

      {/* Feature Configurations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Feature Options</CardTitle>
          <CardDescription>Customize which specific options are available for each feature</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enabled Focus Modes */}
          <div>
            <label className="text-sm font-medium mb-2 block">Available Focus Modes</label>
            <div className="space-y-2">
              {["default", "quick_scan", "deep_dive"].map((mode) => (
                <label key={mode} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={features.enabledFocusModes.includes(mode)}
                    onChange={(e) => {
                      const newModes = e.target.checked
                        ? [...features.enabledFocusModes, mode]
                        : features.enabledFocusModes.filter((m) => m !== mode);
                      updateFeatureArray("enabledFocusModes", newModes);
                    }}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-sm">{mode.replace(/_/g, " ").toUpperCase()}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Enabled Themes */}
          <div>
            <label className="text-sm font-medium mb-2 block">Available Themes</label>
            <div className="space-y-2">
              {["light", "dark", "system"].map((theme) => (
                <label key={theme} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={features.enabledThemes.includes(theme)}
                    onChange={(e) => {
                      const newThemes = e.target.checked
                        ? [...features.enabledThemes, theme]
                        : features.enabledThemes.filter((t) => t !== theme);
                      updateFeatureArray("enabledThemes", newThemes);
                    }}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-sm">{theme.charAt(0).toUpperCase() + theme.slice(1)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Enabled Font Sizes */}
          <div>
            <label className="text-sm font-medium mb-2 block">Available Font Sizes</label>
            <div className="space-y-2">
              {["small", "medium", "large"].map((size) => (
                <label key={size} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={features.enabledFontSizes.includes(size)}
                    onChange={(e) => {
                      const newSizes = e.target.checked
                        ? [...features.enabledFontSizes, size]
                        : features.enabledFontSizes.filter((s) => s !== size);
                      updateFeatureArray("enabledFontSizes", newSizes);
                    }}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-sm">{size.charAt(0).toUpperCase() + size.slice(1)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Enabled Notification Types */}
          <div>
            <label className="text-sm font-medium mb-2 block">Notification Types</label>
            <div className="space-y-2">
              {["course_completed", "certificate_earned", "achievement_unlocked", "reminder"].map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={features.enabledNotificationTypes.includes(type)}
                    onChange={(e) => {
                      const newTypes = e.target.checked
                        ? [...features.enabledNotificationTypes, type]
                        : features.enabledNotificationTypes.filter((t) => t !== type);
                      updateFeatureArray("enabledNotificationTypes", newTypes);
                    }}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-sm">{type.replace(/_/g, " ").toUpperCase()}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Default Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Default Settings</CardTitle>
          <CardDescription>Set organization-wide defaults for new users</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Default Daily Goal (minutes)</label>
            <input
              type="number"
              value={features.defaultDailyGoalMinutes}
              onChange={(e) => updateFeatureDefaults({ defaultDailyGoalMinutes: Number(e.target.value) })}
              min="5"
              max="120"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Default Focus Mode</label>
            <select
              value={features.defaultFocusMode}
              onChange={(e) => updateFeatureDefaults({ defaultFocusMode: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background"
            >
              <option value="default">Balanced</option>
              <option value="quick_scan">Quick Scan</option>
              <option value="deep_dive">Deep Dive</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Max Concurrent Courses</label>
            <input
              type="number"
              value={features.maxConcurrentCourses}
              onChange={(e) => updateFeatureDefaults({ maxConcurrentCourses: Number(e.target.value) })}
              min="1"
              max="50"
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
