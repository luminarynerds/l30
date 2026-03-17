/**
 * Staff Certifications Page
 * Monitor staff credentials with renewal tracking
 */

import React, { useState } from 'react';
import { useStaffCertifications, useExpiringCertifications, useCreateStaffCertification } from '../hooks/useComplianceApi';
import {
  Plus,
  Loader2,
  AlertCircle,
  Calendar,
  Users,
  CheckCircle2,
  AlertTriangle,
  X,
  Search,
  Filter,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { StaffCertification, StaffCertificationCreate } from '@/types/compliance';
import { useTranslation } from '@/i18n'

type CertificationType = StaffCertification['certification_type'];
type SortField = 'expiration_date' | 'certification_name' | 'staff_name';
type SortDirection = 'asc' | 'desc';

const CERTIFICATION_TYPES = [
  { value: 'cpr', label: 'CPR' },
  { value: 'first_aid', label: 'First Aid' },
  { value: 'aed', label: 'AED' },
  { value: 'bloodborne_pathogens', label: 'Bloodborne Pathogens' },
  { value: 'hazmat', label: 'Hazmat' },
  { value: 'accessibility_training', label: 'Accessibility Training' },
  { value: 'other', label: 'Other' },
];

interface CertificationFormData extends StaffCertificationCreate {}

export default function StaffCertifications(): React.ReactElement {
  const { t } = useTranslation()
  const { data: certifications = [], isLoading } = useStaffCertifications();
  const { data: expiringCerts = [] } = useExpiringCertifications();
  const createCertification = useCreateStaffCertification();

  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CertificationType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring_soon' | 'expired'>('all');
  const [sortField, setSortField] = useState<SortField>('expiration_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [formData, setFormData] = useState<CertificationFormData>({
    staff_id: '',
    staff_name: '',
    certification_type: 'cpr',
    certification_name: '',
    issuing_body: '',
    issue_date: '',
    expiration_date: '',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const filteredCertifications = certifications.filter((cert) => {
    const matchesSearch = cert.staff_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cert.certification_name.toLowerCase().includes(searchQuery.toLowerCase());

    if (typeFilter !== 'all' && cert.certification_type !== typeFilter) return false;
    if (statusFilter !== 'all' && cert.status !== statusFilter) return false;

    return matchesSearch;
  });

  const sortedCertifications = [...filteredCertifications].sort((a, b) => {
    let compareValue = 0;
    if (sortField === 'expiration_date') {
      compareValue = new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime();
    } else if (sortField === 'certification_name') {
      compareValue = a.certification_name.localeCompare(b.certification_name);
    } else if (sortField === 'staff_name') {
      compareValue = a.staff_name.localeCompare(b.staff_name);
    }
    return sortDirection === 'asc' ? compareValue : -compareValue;
  });

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.staff_name.trim()) errors.staff_name = 'Staff name is required';
    if (!formData.certification_name.trim()) errors.certification_name = 'Certification name is required';
    if (!formData.issuing_body.trim()) errors.issuing_body = 'Issuing body is required';
    if (!formData.expiration_date) errors.expiration_date = 'Expiration date is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await createCertification.mutateAsync(formData);
      resetForm();
    } catch (err: unknown) {
      // Error handling is done in the mutation
    }
  };

  const resetForm = () => {
    setFormData({
      staff_id: '',
      staff_name: '',
      certification_type: 'cpr',
      certification_name: '',
      issuing_body: '',
      issue_date: '',
      expiration_date: '',
    });
    setFormErrors({});
    setShowForm(false);
  };

  if (isLoading && !certifications.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 motion-safe:animate-spin text-brand-accent" />
      </div>
    );
  }

  const activeCount = certifications.filter((c) => c.status === 'active').length;
  const expiringCount = expiringCerts.length;
  const expiredCount = certifications.filter((c) => c.status === 'expired').length;

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Staff Certifications
              </h1>
              <p className="text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                Monitor staff credentials with renewal tracking
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Certification
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 uppercase font-semibold">Total</p>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{certifications.length}</p>
            </div>
            <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
              <p className="text-xs text-green-600 dark:text-green-400 uppercase font-semibold">Active</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{activeCount}</p>
            </div>
            <div className="bg-orange-100 dark:bg-orange-900/30 rounded-lg p-3">
              <p className="text-xs text-orange-600 dark:text-orange-400 uppercase font-semibold">Expiring</p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{expiringCount}</p>
            </div>
            <div className="bg-red-100 dark:bg-red-900/30 rounded-lg p-3">
              <p className="text-xs text-red-600 dark:text-red-400 uppercase font-semibold">Expired</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{expiredCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-brand-dark/40 dark:text-brand-cream/40" />
              <input
                type="text"
                placeholder={t('staffCertifications.searchStaffOrCertifications')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search certifications"
                className="w-full pl-9 pr-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              aria-label={t('staffCertifications.filterByCertificationType')}
              className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
            >
              <option value="all">All Types</option>
              {CERTIFICATION_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              aria-label="Filter by status"
              className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="expiring_soon">Expiring Soon</option>
              <option value="expired">Expired</option>
            </select>
            <select
              value={`${sortField}:${sortDirection}`}
              onChange={(e) => {
                const [field, direction] = e.target.value.split(':');
                setSortField(field as SortField);
                setSortDirection(direction as SortDirection);
              }}
              aria-label="Sort certifications"
              className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
            >
              <option value="expiration_date:asc">Expiration (Soonest)</option>
              <option value="expiration_date:desc">Expiration (Latest)</option>
              <option value="staff_name:asc">Staff Name (A-Z)</option>
              <option value="certification_name:asc">Cert Type (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Expiring Soon Alert */}
        {expiringCount > 0 && (
          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-orange-900 dark:text-orange-100">
                  {expiringCount} certification{expiringCount !== 1 ? 's' : ''} expiring soon
                </p>
                <p className="text-sm text-orange-800 dark:text-orange-200 mt-1">
                  Review and renew certifications to maintain compliance
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Certifications Table */}
        {sortedCertifications.length === 0 ? (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-12 text-center">
            <Users className="w-12 h-12 text-brand-dark/20 dark:text-brand-cream/20 mx-auto mb-4" />
            <p className="text-brand-dark dark:text-brand-cream font-medium">No certifications found</p>
          </div>
        ) : (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-brand-border dark:border-earth-700 bg-brand-cream/30 dark:bg-earth-700/30">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                      Staff Member
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                      Certification
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                      Issuing Body
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                      Expiration
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                  {sortedCertifications.map((cert) => {
                    const statusIcon = cert.status === 'active'
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                      : cert.status === 'expiring_soon'
                        ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200'
                        : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200';

                    const daysUntilExpiration = cert.days_until_expiration ?? Math.ceil(
                      (new Date(cert.expiration_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                    );

                    return (
                      <tr key={cert.id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            {cert.staff_name}
                          </p>
                          <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            ID: {cert.staff_id}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            {cert.certification_name}
                          </p>
                          <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 capitalize">
                            {CERTIFICATION_TYPES.find((t) => t.value === cert.certification_type)?.label}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-sm text-brand-dark dark:text-brand-cream">
                          {cert.issuing_body}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            {new Date(cert.expiration_date).toLocaleDateString()}
                          </p>
                          <p className={clsx(
                            'text-xs font-medium mt-1',
                            cert.status === 'expired'
                              ? 'text-red-600 dark:text-red-400'
                              : cert.status === 'expiring_soon'
                                ? 'text-orange-600 dark:text-orange-400'
                                : 'text-green-600 dark:text-green-400'
                          )}>
                            {daysUntilExpiration < 0
                              ? `${Math.abs(daysUntilExpiration)} days ago`
                              : `${daysUntilExpiration} days`}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={clsx(
                            'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold capitalize',
                            statusIcon
                          )}>
                            {cert.status === 'active' && <CheckCircle2 className="w-3 h-3" />}
                            {cert.status === 'expiring_soon' && <Clock className="w-3 h-3" />}
                            {cert.status === 'expired' && <AlertTriangle className="w-3 h-3" />}
                            {cert.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-brand-white dark:bg-earth-800 px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
                Add Staff Certification
              </h2>
              <button
                onClick={resetForm}
                className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream/50 dark:hover:bg-earth-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Staff Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.staff_name}
                    onChange={(e) => setFormData({ ...formData, staff_name: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-brand-dark dark:text-brand-cream',
                      formErrors.staff_name
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800'
                    )}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Staff ID
                  </label>
                  <input
                    type="text"
                    value={formData.staff_id}
                    onChange={(e) => setFormData({ ...formData, staff_id: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Certification Type
                  </label>
                  <select
                    value={formData.certification_type}
                    onChange={(e) => setFormData({ ...formData, certification_type: e.target.value as CertificationType })}
                    className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
                  >
                    {CERTIFICATION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Certification Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.certification_name}
                    onChange={(e) => setFormData({ ...formData, certification_name: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-brand-dark dark:text-brand-cream',
                      formErrors.certification_name
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800'
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Issuing Body <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.issuing_body}
                    onChange={(e) => setFormData({ ...formData, issuing_body: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-brand-dark dark:text-brand-cream',
                      formErrors.issuing_body
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800'
                    )}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Credential ID
                  </label>
                  <input
                    type="text"
                    value={formData.credential_id || ''}
                    onChange={(e) => setFormData({ ...formData, credential_id: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={formData.issue_date}
                    onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Expiration Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.expiration_date}
                    onChange={(e) => setFormData({ ...formData, expiration_date: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-brand-dark dark:text-brand-cream',
                      formErrors.expiration_date
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800'
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t border-brand-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-brand-cream hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createCertification.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  {createCertification.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                  Add Certification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
