/**
 * Emergency Routing Dashboard
 *
 * Main page for after-hours emergency incident management.
 * Features:
 * - Building status (open/closed/emergency)
 * - Report emergency incidents
 * - View active incidents
 * - Manage on-call schedule
 * - Track follow-up tasks
 * - System security status
 */

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { DASHBOARD_REFRESH_INTERVAL_MS } from '@/constants/timeouts';
import { AlertCircle, AlertTriangle, AlertOctagon, Shield, Clock, CheckCircle } from 'lucide-react';
import { API_BASE } from '@/api/types'

interface BuildingStatus {
  current_status: 'open' | 'closing' | 'closed' | 'emergency';
  status_changed_at: string;
  recent_history: Array<{
    id: number;
    status: string;
    created_at: string;
    reason?: string;
  }>;
}

interface EmergencyIncident {
  id: number;
  incident_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  response_type: string;
  location_description?: string;
  resolved: boolean;
  created_at: string;
  reporter_name?: string;
}

interface OnCallManager {
  schedule_id: number;
  manager_id: number;
  manager_name: string;
  escalation_level: number;
  phone: string;
  email?: string;
  is_available: boolean;
}

interface SystemSecurityStatus {
  all_doors_locked: boolean;
  cameras_operational: boolean;
  alarm_armed: boolean;
  alarm_triggered: boolean;
  remote_access_available: boolean;
  camera_review_url?: string;
  access_log_url?: string;
}

