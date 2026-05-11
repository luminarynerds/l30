/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, GraduationCap, Sparkles, Award, BarChart3, Settings } from "lucide-react";
import { useTranslation } from "@/i18n";
import { UserStatsCard } from "@/components/training";

interface LearnSidebarProps {
  isAuthenticated: boolean;
  hideGamification: boolean;
  hasEnrolledCourses: boolean;
  motivationalMessage: string;
  dailyTip: { icon: React.ElementType; tip: string } | null | undefined;
}

export function LearnSidebar({ isAuthenticated, hideGamification, hasEnrolledCourses, motivationalMessage, dailyTip }: LearnSidebarProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      {isAuthenticated ? (
        <UserStatsCard hideGamification={hideGamification} />
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Start Learning Today</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">Create a free account to enroll in courses, track your progress, and earn certificates.</p>
          <Link to="/account" className="block w-full text-center bg-lsc-rose hover:bg-lsc-rose/90 text-white px-4 py-2.5 rounded-xl font-medium">Sign Up Free</Link>
        </div>
      )}

      {isAuthenticated && hasEnrolledCourses && (
        <div className="bg-gradient-to-br from-lsc-rose/5 to-lsc-brown/10 dark:from-lsc-rose/10 dark:to-lsc-brown/20 rounded-xl p-4 border border-lsc-rose/20 dark:border-lsc-rose/30">
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{motivationalMessage}</p>
        </div>
      )}

      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm border border-lsc-border dark:border-earth-700">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-status-warning-100 dark:bg-status-warning-900/30 flex items-center justify-center flex-shrink-0">
            {dailyTip && <dailyTip.icon aria-hidden="true" className="w-5 h-5 text-status-warning-600 dark:text-status-warning-400" />}
          </div>
          <div>
            <h3 className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide mb-1">{t('learn.tipOfTheDay')}</h3>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{dailyTip?.tip}</p>
          </div>
        </div>
      </div>

      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Quick Links</h3>
        <div className="space-y-2">
          <Link to="/learn/catalog" className="flex items-center gap-3 p-3 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"><BookOpen aria-hidden="true" className="w-5 h-5" />Course Catalog</Link>
          <Link to="/learning-paths" className="flex items-center gap-3 p-3 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"><GraduationCap aria-hidden="true" className="w-5 h-5" />Learning Paths</Link>
          <Link to="/learn/labs" className="flex items-center gap-3 p-3 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"><Sparkles aria-hidden="true" className="w-5 h-5" />AI Literacy Labs</Link>
          {isAuthenticated && (
            <>
              <Link to="/learn/achievements" className="flex items-center gap-3 p-3 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"><Award aria-hidden="true" className="w-5 h-5" />My Achievements</Link>
              <Link to="/learn/analytics" className="flex items-center gap-3 p-3 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"><BarChart3 aria-hidden="true" className="w-5 h-5" />Analytics</Link>
              <Link to="/account" className="flex items-center gap-3 p-3 rounded-xl text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"><Settings aria-hidden="true" className="w-5 h-5" />Account Settings</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
