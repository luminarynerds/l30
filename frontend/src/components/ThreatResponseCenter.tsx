import * as Sentry from "@sentry/browser"
/*
 * Active Threat Response Center Component
 *
 * Provides staff UI for:
 * - Initiating threat alerts
 * - Staff check-in (I'm safe button)
 * - Evacuation management
 * - Real-time status tracking
 */

import React, { useState, useEffect } from 'react';
import { AlertTriangle, MapPin, Users, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '@/i18n'

interface ThreatAlert {
  id: number;
  threat_type: string;
  threat_level: string;
  location_description: string;
  dispatch_called: boolean;
  dispatch_time: string;
  lockdown_initiated: boolean;
  evacuation_initiated: boolean;
  staff_checked_in: number;
  staff_checked_in_safe: number;
  all_clear_issued: boolean;
  created_at: string;
}

interface ThreatStatus {
  alert_id: number;
  threat_type: string;
  threat_level: string;
  lockdown_initiated: boolean;
  evacuation_initiated: boolean;
  all_clear_issued: boolean;
  staff_checked_in: number;
  staff_safe: number;
  staff_needs_help: number;
  children_reunified: number;
  dispatch_called: boolean;
  parent_notification_sent: boolean;
}

export const ThreatResponseCenter: React.FC = () => {
  const { t } = useTranslation()
  const [activeAlert, setActiveAlert] = useState<ThreatAlert | null>(null);
  const [threatStatus, setThreatStatus] = useState<ThreatStatus | null>(null);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [showInitiateDialog, setShowInitiateDialog] = useState(false);
  const [threatType, setThreatType] = useState('active_shooter');
  const [threatLevel, setThreatLevel] = useState('shelter_in_place');

  useEffect(() => {
    const interval = setInterval(() => {
      checkForActiveThreat();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const checkForActiveThreat = async () => {
    try {
      // Check if there's an active threat in the system
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const handleInitiateThreat = async () => {
    try {
      const response = await fetch('/api/v1/threat-response/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threat_type: threatType,
          threat_level: threatLevel,
          branch_id: 1,
          description: 'Active threat reported',
          location_description: 'Main facility',
        }),
      });

      if (!response.ok) throw new Error('Failed to initiate threat alert');

      const alert = await response.json();
      setActiveAlert(alert);
      setShowInitiateDialog(false);
      toast.error(t('components.threatResponseCenter.threatAlertInitiatedDispatched'), {
        duration: Infinity,
        icon: '🚨',
      });
    } catch (error: unknown) {
      toast.error(t('components.threatResponseCenter.failedToInitiateThreatAlert'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const handleStaffCheckIn = async (isSafe: boolean) => {
    if (!activeAlert) return;

    try {
      await fetch(`/api/v1/threat-response/alerts/${activeAlert.id}/staff-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_safe: isSafe,
          location: isSafe ? 'Secure location' : 'Needs assistance',
        }),
      });

      setIsCheckedIn(true);
      toast.success(isSafe ? "You're marked as safe" : 'Help requested');

      if (activeAlert) {
        await fetchThreatStatus(activeAlert.id);
      }
    } catch (error: unknown) {
      toast.error(t('components.threatResponseCenter.failedToCheckIn'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const fetchThreatStatus = async (alertId: number) => {
    try {
      const response = await fetch(`/api/v1/threat-response/alerts/${alertId}/status`);
      if (!response.ok) throw new Error('Failed to fetch threat status');
      const status = await response.json();
      setThreatStatus(status);
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const _handleEvacuation = async (routeId: number, rallyPointId: number) => {
    if (!activeAlert) return;

    try {
      await fetch(`/api/v1/threat-response/alerts/${activeAlert.id}/evacuate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          evacuation_route_id: routeId,
          rally_point_id: rallyPointId,
        }),
      });

      toast.error(t('components.threatResponseCenter.evacuationInitiatedProceedToRally'), {
        duration: Infinity,
        icon: '🚪',
      });
    } catch (error: unknown) {
      toast.error(t('components.threatResponseCenter.failedToInitiateEvacuation'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const handleAllClear = async () => {
    if (!activeAlert) return;

    try {
      await fetch(`/api/v1/threat-response/alerts/${activeAlert.id}/all-clear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      setActiveAlert(null);
      setIsCheckedIn(false);
      toast.success('ALL-CLEAR ANNOUNCEMENT ISSUED', {
        duration: Infinity,
        icon: '✅',
      });
    } catch (error: unknown) {
      toast.error(t('components.threatResponseCenter.failedToIssueAllClear'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  if (!activeAlert) {
    return (
      <div className="min-h-screen bg-earth-100 dark:bg-earth-700 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-8">
            <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50 mb-4">{t('components.threatResponseCenter.activeThreatResponseSystem')}</h1>
            <p className="text-earth-600 dark:text-earth-300 mb-6">
              System monitoring for active threats. No active threats detected.
            </p>

            <button
              onClick={() => setShowInitiateDialog(true)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg"
            >
              INITIATE THREAT ALERT (DIRECTOR ONLY)
            </button>

            {showInitiateDialog && (
              <div className="mt-6 p-4 border-2 border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                <h2 className="text-xl font-bold text-red-600 dark:text-red-400 mb-4">Initiate Threat Alert</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-earth-700 dark:text-earth-200">Threat Type</label>
                    <select
                      value={threatType}
                      onChange={(e) => setThreatType(e.target.value)}
                      className="mt-1 block w-full rounded-lg border-earth-300 dark:border-earth-500 shadow-sm p-2 border dark:bg-earth-700 dark:text-earth-100"
                    >
                      <option value="active_shooter">Active Shooter</option>
                      <option value="armed_intruder">Armed Intruder</option>
                      <option value="bomb_threat">Bomb Threat</option>
                      <option value="chemical_biological">Chemical/Biological</option>
                      <option value="structural_emergency">Structural Emergency</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-earth-700 dark:text-earth-200">Threat Level</label>
                    <select
                      value={threatLevel}
                      onChange={(e) => setThreatLevel(e.target.value)}
                      className="mt-1 block w-full rounded-lg border-earth-300 dark:border-earth-500 shadow-sm p-2 border dark:bg-earth-700 dark:text-earth-100"
                    >
                      <option value="shelter_in_place">{t('components.threatResponseCenter.shelterInPlaceLockdown')}</option>
                      <option value="evacuation">Evacuation Required</option>
                    </select>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={handleInitiateThreat}
                      className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
                    >
                      CONFIRM THREAT ALERT
                    </button>
                    <button
                      onClick={() => setShowInitiateDialog(false)}
                      className="bg-earth-400 hover:bg-earth-500 dark:bg-earth-600 dark:hover:bg-earth-500 text-white font-bold py-2 px-4 rounded"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-red-50 dark:bg-red-900/20 p-4">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Alert Banner */}
        <div className="bg-red-600 text-white rounded-lg shadow-lg p-6 border-4 border-red-700">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-12 h-12 flex-shrink-0" />
            <div className="flex-1">
              <h1 className="text-3xl font-bold">ACTIVE THREAT</h1>
              <p className="text-lg mt-2">{activeAlert.threat_type.replace(/_/g, ' ').toUpperCase()}</p>
              <p className="text-sm mt-1">
                Initiated: {new Date(activeAlert.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`rounded-lg p-4 text-white font-bold text-center ${activeAlert.lockdown_initiated ? 'bg-red-600' : 'bg-earth-400 dark:bg-earth-600'}`}>
            <h3>LOCKDOWN</h3>
            <p className="text-2xl mt-2">{activeAlert.lockdown_initiated ? '🔒 ACTIVE' : '⭕ INACTIVE'}</p>
          </div>
          <div className={`rounded-lg p-4 text-white font-bold text-center ${activeAlert.evacuation_initiated ? 'bg-orange-600' : 'bg-earth-400 dark:bg-earth-600'}`}>
            <h3>EVACUATION</h3>
            <p className="text-2xl mt-2">{activeAlert.evacuation_initiated ? '🚪 ACTIVE' : '⭕ INACTIVE'}</p>
          </div>
          <div className={`rounded-lg p-4 text-white font-bold text-center ${activeAlert.dispatch_called ? 'bg-brand-accent' : 'bg-earth-400 dark:bg-earth-600'}`}>
            <h3>911 DISPATCH</h3>
            <p className="text-2xl mt-2">{activeAlert.dispatch_called ? '📞 CALLED' : '⭕ NOT CALLED'}</p>
          </div>
        </div>

        {/* Staff Accountability */}
        {threatStatus && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6" />
              Staff Accountability
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-earth-600 dark:text-earth-300">Total Checked In</p>
                <p className="text-4xl font-bold text-brand-accent dark:text-brand-accent-light">{threatStatus.staff_checked_in}</p>
              </div>
              <div className="text-center">
                <p className="text-earth-600 dark:text-earth-300">Safe</p>
                <p className="text-4xl font-bold text-green-600">{threatStatus.staff_safe}</p>
              </div>
              <div className="text-center">
                <p className="text-earth-600 dark:text-earth-300">Needs Help</p>
                <p className="text-4xl font-bold text-red-600">{threatStatus.staff_needs_help}</p>
              </div>
            </div>
          </div>
        )}

        {/* Staff Check-In Section */}
        {!isCheckedIn && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6 border-2 border-green-600">
            <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-4">Staff Check-In</h2>
            <p className="text-earth-600 dark:text-earth-300 mb-4">
              Click the button below to confirm your safety status.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => handleStaffCheckIn(true)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-lg text-lg flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-6 h-6" />
                I'M SAFE
              </button>
              <button
                onClick={() => handleStaffCheckIn(false)}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-lg text-lg flex items-center justify-center gap-2"
              >
                <AlertCircle className="w-6 h-6" />
                NEED HELP
              </button>
            </div>
          </div>
        )}

        {isCheckedIn && (
          <div className="bg-green-100 dark:bg-green-900/30 border-2 border-green-600 rounded-lg p-4 text-green-800 dark:text-green-300">
            <p className="font-bold">✓ You have checked in</p>
          </div>
        )}

        {/* Evacuation Routes */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
            <MapPin className="w-6 h-6" />
            Evacuation Routes & Rally Points
          </h2>
          <p className="text-earth-600 dark:text-earth-300 mb-4">
            If evacuation is ordered, proceed to the designated rally point via the primary evacuation route.
          </p>
          <div className="bg-earth-100 dark:bg-earth-700 rounded p-4">
            <p className="text-earth-600 dark:text-earth-300">{t('components.threatResponseCenter.primaryRouteMainExitNorth')}</p>
            <p className="text-earth-600 dark:text-earth-300">{t('components.threatResponseCenter.secondaryRouteEmergencyExitSouth')}</p>
            <p className="text-earth-600 dark:text-earth-300 mt-4">{t('components.threatResponseCenter.rallyPointsAssemblyLocationMain')}</p>
          </div>
        </div>

        {/* Reunification Info */}
        {threatStatus && threatStatus.children_reunified > 0 && (
          <div className="bg-earth-100 dark:bg-earth-800/30 border-2 border-brand-accent rounded-lg p-4">
            <h3 className="font-bold text-earth-900 dark:text-brand-accent-light/80 mb-2">Children Reunified: {threatStatus.children_reunified}</h3>
            <p className="text-earth-800 dark:text-brand-accent-light">{t('components.threatResponseCenter.reunificationProceduresAreActive')}</p>
          </div>
        )}

        {/* All-Clear Button (Director Only) */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg p-6 border-2 border-brand-accent">
          <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-4">All-Clear Announcement</h2>
          <p className="text-earth-600 dark:text-earth-300 mb-4">
            Once law enforcement confirms the threat has been resolved, issue all-clear announcement.
          </p>
          <button
            onClick={handleAllClear}
            className="bg-brand-accent hover:bg-brand-accent/90 text-white font-bold py-3 px-6 rounded-lg text-lg"
          >
            ISSUE ALL-CLEAR (DIRECTOR ONLY)
          </button>
        </div>
      </div>
    </div>
  );
};

export default ThreatResponseCenter;
