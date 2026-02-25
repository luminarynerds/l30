import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LearningPathDetail } from "../components/learning-paths/LearningPathDetail";
import { useAuth } from "../contexts/AuthContext";
import api from "../api/api";
import { Button } from '@/components/ui/Button'

export default function LearningPathDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [path, setPath] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    const fetchPath = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/learning-paths/${id}`);
        setPath(response.data);
      } catch (err: unknown) {
        console.error("Error fetching learning path:", err);
        setError(err.response?.data?.detail || "Failed to load learning path");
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
      await api.post(`/learning-paths/${id}/enroll`);
      // Refresh path data
      const response = await api.get(`/learning-paths/${id}`);
      setPath(response.data);
    } catch (err: unknown) {
      console.error("Error enrolling:", err);
      toast.error(err.response?.data?.detail || "Failed to enroll");
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="motion-safe:animate-pulse">
          <div className="h-8 bg-earth-200 dark:bg-earth-600 rounded w-1/3 mb-4"></div>
          <div className="h-64 bg-earth-200 dark:bg-earth-600 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !path) {
    return (
      <div className="container mx-auto px-4 py-8">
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
    <div className="container mx-auto px-4 py-8">
      <Button variant="tertiary"
        onClick={() => navigate("/learning-paths")}
      >
        ← Back to Learning Paths
      </Button>

      <LearningPathDetail {...path} isAuthenticated={isAuthenticated} onEnroll={handleEnroll} />
    </div>
  );
}
