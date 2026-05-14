/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * Training Configuration API Service
 *
 * Provides functions for fetching dynamic training configuration options
 * used by staff forms and components. Includes rating scales and lesson types.
 */

import { fetchApi } from '@/api/fetchApi';

/**
 * Rating scale option for training quality evaluation
 */
export interface RatingScaleOption {
  key: string;
  label: string;
  description?: string;
}

/**
 * Lesson type option for training delivery method
 */
export interface LessonTypeOption {
  key: string;
  label: string;
  description?: string;
}

/**
 * Fetch all available training quality rating scales
 *
 * Returns a 5-point scale (Poor, Fair, Good, Very Good, Excellent) used for
 * evaluating training effectiveness. Includes descriptions for each level.
 *
 * @param token - Optional authentication token (uses stored auth if omitted)
 * @returns Promise resolving to array of rating scale options, or empty array on error
 */
export async function getRatingScales(token?: string): Promise<RatingScaleOption[]> {
  try {
    const response = await fetchApi(
      '/staff/training/config/rating-scales',
      {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    return response || [];
  } catch (error) {
    Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    return [];
  }
}

/**
 * Fetch all available lesson delivery types
 *
 * Returns options for how training was delivered (In-Person, Online).
 * Used to track and categorize training delivery methods.
 *
 * @param token - Optional authentication token (uses stored auth if omitted)
 * @returns Promise resolving to array of lesson type options, or empty array on error
 */
export async function getLessonTypes(token?: string): Promise<LessonTypeOption[]> {
  try {
    const response = await fetchApi(
      '/staff/training/config/lesson-types',
      {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    return response || [];
  } catch (error) {
    Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    return [];
  }
}
