import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import PrintCostConfirmation from '../components/print/PrintCostConfirmation';
import PrintPreviewModal from '../components/print/PrintPreviewModal';
import api from '../api/api';

interface PrintJobRequest {
  job_name: string;
  pages: number;
  copies: number;
  color_mode: 'blackwhite' | 'color';
  double_sided: boolean;
  device_name?: string;
  device_type?: string;
}

export default function PrintSubmissionPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<PrintJobRequest>({
    job_name: '',
    pages: 1,
    copies: 1,
    color_mode: 'blackwhite',
    double_sided: true,
  });
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showCostConfirmation, setShowCostConfirmation] = useState(false);
  const [quota, setQuota] = useState<any>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    // Fetch user's print quota
    const fetchQuota = async () => {
      try {
        const response = await api.get('/print/quota');
        setQuota(response.data);
      } catch (err: unknown) {
        console.error('Failed to fetch print quota:', err);
      }
    };

    fetchQuota();
  }, [user, navigate]);

  const calculateEstimatedCost = (data: PrintJobRequest) => {
    // Base calculation (these will come from server pricing in real implementation)
    const bwRate = 0.10;
    const colorRate = 0.50;
    const totalPages = data.pages * data.copies;
    const rate = data.color_mode === 'color' ? colorRate : bwRate;
    const baseCost = totalPages * rate;
    const finalCost = Math.max(0.25, baseCost); // Minimum charge
    setEstimatedCost(finalCost);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const newFormData = {
      ...formData,
      [name]: type === 'number' ? parseInt(value) : type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    };
    setFormData(newFormData);
    calculateEstimatedCost(newFormData);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate quota
    if (quota && !quota.quota_override_enabled) {
      const totalPages = formData.pages * formData.copies;
      if (totalPages > quota.pages_remaining) {
        setError(`Insufficient page quota. You have ${quota.pages_remaining} pages remaining.`);
        return;
      }
      if (estimatedCost && estimatedCost > quota.budget_remaining) {
        setError(`Insufficient budget. You have $${quota.budget_remaining.toFixed(2)} remaining.`);
        return;
      }
    }

    setLoading(true);
    try {
      const response = await api.post('/print/submit', formData);
      setShowCostConfirmation(true);
      // Store job info for next step
      localStorage.setItem('pendingPrintJob', JSON.stringify(response.data));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit print job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-6">Submit Print Job</h1>

      {error && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {quota && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
          <h3 className="font-semibold mb-2">Your Print Quota</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-earth-600 dark:text-earth-300">Pages This Month</p>
              <p className="text-lg font-semibold">{quota.pages_remaining}/{quota.monthly_pages_limit} remaining</p>
            </div>
            <div>
              <p className="text-sm text-earth-600 dark:text-earth-300">Budget This Month</p>
              <p className="text-lg font-semibold">${quota.budget_remaining.toFixed(2)}/${quota.monthly_dollar_limit}</p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white dark:bg-earth-800 shadow rounded-lg p-6">
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
              Job Name
            </label>
            <input
              type="text"
              name="job_name"
              value={formData.job_name}
              onChange={handleInputChange}
              placeholder="e.g., Resume, Project Report"
              required
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
              Number of Pages
            </label>
            <input
              type="number"
              name="pages"
              value={formData.pages}
              onChange={handleInputChange}
              min="1"
              required
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
              Number of Copies
            </label>
            <input
              type="number"
              name="copies"
              value={formData.copies}
              onChange={handleInputChange}
              min="1"
              required
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
              Color Mode
            </label>
            <select
              name="color_mode"
              value={formData.color_mode}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="blackwhite">Black & White ($0.10/page)</option>
              <option value="color">Color ($0.50/page)</option>
            </select>
          </div>
        </div>

        <div className="mb-6">
          <label className="flex items-center">
            <input
              type="checkbox"
              name="double_sided"
              checked={formData.double_sided}
              onChange={handleInputChange}
              className="rounded border-earth-300 dark:border-earth-500 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
            <span className="ml-2 text-sm text-earth-700 dark:text-earth-200">Double-sided printing</span>
          </label>
        </div>

        {estimatedCost !== null && (
          <div className="bg-earth-50 dark:bg-earth-900 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">Estimated Cost:</span>
              <span className="text-2xl font-bold text-blue-600">${estimatedCost.toFixed(2)}</span>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mt-2">
              Total pages: {formData.pages * formData.copies}
            </p>
          </div>
        )}

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg text-earth-700 dark:text-earth-200 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800"
            disabled={loading}
          >
            Preview
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-earth-400"
          >
            {loading ? 'Submitting...' : 'Submit Print Job'}
          </button>
        </div>
      </form>

      {showPreview && <PrintPreviewModal onClose={() => setShowPreview(false)} formData={formData} />}
      {showCostConfirmation && <PrintCostConfirmation onClose={() => setShowCostConfirmation(false)} />}
    </div>
  );
}
