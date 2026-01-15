/**
 * Achievements Page - Personal badges & progress
 * No leaderboards, no pressure - just celebrating progress
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Award, Lock, Star, Trophy, Flame, Beaker, Sparkles, ArrowLeft } from 'lucide-react';
import { learningApi } from '../components/training';
import { AUTH_TOKEN_KEY } from '../constants/auth';
import { useAuth } from '../contexts/AuthContext';
import clsx from 'clsx';

// Icon mapping for achievement categories
const CATEGORY_ICONS: Record<string, typeof Award> = {
  course: Trophy,
  exploration: Star,
  streak: Flame,
  lab: Beaker,
  secret: Sparkles,
};

const CATEGORY_COLORS: Record<string, string> = {
  course: 'text-lsc-orange bg-lsc-cream dark:bg-lsc-dark/30',
  exploration: 'text-lsc-cream0 bg-lsc-cream dark:bg-lsc-brown/30',
  streak: 'text-orange-500 bg-orange-100 dark:bg-orange-900/30',
  lab: 'text-lsc-orange bg-lsc-cream dark:bg-earth-800/30',
  secret: 'text-purple-500 bg-purple-100 dark:bg-purple-900/30',
};

export default function AchievementsPage() {
  const { isAuthenticated } = useAuth();
  
  const { data: myAchievements, isLoading: loadingMine } = useQuery({
    queryKey: ['my-achievements'],
    queryFn: learningApi.getAchievements,
    enabled: isAuthenticated,
  });

  const { data: allAchievements, isLoading: loadingAll } = useQuery({
    queryKey: ['all-achievements'],
    queryFn: async () => {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const res = await fetch('/api/v1/learning/achievements', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <Award aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-orange mb-4" />
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Sign in to see your achievements
          </h1>
          <Link to="/account" className="inline-flex items-center gap-2 bg-lsc-orange text-white px-6 py-3 rounded-2xl">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const loading = loadingMine || loadingAll;
  const earnedIds = new Set(myAchievements?.map(a => a.id) || []);
  const earnedCount = myAchievements?.length || 0;
  const totalCount = allAchievements?.length || 0;

  // Group achievements by category
  const byCategory: Record<string, typeof allAchievements> = {};
  allAchievements?.forEach((a: any) => {
    const cat = a.category || 'other';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(a);
  });

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <Link 
          to="/learn"
          className="inline-flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange mb-6"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Learning
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Your Achievements
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
              Celebrating your learning journey
            </p>
          </div>
          
          {!loading && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl px-6 py-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="text-center">
                <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange">
                  {earnedCount}
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">
                  of {totalCount} earned
                </p>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-lsc-cream dark:bg-earth-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(byCategory).map(([category, achievements]) => {
              const Icon = CATEGORY_ICONS[category] || Award;
              const colorClass = CATEGORY_COLORS[category] || 'text-lsc-dark/70 bg-lsc-cream dark:bg-lsc-brown';
              
              return (
                <section key={category}>
                  <h2 className="flex items-center gap-2 text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-4 capitalize">
                    <Icon aria-hidden="true" className="w-5 h-5" />
                    {category} Badges
                  </h2>
                  
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(achievements as any[]).map((achievement) => {
                      const earned = earnedIds.has(achievement.id);
                      const earnedData = myAchievements?.find(a => a.id === achievement.id);
                      
                      return (
                        <div
                          key={achievement.id}
                          className={clsx(
                            'relative rounded-xl p-4 border-2 transition-all',
                            earned
                              ? 'bg-lsc-white dark:bg-earth-800 border-lsc-border dark:border-lsc-600 shadow-sm'
                              : 'bg-lsc-cream dark:bg-earth-800/50 border-lsc-border dark:border-earth-700 opacity-60'
                          )}
                        >
                          <div className="flex items-start gap-4">
                            <div className={clsx(
                              'w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0',
                              earned ? colorClass : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/50'
                            )}>
                              {earned ? <Icon aria-hidden="true" className="w-6 h-6" /> : <Lock aria-hidden="true" className="w-5 h-5" />}
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <h3 className={clsx(
                                'font-medium truncate',
                                earned ? 'text-lsc-dark dark:text-lsc-cream' : 'text-lsc-dark/60 dark:text-lsc-cream/80'
                              )}>
                                {achievement.name}
                              </h3>
                              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 line-clamp-2">
                                {achievement.description}
                              </p>
                              
                              <div className="mt-2 flex items-center gap-3 text-xs">
                                <span className={clsx(
                                  'font-medium',
                                  earned ? 'text-lsc-orange dark:text-lsc-orange' : 'text-lsc-dark/50'
                                )}>
                                  +{achievement.xp_value} XP
                                </span>
                                
                                {earned && earnedData?.earned_at && (
                                  <span className="text-lsc-dark/70 dark:text-lsc-dark/70">
                                    Earned {new Date(earnedData.earned_at).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          {earned && (
                            <div className="absolute -top-2 -right-2">
                              <span className="flex items-center justify-center w-6 h-6 bg-lsc-cream0 text-white rounded-full">
                                <Star aria-hidden="true" className="w-3 h-3" />
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Encouragement */}
        {!loading && earnedCount < totalCount && (
          <div className="mt-12 text-center py-8 bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl">
            <p className="text-lsc-orange dark:text-lsc-dark/50">
              Keep learning at your own pace. Every lesson brings you closer to new achievements!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
