import * as Sentry from "@sentry/browser"
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import api from '@/api/api';
import { Heart, Star, TrendingUp, Flame } from 'lucide-react';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface IndieBook {
  id: number;
  title: string;
  author_id: number;
  cover_url: string | null;
  genre: string | null;
  average_rating: number | null;
  rating_count: number;
  total_borrows: number;
}

interface RecommendationSection {
  title: string;
  description: string;
  endpoint: string;
  icon: React.ReactNode;
}

export const IndieRecommendationsSection: React.FC = () => {
  const { t } = useTranslation()
  const [recommendations, setRecommendations] = useState<IndieBook[]>([]);
  const [trending, setTrending] = useState<IndieBook[]>([]);
  const [topRated, setTopRated] = useState<IndieBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAllRecommendations();
  }, []);

  const fetchAllRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);

      const [recsRes, trendingRes, topRatedRes] = await Promise.all([
        api.get(`${API_BASE}/indie/recommendations?limit=10`),
        api.get(`${API_BASE}/indie/trending?limit=10`),
        api.get(`${API_BASE}/indie/top-rated?limit=10`),
      ]);

      setRecommendations(recsRes || []);
      setTrending(trendingRes || []);
      setTopRated(topRatedRes || []);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load recommendations';
      setError(errorMessage);
      if (import.meta.env.DEV) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setLoading(false);
    }
  };

  const sections: RecommendationSection[] = [
    {
      title: 'Recommended For You',
      description: t('components.indie.indieRecommendationsSection.basedOnYourReadingHistory'),
      endpoint: 'recommendations',
      icon: <Heart className="w-5 h-5 text-brand-accent" />,
    },
    {
      title: 'Trending Now',
      description: t('components.indie.indieRecommendationsSection.popularIndieBooksThisWeek'),
      endpoint: 'trending',
      icon: <TrendingUp className="w-5 h-5 text-brand-accent" />,
    },
    {
      title: 'Top Rated',
      description: t('components.indie.indieRecommendationsSection.highestRatedIndieEbooksBy'),
      endpoint: 'topRated',
      icon: <Star className="w-5 h-5 text-brand-accent" />,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="motion-safe:animate-spin inline-block">
            <Flame className="w-8 h-8 text-brand-accent" />
          </div>
          <p className="mt-3 text-brand-dark dark:text-brand-cream">Loading indie recommendations...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4">
        <p className="text-red-700 dark:text-red-200">Error loading recommendations: {error}</p>
        <Button onClick={fetchAllRecommendations} variant="outline" size="sm" className="mt-3">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Recommended For You */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Heart className="w-5 h-5 text-brand-accent" />
          <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Recommended For You
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-4">
          Based on your reading history and followed authors
        </p>
        {recommendations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {recommendations.map((book) => (
              <IndieBookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="bg-brand-cream/50 dark:bg-earth-800/50 rounded-lg p-6 text-center">
            <p className="text-brand-dark/70 dark:text-brand-cream/70">
              Borrow some indie books to get personalized recommendations!
            </p>
          </div>
        )}
      </section>

      {/* Trending Now */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-brand-accent" />
          <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Trending Now
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-4">
          Popular indie books this week
        </p>
        {trending.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {trending.map((book) => (
              <IndieBookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="bg-brand-cream/50 dark:bg-earth-800/50 rounded-lg p-6 text-center">
            <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('components.indie.indieRecommendationsSection.noTrendingBooksAtThe')}</p>
          </div>
        )}
      </section>

      {/* Top Rated */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-5 h-5 text-brand-accent" />
          <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Top Rated
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-4">
          Highest-rated indie ebooks by the community
        </p>
        {topRated.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {topRated.map((book) => (
              <IndieBookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="bg-brand-cream/50 dark:bg-earth-800/50 rounded-lg p-6 text-center">
            <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('components.indie.indieRecommendationsSection.noRatedBooksYet')}</p>
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// Indie Book Card Component
// ============================================================================

interface IndieBookCardProps {
  book: IndieBook;
}

const IndieBookCard: React.FC<IndieBookCardProps> = ({ book }) => {
  return (
    <Card className="group hover:shadow-lg transition-shadow">
      <div className="relative aspect-[3/4] bg-brand-cream dark:bg-earth-700 overflow-hidden rounded-t-lg">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-accent/20 to-brand-surface/20">
            <span className="text-brand-dark/60 dark:text-brand-cream/70 text-center px-2">
              No cover
            </span>
          </div>
        )}
      </div>

      <CardContent className="p-3 space-y-2">
        <h3 className="font-semibold text-sm text-brand-dark dark:text-brand-cream truncate">
          {book.title}
        </h3>

        {book.genre && (
          <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 truncate">
            {book.genre}
          </p>
        )}

        {/* Rating */}
        {book.average_rating && (
          <div className="flex items-center gap-1">
            <div className="flex text-yellow-500">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3 h-3 ${
                    i < Math.round(book.average_rating!) ? 'fill-yellow-500' : 'text-earth-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
              {book.average_rating.toFixed(1)} ({book.rating_count})
            </span>
          </div>
        )}

        {/* Borrow Count */}
        <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
          {book.total_borrows} borrows
        </div>

        <Button size="sm" className="w-full mt-2">
          Borrow
        </Button>
      </CardContent>
    </Card>
  );
};

export default IndieRecommendationsSection;