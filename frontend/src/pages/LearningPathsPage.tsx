import { useEffect, useState } from "react";
import { LearningPathList } from "../components/learning-paths/LearningPathList";
import api from "../services/api";

export default function LearningPathsPage() {
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPaths = async () => {
      try {
        setLoading(true);
        const response = await api.get("/learning-paths?status=published");
        setPaths(response.data);
      } catch (err: any) {
        console.error("Error fetching learning paths:", err);
        setError(err.response?.data?.detail || "Failed to load learning paths");
      } finally {
        setLoading(false);
      }
    };

    fetchPaths();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">Learning Paths</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Discover guided learning paths to explore new skills at your own pace</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <LearningPathList paths={paths} loading={loading} />
    </div>
  );
}
