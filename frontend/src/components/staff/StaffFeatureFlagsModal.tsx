import * as Sentry from "@sentry/browser"
import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { useOrganizationFeatures, type OrganizationFeatures } from '@/contexts/OrganizationFeaturesContext';
import api from '@/api/api';
import { AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface StaffFeatureFlagsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StaffFeatureFlagsModal: React.FC<StaffFeatureFlagsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation()
  const { features, refetch, loading: featuresLoading } = useOrganizationFeatures();
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const booleanFeatures = [
    {
      key: 'gamification_enabled' as const,
      label: 'Gamification',
      description: t('components.staff.staffFeatureFlags.badgesPointsAchievementsAndLeaderboards'),
    },
    {
      key: 'reading_programs_enabled' as const,
      label: 'Reading Programs',
      description: t('components.staff.staffFeatureFlags.patronReadingChallengesAndTracking'),
    },
    {
      key: 'board_features_enabled' as const,
      label: 'Board Features',
      description: t('components.staff.staffFeatureFlags.boardMembersMeetingsMotionsAnd'),
    },
    {
      key: 'training_modules_enabled' as const,
      label: 'Training Modules',
      description: t('components.staff.staffFeatureFlags.staffAndPatronTrainingCourses'),
    },
    {
      key: 'community_features_enabled' as const,
      label: 'Community Features',
      description: t('components.staff.staffFeatureFlags.communityEventsAndResources'),
    },
    {
      key: 'email_notifications_enabled' as const,
      label: 'Email Notifications',
      description: t('components.staff.staffFeatureFlags.patronEmailNotificationsForHolds'),
    },
    {
      key: 'ernie_sightings_enabled' as const,
      label: 'Ernie Sightings',
      description: t('components.staff.staffFeatureFlags.ernieTheFriendlyGhostSightings'),
    },
    {
      key: 'cookie_of_week_enabled' as const,
      label: t('components.staff.staffFeatureFlags.cookieOfTheWeek'),
      description: t('components.staff.staffFeatureFlags.weeklyFeaturedCookieProgram'),
    },
    {
      key: 'banned_books_tracking_enabled' as const,
      label: 'Banned Books Tracking',
      description: t('components.staff.staffFeatureFlags.trackFrequentlyChallengedAndBanned'),
    },
    {
      key: 'patron_portal_enabled' as const,
      label: 'Patron Portal',
      description: t('components.staff.staffFeatureFlags.publicPatronFacingPortalAnd'),
    },
    {
      key: 'self_checkout_enabled' as const,
      label: 'Self-Checkout',
      description: 'Patron self-checkout functionality',
    },
    {
      key: 'seed_library_enabled' as const,
      label: 'Seed Library',
      description: t('components.staff.staffFeatureFlags.cannabisStrainInformationAndSeed'),
    },
  ];

  const handleToggleFeature = async (featureKey: keyof OrganizationFeatures) => {
    if (!features) return;

    const currentValue = features[featureKey];
    if (typeof currentValue !== 'boolean') return;

    setUpdating(featureKey);
    setError(null);
    setSuccess(null);

    try {
      await api.patch(`${API_BASE}/organization-features`, {
        [featureKey]: !currentValue,
      });

      setSuccess(`${featureKey.replace(/_/g, ' ')} updated successfully`);
      await refetch();

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), SUCCESS_FEEDBACK_DURATION_MS);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to update feature flag';
      setError(errorMessage);
      if (import.meta.env.DEV) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setUpdating(null);
    }
  };

  if (featuresLoading) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Feature Flags" size="lg">
        <div className="flex items-center justify-center py-12">
          <Loader className="w-6 h-6 text-brand-accent animate-spin" />
          <span className="ml-3 text-brand-dark dark:text-brand-cream">
            Loading feature flags...
          </span>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Feature Flags" size="lg">
      <div className="space-y-6">
        {/* Alert Messages */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-800 dark:text-red-200">Error</h3>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-green-700 dark:text-green-300">{success}</p>
            </div>
          </div>
        )}

        {/* Feature Flags Grid */}
        <div className="space-y-3">
          {booleanFeatures.map(({ key, label, description }) => {
            const isEnabled = features?.[key] === true;
            const isUpdating = updating === key;

            return (
              <div
                key={key}
                className="flex items-center justify-between p-4 rounded-lg border border-brand-border dark:border-earth-700 hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors"
              >
                <div className="flex-1">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    {label}
                  </h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                    {description}
                  </p>
                </div>

                {/* Toggle Switch */}
                <button
                  onClick={() => handleToggleFeature(key)}
                  disabled={isUpdating}
                  aria-label={`Toggle ${label}`}
                  aria-checked={isEnabled}
                  role="switch"
                  className={`relative ml-4 inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800 ${
                    isEnabled
                      ? 'bg-brand-accent/80 hover:bg-brand-accent'
                      : 'bg-brand-dark/20 hover:bg-brand-dark/30'
                  } ${isUpdating ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white dark:bg-earth-800 shadow-lg transition-transform ${
                      isEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  >
                    {isUpdating && (
                      <Loader className="w-4 h-4 text-brand-accent animate-spin absolute inset-1" />
                    )}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Configuration Info */}
        <div className="p-4 bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg border border-brand-border dark:border-earth-700">
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
            Configuration Info
          </h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-dark/70 dark:text-brand-cream/70">
                Max Holds per Patron:
              </dt>
              <dd className="font-semibold text-brand-dark dark:text-brand-cream">
                {features?.max_holds_per_patron ?? 'N/A'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-brand-dark/70 dark:text-brand-cream/70">
                Max Checkouts per Patron:
              </dt>
              <dd className="font-semibold text-brand-dark dark:text-brand-cream">
                {features?.max_checkouts_per_patron ?? 'N/A'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-brand-dark/70 dark:text-brand-cream/70">
                Default Daily Goal (minutes):
              </dt>
              <dd className="font-semibold text-brand-dark dark:text-brand-cream">
                {features?.default_daily_goal_minutes ?? 'N/A'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Footer Info */}
        <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 pt-4 border-t border-brand-border dark:border-earth-700">
          <p>
            Note: Changes to feature flags are applied immediately across the system.
            Staff members may need to refresh their sessions to see changes reflected in
            their UI.
          </p>
        </div>
      </div>
    </Modal>
  );
};

export default StaffFeatureFlagsModal;