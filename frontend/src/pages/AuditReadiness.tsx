/**
 * Audit Readiness Page
 * Audit checklists and follow-up tracking
 */

import React, { useState } from 'react';
import { useAuditChecklist, useCreateAuditChecklist, useUpdateAuditChecklistItem } from '../hooks/useComplianceApi';
import {
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { AuditChecklist, AuditChecklistCreate } from '@/types/compliance';

const AUDIT_TYPES = [
  { value: 'ada', label: 'ADA Compliance' },
  { value: 'fire_safety', label: 'Fire Safety' },
  { value: 'records_management', label: 'Records Management' },
  { value: 'financial', label: 'Financial' },
  { value: 'personnel', label: 'Personnel' },
  { value: 'general', label: 'General' },
];

export default function AuditReadiness(): React.ReactElement {
  const [selectedAuditType, setSelectedAuditType] = useState<string>('general');
  const { data: auditChecklist, isLoading } = useAuditChecklist(selectedAuditType);
  const createAudit = useCreateAuditChecklist();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const [formData, setFormData] = useState<AuditChecklistCreate>({
    audit_type: 'general',
    audit_name: '',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.audit_name.trim()) errors.audit_name = 'Audit name is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await createAudit.mutateAsync(formData);
      setFormData({
        audit_type: selectedAuditType as any,
        audit_name: '',
      });
      setShowCreateForm(false);
    } catch (err: unknown) {
      // Error handling is done in the mutation
    }
  };

  const toggleExpandItem = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'compliant':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200';
      case 'non_compliant':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200';
      case 'in_progress':
        return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light/80';
      default:
        return 'bg-earth-100 dark:bg-earth-900/30 text-earth-800 dark:text-earth-200';
    }
  };

  const typeLabel = AUDIT_TYPES.find((t) => t.value === selectedAuditType)?.label || 'General';

  if (isLoading && !auditChecklist) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 motion-safe:animate-spin text-lsc-orange" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Audit Readiness
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                Track audit checklists and compliance requirements
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Audit
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Type Selector */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
            Select Audit Type
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            {AUDIT_TYPES.map((type) => (
              <button
                key={type.value}
                onClick={() => setSelectedAuditType(type.value)}
                className={clsx(
                  'px-4 py-2 rounded-lg font-medium transition-all',
                  selectedAuditType === type.value
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream/50 dark:bg-earth-700/50 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20'
                )}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* Current Audit Checklist */}
        {auditChecklist ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
            {/* Audit Header */}
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-700/30">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                    {auditChecklist.audit_name}
                  </h2>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                    Created: {new Date(auditChecklist.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={clsx(
                  'inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold capitalize',
                  auditChecklist.status === 'completed'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                    : auditChecklist.status === 'in_progress'
                      ? 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light/80'
                      : 'bg-earth-100 dark:bg-earth-900/30 text-earth-800 dark:text-earth-200'
                )}>
                  {auditChecklist.status.replace('_', ' ')}
                </span>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    Progress
                  </span>
                  <span className="text-sm font-bold text-lsc-orange">
                    {auditChecklist.completion_percentage}%
                  </span>
                </div>
                <div className="w-full h-2 bg-lsc-border dark:bg-earth-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-lsc-orange transition-all"
                    style={{ width: `${auditChecklist.completion_percentage}%` }}
                  />
                </div>
                <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mt-2">
                  {auditChecklist.completed_items} of {auditChecklist.total_items} items completed
                </div>
              </div>
            </div>

            {/* Checklist Items */}
            <div className="divide-y divide-lsc-border dark:divide-earth-700">
              {auditChecklist.items.map((item) => (
                <div
                  key={item.id}
                  className={clsx(
                    'px-6 py-4 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors',
                    item.status === 'non_compliant' && 'bg-red-50/30 dark:bg-red-900/10'
                  )}
                >
                  <div
                    className="flex items-start gap-4 cursor-pointer"
                    onClick={() => toggleExpandItem(item.id)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => toggleExpandItem(item.id))(); } }}
                  >
                    <div className="mt-1">
                      {expandedItems.has(item.id) ? (
                        <ChevronUp className="w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/70" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/70" />
                      )}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                            {item.item_number}. {item.description}
                          </p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                            {item.category}
                          </p>
                        </div>
                        <span className={clsx(
                          'inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold whitespace-nowrap',
                          getStatusColor(item.status)
                        )}>
                          {item.status === 'compliant' && <CheckCircle2 className="w-3 h-3" />}
                          {item.status.replace('_', ' ')}
                        </span>
                      </div>

                      {/* Expanded Details */}
                      {expandedItems.has(item.id) && (
                        <div className="mt-4 p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg space-y-3">
                          <div>
                            <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream uppercase mb-1">
                              Requirement
                            </p>
                            <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                              {item.requirement}
                            </p>
                          </div>

                          {item.findings && (
                            <div>
                              <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream uppercase mb-1">
                                Findings
                              </p>
                              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                {item.findings}
                              </p>
                            </div>
                          )}

                          {item.corrective_action && (
                            <div>
                              <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream uppercase mb-1">
                                Corrective Action
                              </p>
                              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                {item.corrective_action}
                              </p>
                            </div>
                          )}

                          {item.responsible_party && (
                            <div>
                              <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream uppercase mb-1">
                                Responsible Party
                              </p>
                              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                {item.responsible_party}
                              </p>
                            </div>
                          )}

                          {item.due_date && (
                            <div>
                              <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream uppercase mb-1">
                                Due Date
                              </p>
                              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                                {new Date(item.due_date).toLocaleDateString()}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-12 text-center">
            <FileText className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/20 mx-auto mb-4" />
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">
              No {typeLabel.toLowerCase()} audit checklist
            </p>
            <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-sm mt-1">
              Create a new audit checklist to get started
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="mt-4 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
            >
              Create Audit Checklist
            </button>
          </div>
        )}
      </div>

      {/* Create Audit Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                Create Audit Checklist
              </h2>
              <button
                onClick={() => setShowCreateForm(false)}
                className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAudit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Audit Type
                </label>
                <select
                  value={formData.audit_type}
                  onChange={(e) => setFormData({ ...formData, audit_type: e.target.value as any })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                >
                  {AUDIT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Audit Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.audit_name}
                  onChange={(e) => setFormData({ ...formData, audit_name: e.target.value })}
                  className={clsx(
                    'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                    formErrors.audit_name
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                      : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                  )}
                  placeholder="e.g., Q1 2024 ADA Audit"
                />
                {formErrors.audit_name && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formErrors.audit_name}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createAudit.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  {createAudit.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
