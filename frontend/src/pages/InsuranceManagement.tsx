/**
 * Insurance Management Page
 * List, create, and edit insurance policies with expiration tracking
 */

import React, { useState } from 'react';
import { DestructiveActionDialog } from '@/components/dialogs/DestructiveActionDialog';
import { useAuth } from '../contexts/AuthContext';
import { useInsurancePolicies, useCreateInsurancePolicy, useUpdateInsurancePolicy, useDeleteInsurancePolicy } from '../hooks/useComplianceApi';
import {
  Plus,
  Loader2,
  AlertCircle,
  Trash2,
  Edit2,
  Calendar,
  DollarSign,
  Building2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  X,
  RefreshCw,
  Search,
  Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { InsurancePolicy, InsurancePolicyCreate } from '@/types/compliance';

type SortField = 'renewal_date' | 'premium_amount' | 'policy_name';
type SortDirection = 'asc' | 'desc';

const COVERAGE_TYPES = [
  { value: 'general_liability', label: 'General Liability' },
  { value: 'property', label: 'Property' },
  { value: 'workers_comp', label: "Workers' Compensation" },
  { value: 'directors_officers', label: 'Directors & Officers' },
  { value: 'cyber', label: 'Cyber' },
  { value: 'other', label: 'Other' },
];

const PAYMENT_FREQUENCIES = [
  { value: 'annual', label: 'Annual' },
  { value: 'semi-annual', label: 'Semi-Annual' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'monthly', label: 'Monthly' },
];

interface PolicyFormData extends InsurancePolicyCreate {}

export default function InsuranceManagement(): React.ReactElement {
  const { user } = useAuth();
  const { data: policies = [], isLoading: policiesLoading, refetch } = useInsurancePolicies();
  const createPolicy = useCreateInsurancePolicy();
  const updatePolicy = useUpdateInsurancePolicy();
  const deletePolicy = useDeleteInsurancePolicy();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring'>('all');
  const [sortField, setSortField] = useState<SortField>('renewal_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [formData, setFormData] = useState<PolicyFormData>({
    policy_name: '',
    policy_number: '',
    provider: '',
    coverage_type: 'general_liability',
    coverage_amount: 0,
    deductible: 0,
    start_date: '',
    end_date: '',
    renewal_date: '',
    premium_amount: 0,
    payment_frequency: 'annual',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredPolicies = policies.filter((policy) => {
    const matchesSearch = policy.policy_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      policy.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
      policy.policy_number.toLowerCase().includes(searchQuery.toLowerCase());

    if (statusFilter === 'all') return matchesSearch;
    if (statusFilter === 'active') return matchesSearch && policy.is_active;
    if (statusFilter === 'expiring') {
      const daysUntilRenewal = Math.ceil(
        (new Date(policy.renewal_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );
      return matchesSearch && daysUntilRenewal <= 90 && policy.is_active;
    }
    return matchesSearch;
  });

  const sortedPolicies = [...filteredPolicies].sort((a, b) => {
    let compareValue = 0;
    if (sortField === 'renewal_date') {
      compareValue = new Date(a.renewal_date).getTime() - new Date(b.renewal_date).getTime();
    } else if (sortField === 'premium_amount') {
      compareValue = a.premium_amount - b.premium_amount;
    } else if (sortField === 'policy_name') {
      compareValue = a.policy_name.localeCompare(b.policy_name);
    }
    return sortDirection === 'asc' ? compareValue : -compareValue;
  });

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.policy_name.trim()) errors.policy_name = 'Policy name is required';
    if (!formData.policy_number.trim()) errors.policy_number = 'Policy number is required';
    if (!formData.provider.trim()) errors.provider = 'Provider is required';
    if (!formData.renewal_date) errors.renewal_date = 'Renewal date is required';
    if (formData.coverage_amount <= 0) errors.coverage_amount = 'Coverage amount must be greater than 0';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingId) {
        await updatePolicy.mutateAsync({
          id: editingId,
          data: formData,
        });
      } else {
        await createPolicy.mutateAsync(formData);
      }
      resetForm();
    } catch (err: unknown) {
      // Error handling is done in the mutation
    }
  };

  const resetForm = () => {
    setFormData({
      policy_name: '',
      policy_number: '',
      provider: '',
      coverage_type: 'general_liability',
      coverage_amount: 0,
      deductible: 0,
      start_date: '',
      end_date: '',
      renewal_date: '',
      premium_amount: 0,
      payment_frequency: 'annual',
    });
    setFormErrors({});
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (policy: InsurancePolicy) => {
    setFormData({
      policy_name: policy.policy_name,
      policy_number: policy.policy_number,
      provider: policy.provider,
      coverage_type: policy.coverage_type,
      coverage_amount: policy.coverage_amount,
      deductible: policy.deductible,
      start_date: policy.start_date,
      end_date: policy.end_date,
      renewal_date: policy.renewal_date,
      premium_amount: policy.premium_amount,
      payment_frequency: policy.payment_frequency,
      agent_name: policy.agent_name,
      agent_email: policy.agent_email,
      agent_phone: policy.agent_phone,
      notes: policy.notes,
    });
    setEditingId(policy.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setPendingDeleteId(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    try {
      await deletePolicy.mutateAsync(pendingDeleteId);
    } catch (err: unknown) {
      // Error handling is done in the mutation
    } finally {
      setShowDeleteConfirm(false);
      setPendingDeleteId(null);
    }
  };

  if (policiesLoading && !policies.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 motion-safe:animate-spin text-lsc-orange" />
      </div>
    );
  }

  return (
    <>
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Insurance Policies
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                Manage and track insurance policies
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Policy
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
              <input
                type="text"
                placeholder="Search policies..."
                aria-label="Search policies"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Policies</option>
              <option value="active">Active Only</option>
              <option value="expiring">Expiring Soon (90 days)</option>
            </select>
            <select
              value={`${sortField}:${sortDirection}`}
              onChange={(e) => {
                const [field, direction] = e.target.value.split(':');
                setSortField(field as SortField);
                setSortDirection(direction as SortDirection);
              }}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="renewal_date:asc">Renewal Date (Soonest)</option>
              <option value="renewal_date:desc">Renewal Date (Latest)</option>
              <option value="premium_amount:asc">Premium (Low to High)</option>
              <option value="premium_amount:desc">Premium (High to Low)</option>
              <option value="policy_name:asc">Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Policies Table */}
        {sortedPolicies.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-12 text-center">
            <FileText className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/20 mx-auto mb-4" />
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">No policies found</p>
            <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-sm mt-1">
              {searchQuery ? 'Try adjusting your search criteria' : 'Create your first insurance policy'}
            </p>
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-700/30">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Policy Details
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Coverage
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Renewal
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Premium
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Status
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {sortedPolicies.map((policy) => {
                    const daysUntilRenewal = Math.ceil(
                      (new Date(policy.renewal_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                    );
                    const isExpiring = daysUntilRenewal <= 90 && daysUntilRenewal > 0;

                    return (
                      <tr key={policy.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {policy.policy_name}
                            </p>
                            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                              {policy.provider}
                            </p>
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mt-1">
                              #{policy.policy_number}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                              ${policy.coverage_amount.toLocaleString()}
                            </p>
                            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 capitalize">
                              {COVERAGE_TYPES.find((t) => t.value === policy.coverage_type)?.label}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {new Date(policy.renewal_date).toLocaleDateString()}
                            </p>
                            <p className={clsx(
                              'text-xs font-medium mt-1',
                              isExpiring
                                ? 'text-orange-600 dark:text-orange-400'
                                : daysUntilRenewal < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-green-600 dark:text-green-400'
                            )}>
                              {daysUntilRenewal < 0
                                ? `${Math.abs(daysUntilRenewal)} days overdue`
                                : `${daysUntilRenewal} days`}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            ${policy.premium_amount.toLocaleString()}
                          </p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                            {PAYMENT_FREQUENCIES.find((f) => f.value === policy.payment_frequency)?.label}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          {policy.is_active ? (
                            <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                              <span className="text-sm font-medium text-green-600 dark:text-green-400">
                                Active
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
                              <span className="text-sm font-medium text-red-600 dark:text-red-400">
                                Inactive
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEdit(policy)}
                              className="p-2 text-lsc-orange hover:bg-lsc-orange/10 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(policy.id)}
                              className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:bg-red-900/30/50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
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
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between z-10">
              <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                {editingId ? 'Edit Insurance Policy' : 'Add Insurance Policy'}
              </h2>
              <button
                onClick={resetForm}
                className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Row 1 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Policy Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.policy_name}
                    onChange={(e) => setFormData({ ...formData, policy_name: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.policy_name
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                  {formErrors.policy_name && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formErrors.policy_name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Policy Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.policy_number}
                    onChange={(e) => setFormData({ ...formData, policy_number: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.policy_number
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                  {formErrors.policy_number && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formErrors.policy_number}</p>
                  )}
                </div>
              </div>

              {/* Row 2 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Provider <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.provider}
                    onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.provider
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Coverage Type
                  </label>
                  <select
                    value={formData.coverage_type}
                    onChange={(e) => setFormData({ ...formData, coverage_type: e.target.value as any })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  >
                    {COVERAGE_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Coverage Amount ($)
                  </label>
                  <input
                    type="number"
                    value={formData.coverage_amount}
                    onChange={(e) => setFormData({ ...formData, coverage_amount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Deductible ($)
                  </label>
                  <input
                    type="number"
                    value={formData.deductible}
                    onChange={(e) => setFormData({ ...formData, deductible: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              {/* Row 4 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              {/* Row 5 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Renewal Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.renewal_date}
                    onChange={(e) => setFormData({ ...formData, renewal_date: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.renewal_date
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Premium Amount ($)
                  </label>
                  <input
                    type="number"
                    value={formData.premium_amount}
                    onChange={(e) => setFormData({ ...formData, premium_amount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              {/* Row 6 */}
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Payment Frequency
                </label>
                <select
                  value={formData.payment_frequency}
                  onChange={(e) => setFormData({ ...formData, payment_frequency: e.target.value as any })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                >
                  {PAYMENT_FREQUENCIES.map((freq) => (
                    <option key={freq.value} value={freq.value}>
                      {freq.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Agent Details */}
              <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Agent Information (Optional)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Agent Name
                    </label>
                    <input
                      type="text"
                      value={formData.agent_name || ''}
                      onChange={(e) => setFormData({ ...formData, agent_name: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Agent Email
                    </label>
                    <input
                      type="email"
                      value={formData.agent_email || ''}
                      onChange={(e) => setFormData({ ...formData, agent_email: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPolicy.isPending || updatePolicy.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  {createPolicy.isPending || updatePolicy.isPending ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : null}
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

      <DestructiveActionDialog
        isOpen={showDeleteConfirm}
        title="Delete Policy"
        message="Are you sure you want to delete this policy? This action cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => { setShowDeleteConfirm(false); setPendingDeleteId(null); }}
      />
    </>
  );
}
