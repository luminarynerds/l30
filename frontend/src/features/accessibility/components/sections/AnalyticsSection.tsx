/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";

interface SettingCount {
  setting: string;
  count: number;
}

interface ModeCount {
  mode: string;
  count: number;
}

interface AnalyticsSummary {
  top_settings: SettingCount[];
  color_blind_modes: ModeCount[];
  period: string;
}

export default function AnalyticsSection() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/v1/accessibility-analytics/summary")
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setData)
      .catch(() => setError(true));
  }, []);

  if (error) {
    return (
      <div className="text-sm text-earth-600 dark:text-earth-700">
        Unable to load analytics data.
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-sm text-earth-600 dark:text-earth-700">
        Loading analytics...
      </div>
    );
  }

  const maxCount = Math.max(...data.top_settings.map((s) => s.count), 1);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <BarChart3
          className="w-5 h-5 text-earth-600 dark:text-earth-700"
          aria-hidden="true"
        />
        <span className="font-semibold text-earth-900 dark:text-dark-text dark:text-earth-100">
          Accessibility Usage Analytics
        </span>
        <span className="text-xs text-earth-600 dark:text-earth-700">
          Last 30 days
        </span>
      </div>

      {data.top_settings.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-earth-900 dark:text-earth-100 mb-2">
            Most Changed Settings
          </h4>
          <div className="space-y-2">
            {data.top_settings.map(({ setting, count }) => (
              <div key={setting} className="flex items-center gap-2">
                <span className="text-xs text-earth-700 dark:text-earth-600 w-28 truncate">
                  {setting}
                </span>
                <div className="flex-1 h-4 bg-earth-100 dark:bg-earth-800/30 rounded overflow-hidden">
                  <div
                    className="h-full bg-lsc-orange/70 rounded"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-earth-600 dark:text-earth-700 w-8 text-right">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.color_blind_modes.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-earth-900 dark:text-earth-100 mb-2">
            Color Blind Mode Distribution
          </h4>
          <ul className="space-y-1">
            {data.color_blind_modes.map(({ mode, count }) => (
              <li
                key={mode}
                className="flex justify-between text-xs text-earth-700 dark:text-earth-600"
              >
                <span>{mode}</span>
                <span>{count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.top_settings.length === 0 && data.color_blind_modes.length === 0 && (
        <div className="text-sm text-earth-600 dark:text-earth-700">
          No analytics data recorded yet.
        </div>
      )}
    </div>
  );
}
