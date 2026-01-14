import { getLearningPaths, getUserLearningPathEnrollments } from "@/app/actions/learning-paths";
import { LearningPathCard } from "@/components/learning-path/learning-path-card";
import { BookOpen, Route } from "lucide-react";

export default async function LearningPathsPage() {
  const [paths, enrollments] = await Promise.all([
    getLearningPaths(),
    getUserLearningPathEnrollments(),
  ]);

  const enrolledPathIds = new Set(enrollments.map(e => e.learningPathId));

  const featuredPaths = paths.filter(p => p.isFeatured);
  const otherPaths = paths.filter(p => !p.isFeatured);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Learning Paths</h1>
        <p className="text-muted-foreground mt-2">
          Structured programs to build your skills step by step
        </p>
      </div>

      {enrollments.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Route className="h-5 w-5" />
            Your Learning Paths
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((enrollment, index) => (
              <LearningPathCard
                key={enrollment.id}
                path={enrollment.learningPath}
                enrolled
                progress={enrollment.progress ?? 0}
                priority={index < 3}
              />
            ))}
          </div>
        </section>
      )}

      {featuredPaths.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Featured Paths
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredPaths.map((path, index) => (
              <LearningPathCard
                key={path.id}
                path={path}
                enrolled={enrolledPathIds.has(path.id)}
                priority={enrollments.length === 0 && index < 3}
              />
            ))}
          </div>
        </section>
      )}

      {otherPaths.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4">All Learning Paths</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {otherPaths.map((path) => (
              <LearningPathCard
                key={path.id}
                path={path}
                enrolled={enrolledPathIds.has(path.id)}
              />
            ))}
          </div>
        </section>
      )}

      {paths.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Route className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No learning paths available yet.</p>
        </div>
      )}
    </div>
  );
}
