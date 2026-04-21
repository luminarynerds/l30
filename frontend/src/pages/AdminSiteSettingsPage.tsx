import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react';
import api from '../api/api';
import toast from 'react-hot-toast';
import { Settings, Save, RefreshCw, BookOpen, DollarSign, Clock, Users, Bell, Layers } from 'lucide-react';
import { AdminShell } from '../components/shells';
import { API_BASE } from '@/api/types'
import { useTranslation} from '@/i18n'

interface SystemSettings {
  id: number;
  library_system_id: number;
  // Circulation policies
  default_loan_period_days: number;
  default_renewal_limit: number;
  default_hold_limit: number;
  default_checkout_limit: number;
  // Fine policies
  default_overdue_fine_per_day: string;
  default_max_fine: string;
  grace_period_days: number;
  fine_free_juvenile: boolean;
  // Lost item policies
  lost_item_threshold_days: number;
  default_replacement_cost: string;
  processing_fee: string;
  // Hold policies
  hold_pickup_days: number;
  allow_hold_on_available: boolean;
  // Transit policies
  transit_time_estimate_days: number;
  auto_approve_transit: boolean;
  // Patron policies
  require_address_verification: boolean;
  allow_self_registration: boolean;
  card_expiry_years: number;
  // Age transition settings
  age_transition_threshold: number;
  auto_transition_enabled: boolean;
  forgive_reading_minutes_on_transition: boolean;
  // Notification settings
  overdue_notice_days: number[] | null;
  courtesy_notice_days: number;
  // Feature flags
  enable_floating_collections: boolean;
  enable_reciprocal_borrowing: boolean;
  enable_self_checkout: boolean;
  updated_at: string | null;
}

interface LibrarySystem {
  id: number;
  code: string;
  name: string;
}

