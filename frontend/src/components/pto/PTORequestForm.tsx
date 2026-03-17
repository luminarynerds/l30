import * as Sentry from "@sentry/browser"
import React, { useState, useEffect } from 'react';
import { Calendar, AlertCircle, CheckCircle, Lightbulb, FileText, Users } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface PTORequestFormProps {
  onSubmit: (data: PTORequestData) => Promise<void>;
  isLoading?: boolean;
  onCancel?: () => void;
  userBalance?: Record<string, number>;
  teamCoverage?: Array<{ user_name: string; start_date: string; end_date: string }>;
}

export interface PTORequestData {
  start_date: string;
  end_date: string;
  pto_type: 'vacation' | 'sick' | 'personal' | 'bereavement' | 'medical' | 'jury_duty';
  partial_day_type?: 'full_day' | 'morning_off' | 'leave_early';
  reason?: string;
  coverage_notes?: string;
  delegation_notes?: string;
  auto_delegate: boolean;
  gradual_return_enabled: boolean;
  documentation_url?: string;
  is_recurring?: boolean;
  recurrence_rule?: string;
}

export const PTORequestForm: React.FC<PTORequestFormProps> = ({
  onSubmit,
  isLoading,
  onCancel,
  userBalance,
  teamCoverage,
}) => {
  const { t } = useTranslation()
  const [formData, setFormData] = useState<PTORequestData>({
    start_date: '',
    end_date: '',
    pto_type: 'vacation',
    partial_day_type: 'full_day',
    reason: '',
    coverage_notes: '',
    delegation_notes: '',
    auto_delegate: true,
    gradual_return_enabled: true,
    is_recurring: false,
  });

  const [error, setError] = useState<string>('');
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [documentationFile, setDocumentationFile] = useState<File | null>(null);
  const [checkingConflicts, setCheckingConflicts] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));

    // Check for conflicts when dates change
    if ((name === 'start_date' || name === 'end_date') && formData.start_date && formData.end_date) {
      checkForConflicts();
    }
  };

  const checkForConflicts = async () => {
    if (!formData.start_date || !formData.end_date) return;

    setCheckingConflicts(true);
    try {
      // API call would go here - for now simulate
      const response = await fetch(
        `/api/v1/pto/conflicts?start_date=${formData.start_date}&end_date=${formData.end_date}&partial_day_type=${formData.partial_day_type}`
      );
      const data = await response.json();
      setConflicts(data.conflicts || []);
    } catch (err) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setCheckingConflicts(false);
    }
  };

  const handleDocumentationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDocumentationFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.start_date || !formData.end_date) {
      setError('Start and end dates are required');
      return;
    }

    if (new Date(formData.end_date) < new Date(formData.start_date)) {
      setError('End date must be after start date');
      return;
    }

    try {
      await onSubmit(formData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    }
  };

  const startDate = formData.start_date ? new Date(formData.start_date) : null;
  const endDate = formData.end_date ? new Date(formData.end_date) : null;
  const daysRequested = startDate && endDate ? Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1 : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-earth-800 rounded-lg p-6 shadow-lg">
      <div className="flex items-center gap-3 mb-6">
        <Calendar className="w-6 h-6 text-indigo-600" />
        <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50">Request Time Off</h2>
      </div>

      {/* PTO Balance Summary */}
      {userBalance && (
        <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
          <p className="text-xs text-brand-accent dark:text-brand-accent-light font-medium mb-2">Your PTO Balance</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>Vacation: <span className="font-bold">{userBalance.vacation || 0}</span> days</div>
            <div>Sick: <span className="font-bold">{userBalance.sick || 0}</span> days</div>
            <div>Personal: <span className="font-bold">{userBalance.personal || 0}</span> days</div>
            <div>Other: <span className="font-bold">{userBalance.other || 0}</span> days</div>
          </div>
        </div>
      )}

      {/* Type Selection */}
      <div>
        <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">{t('components.pto.pTORequestForm.typeOfTimeOff')}</label>
        <select
          name="pto_type"
          value={formData.pto_type}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="vacation">Vacation (return refreshed)</option>
          <option value="sick">Sick Leave</option>
          <option value="personal">Personal Time</option>
          <option value="bereavement">Bereavement</option>
          <option value="medical">Medical</option>
          <option value="jury_duty">Jury Duty</option>
        </select>
      </div>

      {/* Date Selection */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Start Date</label>
          <input
            type="date"
            name="start_date"
            value={formData.start_date}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">End Date</label>
          <input
            type="date"
            name="end_date"
            value={formData.end_date}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      {/* Partial Day Options (for single-day requests) */}
      {formData.start_date === formData.end_date && formData.start_date && (
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">{t('components.pto.pTORequestForm.isThisAFullDay')}</label>
          <div className="space-y-2">
            {['full_day', 'morning_off', 'leave_early'].map((option) => (
              <label key={option} className="flex items-center gap-2 p-2 hover:bg-earth-50 dark:hover:bg-earth-700 rounded cursor-pointer">
                <input
                  type="radio"
                  name="partial_day_type"
                  value={option}
                  checked={formData.partial_day_type === option}
                  onChange={handleChange}
                  className="w-4 h-4 text-indigo-600"
                />
                <span className="text-sm font-medium text-earth-700 dark:text-earth-200">
                  {option === 'full_day' && 'Full Day Off'}
                  {option === 'morning_off' && 'Morning Off (back afternoon)'}
                  {option === 'leave_early' && 'Leave Early (morning only)'}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Conflict Warnings */}
      {conflicts.length > 0 && (
        <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100 mb-2">
            ⚠️ Overlapping Requests Found
          </p>
          <ul className="text-xs text-yellow-800 dark:text-yellow-200 space-y-1">
            {conflicts.map((conflict, idx) => (
              <li key={idx}>• {conflict.start_date} to {conflict.end_date} ({conflict.pto_type})</li>
            ))}
          </ul>
        </div>
      )}

      {/* Team Coverage Info */}
      {teamCoverage && teamCoverage.length > 0 && (
        <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
          <div className="flex items-start gap-2 mb-2">
            <Users className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-purple-900 dark:text-purple-100">Team Awareness</p>
          </div>
          <p className="text-xs text-purple-800 dark:text-purple-200">
            These team members will also be off around these dates:
          </p>
          <ul className="text-xs text-purple-700 dark:text-purple-300 mt-2 space-y-1">
            {teamCoverage.map((person, idx) => (
              <li key={idx}>• {person.user_name} ({person.start_date})</li>
            ))}
          </ul>
        </div>
      )}

      {/* Days Summary */}
      {daysRequested > 0 && (
        <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
          <p className="text-sm text-earth-900 dark:text-earth-200">
            <span className="font-semibold">{daysRequested}</span> business days requested
          </p>
        </div>
      )}

      {/* Reason */}
      <div>
        <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Reason (Optional)</label>
        <textarea
          name="reason"
          value={formData.reason}
          onChange={handleChange}
          placeholder="e.g., Family vacation, medical appointment, personal time to recharge"
          rows={2}
          className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      {/* Recurring Request */}
      <div className="space-y-3 p-3 bg-indigo-50 dark:bg-indigo-900/10 rounded-lg border border-indigo-200 dark:border-indigo-800">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="is_recurring"
            checked={formData.is_recurring || false}
            onChange={handleChange}
            className="w-4 h-4 text-indigo-600"
          />
          <span className="text-sm font-medium text-earth-700 dark:text-earth-200">Make This Recurring</span>
        </label>
        {formData.is_recurring && (
          <div>
            <label className="block text-xs font-medium text-earth-700 dark:text-earth-200 mb-1">
              Recurrence Pattern (e.g., every Wednesday for class)
            </label>
            <select
              name="recurrence_rule"
              value={formData.recurrence_rule || ''}
              onChange={handleChange}
              className="w-full px-2 py-1 text-sm border border-earth-300 dark:border-earth-500 rounded focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select Pattern...</option>
              <option value="FREQ=WEEKLY;BYDAY=MO">Every Monday</option>
              <option value="FREQ=WEEKLY;BYDAY=WE">Every Wednesday</option>
              <option value="FREQ=WEEKLY;BYDAY=FR">Every Friday</option>
              <option value="FREQ=BIWEEKLY">Every Two Weeks</option>
              <option value="FREQ=MONTHLY">Monthly</option>
            </select>
          </div>
        )}
      </div>

      {/* Documentation Upload */}
      {['medical', 'bereavement', 'jury_duty'].includes(formData.pto_type) && (
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
            <FileText className="w-4 h-4 inline mr-1" />
            Attach Documentation (Optional but recommended)
          </label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={handleDocumentationChange}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg text-sm"
          />
          {documentationFile && (
            <p className="text-xs text-green-600 dark:text-green-400 mt-1">✓ File ready: {documentationFile.name}</p>
          )}
        </div>
      )}

      {/* Coverage & Planning Section */}
      <div className="space-y-4 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
        <div className="flex gap-2 items-start mb-3">
          <Lightbulb className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-earth-900 dark:text-earth-50">{t('components.pto.pTORequestForm.planAheadForSuccess')}</h3>
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('components.pto.pTORequestForm.helpYourTeamManageCoverage')}</p>
          </div>
        </div>

        {/* Coverage Notes */}
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Coverage Plan</label>
          <textarea
            name="coverage_notes"
            value={formData.coverage_notes}
            onChange={handleChange}
            placeholder="e.g., Sarah will handle client calls, John covers urgent emails. Coverage is manageable!"
            rows={2}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          />
        </div>

        {/* Delegation Notes */}
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">Task Delegation</label>
          <textarea
            name="delegation_notes"
            value={formData.delegation_notes}
            onChange={handleChange}
            placeholder={t('components.pto.pTORequestForm.keyTasksToDelegateProject')}
            rows={2}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          />
        </div>

        {/* Auto-delegate */}
        <label className="flex items-start gap-3 p-2 hover:bg-white dark:hover:bg-earth-700 rounded cursor-pointer">
          <input
            type="checkbox"
            name="auto_delegate"
            checked={formData.auto_delegate}
            onChange={handleChange}
            className="w-4 h-4 mt-1 text-indigo-600 border-earth-300 dark:border-earth-500 rounded focus:ring-indigo-500"
          />
          <div>
            <p className="text-sm font-medium text-earth-700 dark:text-earth-200">Auto-delegate critical tasks</p>
            <p className="text-xs text-earth-600 dark:text-earth-300">{t('components.pto.pTORequestForm.letTheSystemSuggestTask')}</p>
          </div>
        </label>

        {/* Gradual Return */}
        <label className="flex items-start gap-3 p-2 hover:bg-white dark:hover:bg-earth-700 rounded cursor-pointer">
          <input
            type="checkbox"
            name="gradual_return_enabled"
            checked={formData.gradual_return_enabled}
            onChange={handleChange}
            className="w-4 h-4 mt-1 text-indigo-600 border-earth-300 dark:border-earth-500 rounded focus:ring-indigo-500"
          />
          <div>
            <p className="text-sm font-medium text-earth-700 dark:text-earth-200">Gradual inbox return</p>
            <p className="text-xs text-earth-600 dark:text-earth-300">{t('components.pto.pTORequestForm.returnRefreshedNotBuriedMessages')}</p>
          </div>
        </label>
      </div>

      {/* Positive Messaging */}
      <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex gap-3">
        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-green-900 dark:text-green-100">{t('components.pto.pTORequestForm.timeOffIsnTWeakness')}</p>
          <p className="text-xs text-green-700 dark:text-green-300 mt-1">
            Taking time to rest and recharge makes you stronger. Coverage is manageable, and we're excited to see you return refreshed!
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="flex-1 px-4 py-2 border border-earth-300 dark:border-earth-500 text-earth-700 dark:text-earth-200 font-medium rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="flex-1 px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {isLoading ? 'Submitting...' : 'Submit Request'}
        </button>
      </div>
    </form>
  );
};
