import Link from "next/link";
import {
  ChevronRight,
  Trophy,
  Flame,
  Target,
  BookOpen,
  Award,
  Star,
  Zap,
  Clock,
  Medal,
  GraduationCap,
  Sparkles,
  Crown,
  Rocket,
  Heart,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getAchievements, getAchievementStats } from "@/app/actions/achievements";
import { getLearningGoals } from "@/app/actions/activity";

const iconMap: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  "flame": Flame,
  "trophy": Trophy,
  "target": Target,
  "zap": Zap,
  "clock": Clock,
  "award": Award,
  "star": Star,
  "medal": Medal,
  "graduation-cap": GraduationCap,
  "sparkles": Sparkles,
  "crown": Crown,
  "rocket": Rocket,
  "heart": Heart,
};

function getIcon(iconName: string): LucideIcon {
  return iconMap[iconName] ?? Trophy;
}

export default async function AchievementsPage() {
  const [achievements, stats, learningGoals] = await Promise.all([
    getAchievements(),
    getAchievementStats(),
    getLearningGoals(),
  ]);

  if (!achievements || !stats) {
    return (
      <div className="space-y-6">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground">Achievements</span>
        </nav>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Please sign in to view your achievements.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentStreak = learningGoals?.currentStreak ?? 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">Achievements</span>
      </nav>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Trophy className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Achievements</h1>
          <p className="text-muted-foreground">Track your progress and earn badges</p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Trophy className="h-8 w-8 mx-auto mb-2 text-amber-500" />
            <div className="text-2xl font-bold">{stats.totalUnlocked}/{stats.totalAchievements}</div>
            <p className="text-sm text-muted-foreground">Unlocked</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Flame className="h-8 w-8 mx-auto mb-2 text-orange-500" />
            <div className="text-2xl font-bold">{currentStreak}</div>
            <p className="text-sm text-muted-foreground">Day Streak</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="h-8 w-8 mx-auto mb-2 text-blue-500" />
            <div className="text-2xl font-bold">{stats.totalMinutes}</div>
            <p className="text-sm text-muted-foreground">Minutes Learned</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <BookOpen className="h-8 w-8 mx-auto mb-2 text-emerald-500" />
            <div className="text-2xl font-bold">{stats.coursesCompleted}</div>
            <p className="text-sm text-muted-foreground">Courses Done</p>
          </CardContent>
        </Card>
      </div>

      {/* Achievements Grid */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">All Achievements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            {achievements.map((achievement) => {
              const IconComponent = getIcon(achievement.icon);
              const dateString = achievement.unlockedAt
                ? achievement.unlockedAt.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : undefined;

              return (
                <div
                  key={achievement.id}
                  className={`flex items-center gap-4 p-4 rounded-lg border ${
                    achievement.unlocked
                      ? "bg-card"
                      : "bg-muted/30 opacity-60"
                  }`}
                >
                  <div className={`p-3 rounded-xl ${achievement.unlocked ? achievement.color : "bg-muted"}`}>
                    <IconComponent className={`h-6 w-6 ${achievement.unlocked ? "text-white" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{achievement.title}</h3>
                      {achievement.unlocked && (
                        <Badge variant="success" className="text-xs">Unlocked</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{achievement.description}</p>
                    {achievement.unlocked ? (
                      <p className="text-xs text-muted-foreground mt-1">{dateString}</p>
                    ) : achievement.progress !== undefined && achievement.progress > 0 ? (
                      <div className="mt-2">
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${achievement.progress}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{achievement.progress}% complete</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
