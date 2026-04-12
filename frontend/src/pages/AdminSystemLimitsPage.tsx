import * as Sentry from "@sentry/browser"
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Settings, Save, RefreshCw, AlertTriangle, ChevronDown, ChevronUp,
  Users, BookOpen, Clock, Shield, Loader2, Info
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface SystemLimitsConfig {
  // Age & Compliance
  coppa_age_threshold: number;
  age_transition_threshold: number;

  // Circulation Limits
  quiz_passing_threshold: number;
  card_expiration_grace_period_days: number;

  // Inactive Accounts
  inactive_account_threshold_days: number;

  // Content Limits
  claims_returned_review_period_days: number;
}

interface LimitConfig {
  key: string;
  label: string;
  currentValue: number;
  minValue: number;
  maxValue: number;
  unit: string;
  impact: string;
  examples: string[];
}

interface ExpandedSections {
  [key: string]: boolean;
}

export default function AdminSystemLimitsPage() {
  const { t } = useTranslation()

  const systemLimitsConfigs: Record<string, LimitConfig> = useMemo(() => ({
    coppa_age_threshold: {
      key: 'coppa_age_threshold',
      label: 'COPPA Age Threshold',
      currentValue: 13,
      minValue: 13,
      maxValue: 18,
      unit: 'years',
      impact: 'Determines the age at which users require parental consent. This is set by U.S. federal law (COPPA) and should not be changed.',
      examples: [
        'Users under this age require parental consent forms',
        'Account creation flow changes based on this threshold',
        'Data collection policies differ for users below this age'
      ]
    },
    age_transition_threshold: {
      key: 'age_transition_threshold',
      label: 'Age Transition Threshold',
      currentValue: 18,
      minValue: 13,
      maxValue: 25,
      unit: 'years',
      impact: 'Age at which juvenile accounts transition to adult accounts. Triggers material availability changes and policy updates.',
      examples: [
        'Juvenile patron automatically transitions to adult account',
        'Access to mature materials becomes available',
        'Circulation limits may increase to adult limits'
      ]
    },
    quiz_passing_threshold: {
      key: 'quiz_passing_threshold',
      label: 'Quiz Passing Threshold',
      currentValue: 70,
      minValue: 50,
      maxValue: 100,
      unit: '%',
      impact: 'Minimum percentage score required to pass learning quizzes and complete courses. Affects badge and achievement unlocking.',
      examples: [
        'User must score >= 70% to receive completion certificate',
        'Affects patron achievement tracking',
        'Low scores trigger optional retakes for learning paths'
      ]
    },
    card_expiration_grace_period_days: {
      key: 'card_expiration_grace_period_days',
      label: t('admin.adminSystemLimits.cardExpirationGracePeriod'),
      currentValue: 30,
      minValue: 0,
      maxValue: 180,
      unit: 'days',
      impact: 'Number of days after card expiration during which patrons can still use their library card.',
      examples: [
        'Card expires but patron has 30 days to renew and continue using services',
        'No fines or holds placed during grace period',
        'Services disabled if card expires AND grace period elapses'
      ]
    },
    inactive_account_threshold_days: {
      key: 'inactive_account_threshold_days',
      label: 'Inactive Account Threshold',
      currentValue: 365,
      minValue: 90,
      maxValue: 1825,
      unit: 'days',
      impact: 'Time of inactivity (no logins, checkouts, or account updates) before account is marked for cleanup. Affects data retention policies.',
      examples: [
        'Accounts with no activity in 365 days flagged in admin reports',
        'Patron receives warning email before account is archived',
        'Historical circulation data retained per compliance policies'
      ]
    },
    claims_returned_review_period_days: {
      key: 'claims_returned_review_period_days',
      label: t('admin.adminSystemLimits.claimsReturnedReviewPeriod'),
      currentValue: 14,
      minValue: 3,
      maxValue: 90,
      unit: 'days',
      impact: 'Time window for staff to review and investigate patron claims of item returns before marking item as lost.',
      examples: [
        'Patron claims they returned an item - staff has 14 days to verify',
        'Automated system checks for returned items within this period',
        'Items marked lost only after review period ends with no return confirmation'
      ]
    }
  }), [t]);

  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedSections, setExpandedSections] = useState<ExpandedSections>({
    age_compliance: true,
    circulation: false,
    inactive: false,
    content: false
  });

  const [limits, setLimits] = useState<SystemLimitsConfig>({
    coppa_age_threshold: 13,
    age_transition_threshold: 18,
    quiz_passing_threshold: 70,
    card_expiration_grace_period_days: 30,
    inactive_account_threshold_days: 365,
    claims_returned_review_period_days: 14
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/');
      return;
    }
    fetchLimits();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, navigate]);

  const fetchLimits = async () => {
    setLoading(true);
    try {
      // Fetch from organization features endpoint
      const response = await api.get(`${API_BASE}/organization-features`);

      // Extract the limits from the response
      const data = response.data || response;
      const extractedLimits: SystemLimitsConfig = {
        coppa_age_threshold: data.coppa_age_threshold ?? 13,
        age_transition_threshold: data.age_transition_threshold ?? 18,
        quiz_passing_threshold: data.quiz_passing_threshold ?? 70,
        card_expiration_grace_period_days: data.card_expiration_grace_period_days ?? 30,
        inactive_account_threshold_days: data.inactive_account_threshold_days ?? 365,
        claims_returned_review_period_days: data.claims_returned_review_period_days ?? 14
      };

      setLimits(extractedLimits);
      setErrors({});
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('admin.adminSystemLimits.failedToLoadSystemLimits'));
    } finally {
      setLoading(false);
    }
  };

  const validateValue = (key: string, value: number): string => {
    const config = systemLimitsConfigs[key];
    if (!config) return '';

    if (isNaN(value)) return 'Please enter a valid number';
    if (value < config.minValue) return `Minimum value is ${config.minValue}`;
    if (value > config.maxValue) return `Maximum value is ${config.maxValue}`;

    // COPPA threshold cannot be changed
    if (key === 'coppa_age_threshold' && value !== 13) {
      return 'COPPA age threshold is regulated by U.S. federal law and cannot be changed';
    }

    return '';
  };

  const handleValueChange = (key: string, value: number) => {
    const error = validateValue(key, value);

    setLimits(prev => ({
      ...prev,
      [key]: value
    }));

    if (error) {
      setErrors(prev => ({ ...prev, [key]: error }));
    } else {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[key];
        return newErrors;
      });
    }
  };

  const handleSave = async () => {
    // Validate all values
    const newErrors: Record<string, string> = {};
    Object.keys(limits).forEach(key => {
      const error = validateValue(key, limits[key as keyof SystemLimitsConfig]);
      if (error) {
        newErrors[key] = error;
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error(t('admin.adminSystemLimits.pleaseFixValidationErrorsBefore'));
      return;
    }

    setSaving(true);
    try {
      await api.patch(`${API_BASE}/organization-features`, limits);
      toast.success(t('admin.adminSystemLimits.systemLimitsUpdatedSuccessfully'));
      await fetchLimits();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminSystemLimits.failedToUpdateSystemLimits'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const renderLimitInput = (config: LimitConfig | undefined) => {
    if (!config) return null;
    const key = config.key as keyof SystemLimitsConfig;
    const value = limits[key];
    const error = errors[key];
    const isReadOnly = key === 'coppa_age_threshold';

    return (
      <div key={key} className="mb-6 pb-6 border-b border-lsc-border dark:border-earth-700 last:border-b-0 last:mb-0 last:pb-0">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Left column: Input and constraints */}
          <div>
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {config.label}
              {isReadOnly && (
                <span className="ml-2 text-xs font-normal text-red-600 dark:text-red-400">
                  (Read-only - Regulated by Law)
                </span>
              )}
            </label>
            <input
              type="number"
              value={value}
              onChange={(e) => handleValueChange(key, parseFloat(e.target.value))}
              disabled={saving || isReadOnly}
              min={config.minValue}
              max={config.maxValue}
              className={`w-full px-4 py-2 border rounded-lg mb-2 font-semibold text-lg transition-colors
                ${error
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                  : 'border-lsc-border dark:border-earth-700'
                }
                disabled:opacity-50 disabled:cursor-not-allowed
                text-lsc-dark dark:text-lsc-cream bg-lsc-white dark:bg-lsc-brown`}
            />

            {error && (
              <div className="flex items-start gap-2 text-red-600 dark:text-red-400 text-sm mb-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
              <p>
                <strong>Current:</strong> {value} {config.unit}
              </p>
              <p>
                <strong>Range:</strong> {config.minValue} - {config.maxValue} {config.unit}
              </p>
            </div>
          </div>

          {/* Right column: Impact and examples */}
          <div>
            <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 h-full">
              <div className="flex items-start gap-2 mb-3">
                <Info className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 text-sm mb-2">
                    Impact
                  </p>
                  <p className="text-earth-800 dark:text-lsc-orange-light text-sm mb-3">
                    {config.impact}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-earth-800 rounded p-3">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs mb-2">
                  Examples of Affected Users/Behavior:
                </p>
                <ul className="text-xs text-lsc-dark/80 dark:text-lsc-cream/80 space-y-1">
                  {config.examples.map((example, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-lsc-orange dark:text-lsc-orange-light flex-shrink-0">•</span>
                      <span>{example}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const SectionButton = ({
    sectionKey,
    icon: Icon,
    title,
    description
  }: {
    sectionKey: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    icon: React.ComponentType<any>;
    title: string;
    description: string;
  }) => {
    const isExpanded = expandedSections[sectionKey];
    return (
      <button
        onClick={() => toggleSection(sectionKey)}
        className="w-full px-6 py-4 flex items-center justify-between text-left bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/50 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1">
          <Icon className="h-5 w-5 text-lsc-dark dark:text-lsc-cream flex-shrink-0" />
          <div className="text-left">
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{description}</p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0" />
        )}
      </button>
    );
  };

  if (loading) {
    return (
      <StaffLayout title="System Limits">
        <div className="container mx-auto py-8 px-4 max-w-6xl">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
          </div>
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="System Limits">
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3 mb-2">
            <Settings className="h-8 w-8" />
            System Limits Configuration
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            Library-wide threshold configurations for age compliance, circulation policies, and content management
          </p>
        </div>

        {/* Compliance Warning Banner */}
        <div className="mb-8 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-100 mb-1">
              Compliance Notice
            </p>
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Changes to system limits have library-wide implications for legal compliance, patron services, and material availability.
              COPPA age thresholds are regulated by U.S. federal law and cannot be modified. Carefully review the impact section
              before changing any thresholds. Consider notifying stakeholders of significant changes.
            </p>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          {/* Age & Compliance Section */}
          <div>
            <SectionButton
              sectionKey="age_compliance"
              icon={Shield}
              title="Age & Compliance"
              description="COPPA and age transition thresholds"
            />
            {expandedSections.age_compliance && (
              <div className="bg-lsc-white dark:bg-earth-800 border border-t-0 border-lsc-border dark:border-earth-700 rounded-b-lg p-6">
                {renderLimitInput(systemLimitsConfigs.coppa_age_threshold)}
                {renderLimitInput(systemLimitsConfigs.age_transition_threshold)}
              </div>
            )}
          </div>

          {/* Circulation Limits Section */}
          <div>
            <SectionButton
              sectionKey="circulation"
              icon={BookOpen}
              title="Circulation Limits"
              description="Quiz passing and card expiration policies"
            />
            {expandedSections.circulation && (
              <div className="bg-lsc-white dark:bg-earth-800 border border-t-0 border-lsc-border dark:border-earth-700 rounded-b-lg p-6">
                {renderLimitInput(systemLimitsConfigs.quiz_passing_threshold)}
                {renderLimitInput(systemLimitsConfigs.card_expiration_grace_period_days)}
              </div>
            )}
          </div>

          {/* Inactive Accounts Section */}
          <div>
            <SectionButton
              sectionKey="inactive"
              icon={Users}
              title="Inactive Accounts"
              description="Account cleanup and data retention thresholds"
            />
            {expandedSections.inactive && (
              <div className="bg-lsc-white dark:bg-earth-800 border border-t-0 border-lsc-border dark:border-earth-700 rounded-b-lg p-6">
                {renderLimitInput(systemLimitsConfigs.inactive_account_threshold_days)}
              </div>
            )}
          </div>

          {/* Content Limits Section */}
          <div>
            <SectionButton
              sectionKey="content"
              icon={Clock}
              title="Content Limits"
              description="Review periods and content management"
            />
            {expandedSections.content && (
              <div className="bg-lsc-white dark:bg-earth-800 border border-t-0 border-lsc-border dark:border-earth-700 rounded-b-lg p-6">
                {renderLimitInput(systemLimitsConfigs.claims_returned_review_period_days)}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 sticky bottom-0 bg-lsc-cream dark:bg-earth-900 p-4 rounded-lg border border-lsc-border dark:border-earth-700">
          <button
            onClick={handleSave}
            disabled={saving || Object.keys(errors).length > 0}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>

          <button
            onClick={fetchLimits}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700 disabled:opacity-50 transition-colors font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Discard Changes
          </button>

          {Object.keys(errors).length > 0 && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 ml-auto">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-semibold">{Object.keys(errors).length} validation error(s)</span>
            </div>
          )}
        </div>
      </div>
    </StaffLayout>
  );
}