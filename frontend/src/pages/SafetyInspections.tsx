/**
 * Safety Inspections Page
 * Track fire safety, building code, emergency inspections
 */

import React, { useState } from 'react';
import { useSafetyInspections, useCreateSafetyInspection } from '../hooks/useComplianceApi';
import {
  Plus,
  Loader2,
  AlertCircle,
  Calendar,
  Shield,
  CheckCircle2,
  AlertTriangle,
  X,
  Search,
  Filter,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { SafetyInspection, SafetyInspectionCreate } from '@/types/compliance';

type InspectionType = SafetyInspection['inspection_type'];
type SortField = 'inspection_date' | 'next_due_date' | 'status';
type SortDirection = 'asc' | 'desc';

const INSPECTION_TYPES = [
  { value: 'fire_safety', label: 'Fire Safety', icon: '🔥' },
  { value: 'building_code', label: 'Building Code', icon: '🏢' },
  { value: 'emergency_procedures', label: 'Emergency Procedures', icon: '🚨' },
  { value: 'accessibility', label: 'Accessibility', icon: '♿' },
  { value: 'hazmat', label: 'Hazmat', icon: '☢️' },
];

const STATUS_OPTIONS = [
  { value: 'passed', label: 'Passed', color: 'green' },
  { value: 'passed_with_observations', label: 'Passed with Observations', color: 'yellow' },
  { value: 'failed', label: 'Failed', color: 'red' },
  { value: 'pending', label: 'Pending', color: 'blue' },
];

interface InspectionFormData extends SafetyInspectionCreate {}

export default function SafetyInspections(): React.ReactElement {
  const { data: inspections = [], isLoading } = useSafetyInspections();
  const createInspection = useCreateSafetyInspection();

  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | InspectionType>('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('next_due_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [formData, setFormData] = useState<InspectionFormData>({
    inspection_type: 'fire_safety',
    inspection_date: new Date().toISOString().split('T')[0],
    next_due_date: '',
    inspector_name: '',
    inspector_company: '',
    findings: '',
    status: 'passed',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const filteredInspections = inspections.filter((inspection) => {
    const matchesSearch = inspection.inspector_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inspection.findings.toLowerCase().includes(searchQuery.toLowerCase());

    if (typeFilter !== 'all' && inspection.inspection_type !== typeFilter) return false;
    if (statusFilter !== 'all' && inspection.status !== statusFilter) return false;

    return matchesSearch;
  });

  const sortedInspections = [...filteredInspections].sort((a, b) => {
    let compareValue = 0;
    if (sortField === 'inspection_date') {
      compareValue = new Date(a.inspection_date).getTime() - new Date(b.inspection_date).getTime();
    } else if (sortField === 'next_due_date') {
      compareValue = new Date(a.next_due_date).getTime() - new Date(b.next_due_date).getTime();
    } else if (sortField === 'status') {
      compareValue = a.status.localeCompare(b.status);
    }
    return sortDirection === 'asc' ? compareValue : -compareValue;
  });

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.inspector_name.trim()) errors.inspector_name = 'Inspector name is required';
    if (!formData.inspection_date) errors.inspection_date = 'Inspection date is required';
    if (!formData.next_due_date) errors.next_due_date = 'Next due date is required';
    if (!formData.findings.trim()) errors.findings = 'Findings are required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await createInspection.mutateAsync(formData);
      resetForm();
    } catch (err: unknown) {
      // Error handling is done in the mutation
    }
  };

  const resetForm = () => {
    setFormData({
      inspection_type: 'fire_safety',
      inspection_date: new Date().toISOString().split('T')[0],
      next_due_date: '',
      inspector_name: '',
      inspector_company: '',
      findings: '',
      status: 'passed',
    });
    setFormErrors({});
    setShowForm(false);
  };

  if (isLoading && !inspections.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 motion-safe:animate-spin text-lsc-orange" />
      </div>
    );
  }

  const passedCount = inspections.filter((i) => i.status === 'passed').length;
  const failedCount = inspections.filter((i) => i.status === 'failed').length;

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Safety Inspections
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                Track fire safety, building code, and emergency inspections
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Inspection
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 uppercase font-semibold">Total</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{inspections.length}</p>
            </div>
            <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
              <p className="text-xs text-green-600 dark:text-green-400 uppercase font-semibold">Passed</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{passedCount}</p>
            </div>
            <div className="bg-red-100 dark:bg-red-900/30 rounded-lg p-3">
              <p className="text-xs text-red-600 dark:text-red-400 uppercase font-semibold">Failed</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{failedCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" />
              <input
                type="text"
                placeholder="Search inspections..."
                aria-label="Search inspections"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Types</option>
              {INSPECTION_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Status</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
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
              <option value="next_due_date:asc">Next Due (Soonest)</option>
              <option value="next_due_date:desc">Next Due (Latest)</option>
              <option value="inspection_date:desc">Inspection Date (Recent)</option>
              <option value="status:asc">Status (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Inspections List */}
        {sortedInspections.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-12 text-center">
            <Shield className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/20 mx-auto mb-4" />
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">No inspections found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedInspections.map((inspection) => {
              const typeLabel = INSPECTION_TYPES.find((t) => t.value === inspection.inspection_type);
              const statusOption = STATUS_OPTIONS.find((s) => s.value === inspection.status);
              const daysUntilDue = Math.ceil(
                (new Date(inspection.next_due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
              );

              return (
                <div
                  key={inspection.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{typeLabel?.icon}</span>
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {typeLabel?.label}
                          </h3>
                          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                            Inspector: {inspection.inspector_name}
                            {inspection.inspector_company && ` - ${inspection.inspector_company}`}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={clsx(
                          'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold',
                          statusOption?.color === 'green'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                            : statusOption?.color === 'yellow'
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'
                              : statusOption?.color === 'red'
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200'
                                : 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light/80'
                        )}
                      >
                        {statusOption?.color === 'green' && <CheckCircle2 className="w-3 h-3" />}
                        {statusOption?.color === 'red' && <AlertTriangle className="w-3 h-3" />}
                        {statusOption?.label}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                    <div>
                      <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                        Inspection Date
                      </p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                        {new Date(inspection.inspection_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                        Next Due
                      </p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                        {new Date(inspection.next_due_date).toLocaleDateString()}
                      </p>
                      <p className={clsx(
                        'text-xs font-medium mt-1',
                        daysUntilDue < 0
                          ? 'text-red-600 dark:text-red-400'
                          : daysUntilDue <= 30
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-green-600 dark:text-green-400'
                      )}>
                        {daysUntilDue < 0 ? `${Math.abs(daysUntilDue)} days overdue` : `${daysUntilDue} days`}
                      </p>
                    </div>
                    {inspection.observations_count > 0 && (
                      <div>
                        <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                          Observations
                        </p>
                        <p className="font-medium text-yellow-600 dark:text-yellow-400 mt-1">
                          {inspection.observations_count} items
                        </p>
                      </div>
                    )}
                    {inspection.compliance_score !== undefined && (
                      <div>
                        <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                          Score
                        </p>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                          {inspection.compliance_score}%
                        </p>
                      </div>
                    )}
                  </div>

                  {inspection.findings && (
                    <div className="p-3 bg-lsc-cream/30 dark:bg-earth-700/30 rounded-lg mb-4">
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                        <span className="font-semibold">Findings:</span> {inspection.findings}
                      </p>
                    </div>
                  )}

                  {inspection.corrective_actions_required.length > 0 && (
                    <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                      <p className="font-semibold text-orange-900 dark:text-orange-100 text-sm mb-2">
                        Corrective Actions Required:
                      </p>
                      <ul className="text-sm text-orange-800 dark:text-orange-200 space-y-1">
                        {inspection.corrective_actions_required.map((action, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-orange-600 dark:text-orange-400 font-bold">•</span>
                            <span>{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                Record Safety Inspection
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Inspection Type
                  </label>
                  <select
                    value={formData.inspection_type}
                    onChange={(e) => setFormData({ ...formData, inspection_type: e.target.value as InspectionType })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  >
                    {INSPECTION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Inspector Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.inspector_name}
                    onChange={(e) => setFormData({ ...formData, inspector_name: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.inspector_name
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Inspector Company
                  </label>
                  <input
                    type="text"
                    value={formData.inspector_company || ''}
                    onChange={(e) => setFormData({ ...formData, inspector_company: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Inspection Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.inspection_date}
                    onChange={(e) => setFormData({ ...formData, inspection_date: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.inspection_date
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Next Due Date <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.next_due_date}
                    onChange={(e) => setFormData({ ...formData, next_due_date: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.next_due_date
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Findings <span className="text-red-600">*</span>
                </label>
                <textarea
                  value={formData.findings}
                  onChange={(e) => setFormData({ ...formData, findings: e.target.value })}
                  rows={4}
                  className={clsx(
                    'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream resize-none',
                    formErrors.findings
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                      : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                  )}
                  placeholder="Describe inspection findings..."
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
                  disabled={createInspection.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  {createInspection.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                  Record Inspection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
