/**
 * Liability Incidents Page
 * Document and track incidents
 */

import React, { useState } from 'react';
import { useIncidents, useCreateIncident, useUpdateIncident } from '../hooks/useComplianceApi';
import {
  Plus,
  Loader2,
  AlertCircle,
  AlertTriangle,
  X,
  Search,
  Calendar,
  FileText,
  CheckCircle2,
  Clock,
  Edit2,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { Incident, IncidentCreate } from '@/types/compliance';

type IncidentType = Incident['incident_type'];
type IncidentStatus = Incident['status'];
type SortField = 'incident_date' | 'severity' | 'status';
type SortDirection = 'asc' | 'desc';

const INCIDENT_TYPES = [
  { value: 'injury', label: 'Injury' },
  { value: 'property_damage', label: 'Property Damage' },
  { value: 'patron_complaint', label: 'Patron Complaint' },
  { value: 'safety_hazard', label: 'Safety Hazard' },
  { value: 'security_breach', label: 'Security Breach' },
  { value: 'accessibility_violation', label: 'Accessibility Violation' },
  { value: 'other', label: 'Other' },
];

const STATUS_OPTIONS: Array<{ value: IncidentStatus; label: string; color: string }> = [
  { value: 'open', label: 'Open', color: 'blue' },
  { value: 'under_investigation', label: 'Under Investigation', color: 'yellow' },
  { value: 'resolved', label: 'Resolved', color: 'green' },
  { value: 'closed', label: 'Closed', color: 'gray' },
];

interface IncidentFormData extends IncidentCreate {}

export default function LiabilityIncidents(): React.ReactElement {
  const { data: incidents = [], isLoading } = useIncidents();
  const createIncident = useCreateIncident();
  const updateIncident = useUpdateIncident();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | IncidentType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [sortField, setSortField] = useState<SortField>('incident_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [formData, setFormData] = useState<IncidentFormData>({
    incident_type: 'injury',
    incident_date: new Date().toISOString().split('T')[0],
    location: '',
    description: '',
    involved_parties: [],
    severity: 'minor',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [partyInput, setPartyInput] = useState('');

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSearch = incident.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.location.toLowerCase().includes(searchQuery.toLowerCase());

    if (typeFilter !== 'all' && incident.incident_type !== typeFilter) return false;
    if (statusFilter !== 'all' && incident.status !== statusFilter) return false;

    return matchesSearch;
  });

  const sortedIncidents = [...filteredIncidents].sort((a, b) => {
    let compareValue = 0;
    if (sortField === 'incident_date') {
      compareValue = new Date(a.incident_date).getTime() - new Date(b.incident_date).getTime();
    } else if (sortField === 'severity') {
      const severityRank = { minor: 0, moderate: 1, severe: 2 };
      compareValue = severityRank[a.severity] - severityRank[b.severity];
    } else if (sortField === 'status') {
      compareValue = a.status.localeCompare(b.status);
    }
    return sortDirection === 'asc' ? compareValue : -compareValue;
  });

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.location.trim()) errors.location = 'Location is required';
    if (!formData.description.trim()) errors.description = 'Description is required';
    if (formData.involved_parties.length === 0) errors.involved_parties = 'At least one party is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingId) {
        await updateIncident.mutateAsync({
          id: editingId,
          data: formData,
        });
      } else {
        await createIncident.mutateAsync(formData);
      }
      resetForm();
    } catch (err: unknown) {
      // Error handling is done in the mutation
    }
  };

  const resetForm = () => {
    setFormData({
      incident_type: 'injury',
      incident_date: new Date().toISOString().split('T')[0],
      location: '',
      description: '',
      involved_parties: [],
      severity: 'minor',
    });
    setFormErrors({});
    setPartyInput('');
    setEditingId(null);
    setShowForm(false);
  };

  const addParty = () => {
    if (partyInput.trim()) {
      setFormData({
        ...formData,
        involved_parties: [...formData.involved_parties, partyInput.trim()],
      });
      setPartyInput('');
    }
  };

  const removeParty = (index: number) => {
    setFormData({
      ...formData,
      involved_parties: formData.involved_parties.filter((_, i) => i !== index),
    });
  };

  if (isLoading && !incidents.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 motion-safe:animate-spin text-lsc-orange" />
      </div>
    );
  }

  const openCount = incidents.filter((i) => i.status === 'open').length;
  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Liability Incidents
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/70 mt-1">
                Document and track incident reports
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Report Incident
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 uppercase font-semibold">Total</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{incidents.length}</p>
            </div>
            <div className="bg-earth-100 dark:bg-earth-800/30 rounded-lg p-3">
              <p className="text-xs text-lsc-orange dark:text-lsc-orange-light uppercase font-semibold">Open</p>
              <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{openCount}</p>
            </div>
            <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
              <p className="text-xs text-green-600 dark:text-green-400 uppercase font-semibold">Resolved</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{resolvedCount}</p>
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
                placeholder="Search incidents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search incidents"
                className="w-full pl-9 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              aria-label="Filter by incident type"
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="all">All Types</option>
              {INCIDENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              aria-label="Filter by status"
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
              aria-label="Sort incidents"
              className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="incident_date:desc">Date (Recent)</option>
              <option value="incident_date:asc">Date (Oldest)</option>
              <option value="severity:desc">Severity (High to Low)</option>
            </select>
          </div>
        </div>

        {/* Incidents List */}
        {sortedIncidents.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-12 text-center">
            <FileText className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/20 mx-auto mb-4" />
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">No incidents found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedIncidents.map((incident) => {
              const typeLabel = INCIDENT_TYPES.find((t) => t.value === incident.incident_type);
              const statusOption = STATUS_OPTIONS.find((s) => s.value === incident.status);
              const severityColor = {
                minor: 'text-lsc-orange dark:text-lsc-orange-light',
                moderate: 'text-yellow-600 dark:text-yellow-400',
                severe: 'text-red-600 dark:text-red-400',
              }[incident.severity];

              return (
                <div
                  key={incident.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={clsx(
                          'text-lg font-bold',
                          severityColor
                        )}>
                          {incident.severity.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {typeLabel?.label}
                          </h3>
                          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                            {incident.location}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={clsx(
                        'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold',
                        statusOption?.color === 'blue'
                          ? 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light/80'
                          : statusOption?.color === 'yellow'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'
                            : statusOption?.color === 'green'
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                              : 'bg-earth-100 dark:bg-earth-900/30 text-earth-800 dark:text-earth-200'
                      )}>
                        {statusOption?.label}
                      </span>
                    </div>
                  </div>

                  <p className="text-lsc-dark dark:text-lsc-cream mb-4">
                    {incident.description}
                  </p>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                    <div>
                      <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                        Date
                      </p>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                        {new Date(incident.incident_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                        Severity
                      </p>
                      <p className={clsx('font-medium capitalize mt-1', severityColor)}>
                        {incident.severity}
                      </p>
                    </div>
                    {incident.police_report_filed && (
                      <div>
                        <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                          Police Report
                        </p>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                          {incident.police_report_number || 'Filed'}
                        </p>
                      </div>
                    )}
                    {incident.insurance_claim_filed && (
                      <div>
                        <p className="text-lsc-dark/60 dark:text-lsc-cream/70 text-xs uppercase font-semibold">
                          Claim
                        </p>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream mt-1">
                          {incident.insurance_claim_number || 'Filed'}
                        </p>
                      </div>
                    )}
                  </div>

                  {incident.involved_parties.length > 0 && (
                    <div className="mb-4 p-3 bg-lsc-cream/30 dark:bg-earth-700/30 rounded-lg">
                      <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream uppercase mb-2">
                        Involved Parties
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {incident.involved_parties.map((party, idx) => (
                          <span
                            key={idx}
                            className="inline-block px-2 py-1 bg-lsc-white dark:bg-earth-800 rounded text-sm text-lsc-dark dark:text-lsc-cream"
                          >
                            {party}
                          </span>
                        ))}
                      </div>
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
            <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                Report Incident
              </h2>
              <button onClick={resetForm} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Incident Type
                  </label>
                  <select
                    value={formData.incident_type}
                    onChange={(e) => setFormData({ ...formData, incident_type: e.target.value as IncidentType })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  >
                    {INCIDENT_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Severity <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="minor">Minor</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Incident Date
                  </label>
                  <input
                    type="date"
                    value={formData.incident_date}
                    onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Location <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className={clsx(
                      'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream',
                      formErrors.location
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                        : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description <span className="text-red-600">*</span>
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className={clsx(
                    'w-full px-4 py-2 rounded-lg border text-lsc-dark dark:text-lsc-cream resize-none',
                    formErrors.description
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/10'
                      : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                  )}
                  placeholder="Describe the incident..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Involved Parties <span className="text-red-600">*</span>
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={partyInput}
                    onChange={(e) => setPartyInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addParty())}
                    className="flex-1 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                    placeholder="Enter party name..."
                  />
                  <button
                    type="button"
                    onClick={addParty}
                    className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
                  >
                    Add
                  </button>
                </div>
                {formData.involved_parties.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.involved_parties.map((party, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-lsc-orange/10 text-lsc-dark dark:text-lsc-cream rounded-full text-sm"
                      >
                        {party}
                        <button
                          type="button"
                          onClick={() => removeParty(idx)}
                          className="text-lsc-orange hover:text-lsc-orange/70"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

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
                  disabled={createIncident.isPending || updateIncident.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  {(createIncident.isPending || updateIncident.isPending) && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                  {editingId ? 'Update' : 'Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
