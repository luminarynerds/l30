import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Wallet,
  Save,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Shield,
  User,
  Calendar,
  Info,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface FinancialConfig {
  // Fine Policies
  daily_fine_rate: number;
  max_fine_per_user: number;
  grace_period_days: number;
  suspension_days: number;

  // Damage Charges
  damage_charge_none: number;
  damage_charge_minor: number;
  damage_charge_moderate: number;
  damage_charge_major: number;
  damage_charge_destroyed: number;

  // Lost Items
  lost_item_replacement_cost: number;
  lost_item_processing_fee: number;
  lost_item_threshold_days: number;

  // Claims & Limits
  max_claims_per_patron_per_year: number;
}

interface AuditEntry {
  timestamp: string;
  updated_by: string;
  changes: {
    field: string;
    before: string | number;
    after: string | number;
  }[];
}

const DEFAULT_FINANCIAL_CONFIG: FinancialConfig = {
  daily_fine_rate: 0.25,
  max_fine_per_user: 10.00,
  grace_period_days: 1,
  suspension_days: 30,
  damage_charge_none: 0.00,
  damage_charge_minor: 5.00,
  damage_charge_moderate: 15.00,
  damage_charge_major: 25.00,
  damage_charge_destroyed: 50.00,
  lost_item_replacement_cost: 20.00,
  lost_item_processing_fee: 5.00,
  lost_item_threshold_days: 14,
  max_claims_per_patron_per_year: 3,
};

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const parseCurrency = (value: string): number => {
  return parseFloat(value.replace(/[^0-9.-]+/g, ''));
};

interface FieldConfig {
  key: keyof FinancialConfig;
  label: string;
  description: string;
  type: 'currency' | 'number';
  min: number;
  max: number;
  step: number;
  section: 'fines' | 'damage' | 'lost' | 'claims';
}

const getFieldConfigs = (t: (key: string) => string): FieldConfig[] => [
  // Fine Policies
  {
    key: 'daily_fine_rate',
    label: 'Daily Fine Rate',
    description: t('admin.adminFinancialConfig.fineChargedPerDayFor'),
    type: 'currency',
    min: 0,
    max: 10,
    step: 0.01,
    section: 'fines',
  },
  {
    key: 'max_fine_per_user',
    label: t('admin.adminFinancialConfig.maximumFinePerUser'),
    description: t('admin.adminFinancialConfig.maximumFineAmountThatCan'),
    type: 'currency',
    min: 0,
    max: 1000,
    step: 0.01,
    section: 'fines',
  },
  {
    key: 'grace_period_days',
    label: 'Grace Period',
    description: t('admin.adminFinancialConfig.daysBeforeFinesAreApplied'),
    type: 'number',
    min: 0,
    max: 30,
    step: 1,
    section: 'fines',
  },
  {
    key: 'suspension_days',
    label: 'Suspension Duration',
    description: t('admin.adminFinancialConfig.daysPatronIsSuspendedFor'),
    type: 'number',
    min: 1,
    max: 365,
    step: 1,
    section: 'fines',
  },
  // Damage Charges
  {
    key: 'damage_charge_none',
    label: 'No Damage Charge',
    description: t('admin.adminFinancialConfig.chargeWhenItemHasNo'),
    type: 'currency',
    min: 0,
    max: 100,
    step: 0.01,
    section: 'damage',
  },
  {
    key: 'damage_charge_minor',
    label: 'Minor Damage Charge',
    description: t('admin.adminFinancialConfig.chargeForMinorWearLoose'),
    type: 'currency',
    min: 0,
    max: 100,
    step: 0.01,
    section: 'damage',
  },
  {
    key: 'damage_charge_moderate',
    label: 'Moderate Damage Charge',
    description: t('admin.adminFinancialConfig.chargeForModerateDamageWater'),
    type: 'currency',
    min: 0,
    max: 100,
    step: 0.01,
    section: 'damage',
  },
  {
    key: 'damage_charge_major',
    label: 'Major Damage Charge',
    description: t('admin.adminFinancialConfig.chargeForMajorDamageBinding'),
    type: 'currency',
    min: 0,
    max: 500,
    step: 0.01,
    section: 'damage',
  },
  {
    key: 'damage_charge_destroyed',
    label: 'Destroyed Item Charge',
    description: t('admin.adminFinancialConfig.chargeWhenItemIsEffectively'),
    type: 'currency',
    min: 0,
    max: 500,
    step: 0.01,
    section: 'damage',
  },
  // Lost Items
  {
    key: 'lost_item_replacement_cost',
    label: 'Replacement Cost',
    description: t('admin.adminFinancialConfig.costToReplaceALost'),
    type: 'currency',
    min: 0,
    max: 1000,
    step: 0.01,
    section: 'lost',
  },
  {
    key: 'lost_item_processing_fee',
    label: 'Processing Fee',
    description: t('admin.adminFinancialConfig.administrativeFeeForProcessingLost'),
    type: 'currency',
    min: 0,
    max: 100,
    step: 0.01,
    section: 'lost',
  },
  {
    key: 'lost_item_threshold_days',
    label: 'Lost Item Threshold',
    description: t('admin.adminFinancialConfig.daysOverdueBeforeItemIs'),
    type: 'number',
    min: 1,
    max: 365,
    step: 1,
    section: 'lost',
  },
  // Claims & Limits
  {
    key: 'max_claims_per_patron_per_year',
    label: t('admin.adminFinancialConfig.maxClaimsPerPatronPer'),
    description: t('admin.adminFinancialConfig.maximumNumberOfDamageLoss'),
    type: 'number',
    min: 0,
    max: 100,
    step: 1,
    section: 'claims',
  },
];

