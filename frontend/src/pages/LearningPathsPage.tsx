import * as Sentry from "@sentry/browser"
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { LearningPathList } from "../components/learning-paths/LearningPathList";
import { useAuth } from "../contexts/AuthContext";
import { getLearningPaths, type LearningPath } from "../api/learning-paths-api";
import { getErrorMessage } from "../lib/api-client";
import { useTranslation } from '@/i18n'

export default function LearningPathsPage() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth();
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPaths = async () => {
      try {
        setLoading(true);
        const data = await getLearningPaths({ status: "published" });
        setPaths(data);
      } catch (err: unknown) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        setError(getErrorMessage(err, "Failed to load learning paths"));
      } finally {
        setLoading(false);
      }
    };

    fetchPaths();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream mb-2">Learning Paths</h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('learningPaths.discoverGuidedLearningPathsTo')}</p>
      </div>

      {/* Registration prompt for unauthenticated users */}
      {!isAuthenticated && (
        <div className="bg-brand-accent/10 dark:bg-brand-accent/20 border border-brand-accent/30 rounded-xl p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <GraduationCap aria-hidden="true" className="w-8 h-8 text-brand-accent flex-shrink-0" />
            <p className="text-brand-dark dark:text-brand-cream">
              <span className="font-medium">{t('learningPaths.readyToStartALearning')}</span>{' '}
              <span className="text-brand-dark/70 dark:text-brand-cream/80">{t('learningPaths.registerForFreeToEnroll')}</span>
            </p>
          </div>
          <Link
            to="/account"
            className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white px-5 py-2 rounded-xl font-medium whitespace-nowrap"
          >
            Sign Up Free
          </Link>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-300 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <LearningPathList paths={paths} loading={loading} />
    </div>
  );
}
