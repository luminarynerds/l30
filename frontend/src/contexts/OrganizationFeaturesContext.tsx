import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import api from '../services/api';

export interface OrganizationFeatures {
  id: number;
  gamification_enabled: boolean;
  reading_programs_enabled: boolean;
  board_features_enabled: boolean;
  training_modules_enabled: boolean;
  community_features_enabled: boolean;
  email_notifications_enabled: boolean;
  ernie_sightings_enabled: boolean;
  cookie_of_week_enabled: boolean;
  banned_books_tracking_enabled: boolean;
  patron_portal_enabled: boolean;
  self_checkout_enabled: boolean;
  enabled_focus_modes: string[];
  enabled_themes: string[];
  enabled_fonts: string[];
  default_daily_goal_minutes: number;
  max_holds_per_patron: number;
  max_checkouts_per_patron: number;
  configuration: Record<string, unknown> | null;
  created_at: string;
  updated_at: string | null;
  updated_by_id: number | null;
}

interface OrganizationFeaturesContextType {
  features: OrganizationFeatures | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  isFeatureEnabled: (featureName: keyof OrganizationFeatures) => boolean;
}

const OrganizationFeaturesContext = createContext<OrganizationFeaturesContextType | undefined>(
  undefined
);

export function OrganizationFeaturesProvider({ children }: { children: ReactNode }) {
  const [features, setFeatures] = useState<OrganizationFeatures | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchFeatures = useCallback(async () => {
    // Save previous state for potential rollback
    const previousFeatures = features;

    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/api/v1/organization-features');
      setFeatures(response.data || response);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Failed to fetch organization features', err);
      }
      setError(err as Error);
      // Rollback to previous features if available, otherwise set defaults
      if (previousFeatures) {
        setFeatures(previousFeatures);
      } else {
        // Set default features on initial load error
        setFeatures({
          id: 1,
          gamification_enabled: true,
          reading_programs_enabled: true,
          board_features_enabled: true,
          training_modules_enabled: true,
          community_features_enabled: true,
          email_notifications_enabled: true,
          ernie_sightings_enabled: true,
          cookie_of_week_enabled: true,
          banned_books_tracking_enabled: true,
          patron_portal_enabled: true,
          self_checkout_enabled: true,
          enabled_focus_modes: [],
          enabled_themes: [],
          enabled_fonts: [],
          default_daily_goal_minutes: 30,
          max_holds_per_patron: 10,
          max_checkouts_per_patron: 5,
          configuration: null,
          created_at: new Date().toISOString(),
          updated_at: null,
          updated_by_id: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [features]);

  useEffect(() => {
    fetchFeatures();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isFeatureEnabled = (featureName: keyof OrganizationFeatures): boolean => {
    if (!features) return false;
    const value = features[featureName];
    return typeof value === 'boolean' ? value : false;
  };

  return (
    <OrganizationFeaturesContext.Provider
      value={{
        features,
        loading,
        error,
        refetch: fetchFeatures,
        isFeatureEnabled,
      }}
    >
      {children}
    </OrganizationFeaturesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOrganizationFeatures() {
  const context = useContext(OrganizationFeaturesContext);
  if (!context) {
    throw new Error(
      'useOrganizationFeatures must be used within OrganizationFeaturesProvider'
    );
  }
  return context;
}