const getSections = (t: (key: string) => string) => [
  {
    id: 'fines',
    label: 'Fine Policies',
    icon: TrendingUp,
    description: t('admin.adminFinancialConfig.configureFinesForOverdueItems'),
  },
  {
    id: 'damage',
    label: 'Damage Charges',
    icon: AlertCircle,
    description: t('admin.adminFinancialConfig.setChargesBasedOnItem'),
  },
  {
    id: 'lost',
    label: 'Lost Items',
    icon: Shield,
    description: t('admin.adminFinancialConfig.configureCostsForLostAnd'),
  },
  {
    id: 'claims',
    label: 'Claims & Limits',
    icon: User,
    description: t('admin.adminFinancialConfig.setPatronClaimLimitsAnd'),
  },
];

export default function AdminFinancialConfigPage() {
  const { t } = useTranslation()
  const FIELD_CONFIGS = getFieldConfigs(t)
  const SECTIONS = getSections(t)
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState('');
  const [config, setConfig] = useState<FinancialConfig>(DEFAULT_FINANCIAL_CONFIG);
  const [beforeConfig, setBeforeConfig] = useState<FinancialConfig>(DEFAULT_FINANCIAL_CONFIG);
  const [auditHistory, setAuditHistory] = useState<AuditEntry[]>([]);
  const [showAudit, setShowAudit] = useState(false);

  useEffect(() => {
    if (features?.configuration) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const financialConfig = (features.configuration as any)?.financial || DEFAULT_FINANCIAL_CONFIG;
      setConfig(financialConfig);
      setBeforeConfig(JSON.parse(JSON.stringify(financialConfig)));
    }
  }, [features]);

  useEffect(() => {
    if (features?.configuration) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const auditLog = (features.configuration as any)?.audit_history || [];
      setAuditHistory(auditLog);
    }
  }, [features]);

  const handleFieldChange = (key: keyof FinancialConfig, value: string) => {
    const fieldConfig = FIELD_CONFIGS.find(f => f.key === key);
    if (!fieldConfig) return;

    let numValue: number;
    if (fieldConfig.type === 'currency') {
      numValue = parseCurrency(value);
    } else {
      numValue = parseFloat(value);
    }

    // Apply constraints
    if (isNaN(numValue)) numValue = beforeConfig[key];
    if (numValue < fieldConfig.min) numValue = fieldConfig.min;
    if (numValue > fieldConfig.max) numValue = fieldConfig.max;

    setConfig(prev => ({
      ...prev,
      [key]: numValue,
    }));
  };

  const getChangedFields = (): { [key: string]: { before: number; after: number } } => {
    const changed: { [key: string]: { before: number; after: number } } = {};
    Object.keys(config).forEach(key => {
      const typedKey = key as keyof FinancialConfig;
      if (config[typedKey] !== beforeConfig[typedKey]) {
        changed[key] = {
          before: beforeConfig[typedKey],
          after: config[typedKey],
        };
      }
    });
    return changed;
  };

  const hasChanges = Object.keys(getChangedFields()).length > 0;

  const handleSave = async () => {
    try {
      if (!hasChanges) {
        toast.error(t('admin.adminFinancialConfig.noChangesToSave'));
        return;
      }

      setSaving(true);
      const changes = getChangedFields();

      // Create audit entry
      const auditEntry: AuditEntry = {
        timestamp: new Date().toISOString(),
        updated_by: features?.updated_by_id ? `User ${features.updated_by_id}` : 'Unknown',
        changes: Object.entries(changes).map(([field, { before, after }]) => ({
          field,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          before: FIELD_CONFIGS.find(f => f.key === field as any)?.type === 'currency'
            ? formatCurrency(before)
            : before.toString(),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          after: FIELD_CONFIGS.find(f => f.key === field as any)?.type === 'currency'
            ? formatCurrency(after)
            : after.toString(),
        })),
      };

      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          financial: config,
          audit_history: [auditEntry, ...(auditHistory.slice(0, 99))], // Keep last 100 entries
        },
        reason: reason || 'Admin update via financial configuration UI',
      };

      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();

      // Update before config
      setBeforeConfig(JSON.parse(JSON.stringify(config)));
      setReason('');

      toast.success(t('admin.adminFinancialConfig.financialConfigurationUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminFinancialConfig.failedToUpdateFinancialConfiguration'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  };

  const renderField = (fieldConfig: FieldConfig) => {
    const value = config[fieldConfig.key];
    const beforeValue = beforeConfig[fieldConfig.key];
    const isChanged = value !== beforeValue;

    return (
      <div
        key={fieldConfig.key}
        className={`border rounded-lg p-4 transition-colors ${
          isChanged
            ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20'
            : 'border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-earth-900 dark:text-white mb-1">
              {fieldConfig.label}
              {isChanged && (
                <span className="ml-2 px-2 py-1 text-xs bg-amber-200 dark:bg-amber-700 text-amber-900 dark:text-amber-100 rounded">
                  Modified
                </span>
              )}
            </label>
            <p className="text-xs text-earth-600 dark:text-earth-300 mb-3">{fieldConfig.description}</p>

            {/* Before/After Comparison */}
            {isChanged && (
              <div className="mb-3 p-2 bg-earth-100 dark:bg-earth-700/50 rounded text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">Before:</span>
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    {fieldConfig.type === 'currency' ? formatCurrency(beforeValue) : beforeValue}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-earth-600 dark:text-earth-300">After:</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">
                    {fieldConfig.type === 'currency' ? formatCurrency(value) : value}
                  </span>
                </div>
              </div>
            )}

            {/* Input Field */}
            <div className="flex items-center gap-2">
              {fieldConfig.type === 'currency' && (
                <span className="text-earth-600 dark:text-earth-300">$</span>
              )}
              <input
                type="number"
                min={fieldConfig.min}
                max={fieldConfig.max}
                step={fieldConfig.step}
                value={value}
                onChange={(e) => handleFieldChange(fieldConfig.key, e.target.value)}
                className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-sm"
              />
              {fieldConfig.type === 'number' && fieldConfig.section === 'fines' && (
                <span className="text-xs text-earth-600 dark:text-earth-300">days</span>
              )}
              {fieldConfig.type === 'number' && fieldConfig.section === 'lost' && (
                <span className="text-xs text-earth-600 dark:text-earth-300">days</span>
              )}
              {fieldConfig.type === 'number' && fieldConfig.section === 'claims' && (
                <span className="text-xs text-earth-600 dark:text-earth-300">claims</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Financial Configuration">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  const changes = getChangedFields();

  return (
    <StaffLayout title="Financial Configuration">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Wallet className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Financial Configuration
          </h1>
        </div>

        {/* Info Banner */}
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800 dark:text-yellow-200">
            <p className="font-semibold mb-1">Financial Impact</p>
            <p>
              These settings control all fines, charges, and financial policies across the library system.
              Changes affect how patrons are charged for overdue items, damage, and lost materials. All changes
              are tracked in the audit history for compliance and accountability.
            </p>
          </div>
        </div>

        {/* Configuration Sections */}
        <div className="space-y-6">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const sectionFields = FIELD_CONFIGS.filter(f => f.section === section.id as any);

            return (
              <div
                key={section.id}
                className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700"
              >
                {/* Section Header */}
                <div className="flex items-center gap-3 mb-6">
                  <Icon className="w-6 h-6 text-yellow-600" />
                  <div>
                    <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                      {section.label}
                    </h2>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{section.description}</p>
                  </div>
                </div>

                {/* Fields Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sectionFields.map(field => renderField(field))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Audit History Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
          <button
            onClick={() => setShowAudit(!showAudit)}
            className="flex items-center gap-2 text-lg font-semibold text-earth-900 dark:text-white hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors"
          >
            <Calendar className="w-5 h-5" />
            Audit Trail ({auditHistory.length})
            <span className="text-sm text-earth-600 dark:text-earth-300">
              {showAudit ? '▼' : '▶'}
            </span>
          </button>

          {showAudit && auditHistory.length > 0 && (
            <div className="mt-4 space-y-3 border-t border-earth-200 dark:border-earth-700 pt-4">
              {auditHistory.slice(0, 20).map((entry, idx) => (
                <div key={idx} className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-lg text-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-earth-900 dark:text-white">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                    <span className="text-xs text-earth-600 dark:text-earth-300">
                      By: {entry.updated_by}
                    </span>
                  </div>
                  <div className="space-y-1 text-earth-700 dark:text-earth-300">
                    {entry.changes.map((change, cidx) => (
                      <div key={cidx} className="flex items-center gap-2">
                        <span className="font-mono text-xs text-earth-600 dark:text-earth-300">
                          {change.field}:
                        </span>
                        <span className="text-red-600 dark:text-red-400">{change.before}</span>
                        <span className="text-earth-600 dark:text-earth-300">→</span>
                        <span className="text-green-600 dark:text-green-400">{change.after}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {auditHistory.length > 20 && (
                <p className="text-xs text-earth-600 dark:text-earth-300 pt-2">
                  Showing latest 20 entries. Total entries: {auditHistory.length}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Reason & Save Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Reason for Changes (optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('admin.adminFinancialConfig.describeWhyYouReMaking')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-sm"
              rows={3}
            />
          </div>

          {/* Summary */}
          {hasChanges && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded p-4">
              <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100 mb-2">
                Changes Summary
              </h4>
              <div className="space-y-1 text-sm text-amber-800 dark:text-amber-200">
                {Object.entries(changes).map(([key, { before, after }]) => {
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  const fieldConfig = FIELD_CONFIGS.find(f => f.key === key as any);
                  if (!fieldConfig) return null;
                  const formatted = fieldConfig.type === 'currency';
                  return (
                    <div key={key} className="flex items-center gap-2 font-mono text-xs">
                      <span className="font-semibold">{fieldConfig.label}:</span>
                      <span className="text-red-700 dark:text-red-300">
                        {formatted ? formatCurrency(before) : before}
                      </span>
                      <span>→</span>
                      <span className="text-green-700 dark:text-green-300">
                        {formatted ? formatCurrency(after) : after}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 disabled:bg-earth-400 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? (
              <RefreshCw className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            {saving ? 'Saving...' : hasChanges ? 'Save Financial Configuration' : 'No Changes to Save'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}