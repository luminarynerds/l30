import * as Sentry from "@sentry/browser"
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import api from '@/api/api';
import { Heart, Star, Users, TrendingUp } from 'lucide-react';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface IndieAuthor {
  id: number;
  pen_name: string;
  bio: string | null;
  profile_image_url: string | null;
  website_url: string | null;
  total_followers: number;
  average_rating: number | null;
  rating_count: number;
  monthly_borrows: number;
  approved_books: number;
  is_followed?: boolean;
}

interface IndieAuthorProfileCardProps {
  authorId: number;
  onFollowChange?: (isFollowing: boolean) => void;
}

export const IndieAuthorProfileCard: React.FC<IndieAuthorProfileCardProps> = ({
  authorId,
  onFollowChange,
}) => {
  const { t } = useTranslation()
  const [author, setAuthor] = useState<IndieAuthor | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAuthorProfile();
  }, [authorId]);

  const fetchAuthorProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE}/indie/authors/${authorId}`);
      setAuthor(response);
      setIsFollowing(response.is_followed || false);
      setError(null);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load author profile';
      setError(errorMessage);
      if (import.meta.env.DEV) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!author) return;

    setIsFollowLoading(true);
    try {
      if (isFollowing) {
        await api.delete(`${API_BASE}/indie/authors/${author.id}/follow`);
        setIsFollowing(false);
        onFollowChange?.(false);
      } else {
        await api.post(`${API_BASE}/indie/authors/${author.id}/follow`, {});
        setIsFollowing(true);
        onFollowChange?.(true);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update follow status';
      if (import.meta.env.DEV) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setIsFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-12 w-12 bg-brand-cream dark:bg-earth-700 rounded-full" />
            <div className="h-4 w-3/4 bg-brand-cream dark:bg-earth-700 rounded" />
            <div className="h-4 w-1/2 bg-brand-cream dark:bg-earth-700 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !author) {
    return (
      <Card className="border-red-200 dark:border-red-700">
        <CardContent className="p-6">
          <p className="text-red-600 dark:text-red-400">{t('components.indie.indieAuthorProfileCard.errorLoadingAuthorProfile')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <CardTitle className="text-brand-dark dark:text-brand-cream">{author.pen_name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Author Image */}
        {author.profile_image_url && (
          <div className="relative aspect-square w-24 h-24 rounded-lg overflow-hidden mx-auto">
            <img
              src={author.profile_image_url}
              alt={author.pen_name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Bio */}
        {author.bio && (
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{author.bio}</p>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-brand-border dark:border-earth-700">
          {/* Followers */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Users className="w-4 h-4 text-brand-accent" />
              <span className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {author.total_followers}
              </span>
            </div>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Followers</p>
          </div>

          {/* Books */}
          <div className="text-center">
            <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-1">
              {author.approved_books}
            </div>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Books</p>
          </div>

          {/* Rating */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
              <span className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                {author.average_rating ? author.average_rating.toFixed(1) : 'N/A'}
              </span>
            </div>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
              {author.rating_count} ratings
            </p>
          </div>

          {/* Borrows */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <TrendingUp className="w-4 h-4 text-brand-accent" />
              <span className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                {author.monthly_borrows}
              </span>
            </div>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Monthly</p>
          </div>
        </div>

        {/* Links */}
        <div className="space-y-2">
          {author.website_url && (
            <a
              href={author.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-sm text-brand-accent hover:underline"
            >
              Visit Website →
            </a>
          )}
        </div>

        {/* Follow Button */}
        <Button
          onClick={handleFollowToggle}
          disabled={isFollowLoading}
          variant={isFollowing ? 'outline' : 'default'}
          className={`w-full flex items-center justify-center gap-2 ${
            isFollowing
              ? 'text-brand-accent border-brand-accent'
              : 'bg-brand-accent hover:bg-brand-accent/90'
          }`}
        >
          <Heart
            className={`w-4 h-4 ${isFollowing ? 'fill-brand-accent' : ''}`}
          />
          {isFollowing ? 'Following' : 'Follow'}
        </Button>
      </CardContent>
    </Card>
  );
};

export default IndieAuthorProfileCard;