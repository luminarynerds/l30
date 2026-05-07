/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react'
import api from '../../api/api';
import { useTranslation } from '@/i18n'

interface Video {
  id: number;
  title: string;
  description: string;
  category: string;
  video_url: string;
  thumbnail_url: string;
  duration_seconds: number;
  view_count: number;
  created_at: string;
}

export default function VideoTutorials() {
  const { t } = useTranslation()
  const { data: videos, isLoading } = useQuery({
    queryKey: ['video-tutorials'],
    queryFn: async () => {
      const response = await api.get('/staff-knowledge/video-tutorials');
      return response.data as Video[];
    },
  });

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-lsc-orange"></div>
      </div>
    );
  }

  if (!videos || videos.length === 0) {
    return (
      <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-lsc-border dark:border-earth-700">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.knowledgeBase.videoTutorials.noVideoTutorialsAvailableYet')}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {videos.map(video => (
        <a
          key={video.id}
          href={video.video_url}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden hover:shadow-lg transition"
        >
          <div className="relative bg-earth-900 aspect-video flex items-center justify-center group">
            {video.thumbnail_url ? (
              <img
                src={video.thumbnail_url}
                alt={video.title}
                className="w-full h-full object-cover group-hover:opacity-75 transition"
              />
            ) : (
              <div className="w-full h-full bg-earth-800"></div>
            )}
            <div className="absolute inset-0 flex items-center justify-center group-hover:bg-black group-hover:bg-opacity-30 transition">
              <Play className="w-12 h-12 text-white opacity-80 group-hover:opacity-100 transition" />
            </div>
            {video.duration_seconds && (
              <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                {formatDuration(video.duration_seconds)}
              </div>
            )}
          </div>

          <div className="p-4">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1 line-clamp-2" title={video.title}>
              {video.title}
            </h3>
            {video.description && (
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3 line-clamp-2" title={video.description}>
                {video.description}
              </p>
            )}
            <div className="flex items-center justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="bg-earth-100 dark:bg-earth-700 px-2 py-1 rounded">
                {video.category}
              </span>
              <span className="text-xs">{video.view_count} views</span>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}
