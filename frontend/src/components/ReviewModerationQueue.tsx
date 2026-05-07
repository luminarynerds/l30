/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';

/**
 * ReviewModerationQueue - Staff UI component for moderating event reviews
 *
 * Stubbed out — full implementation pending.
 */

interface Review {
  id: number;
  event_id: number;
  event_title: string;
  patron_email: string;
  rating: number;
  comment: string | null;
  created_at: string;
  moderation_status: string;
}

interface ModerationStats {
  by_status: Record<string, number>;
  removed_count: number;
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export const ReviewModerationQueue: React.FC = () => {
  return (
    <div className="p-6 bg-lsc-white dark:bg-earth-800 rounded-lg shadow">
      <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
        Review Moderation Queue
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
        Review moderation functionality is not yet implemented.
      </p>
    </div>
  );
};

// Export types for potential external use
export type { Review, ModerationStats };

export default ReviewModerationQueue;