export default function AdminSiteSettingsPage() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [systems, setSystems] = useState<LibrarySystem[]>([]);
  const [selectedSystemId, setSelectedSystemId] = useState<number | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [overdueNoticeDaysInput, setOverdueNoticeDaysInput] = useState('');

  useEffect(() => {
    loadSystems();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedSystemId) {
      loadSettings(selectedSystemId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSystemId]);

  const loadSystems = async () => {
    try {
      const data = await api.get<LibrarySystem[]>(`${API_BASE}/branches/systems`);
      setSystems(data);
      if (data.length > 0) {
        setSelectedSystemId(data[0]!.id);
      }
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('admin.adminSiteSettings.failedToLoadLibrarySystems'));
    }
  };

  const loadSettings = async (systemId: number) => {
    try {
      setLoading(true);
      const data = await api.get<SystemSettings>(`${API_BASE}/branches/systems/${systemId}/settings`);
      setSettings(data);
      setOverdueNoticeDaysInput(
        data.overdue_notice_days?.join(', ') || '1, 7, 14, 21'
      );
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('admin.adminSiteSettings.failedToLoadSystemSettings'));
    } finally {
      setLoading(false);
    }
  };

  const handleNumberChange = (field: keyof SystemSettings, value: string) => {
    if (!settings) return;
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setSettings({ ...settings, [field]: numValue });
    }
  };

  const handleDecimalChange = (field: keyof SystemSettings, value: string) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  };

  const handleBooleanChange = (field: keyof SystemSettings) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: !settings[field] });
  };

  const handleSave = async () => {
    if (!settings || !selectedSystemId) return;

    try {
      setSaving(true);

      // Parse overdue notice days
      const overdueNoticeDays = overdueNoticeDaysInput
        .split(',')
        .map(s => parseInt(s.trim()))
        .filter(n => !isNaN(n));

      const payload = {
        ...settings,
        overdue_notice_days: overdueNoticeDays.length > 0 ? overdueNoticeDays : null,
      };

      await api.patch(`${API_BASE}/branches/systems/${selectedSystemId}/settings`, payload);
      toast.success(t('admin.adminSiteSettings.siteSettingsUpdatedSuccessfully'));
      await loadSettings(selectedSystemId);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminSiteSettings.failedToUpdateSettings'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Site Settings"
      subtitle="Circulation policies, fines, holds, and system-wide defaults"
      icon={<Settings className="w-8 h-8 text-yellow-600" />}
      loading={loading || !settings}
      actions={
        systems.length > 1 ? (
          <select
            value={selectedSystemId || ''}
            onChange={(e) => setSelectedSystemId(parseInt(e.target.value))}
            className="px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
          >
            {systems.map((system) => (
              <option key={system.id} value={system.id}>
                {system.name}
              </option>
            ))}
          </select>
        ) : undefined
      }
      maxWidth="max-w-5xl"
    >
      {settings && <div className="space-y-6">
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <p className="text-sm text-yellow-800 dark:text-yellow-200">
          These settings control circulation policies, fines, holds, and other system-wide defaults.
          Branch-specific settings can override these values where applicable.
        </p>
      </div>

      {/* Circulation Policies */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-yellow-600" />
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Circulation Policies
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Default Loan Period (days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={settings.default_loan_period_days}
              onChange={(e) => handleNumberChange('default_loan_period_days', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Renewal Limit
            </label>
            <input
              type="number"
              min="0"
              max="10"
              value={settings.default_renewal_limit}
              onChange={(e) => handleNumberChange('default_renewal_limit', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Hold Limit
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={settings.default_hold_limit}
              onChange={(e) => handleNumberChange('default_hold_limit', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Checkout Limit
            </label>
            <input
              type="number"
              min="1"
              max="200"
              value={settings.default_checkout_limit}
              onChange={(e) => handleNumberChange('default_checkout_limit', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Fine Policies */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <DollarSign className="w-5 h-5 text-yellow-600" />
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Fine Policies
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Overdue Fine per Day ($)
            </label>
            <input
              type="number"
              min="0"
              max="10"
              step="0.01"
              value={settings.default_overdue_fine_per_day}
              onChange={(e) => handleDecimalChange('default_overdue_fine_per_day', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Maximum Fine ($)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={settings.default_max_fine}
              onChange={(e) => handleDecimalChange('default_max_fine', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Grace Period (days)
            </label>
            <input
              type="number"
              min="0"
              max="30"
              value={settings.grace_period_days}
              onChange={(e) => handleNumberChange('grace_period_days', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div className="flex items-center pt-6">
            <button
              type="button"
              role="switch" aria-checked={settings.fine_free_juvenile} aria-label="Fine-free for juveniles" onClick={() => handleBooleanChange('fine_free_juvenile')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.fine_free_juvenile
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.fine_free_juvenile ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Fine-free for juveniles</span>
          </div>
        </div>
      </div>

      {/* Lost Item Policies */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-yellow-600" />
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Lost Item Policies
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Days Until Lost
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={settings.lost_item_threshold_days}
              onChange={(e) => handleNumberChange('lost_item_threshold_days', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSiteSettings.daysOverdueBeforeMarkedLost')}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Default Replacement Cost ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.default_replacement_cost}
              onChange={(e) => handleDecimalChange('default_replacement_cost', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Processing Fee ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.processing_fee}
              onChange={(e) => handleDecimalChange('processing_fee', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Hold & Transit Policies */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-5 h-5 text-yellow-600" />
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Hold & Transit Policies
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Hold Pickup Days
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={settings.hold_pickup_days}
              onChange={(e) => handleNumberChange('hold_pickup_days', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSiteSettings.daysHoldIsAvailableFor')}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Transit Time Estimate (days)
            </label>
            <input
              type="number"
              min="1"
              max="14"
              value={settings.transit_time_estimate_days}
              onChange={(e) => handleNumberChange('transit_time_estimate_days', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div className="flex items-center pt-6">
            <button
              type="button"
              role="switch" aria-checked={settings.allow_hold_on_available} aria-label="Allow holds on available items" onClick={() => handleBooleanChange('allow_hold_on_available')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.allow_hold_on_available
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.allow_hold_on_available ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">{t('admin.adminSiteSettings.allowHoldsOnAvailableItems')}</span>
          </div>

          <div className="flex items-center pt-6">
            <button
              type="button"
              role="switch" aria-checked={settings.auto_approve_transit} aria-label="Auto-approve transit requests" onClick={() => handleBooleanChange('auto_approve_transit')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.auto_approve_transit
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.auto_approve_transit ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Auto-approve transit requests</span>
          </div>
        </div>
      </div>

      {/* Patron Policies */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-yellow-600" />
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Patron Policies
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Card Expiry (years)
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={settings.card_expiry_years}
              onChange={(e) => handleNumberChange('card_expiry_years', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Age Transition Threshold
            </label>
            <input
              type="number"
              min="13"
              max="21"
              value={settings.age_transition_threshold}
              onChange={(e) => handleNumberChange('age_transition_threshold', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSiteSettings.ageWhenChildAccountsBecome')}</p>
          </div>

          <div className="flex items-center pt-6">
            <button
              type="button"
              role="switch" aria-checked={settings.require_address_verification} aria-label="Require address verification" onClick={() => handleBooleanChange('require_address_verification')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.require_address_verification
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.require_address_verification ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require address verification</span>
          </div>

          <div className="flex items-center pt-6">
            <button
              type="button"
              role="switch" aria-checked={settings.allow_self_registration} aria-label="Allow self-registration" onClick={() => handleBooleanChange('allow_self_registration')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.allow_self_registration
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.allow_self_registration ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow self-registration</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
          <div className="flex items-center">
            <button
              type="button"
              role="switch" aria-checked={settings.auto_transition_enabled} aria-label="Auto-transition child to adult" onClick={() => handleBooleanChange('auto_transition_enabled')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.auto_transition_enabled
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.auto_transition_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">{t('admin.adminSiteSettings.autoTransitionChildToAdult')}</span>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              role="switch" aria-checked={settings.forgive_reading_minutes_on_transition} aria-label="Forgive reading minutes on transition" onClick={() => handleBooleanChange('forgive_reading_minutes_on_transition')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.forgive_reading_minutes_on_transition
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.forgive_reading_minutes_on_transition ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">{t('admin.adminSiteSettings.forgiveReadingMinutesOnTransition')}</span>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-5 h-5 text-yellow-600" />
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
            Notification Settings
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Courtesy Notice (days before due)
            </label>
            <input
              type="number"
              min="1"
              max="14"
              value={settings.courtesy_notice_days}
              onChange={(e) => handleNumberChange('courtesy_notice_days', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Overdue Notice Days (comma-separated)
            </label>
            <input
              type="text"
              value={overdueNoticeDaysInput}
              onChange={(e) => setOverdueNoticeDaysInput(e.target.value)}
              placeholder={t('placeholder.adminSiteSettings.171421')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSiteSettings.daysAfterDueDateTo')}</p>
          </div>
        </div>
      </div>

      {/* Feature Toggles */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
        <h2 className="text-xl font-semibold text-earth-900 dark:text-white mb-4">
          Feature Toggles
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-between py-3 border-b border-earth-200 dark:border-earth-700 md:border-b-0">
            <div>
              <h3 className="font-medium text-earth-900 dark:text-white">Self-Checkout</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSiteSettings.allowPatronsToSelfCheckout')}</p>
            </div>
            <button
              type="button"
              role="switch" aria-checked={settings.enable_self_checkout} aria-label="Self-Checkout" onClick={() => handleBooleanChange('enable_self_checkout')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.enable_self_checkout
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.enable_self_checkout ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-earth-200 dark:border-earth-700 md:border-b-0">
            <div>
              <h3 className="font-medium text-earth-900 dark:text-white">Floating Collections</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSiteSettings.itemsStayAtReturnBranch')}</p>
            </div>
            <button
              type="button"
              role="switch" aria-checked={settings.enable_floating_collections} aria-label="Floating Collections" onClick={() => handleBooleanChange('enable_floating_collections')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.enable_floating_collections
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.enable_floating_collections ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <h3 className="font-medium text-earth-900 dark:text-white">Reciprocal Borrowing</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300">Allow consortium borrowing</p>
            </div>
            <button
              type="button"
              role="switch" aria-checked={settings.enable_reciprocal_borrowing} aria-label="Reciprocal Borrowing" onClick={() => handleBooleanChange('enable_reciprocal_borrowing')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.enable_reciprocal_borrowing
                  ? 'bg-yellow-600'
                  : 'bg-earth-200 dark:bg-earth-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  settings.enable_reciprocal_borrowing ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
        >
          {saving ? (
            <RefreshCw className="w-5 h-5 motion-safe:animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
      </div>}
    </AdminShell>
  );
}