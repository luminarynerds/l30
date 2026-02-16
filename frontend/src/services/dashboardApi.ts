/**
 * Dashboard API client with typed endpoint functions.
 * All data is fetched fresh from the backend without hardcoding.
 */

import { api } from '@/lib/api-client';

// Types (should match backend schemas)
export interface CirculationSnapshot {
  active_checkouts: number;
  returned_total: number;
  overdue_items: number;
  checked_out_today: number;
  returned_today: number;
  active_holds: number;
  circulation_rate: number;
}

export interface OverdueItemDetail {
  checkout_id: number;
  due_date: string;
  checked_out_at: string;
  item_title: string;
  item_author: string | null;
  item_isbn: string | null;
  item_type: string;
  patron_id: number;
  patron_name: string;
  patron_email: string | null;
  patron_phone: string | null;
  fine_amount: number;
  fine_status: string;
  days_overdue: number;
}

export interface OverdueItemsResponse {
  items: OverdueItemDetail[];
  total: number;
  skip: number;
  limit: number;
}

export interface PopularItem {
  item_id: number;
  title: string;
  author: string | null;
  item_type: string;
  isbn: string | null;
  subjects: string[];
  checkout_count: number;
  hold_count: number;
}

export interface PopularItemsResponse {
  items: PopularItem[];
  days_range: number;
  total: number;
}

export interface ThemeMetric {
  theme: string;
  checkout_count: number;
  unique_items: number;
  utilization_rate: number;
  turnover_ratio: number;
  velocity_score: number;
}

export interface ThemeVelocityResponse {
  metrics: ThemeMetric[];
  days_range: number;
}

export interface HoldQueueStatus {
  total_pending: number;
  ready_for_pickup: number;
  expiring_soon_count: number;
  average_wait_days: number;
  longest_wait_days: number;
  queue_health: 'healthy' | 'warning';
}

export interface HealthComponent {
  name: string;
  score: number;
  weight: number;
}

export interface CollectionHealthResponse {
  overall_score: number;
  components: HealthComponent[];
  status: 'Excellent' | 'Good' | 'Fair' | 'Poor';
}

export interface SystemAlert {
  id: string;
  priority: 'critical' | 'warning' | 'info';
  category: string;
  title: string;
  message: string;
  action_url: string | null;
}

export interface SystemAlertsResponse {
  alerts: SystemAlert[];
}

export interface DashboardMetricsResponse {
  circulation_snapshot: CirculationSnapshot;
  holds_queue: HoldQueueStatus;
  overdue_count: number;
  collection_health: CollectionHealthResponse;
  timestamp: string;
}

export interface QuickActionRequest {
  action_type: 'mark_returned' | 'send_overdue_notice' | 'waive_fine';
  target_id: number;
  reason?: string;
}

export interface QuickActionResponse {
  success: boolean;
  message: string;
}

/**
 * Dashboard API client with all endpoints.
 * All methods return fresh data from the database.
 */
export const dashboardApi = {
  /**
   * Get complete dashboard metrics in a single call.
   */
  async getCompleteMetrics(): Promise<DashboardMetricsResponse> {
    const response = await api.get('/api/v1/staff/dashboard/metrics');
    return response.data;
  },

  /**
   * Get current circulation snapshot.
   */
  async getCirculationSnapshot(): Promise<CirculationSnapshot> {
    const response = await api.get('/api/v1/staff/dashboard/circulation');
    return response.data;
  },

  /**
   * Get paginated overdue items.
   */
  async getOverdueItems(
    skip: number = 0,
    limit: number = 20
  ): Promise<OverdueItemsResponse> {
    const response = await api.get('/api/v1/staff/dashboard/overdue', {
      params: { skip, limit },
    });
    return response.data;
  },

  /**
   * Get popular items by checkout count.
   */
  async getPopularItems(
    days: number = 90,
    limit: number = 20
  ): Promise<PopularItemsResponse> {
    const response = await api.get('/api/v1/staff/dashboard/popular-items', {
      params: { days, limit },
    });
    return response.data;
  },

  /**
   * Get theme/subject circulation velocity metrics.
   */
  async getThemeVelocity(days: number = 90): Promise<ThemeVelocityResponse> {
    const response = await api.get('/api/v1/staff/dashboard/theme-velocity', {
      params: { days },
    });
    return response.data;
  },

  /**
   * Get hold queue status and analytics.
   */
  async getHoldQueueStatus(): Promise<HoldQueueStatus> {
    const response = await api.get('/api/v1/staff/dashboard/holds-queue');
    return response.data;
  },

  /**
   * Get system operational alerts.
   */
  async getSystemAlerts(): Promise<SystemAlertsResponse> {
    const response = await api.get('/api/v1/staff/dashboard/alerts');
    return response.data;
  },

  /**
   * Get collection health score and breakdown.
   */
  async getCollectionHealth(): Promise<CollectionHealthResponse> {
    const response = await api.get('/api/v1/staff/dashboard/collection-health');
    return response.data;
  },

  /**
   * Mark a checkout as returned.
   */
  async markItemReturned(checkoutId: number): Promise<QuickActionResponse> {
    const response = await api.post('/api/v1/staff/dashboard/quick-actions', {
      action_type: 'mark_returned',
      target_id: checkoutId,
    });
    return response.data;
  },

  /**
   * Send overdue notice to patron.
   */
  async sendOverdueNotice(checkoutId: number): Promise<QuickActionResponse> {
    const response = await api.post('/api/v1/staff/dashboard/quick-actions', {
      action_type: 'send_overdue_notice',
      target_id: checkoutId,
    });
    return response.data;
  },

  /**
   * Waive a fine.
   */
  async waiveFine(
    fineId: number,
    reason: string
  ): Promise<QuickActionResponse> {
    const response = await api.post('/api/v1/staff/dashboard/quick-actions', {
      action_type: 'waive_fine',
      target_id: fineId,
      reason,
    });
    return response.data;
  },
};
