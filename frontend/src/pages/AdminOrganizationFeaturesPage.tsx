import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '../api/api';
import toast from 'react-hot-toast';
import { Settings, Save, RefreshCw, ChevronDown } from 'lucide-react';
import type { AgeGroupLimits, AgeGroupLimitConfig } from '../api/organization-features-api';
import { applyFeaturePreset } from '../api/organization-features-api';
import { StaffLayout } from '../components/staff/StaffLayout';
import { API_BASE } from '@/api/types'
import { useTranslation} from '@/i18n'

export default function AdminOrganizationFeaturesPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState('');
  const [formData, setFormData] = useState(features);
  const [ageGroupOpen, setAgeGroupOpen] = useState(false);
  const [applyingPreset, setApplyingPreset] = useState(false);

  const handleApplyPreset = async (preset: 'barebones' | 'full' | 'small_library') => {
    const labels: Record<string, string> = { barebones: 'Barebones ILS', full: 'All Features', small_library: 'Small Library' };
    const label = labels[preset] || preset;
    const confirmed = window.confirm(
      `Apply "${label}" preset? This will bulk-update all feature toggles.`
    );
    if (!confirmed) return;

    try {
      setApplyingPreset(true);
      await applyFeaturePreset(preset);
      await refetch();
      toast.success(t('toast.adminOrganizationFeatures.labelPresetAppliedSuccessfully', { label: label }));
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.adminOrganizationFeatures.failedToApplyPreset'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setApplyingPreset(false);
    }
  };

  useEffect(() => {
    if (features) {
      setFormData(features);
    }
  }, [features]);

  const handleToggle = (field: string) => {
    if (!formData) return;
    setFormData({ ...formData, [field]: !(formData as unknown as Record<string, unknown>)[field] });
  };

  const handleNumberChange = (field: string, value: number) => {
    if (!formData) return;
    setFormData({ ...formData, [field]: value });
  };

  const DEFAULT_AGE_GROUP_LIMITS: AgeGroupLimits = {
    juvenile: { max_checkouts: 5, max_holds: 3, checkout_duration_days: 14 },
    teen: { max_checkouts: 7, max_holds: 5, checkout_duration_days: 21 },
    adult: { max_checkouts: 10, max_holds: 10, checkout_duration_days: 28 },
    senior: { max_checkouts: 10, max_holds: 10, checkout_duration_days: 28 },
  };

  const handleAgeGroupChange = (
    group: keyof AgeGroupLimits,
    field: keyof AgeGroupLimitConfig,
    value: number
  ) => {
    if (!formData) return;
    const current = formData.age_group_limits ?? DEFAULT_AGE_GROUP_LIMITS;
    setFormData({
      ...formData,
      age_group_limits: {
        ...current,
        [group]: { ...current[group], [field]: value },
      },
    });
  };

  const handleSave = async () => {
    if (!formData) return;

    try {
      setSaving(true);
      await api.put(`${API_BASE}/organization-features`, {
        ...formData,
        reason: reason || 'Admin update via settings UI',
      });
      await refetch();
      toast.success(t('admin.adminOrganizationFeatures.organizationFeaturesUpdatedSuccessfully'));
      setReason('');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.adminOrganizationFeatures.failedToUpdateOrganizationFeatures'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !formData) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
      </div>
    );
  }

  const toggles = [
    { key: 'gamification_enabled', label: 'Gamification', description: t('admin.adminOrganizationFeatures.pointsBadgesAndAchievements') },
    { key: 'reading_programs_enabled', label: 'Reading Programs', description: 'Summer reading, challenges' },
    { key: 'board_features_enabled', label: 'Board Features', description: t('admin.adminOrganizationFeatures.boardMeetingsVotingDocuments') },
    { key: 'training_modules_enabled', label: 'Training Modules', description: 'Staff training content' },
    { key: 'community_features_enabled', label: 'Community Features', description: 'Forums, events, groups' },
    { key: 'email_notifications_enabled', label: 'Email Notifications', description: 'System-wide email notifications' },
    { key: 'ernie_sightings_enabled', label: 'Ernie Sightings', description: t('admin.adminOrganizationFeatures.funEasterEggFeature') },
    { key: 'cookie_of_week_enabled', label: t('admin.adminOrganizationFeatures.cookieOfTheWeek'), description: 'Weekly cookie spotlight' },
    { key: 'banned_books_tracking_enabled', label: 'Banned Books Tracking', description: t('admin.adminOrganizationFeatures.trackBookChallengesAndBans') },
    { key: 'patron_portal_enabled', label: 'Patron Portal', description: 'Public-facing patron interface' },
    { key: 'self_checkout_enabled', label: 'Self-Checkout', description: t('admin.adminOrganizationFeatures.allowPatronsToCheckOut') },
  ];

  return (
    <StaffLayout title="Organization Features">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Settings className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Organization Features
          </h1>
        </div>

      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <p className="text-sm text-yellow-800 dark:text-yellow-200">
          These settings affect all users library-wide. Individual user preferences may override
          some settings where applicable.
        </p>
      </div>

      {/* Feature Toggles */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Feature Toggles
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => handleApplyPreset('barebones')}
              disabled={applyingPreset}
              className="px-3 py-1.5 text-sm bg-earth-200 dark:bg-earth-700 hover:bg-earth-300 dark:hover:bg-earth-600 text-earth-900 dark:text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {applyingPreset ? 'Applying...' : 'Barebones ILS'}
            </button>
            <button
              onClick={() => handleApplyPreset('small_library')}
              disabled={applyingPreset}
              className="px-3 py-1.5 text-sm bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {applyingPreset ? 'Applying...' : 'Small Library'}
            </button>
            <button
              onClick={() => handleApplyPreset('full')}
              disabled={applyingPreset}
              className="px-3 py-1.5 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {applyingPreset ? 'Applying...' : 'All Features'}
            </button>
          </div>
        </div>

        {toggles.map(({ key, label, description }) => (
          <div key={key} className="flex items-center justify-between py-3 border-b border-earth-200 dark:border-earth-700 last:border-0">
            <div>
              <h3 className="font-medium text-earth-900 dark:text-white">{label}</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300">{description}</p>
            </div>
            <button
              onClick={() => handleToggle(key)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                (formData as unknown as Record<string, unknown>)[key]
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  (formData as unknown as Record<string, unknown>)[key] ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {/* Numeric Configurations */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <h2 className="text-xl font-semibold text-earth-900 dark:text-white mb-4">
          Limits & Defaults
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Daily Goal (minutes)
            </label>
            <input
              type="number"
              min="0"
              max="480"
              value={formData.default_daily_goal_minutes}
              onChange={(e) =>
                handleNumberChange('default_daily_goal_minutes', parseInt(e.target.value))
              }
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Max Holds per Patron
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={formData.max_holds_per_patron}
              onChange={(e) =>
                handleNumberChange('max_holds_per_patron', parseInt(e.target.value))
              }
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Max Checkouts per Patron
            </label>
            <input
              type="number"
              min="1"
              max="20"
              value={formData.max_checkouts_per_patron}
              onChange={(e) =>
                handleNumberChange('max_checkouts_per_patron', parseInt(e.target.value))
              }
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Age-Group Circulation Limits */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <button
          type="button"
          onClick={() => setAgeGroupOpen(!ageGroupOpen)}
          className="w-full flex items-center justify-between"
        >
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Age-Group Circulation Limits
          </h2>
          <ChevronDown
            className={`w-5 h-5 text-earth-600 transition-transform ${
              ageGroupOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        <p className="text-sm text-earth-600 dark:text-earth-300">
          Override checkout and hold limits per age group. When set, these take priority over role-based limits for patrons with a date of birth on file.
        </p>

        {ageGroupOpen && (
          <div className="space-y-6 pt-2">
            {([
              { key: 'juvenile' as const, label: 'Juvenile', ages: '0\u201312' },
              { key: 'teen' as const, label: 'Teen', ages: '13\u201317' },
              { key: 'adult' as const, label: 'Adult', ages: '18\u201364' },
              { key: 'senior' as const, label: 'Senior', ages: '65+' },
            ]).map(({ key, label, ages }) => {
              const limits = (formData.age_group_limits ?? DEFAULT_AGE_GROUP_LIMITS)[key];
              return (
                <div key={key} className="border border-earth-200 dark:border-earth-700 rounded-lg p-4">
                  <h3 className="font-medium text-earth-900 dark:text-white mb-3">
                    {label} <span className="text-sm font-normal text-earth-600">({ages})</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                        Max Checkouts
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={limits.max_checkouts}
                        onChange={(e) =>
                          handleAgeGroupChange(key, 'max_checkouts', parseInt(e.target.value) || 1)
                        }
                        className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                        Max Holds
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={limits.max_holds}
                        onChange={(e) =>
                          handleAgeGroupChange(key, 'max_holds', parseInt(e.target.value) || 1)
                        }
                        className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                        Loan Period (days)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={limits.checkout_duration_days}
                        onChange={(e) =>
                          handleAgeGroupChange(key, 'checkout_duration_days', parseInt(e.target.value) || 1)
                        }
                        className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reason & Save */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
            Reason for Changes (optional)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('admin.adminOrganizationFeatures.describeWhyYouReMaking')}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            rows={3}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          {saving ? (
            <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
      </div>
    </StaffLayout>
  );
}