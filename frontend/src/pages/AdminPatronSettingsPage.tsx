import { useState } from 'react';
import toast from 'react-hot-toast';
import { Users, Save, CreditCard, Shield, Bell, UserPlus, Pencil, X, Check , AlertTriangle } from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { t } from '@/i18n'

const safeInt = (val: string, fallback: number) => { const n = parseInt(val); return isNaN(n) ? fallback : n; };

interface PatronType {
  id: number;
  name: string;
  checkoutLimit: number;
  holdLimit: number;
  loanPeriodDays: number;
  renewalLimit: number;
  fineRate: string;
}

interface RegistrationSettings {
  allowSelfRegistration: boolean;
  requireEmailVerification: boolean;
  requireAddressVerification: boolean;
  minimumAgeForSelfRegistration: number;
  allowGuardianRegistration: boolean;
  defaultPatronType: string;
}

interface CardPolicies {
  cardExpiryYears: number;
  gracePeriodDays: number;
  allowRenewalOnline: boolean;
  autoRenewBeforeExpiry: boolean;
  requireIdForRenewal: boolean;
  cardNumberFormat: string;
}

interface PrivacySettings {
  defaultReadingHistoryTracking: boolean;
  allowOptOutOfHistory: boolean;
  dataRetentionYears: number;
  anonymousUsageStatistics: boolean;
  coppaComplianceForMinors: boolean;
}

interface CommunicationDefaults {
  defaultNotificationMethod: string;
  sendWelcomeMessage: boolean;
  sendExpiryReminders: boolean;
  reminderDaysBeforeExpiry: number;
  allowMarketingCommunications: boolean;
}

const defaultPatronTypes: PatronType[] = [
  { id: 1, name: 'Adult', checkoutLimit: 50, holdLimit: 15, loanPeriodDays: 21, renewalLimit: 3, fineRate: '0.25' },
  { id: 2, name: 'Juvenile', checkoutLimit: 25, holdLimit: 10, loanPeriodDays: 21, renewalLimit: 3, fineRate: '0.00' },
  { id: 3, name: 'Teen/Young Adult', checkoutLimit: 35, holdLimit: 12, loanPeriodDays: 21, renewalLimit: 3, fineRate: '0.10' },
  { id: 4, name: 'Senior', checkoutLimit: 50, holdLimit: 15, loanPeriodDays: 28, renewalLimit: 5, fineRate: '0.00' },
  { id: 5, name: 'Homebound', checkoutLimit: 30, holdLimit: 10, loanPeriodDays: 42, renewalLimit: 5, fineRate: '0.00' },
  { id: 6, name: 'Educator', checkoutLimit: 75, holdLimit: 25, loanPeriodDays: 35, renewalLimit: 5, fineRate: '0.10' },
  { id: 7, name: 'Non-Resident', checkoutLimit: 15, holdLimit: 5, loanPeriodDays: 14, renewalLimit: 2, fineRate: '0.50' },
  { id: 8, name: 'Institutional', checkoutLimit: 100, holdLimit: 30, loanPeriodDays: 28, renewalLimit: 3, fineRate: '0.25' },
  { id: 9, name: 'Temporary', checkoutLimit: 5, holdLimit: 2, loanPeriodDays: 14, renewalLimit: 1, fineRate: '0.50' },
];

