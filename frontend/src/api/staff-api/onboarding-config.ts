/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * Onboarding Configuration API Service
 *
 * Provides functions for fetching dynamic onboarding configuration options
 * used by onboarding forms and components. Includes follow-up period options.
 */

import { fetchApi } from '@/api/fetchApi';

/**
 * Follow-up period option for check-in meeting scheduling
 */
export interface FollowUpPeriodOption {
  key: string;
  label: string;
  days_offset: number;
}

/**
 * Fetch all available follow-up period options for check-in meetings
 *
 * Returns standard time periods (1 Week, 2 Weeks, 1 Month, 30 Days) for
 * scheduling follow-up check-in meetings with new staff members during
 * their onboarding process. Includes the day offset for each period.
 *
 * @param token - Optional authentication token (uses stored auth if omitted)
 * @returns Promise resolving to array of follow-up period options, or empty array on error
 */
export async function getFollowUpPeriods(token?: string): Promise<FollowUpPeriodOption[]> {
  try {
    const response = await fetchApi(
      '/onboarding/config/follow-up-periods',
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
