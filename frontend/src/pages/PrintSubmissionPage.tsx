import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getAccessToken } from '../utils/tokenStore';
import PrintCostConfirmation from '../components/print/PrintCostConfirmation';
import PrintPreviewModal from '../components/print/PrintPreviewModal';
import api from '../api/api';
import { API_BASE } from '@/api/types'

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp'];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface PrintFormData {
  job_name: string;
  pages: number;
  copies: number;
  color_mode: 'blackwhite' | 'color';
  double_sided: boolean;
}

export default function PrintSubmissionPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [formData, setFormData] = useState<PrintFormData>({
    job_name: '',
    pages: 1,
    copies: 1,
    color_mode: 'blackwhite',
    double_sided: true,
  });
  const [serverPages, setServerPages] = useState<number | null>(null);
  const [estimatedCost, setEstimatedCost] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showCostConfirmation, setShowCostConfirmation] = useState(false);
  const [quota, setQuota] = useState<any>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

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

  const calculateEstimatedCost = useCallback((data: PrintFormData, pages?: number) => {
    const bwRate = 0.10;
    const colorRate = 0.50;
    const effectivePages = pages ?? data.pages;
    const totalPages = effectivePages * data.copies;
    const rate = data.color_mode === 'color' ? colorRate : bwRate;
    const baseCost = totalPages * rate;
    const finalCost = Math.max(0.25, baseCost);
    setEstimatedCost(finalCost);
  }, []);

  const validateAndSetFile = useCallback((f: File) => {
    setError(null);

    const ext = '.' + f.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError(`File type ${ext} not supported. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
      return;
    }
    if (f.size > MAX_FILE_SIZE) {
      setError(`File too large (${formatFileSize(f.size)}). Maximum: ${formatFileSize(MAX_FILE_SIZE)}`);
      return;
    }

    setFile(f);
    setServerPages(null);

    // Auto-set job name from filename if empty
    if (!formData.job_name) {
      const nameWithoutExt = f.name.replace(/\.[^.]+$/, '');
      setFormData(prev => ({ ...prev, job_name: nameWithoutExt }));
    }
  }, [formData.job_name]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) validateAndSetFile(f);
  }, [validateAndSetFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) validateAndSetFile(f);
    e.target.value = '';
  }, [validateAndSetFile]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const newFormData = {
      ...formData,
      [name]: type === 'number' ? parseInt(value) : type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    };
    setFormData(newFormData);
    calculateEstimatedCost(newFormData, serverPages ?? undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const effectivePages = serverPages ?? formData.pages;

    // Validate quota
    if (quota && !quota.quota_override_enabled) {
      const totalPages = effectivePages * formData.copies;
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
      let response;

      if (file) {
        // File upload via FormData
        const fd = new window.FormData();
        fd.append('file', file);
        fd.append('job_name', formData.job_name);
        fd.append('copies', String(formData.copies));
        fd.append('color_mode', formData.color_mode);
        fd.append('paper_size', 'letter');
        fd.append('double_sided', String(formData.double_sided));

        const accessToken = getAccessToken();
        const res = await fetch(`${API_BASE}/print/jobs`, {
          method: 'POST',
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
          body: fd,
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({ detail: 'Upload failed' }));
          throw new Error(errBody.detail || 'Upload failed');
        }

        response = await res.json();
        setServerPages(response.pages);
      } else {
        // Legacy metadata-only path
        const res = await api.post('/print/submit', {
          ...formData,
          pages: effectivePages,
        });
        response = res.data;
      }

      setShowCostConfirmation(true);
      localStorage.setItem('pendingPrintJob', JSON.stringify(response));
    } catch (err: any) {
      setError(err.message || err.response?.data?.detail || 'Failed to submit print job');
    } finally {
      setLoading(false);
    }
  };

  const effectivePages = serverPages ?? formData.pages;

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-6">Submit Print Job</h1>

      {error && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {quota && (
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 mb-6">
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
        {/* File Upload Zone */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
            Upload Document
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_EXTENSIONS.join(',')}
            onChange={handleFileInput}
            className="hidden"
          />
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
              file ? 'border-earth-400 bg-earth-50 dark:bg-earth-800/20' :
              dragOver ? 'border-lsc-orange/50 bg-earth-50 dark:bg-earth-800/20' :
              'border-earth-300 dark:border-earth-600 hover:border-earth-400 dark:hover:border-earth-500'
            }`}
          >
            {file ? (
              <div className="space-y-1">
                <p className="text-lsc-orange dark:text-lsc-orange-light font-medium">{file.name}</p>
                <p className="text-sm text-earth-500 dark:text-earth-400">
                  {formatFileSize(file.size)}
                  {serverPages && ` \u00b7 ${serverPages} page${serverPages !== 1 ? 's' : ''}`}
                </p>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setServerPages(null); }}
                  className="text-sm text-red-500 hover:text-red-700"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="text-earth-600 dark:text-earth-300">
                <p className="text-lg mb-1">Drag & drop your file here</p>
                <p className="text-sm">or click to browse</p>
                <p className="text-xs mt-2">PDF, PNG, JPG, GIF, WebP (max 25MB)</p>
              </div>
            )}
          </div>
          {!file && (
            <p className="text-xs text-earth-500 dark:text-earth-400 mt-1">
              No file? You can enter page count manually below.
            </p>
          )}
        </div>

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
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
              Number of Pages
              {file && <span className="text-xs text-earth-500 ml-1">(auto-detected on upload)</span>}
            </label>
            <input
              type="number"
              name="pages"
              value={serverPages ?? formData.pages}
              onChange={handleInputChange}
              min="1"
              required
              disabled={!!file}
              className={`w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
                file ? 'bg-earth-100 dark:bg-earth-700 cursor-not-allowed' : ''
              }`}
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
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange"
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
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange"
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
              className="rounded border-earth-300 dark:border-earth-500 text-lsc-orange dark:text-lsc-orange-light shadow-sm focus:border-earth-300 focus:ring focus:ring-earth-200 focus:ring-opacity-50"
            />
            <span className="ml-2 text-sm text-earth-700 dark:text-earth-200">Double-sided printing</span>
          </label>
        </div>

        {estimatedCost !== null && (
          <div className="bg-earth-50 dark:bg-earth-900 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">Estimated Cost:</span>
              <span className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">${estimatedCost.toFixed(2)}</span>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mt-2">
              Total pages: {effectivePages * formData.copies}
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
            disabled={loading || (!file && !formData.job_name)}
            className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:bg-earth-400"
          >
            {loading ? 'Uploading...' : 'Submit Print Job'}
          </button>
        </div>
      </form>

      {showPreview && <PrintPreviewModal onClose={() => setShowPreview(false)} formData={{ ...formData, pages: effectivePages }} file={file} />}
      {showCostConfirmation && <PrintCostConfirmation onClose={() => setShowCostConfirmation(false)} />}
    </div>
  );
}