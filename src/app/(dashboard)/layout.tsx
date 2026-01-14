import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { getCurrentUser } from "@/app/actions/users";
import { getCurrentCourse } from "@/app/actions/enrollments";
import { getDashboardPreferences } from "@/app/actions/dashboard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function fetchLearningGoals() {
  try {
    const { getLearningGoals } = await import("@/app/actions/activity");
    return getLearningGoals?.() ?? null;
  } catch {
    return null;
  }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, currentCourse, learningGoals, preferences] = await Promise.all([
    getCurrentUser(),
    getCurrentCourse(),
    fetchLearningGoals(),
    getDashboardPreferences(),
  ]);

  // Fallback for unauthenticated users
  const userData = user || { role: "learner", name: "Guest", email: "" };

  return (
    <div className="flex min-h-screen">
      {/* Mobile navigation */}
      <MobileNav user={userData} />

      {/* Desktop sidebar - hidden on mobile */}
      <div className="hidden lg:block">
        <Sidebar user={userData} currentCourse={currentCourse} learningGoals={learningGoals} hideStreak={preferences.hideStreak} />
      </div>

      {/* Main content - add top padding on mobile for fixed header */}
      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        <div className="p-4 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
