/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * Approval Configuration API Service
 *
 * Provides functions for fetching dynamic approval status configuration
 * options used by patron-related forms and components.
 */

import { fetchApi } from '@/api/fetchApi';

/**
 * Approval status option for patron request decisions
 */
export interface ApprovalStatusOption {
  key: string;
  label: string;
  description?: string;
}

/**
 * Fetch all available approval status options for patron requests
 *
 * Returns standard approval statuses (Pending, Approved, Rejected) used for
 * patron-related decisions and requests such as card applications and
 * policy exceptions. Includes descriptions for each status.
 *
 * @param token - Optional authentication token (uses stored auth if omitted)
 * @returns Promise resolving to array of approval status options, or empty array on error
 */
export async function getApprovalStatuses(token?: string): Promise<ApprovalStatusOption[]> {
  try {
    const response = await fetchApi(
      '/staff/patrons/config/approval-statuses',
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