const EmergencyRouting: React.FC = () => {
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);

  // Fetch dashboard data
  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ['emergency-dashboard'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/emergency/dashboard`);
      return response.json();
    },
    refetchInterval: DASHBOARD_REFRESH_INTERVAL_MS, // Refetch every 30 seconds
  });

  // Fetch building status
  const { data: buildingStatus } = useQuery({
    queryKey: ['building-status'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/emergency/building-status`);
      return response.json() as Promise<BuildingStatus>;
    },
  });

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'open':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'closing':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
      case 'closed':
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
      case 'emergency':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertOctagon className="w-5 h-5 text-red-600" />;
      case 'high':
        return <AlertTriangle className="w-5 h-5 text-orange-600" />;
      case 'medium':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'low':
        return <Shield className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />;
      default:
        return null;
    }
  };

  if (dashboardLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-earth-600 dark:text-earth-300">Loading emergency dashboard...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 bg-earth-50 dark:bg-earth-900 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-2">Emergency Routing</h1>
        <p className="text-earth-600 dark:text-earth-300">After-hours incident management and response coordination</p>
      </div>

      {/* Building Status Card */}
      <div className={`rounded-lg shadow-md p-6 mb-6 ${getStatusColor(buildingStatus?.current_status || 'open')}`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold mb-2">Building Status</h2>
            <p className="text-sm opacity-90">
              {buildingStatus?.current_status === 'open' && 'Building is OPEN and staffed'}
              {buildingStatus?.current_status === 'closing' && 'Building CLOSING - emergency procedures active'}
              {buildingStatus?.current_status === 'closed' && 'Building is CLOSED - after-hours mode'}
              {buildingStatus?.current_status === 'emergency' && 'EMERGENCY MODE - emergency responders notified'}
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold capitalize">
              {buildingStatus?.current_status}
            </div>
            {buildingStatus?.status_changed_at && (
              <p className="text-xs opacity-75 mt-1">
                Changed: {new Date(buildingStatus.status_changed_at).toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Active Incidents</p>
              <p className="text-3xl font-bold text-orange-600">
                {dashboard?.active_incidents_count || 0}
              </p>
            </div>
            <AlertCircle className="w-12 h-12 text-orange-200" />
          </div>
        </div>

        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Pending Follow-ups</p>
              <p className="text-3xl font-bold text-yellow-600">
                {dashboard?.pending_followups_count || 0}
              </p>
            </div>
            <Clock className="w-12 h-12 text-yellow-200" />
          </div>
        </div>

        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">On-Call Manager</p>
              <p className="text-lg font-bold text-earth-900 dark:text-earth-50">
                {dashboard?.current_oncall_manager?.manager_name || 'None'}
              </p>
            </div>
            <Shield className="w-12 h-12 text-earth-200" />
          </div>
        </div>

        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">System Status</p>
              <p className="text-lg font-bold text-green-600">
                {dashboard?.system_security_status?.all_doors_locked ? '✓ Secured' : '⚠ Check'}
              </p>
            </div>
            <Shield className="w-12 h-12 text-green-200" />
          </div>
        </div>
      </div>

      {/* Report Incident Button */}
      <div className="mb-6">
        <button
          onClick={() => setShowIncidentForm(!showIncidentForm)}
          className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition"
        >
          {showIncidentForm ? 'Cancel' : 'Report Emergency Incident'}
        </button>
      </div>

      {/* Incident Report Form */}
      {showIncidentForm && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6 mb-6 border-l-4 border-red-600">
          <h3 className="text-xl font-bold mb-4">Report Emergency Incident</h3>
          <IncidentReportForm
            onSubmit={() => {
              setShowIncidentForm(false);
              // Refetch dashboard
            }}
          />
        </div>
      )}

      {/* Recent Incidents */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4">Recent Incidents</h2>
        {dashboard?.recent_incidents && dashboard.recent_incidents.length > 0 ? (
          <div className="space-y-4">
            {dashboard.recent_incidents.map((incident: EmergencyIncident) => (
              <div
                key={incident.id}
                className="border rounded-lg p-4 cursor-pointer hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition"
                onClick={() => setSelectedIncidentId(incident.id)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => setSelectedIncidentId(incident.id))(); } }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {getSeverityIcon(incident.severity)}
                    <div>
                      <h4 className="font-semibold text-earth-900 dark:text-earth-50">
                        {incident.incident_type.replace(/_/g, ' ').toUpperCase()}
                      </h4>
                      <p className="text-sm text-earth-600 dark:text-earth-300">
                        {incident.location_description}
                      </p>
                      <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                        {new Date(incident.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {incident.resolved && (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    )}
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      incident.resolved
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                        : 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300'
                    }`}>
                      {incident.resolved ? 'Resolved' : 'Active'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-earth-600 dark:text-earth-300 text-center py-8">No incidents recorded</p>
        )}
      </div>

      {/* System Security Status */}
      {dashboard?.system_security_status && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">System Security Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-lg ${dashboard.system_security_status.all_doors_locked ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50'}`}>
              <p className="font-semibold text-earth-900 dark:text-earth-50">
                {dashboard.system_security_status.all_doors_locked ? '✓' : '⚠'} All Doors Locked
              </p>
            </div>
            <div className={`p-4 rounded-lg ${dashboard.system_security_status.cameras_operational ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50'}`}>
              <p className="font-semibold text-earth-900 dark:text-earth-50">
                {dashboard.system_security_status.cameras_operational ? '✓' : '⚠'} Cameras Operational
              </p>
            </div>
            <div className={`p-4 rounded-lg ${dashboard.system_security_status.alarm_armed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-yellow-50'}`}>
              <p className="font-semibold text-earth-900 dark:text-earth-50">
                {dashboard.system_security_status.alarm_armed ? '✓' : '⚠'} Alarm Armed
              </p>
            </div>
            <div className={`p-4 rounded-lg ${!dashboard.system_security_status.alarm_triggered ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50'}`}>
              <p className="font-semibold text-earth-900 dark:text-earth-50">
                {!dashboard.system_security_status.alarm_triggered ? '✓' : '⚠'} No Alarm Triggered
              </p>
            </div>
          </div>
          {dashboard.system_security_status.camera_review_url && (
            <div className="mt-4">
              <a
                href={dashboard.system_security_status.camera_review_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lsc-orange dark:text-lsc-orange-light hover:underline"
              >
                Review Camera Footage
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Incident Report Form Component
 */
const IncidentReportForm: React.FC<{ onSubmit: () => void }> = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    incident_type: 'intrusion',
    severity: 'high',
    location_description: '',
    description: '',
    reporter_name: '',
    reporter_contact: '',
  });

  const mutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch(`${API_BASE}/emergency/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: () => {
      alert('Incident reported successfully');
      onSubmit();
    },
    onError: (error) => {
      alert(`Error reporting incident: ${error}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
            Incident Type
          </label>
          <select
            value={formData.incident_type}
            onChange={(e) => setFormData({ ...formData, incident_type: e.target.value })}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg"
          >
            <option value="intrusion">Intrusion</option>
            <option value="alarm">Alarm Triggered</option>
            <option value="fire">Fire</option>
            <option value="medical">Medical Emergency</option>
            <option value="suspicious">Suspicious Activity</option>
            <option value="environmental">Environmental Hazard</option>
            <option value="equipment">Equipment Failure</option>
            <option value="breach">Security Breach</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
            Severity Level
          </label>
          <select
            value={formData.severity}
            onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg"
          >
            <option value="low">Low - Monitor Situation</option>
            <option value="medium">Medium - Notify Manager</option>
            <option value="high">High - Police Non-Emergency</option>
            <option value="critical">Critical - Call 911</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
          Location Description
        </label>
        <input
          type="text"
          value={formData.location_description}
          onChange={(e) => setFormData({ ...formData, location_description: e.target.value })}
          placeholder="e.g., Front entrance, Main reading room"
          className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
          Incident Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Detailed description of the incident..."
          className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg h-24"
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
            Reporter Name
          </label>
          <input
            type="text"
            value={formData.reporter_name}
            onChange={(e) => setFormData({ ...formData, reporter_name: e.target.value })}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
            Contact Information
          </label>
          <input
            type="text"
            value={formData.reporter_contact}
            onChange={(e) => setFormData({ ...formData, reporter_contact: e.target.value })}
            placeholder="Phone or email"
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={mutation.isPending}
        className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg disabled:opacity-50"
      >
        {mutation.isPending ? 'Reporting...' : 'Submit Incident Report'}
      </button>
    </form>
  );
};

export default EmergencyRouting;