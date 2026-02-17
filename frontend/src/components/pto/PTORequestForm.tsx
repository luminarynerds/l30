import React, { useState } from 'react';
import { Calendar, AlertCircle, CheckCircle, Lightbulb } from 'lucide-react';

interface PTORequestFormProps {
  onSubmit: (data: PTORequestData) => Promise<void>;
  isLoading?: boolean;
  onCancel?: () => void;
}

export interface PTORequestData {
  start_date: string;
  end_date: string;
  pto_type: 'vacation' | 'sick' | 'personal' | 'bereavement' | 'medical';
  reason?: string;
  coverage_notes?: string;
  delegation_notes?: string;
  auto_delegate: boolean;
  gradual_return_enabled: boolean;
}

export const PTORequestForm: React.FC<PTORequestFormProps> = ({ onSubmit, isLoading, onCancel }) => {
  const [formData, setFormData] = useState<PTORequestData>({
    start_date: '',
    end_date: '',
    pto_type: 'vacation',
    reason: '',
    coverage_notes: '',
    delegation_notes: '',
    auto_delegate: true,
    gradual_return_enabled: true,
  });

  const [error, setError] = useState<string>('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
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
    <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-lg p-6 shadow-lg">
      <div className="flex items-center gap-3 mb-6">
        <Calendar className="w-6 h-6 text-indigo-600" />
        <h2 className="text-xl font-bold text-earth-900">Request Time Off</h2>
      </div>

      {/* Type Selection */}
      <div>
        <label className="block text-sm font-medium text-earth-700 mb-2">Type of Time Off</label>
        <select
          name="pto_type"
          value={formData.pto_type}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="vacation">Vacation (return refreshed)</option>
          <option value="sick">Sick Leave</option>
          <option value="personal">Personal Time</option>
          <option value="bereavement">Bereavement</option>
          <option value="medical">Medical</option>
        </select>
      </div>

      {/* Date Selection */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-2">Start Date</label>
          <input
            type="date"
            name="start_date"
            value={formData.start_date}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-2">End Date</label>
          <input
            type="date"
            name="end_date"
            value={formData.end_date}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      {/* Days Summary */}
      {daysRequested > 0 && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            <span className="font-semibold">{daysRequested}</span> business days requested
          </p>
        </div>
      )}

      {/* Reason */}
      <div>
        <label className="block text-sm font-medium text-earth-700 mb-2">Reason (Optional)</label>
        <textarea
          name="reason"
          value={formData.reason}
          onChange={handleChange}
          placeholder="e.g., Family vacation, medical appointment, personal time to recharge"
          rows={2}
          className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      {/* Coverage & Planning Section */}
      <div className="space-y-4 p-4 bg-indigo-50 rounded-lg border border-indigo-200">
        <div className="flex gap-2 items-start mb-3">
          <Lightbulb className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-earth-900">Plan Ahead for Success</h3>
            <p className="text-xs text-earth-600 mt-1">Help your team manage coverage and ensure a smooth transition.</p>
          </div>
        </div>

        {/* Coverage Notes */}
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-2">Coverage Plan</label>
          <textarea
            name="coverage_notes"
            value={formData.coverage_notes}
            onChange={handleChange}
            placeholder="e.g., Sarah will handle client calls, John covers urgent emails. Coverage is manageable!"
            rows={2}
            className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          />
        </div>

        {/* Delegation Notes */}
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-2">Task Delegation</label>
          <textarea
            name="delegation_notes"
            value={formData.delegation_notes}
            onChange={handleChange}
            placeholder="Key tasks to delegate: Project X review, Team meeting prep, Report compilation"
            rows={2}
            className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          />
        </div>

        {/* Auto-delegate */}
        <label className="flex items-start gap-3 p-2 hover:bg-white rounded cursor-pointer">
          <input
            type="checkbox"
            name="auto_delegate"
            checked={formData.auto_delegate}
            onChange={handleChange}
            className="w-4 h-4 mt-1 text-indigo-600 border-earth-300 rounded focus:ring-indigo-500"
          />
          <div>
            <p className="text-sm font-medium text-earth-700">Auto-delegate critical tasks</p>
            <p className="text-xs text-earth-600">Let the system suggest task assignments while you're away</p>
          </div>
        </label>

        {/* Gradual Return */}
        <label className="flex items-start gap-3 p-2 hover:bg-white rounded cursor-pointer">
          <input
            type="checkbox"
            name="gradual_return_enabled"
            checked={formData.gradual_return_enabled}
            onChange={handleChange}
            className="w-4 h-4 mt-1 text-indigo-600 border-earth-300 rounded focus:ring-indigo-500"
          />
          <div>
            <p className="text-sm font-medium text-earth-700">Gradual inbox return</p>
            <p className="text-xs text-earth-600">Return refreshed, not buried-messages trickle in over 3 days</p>
          </div>
        </label>
      </div>

      {/* Positive Messaging */}
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex gap-3">
        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-green-900">Time Off Isn't Weakness</p>
          <p className="text-xs text-green-700 mt-1">
            Taking time to rest and recharge makes you stronger. Coverage is manageable, and we're excited to see you return refreshed!
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-4 border-t border-earth-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="flex-1 px-4 py-2 border border-earth-300 text-earth-700 font-medium rounded-lg hover:bg-earth-50 disabled:opacity-50"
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