export default function AdminPatronSettingsPage() {
  // useTranslation removed — no i18n keys used yet

  const [patronTypes, setPatronTypes] = useState<PatronType[]>(defaultPatronTypes);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingType, setEditingType] = useState<PatronType | null>(null);

  const [registration, setRegistration] = useState<RegistrationSettings>({
    allowSelfRegistration: true,
    requireEmailVerification: true,
    requireAddressVerification: false,
    minimumAgeForSelfRegistration: 13,
    allowGuardianRegistration: true,
    defaultPatronType: 'Adult',
  });

  const [cardPolicies, setCardPolicies] = useState<CardPolicies>({
    cardExpiryYears: 3,
    gracePeriodDays: 30,
    allowRenewalOnline: true,
    autoRenewBeforeExpiry: false,
    requireIdForRenewal: true,
    cardNumberFormat: 'LIB-{YYYY}-{SEQ}',
  });

  const [privacy, setPrivacy] = useState<PrivacySettings>({
    defaultReadingHistoryTracking: false,
    allowOptOutOfHistory: true,
    dataRetentionYears: 3,
    anonymousUsageStatistics: true,
    coppaComplianceForMinors: true,
  });

  const [communication, setCommunication] = useState<CommunicationDefaults>({
    defaultNotificationMethod: 'Email',
    sendWelcomeMessage: true,
    sendExpiryReminders: true,
    reminderDaysBeforeExpiry: 30,
    allowMarketingCommunications: false,
  });

  const handleEditType = (type: PatronType) => {
    setEditingId(type.id);
    setEditingType({ ...type });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingType(null);
  };

  const handleSaveType = () => {
    if (!editingType) return;
    setPatronTypes(patronTypes.map(t => t.id === editingType.id ? editingType : t));
    setEditingId(null);
    setEditingType(null);
    toast.success(t('toast.adminPatronSettings.patronTypeUpdated'));
  };

  const handleSave = () => {
    toast('Preview only — changes not saved (backend pending)');
  };

  const toggleRegistration = (field: keyof RegistrationSettings) => {
    setRegistration({ ...registration, [field]: !registration[field] });
  };

  const toggleCardPolicy = (field: keyof CardPolicies) => {
    setCardPolicies({ ...cardPolicies, [field]: !cardPolicies[field] });
  };

  const togglePrivacy = (field: keyof PrivacySettings) => {
    setPrivacy({ ...privacy, [field]: !privacy[field] });
  };

  const toggleCommunication = (field: keyof CommunicationDefaults) => {
    setCommunication({ ...communication, [field]: !communication[field] });
  };

  const renderToggle = (value: boolean, onToggle: () => void) => (
    <button
      type="button"
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        value
          ? 'bg-yellow-600'
          : 'bg-earth-200 dark:bg-earth-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
          value ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  return (

    <StaffLayout title="Patron Settings">    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4 mb-6 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-amber-800 dark:text-amber-200">Preview Mode</p>
          <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">This page shows sample data. Changes are not saved. Backend integration is pending.</p>
        </div>
      </div>
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Patron Settings
          </h1>
        </div>

        {/* Patron Types */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Patron Types
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Name</th>
                  <th className="text-left py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Checkout Limit</th>
                  <th className="text-left py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Hold Limit</th>
                  <th className="text-left py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Loan Period (days)</th>
                  <th className="text-left py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Renewal Limit</th>
                  <th className="text-left py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Fine Rate ($)</th>
                  <th className="text-right py-3 px-2 font-medium text-earth-700 dark:text-earth-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {patronTypes.map((type) => (
                  <tr key={type.id} className="border-b border-earth-100 dark:border-earth-700">
                    {editingId === type.id && editingType ? (
                      <>
                        <td className="py-2 px-2">
                          <span className="text-earth-900 dark:text-white font-medium">{editingType.name}</span>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="1"
                            max="200"
                            value={editingType.checkoutLimit}
                            onChange={(e) => setEditingType({ ...editingType, checkoutLimit: safeInt(e.target.value, 0) })}
                            className="w-20 px-2 py-1 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={editingType.holdLimit}
                            onChange={(e) => setEditingType({ ...editingType, holdLimit: safeInt(e.target.value, 0) })}
                            className="w-20 px-2 py-1 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="1"
                            max="365"
                            value={editingType.loanPeriodDays}
                            onChange={(e) => setEditingType({ ...editingType, loanPeriodDays: safeInt(e.target.value, 0) })}
                            className="w-20 px-2 py-1 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            max="10"
                            value={editingType.renewalLimit}
                            onChange={(e) => setEditingType({ ...editingType, renewalLimit: safeInt(e.target.value, 0) })}
                            className="w-20 px-2 py-1 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            max="10"
                            step="0.01"
                            value={editingType.fineRate}
                            onChange={(e) => setEditingType({ ...editingType, fineRate: e.target.value })}
                            className="w-20 px-2 py-1 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={handleSaveType}
                              className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg"
                              title="Save"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="p-1.5 text-earth-600 hover:bg-earth-100 dark:hover:bg-earth-700 rounded-lg"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 px-2 text-earth-900 dark:text-white font-medium">{type.name}</td>
                        <td className="py-2 px-2 text-earth-700 dark:text-earth-300">{type.checkoutLimit}</td>
                        <td className="py-2 px-2 text-earth-700 dark:text-earth-300">{type.holdLimit}</td>
                        <td className="py-2 px-2 text-earth-700 dark:text-earth-300">{type.loanPeriodDays}</td>
                        <td className="py-2 px-2 text-earth-700 dark:text-earth-300">{type.renewalLimit}</td>
                        <td className="py-2 px-2 text-earth-700 dark:text-earth-300">${type.fineRate}</td>
                        <td className="py-2 px-2 text-right">
                          <button
                            onClick={() => handleEditType(type)}
                            className="p-1.5 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Registration Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <UserPlus className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Registration Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center">
              {renderToggle(registration.allowSelfRegistration, () => toggleRegistration('allowSelfRegistration'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow self-registration</span>
            </div>

            <div className="flex items-center">
              {renderToggle(registration.requireEmailVerification, () => toggleRegistration('requireEmailVerification'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require email verification</span>
            </div>

            <div className="flex items-center">
              {renderToggle(registration.requireAddressVerification, () => toggleRegistration('requireAddressVerification'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require address verification</span>
            </div>

            <div className="flex items-center">
              {renderToggle(registration.allowGuardianRegistration, () => toggleRegistration('allowGuardianRegistration'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow guardian registration for minors</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Minimum age for self-registration
              </label>
              <input
                type="number"
                min="0"
                max="18"
                value={registration.minimumAgeForSelfRegistration}
                onChange={(e) => setRegistration({ ...registration, minimumAgeForSelfRegistration: safeInt(e.target.value, 0) })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Default patron type for new registrations
              </label>
              <select
                value={registration.defaultPatronType}
                onChange={(e) => setRegistration({ ...registration, defaultPatronType: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              >
                {patronTypes.map((type) => (
                  <option key={type.id} value={type.name}>{type.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Library Card Policies */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Library Card Policies
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Card expiry period (years)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={cardPolicies.cardExpiryYears}
                onChange={(e) => setCardPolicies({ ...cardPolicies, cardExpiryYears: safeInt(e.target.value, 1) })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Grace period after expiry (days)
              </label>
              <input
                type="number"
                min="0"
                max="365"
                value={cardPolicies.gracePeriodDays}
                onChange={(e) => setCardPolicies({ ...cardPolicies, gracePeriodDays: safeInt(e.target.value, 0) })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Card number format
              </label>
              <input
                type="text"
                value={cardPolicies.cardNumberFormat}
                onChange={(e) => setCardPolicies({ ...cardPolicies, cardNumberFormat: e.target.value })}
                placeholder="LIB-{YYYY}-{SEQ}"
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div className="flex items-center">
              {renderToggle(cardPolicies.allowRenewalOnline, () => toggleCardPolicy('allowRenewalOnline'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow renewal online</span>
            </div>

            <div className="flex items-center">
              {renderToggle(cardPolicies.autoRenewBeforeExpiry, () => toggleCardPolicy('autoRenewBeforeExpiry'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Auto-renew before expiry</span>
            </div>

            <div className="flex items-center">
              {renderToggle(cardPolicies.requireIdForRenewal, () => toggleCardPolicy('requireIdForRenewal'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Require ID for card renewal</span>
            </div>
          </div>
        </div>

        {/* Privacy & Data */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Privacy & Data
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center">
                {renderToggle(privacy.defaultReadingHistoryTracking, () => togglePrivacy('defaultReadingHistoryTracking'))}
                <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Default reading history tracking</span>
              </div>
              <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-1 ml-14">
                Warning: Enabling this by default may raise patron privacy concerns. Check local regulations.
              </p>
            </div>

            <div className="flex items-center">
              {renderToggle(privacy.allowOptOutOfHistory, () => togglePrivacy('allowOptOutOfHistory'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow patrons to opt out of history</span>
            </div>

            <div className="flex items-center">
              {renderToggle(privacy.anonymousUsageStatistics, () => togglePrivacy('anonymousUsageStatistics'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Anonymous usage statistics</span>
            </div>

            <div>
              <div className="flex items-center">
                {renderToggle(privacy.coppaComplianceForMinors, () => togglePrivacy('coppaComplianceForMinors'))}
                <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">COPPA compliance for minors</span>
              </div>
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1 ml-14">
                Enforces Children's Online Privacy Protection Act requirements for patrons under 13.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-earth-200 dark:border-earth-700">
            <div className="max-w-xs">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Data retention period for inactive accounts (years)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={privacy.dataRetentionYears}
                onChange={(e) => setPrivacy({ ...privacy, dataRetentionYears: safeInt(e.target.value, 1) })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Communication Defaults */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Communication Defaults
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Default notification method
              </label>
              <select
                value={communication.defaultNotificationMethod}
                onChange={(e) => setCommunication({ ...communication, defaultNotificationMethod: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              >
                <option value="Email">Email</option>
                <option value="SMS">SMS</option>
                <option value="Both">Both</option>
                <option value="None">None</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Reminder days before expiry
              </label>
              <input
                type="number"
                min="1"
                max="90"
                value={communication.reminderDaysBeforeExpiry}
                onChange={(e) => setCommunication({ ...communication, reminderDaysBeforeExpiry: safeInt(e.target.value, 1) })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div className="flex items-center">
              {renderToggle(communication.sendWelcomeMessage, () => toggleCommunication('sendWelcomeMessage'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Send welcome message on registration</span>
            </div>

            <div className="flex items-center">
              {renderToggle(communication.sendExpiryReminders, () => toggleCommunication('sendExpiryReminders'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Send expiry reminders</span>
            </div>

            <div className="flex items-center">
              {renderToggle(communication.allowMarketingCommunications, () => toggleCommunication('allowMarketingCommunications'))}
              <span className="ml-3 text-sm text-earth-700 dark:text-earth-300">Allow marketing communications</span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
          <button
            onClick={handleSave}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors font-medium"
          >
            <Save className="w-5 h-5" />
            Save Settings
          </button>
        </div>
    </div>
  </StaffLayout>
  );
}
