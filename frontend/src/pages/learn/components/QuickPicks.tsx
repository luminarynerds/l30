/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from "react-router-dom";
import { Clock, Zap, Coffee, Target } from "lucide-react";
import { useTranslation } from "@/i18n";
import type { RecommendedCourse } from "@/types/learning";

interface QuickPicksProps {
  quickPicks: {
    fiveMin: RecommendedCourse[];
    fifteenMin: RecommendedCourse[];
    thirtyMin: RecommendedCourse[];
  };
}

export function QuickPicks({ quickPicks }: QuickPicksProps) {
  const { t } = useTranslation();

  if (quickPicks.fiveMin.length === 0 && quickPicks.fifteenMin.length === 0 && quickPicks.thirtyMin.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
        <Clock aria-hidden="true" className="w-5 h-5 text-lsc-rose" />
        {t('learn.gotAFewMinutes', 'Got a few minutes?')}
      </h2>
      <div className="flex flex-wrap gap-2">
        {quickPicks.fiveMin.length > 0 && (
          <Link
            to={`/learn/course/${quickPicks.fiveMin[0]!.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-status-success-50 dark:bg-status-success-900/20 text-status-success-700 dark:text-status-success-400 rounded-xl hover:bg-status-success-100 dark:hover:bg-status-success-900/30 transition-colors border border-status-success-200 dark:border-status-success-800"
          >
            <Zap className="w-4 h-4" />
            <span className="font-medium">{t('learn.about10Min', '~10 min')}</span>
            <span className="text-status-success-600 dark:text-status-success-300 truncate max-w-32" title={quickPicks.fiveMin[0]!.title}>{quickPicks.fiveMin[0]!.title}</span>
          </Link>
        )}
        {quickPicks.fifteenMin.length > 0 && (
          <Link
            to={`/learn/course/${quickPicks.fifteenMin[0]!.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-status-info-50 dark:bg-status-info-900/20 text-status-info-700 dark:text-status-info-400 rounded-xl hover:bg-status-info-100 dark:hover:bg-status-info-900/30 transition-colors border border-status-info-200 dark:border-status-info-800"
          >
            <Coffee className="w-4 h-4" />
            <span className="font-medium">{t('learn.about15Min', '~15 min')}</span>
            <span className="text-status-info-600 dark:text-status-info-300 truncate max-w-32" title={quickPicks.fifteenMin[0]!.title}>{quickPicks.fifteenMin[0]!.title}</span>
          </Link>
        )}
        {quickPicks.thirtyMin.length > 0 && (
          <Link
            to={`/learn/course/${quickPicks.thirtyMin[0]!.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-category-50 dark:bg-category-900/20 text-category-700 dark:text-category-400 rounded-xl hover:bg-category-100 dark:hover:bg-category-900/30 transition-colors border border-category-200 dark:border-category-800"
          >
            <Target className="w-4 h-4" />
            <span className="font-medium">{t('learn.about30Min', '~30 min')}</span>
            <span className="text-category-600 dark:text-category-300 truncate max-w-32" title={quickPicks.thirtyMin[0]!.title}>{quickPicks.thirtyMin[0]!.title}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
