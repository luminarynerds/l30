/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from "react-router-dom";
import { GraduationCap, Sparkles, Settings } from "lucide-react";
import { useTranslation } from "@/i18n";

interface LearnHeaderProps {
  isAuthenticated: boolean;
  firstName?: string | undefined;
}

export function LearnHeader({ isAuthenticated, firstName }: LearnHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
      <div>
        {isAuthenticated ? (
          <>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t("learn.welcomeBack", "Welcome back")}, {firstName}
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{t("learn.continueYourLearningJourney")}</p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t("learn.libraryLearningCenter", "Library Learning Center")}
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t("learn.freeCoursesDesigned", "Free courses designed with your learning style in mind")}
            </p>
          </>
        )}
      </div>
      <div className="flex gap-3">
        {isAuthenticated ? (
          <Link
            to="/account?tab=settings"
            aria-label={t("learn.settings", "Settings")}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl font-medium hover:bg-lsc-cream dark:hover:bg-lsc-brown/90"
          >
            <Settings aria-hidden="true" className="w-5 h-5" />
            <span className="hidden sm:inline">{t("learn.settings", "Settings")}</span>
          </Link>
        ) : (
          <Link
            to="/account"
            aria-label={t("learn.signIn", "Sign In")}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl font-medium hover:bg-lsc-cream dark:hover:bg-lsc-brown/90"
          >
            <GraduationCap aria-hidden="true" className="w-5 h-5" />
            <span className="hidden sm:inline">{t("learn.signIn", "Sign In")}</span>
          </Link>
        )}
        <Link
          to="/learn/catalog"
          className="inline-flex items-center gap-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white px-6 py-2.5 rounded-xl font-medium"
        >
          <Sparkles aria-hidden="true" className="w-5 h-5" />
          {t("learn.browseCourses", "Browse Courses")}
        </Link>
      </div>
    </div>
  );
}
