import Link from "next/link";
import { Clock, BookOpen, ChevronRight, Sparkles, TrendingUp, FolderOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "./favorite-button";
import { CourseFilters } from "./course-filters";
import { getUserFavorites } from "@/app/actions/favorites";
import { getPublishedCourses } from "@/app/actions/courses";

function formatDuration(minutes: number | null | undefined): string {
  const mins = minutes ?? 0;
  if (mins < 60) return `${mins} min`;
  const hours = mins / 60;
  return hours === Math.floor(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

const difficultyColors = {
  beginner: "success",
  intermediate: "warning",
  advanced: "destructive",
} as const;

interface Props {
  searchParams: Promise<{
    q?: string;
    category?: string;
    difficulty?: string;
    duration?: string;
    view?: string;
  }>;
}

// Simple course card - less visual noise
function CourseCard({
  course,
  isFavorited
}: {
  course: {
    id: string;
    slug: string;
    title: string;
    description: string;
    difficulty: string | null;
    durationMinutes: number | null;
    moduleCount: number;
  };
  isFavorited: boolean;
}) {
  return (
    <Link href={`/courses/${course.slug}`}>
      <Card className="p-5 h-full hover:border-primary/50 hover:shadow-sm transition-all group">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="font-semibold text-base leading-snug group-hover:text-primary transition-colors">
            {course.title}
          </h3>
          <FavoriteButton courseId={course.id} initialFavorited={isFavorited} />
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {course.description}
        </p>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {course.difficulty && (
            <Badge variant={difficultyColors[course.difficulty as keyof typeof difficultyColors]} className="text-xs">
              {course.difficulty}
            </Badge>
          )}
          <span className="flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            {course.moduleCount} modules
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {formatDuration(course.durationMinutes ?? 0)}
          </span>
        </div>
      </Card>
    </Link>
  );
}

// Section header with optional "View all" link
function SectionHeader({
  icon: Icon,
  title,
  viewAllHref
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  viewAllHref?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="h-5 w-5 text-primary" />
        {title}
      </h2>
      {viewAllHref && (
        <Link href={viewAllHref}>
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground gap-1">
            View all
            <ChevronRight className="h-4 w-4" />
          </Button>
        </Link>
      )}
    </div>
  );
}

export default async function CoursesPage({ searchParams }: Props) {
  const params = await searchParams;
  const [allCourses, userFavorites] = await Promise.all([getPublishedCourses(), getUserFavorites()]);
  const favoritesSet = new Set(userFavorites);

  // Check if we're in browse/filter mode
  const isFiltering = params.q || params.category || params.difficulty || params.duration || params.view === "all";

  if (isFiltering) {
    // Filter mode - show filtered results with full filter UI
    let courses = allCourses;

    if (params.q) {
      const query = params.q.toLowerCase();
      courses = courses.filter(
        (c) =>
          c.title.toLowerCase().includes(query) ||
          c.description.toLowerCase().includes(query) ||
          c.tags?.some((t) => t.toLowerCase().includes(query))
      );
    }

    if (params.category) {
      courses = courses.filter((c) => c.category === params.category);
    }

    if (params.difficulty) {
      courses = courses.filter((c) => c.difficulty === params.difficulty);
    }

    if (params.duration) {
      courses = courses.filter((c) => {
        const mins = c.durationMinutes ?? 0;
        switch (params.duration) {
          case "short": return mins < 30;
          case "medium": return mins >= 30 && mins <= 60;
          case "long": return mins > 60;
          default: return true;
        }
      });
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight mb-1">Browse Courses</h1>
          <p className="text-muted-foreground">Find the perfect course for you</p>
        </div>

        <CourseFilters />

        <p className="text-sm text-muted-foreground">
          {courses.length} {courses.length === 1 ? "course" : "courses"} found
        </p>

        {courses.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No courses match your filters</p>
            <Link href="/courses">
              <Button variant="outline" className="mt-4">Clear filters</Button>
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                isFavorited={favoritesSet.has(course.id)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Default: Curated home view - reduce decision fatigue
  const beginnerCourses = allCourses.filter(c => c.difficulty === "beginner").slice(0, 3);
  const popularCourses = allCourses.slice(0, 4); // Would be based on enrollment count in production
  const quickCourses = allCourses.filter(c => (c.durationMinutes ?? 0) < 30).slice(0, 3);

  // Group by category for browsing
  const categories = [...new Set(allCourses.map(c => c.category))].slice(0, 6);

  return (
    <div className="space-y-10">
      {/* Hero / Quick Start */}
      <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl p-6 md:p-8">
        <div className="max-w-xl">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">
            Ready to learn something new?
          </h1>
          <p className="text-muted-foreground mb-6">
            Start with a quick course or browse at your own pace.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/courses?difficulty=beginner">
              <Button size="lg" className="gap-2">
                <Sparkles className="h-4 w-4" />
                Start with basics
              </Button>
            </Link>
            <Link href="/courses?view=all">
              <Button variant="outline" size="lg">
                Browse all courses
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Quick wins - short courses for low energy days */}
      {quickCourses.length > 0 && (
        <section>
          <SectionHeader
            icon={Clock}
            title="Quick courses (under 30 min)"
            viewAllHref="/courses?duration=short"
          />
          <div className="grid md:grid-cols-3 gap-4">
            {quickCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                isFavorited={favoritesSet.has(course.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular / Trending */}
      <section>
        <SectionHeader
          icon={TrendingUp}
          title="Popular with staff"
          viewAllHref="/courses?view=all"
        />
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          {popularCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              isFavorited={favoritesSet.has(course.id)}
            />
          ))}
        </div>
      </section>

      {/* Browse by category - collapsed view */}
      <section>
        <SectionHeader icon={FolderOpen} title="Browse by topic" />
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Link key={category} href={`/courses?category=${encodeURIComponent(category)}`}>
              <Button variant="outline" size="sm" className="rounded-full">
                {category}
              </Button>
            </Link>
          ))}
          <Link href="/courses?view=all">
            <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground">
              All categories
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Beginner friendly */}
      {beginnerCourses.length > 0 && (
        <section>
          <SectionHeader
            icon={Sparkles}
            title="Great for beginners"
            viewAllHref="/courses?difficulty=beginner"
          />
          <div className="grid md:grid-cols-3 gap-4">
            {beginnerCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                isFavorited={favoritesSet.has(course.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
