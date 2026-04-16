import * as Sentry from "@sentry/browser"
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LearningPathDetail } from "../components/learning-paths/LearningPathDetail";
import { useAuth } from "../contexts/AuthContext";
import { getLearningPath, enrollInLearningPath, type LearningPathDetail as LearningPathDetailType } from "../api/learning-paths-api";
import { getErrorMessage } from "../lib/api-client";
import { Button } from '@/components/ui/Button'

export default function LearningPathDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [path, setPath] = useState<LearningPathDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    const fetchPath = async () => {
      try {
        setLoading(true);
        const data = await getLearningPath(Number(id));
        setPath(data);
      } catch (err: unknown) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        setError(getErrorMessage(err, "Failed to load learning path"));
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchPath();
  }, [id]);

  const handleEnroll = async () => {
    if (!id || enrolling) return;

    try {
      setEnrolling(true);
      await enrollInLearningPath(Number(id));
      // Refresh path data
      const data = await getLearningPath(Number(id));
      setPath(data);
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      toast.error(getErrorMessage(err, "Failed to enroll"));
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="motion-safe:animate-pulse">
          <div className="h-8 bg-earth-200 dark:bg-earth-600 rounded w-1/3 mb-4"></div>
          <div className="h-64 bg-earth-200 dark:bg-earth-600 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !path) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-300 px-4 py-3 rounded-lg">
          {error || "Learning path not found"}
        </div>
        <Button variant="tertiary"
          onClick={() => navigate("/learning-paths")}
        >
          ← Back to Learning Paths
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Button variant="tertiary"
        onClick={() => navigate("/learning-paths")}
      >
        ← Back to Learning Paths
      </Button>

      <LearningPathDetail
        title={path.title}
        description={path.description}
        difficulty={path.difficulty}
        estimated_hours={path.estimated_hours}
        total_courses={path.total_courses}
        required_courses={path.required_courses}
        optional_courses={path.optional_courses}
        courses={path.courses as unknown as React.ComponentProps<typeof LearningPathDetail>['courses']}
        is_enrolled={path.is_enrolled}
        enrollment_progress={path.enrollment_progress}
        isAuthenticated={isAuthenticated}
        onEnroll={handleEnroll}
      />
    </div>
  );
}
