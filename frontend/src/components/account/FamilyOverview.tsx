/**
 * FamilyOverview Component
 *
 * Displays comprehensive household information including linked accounts,
 * pending link requests, and aggregated household data (holds, checkouts, fines).
 */

import React, { useEffect, useState } from 'react';
import { Users, AlertCircle, Loader, Plus } from 'lucide-react';
import { LinkFamilyAccountForm } from './LinkFamilyAccountForm';
import { PendingLinksList } from './PendingLinksList';

interface LinkedAccountInfo {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  relationship: string;
  link_status: string;
  linked_at?: string;
}

interface HouseholdData {
  viewing_as_user_id: number;
  viewing_as_name: string;
  relationship: string;
  household_id?: number;
  household_members: LinkedAccountInfo[];
  pending_requests: any[];
  holds: any[];
  checkouts: any[];
  fines: any[];
  total_holds: number;
  total_checkouts: number;
  total_fines_amount: number;
}

interface FamilyOverviewProps {
  onClose?: () => void;
}

export const FamilyOverview: React.FC<FamilyOverviewProps> = ({ onClose }) => {
  const [householdData, setHouseholdData] = useState<HouseholdData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLinkForm, setShowLinkForm] = useState(false);

  useEffect(() => {
    fetchHouseholdData();
  }, []);

  const fetchHouseholdData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/households/me');

      if (!response.ok) {
        throw new Error('Failed to load household data');
      }

      const data = await response.json();
      setHouseholdData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load household data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 gap-2 text-earth-600">
        <Loader className="w-5 h-5 animate-spin" />
        <span>Loading family information...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-red-800">{error}</div>
        </div>
      </div>
    );
  }

  if (!householdData) {
    return (
      <div className="text-center text-earth-600 py-8">
        <p>Unable to load household information</p>
      </div>
    );
  }

  const isParent = householdData.relationship === 'parent';
  const hasLinkedAccounts = householdData.household_members.length > 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-earth-900 flex items-center gap-2">
            <Users className="w-6 h-6" />
            Family Account
          </h2>
          <p className="text-earth-600 mt-1">
            {isParent ? 'Manage your family accounts' : 'View linked family account'}
          </p>
        </div>
      </div>

      {/* Linked Accounts */}
      {hasLinkedAccounts && (
        <div className="bg-white border border-earth-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-earth-900 mb-4">Linked Accounts</h3>
          <div className="space-y-3">
            {householdData.household_members.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-3 bg-earth-50 rounded">
                <div>
                  <p className="font-medium text-earth-900">
                    {member.first_name} {member.last_name}
                  </p>
                  <p className="text-sm text-earth-600">{member.email}</p>
                </div>
                <span className="text-xs font-medium bg-blue-100 text-blue-800 px-2.5 py-1 rounded">
                  {member.relationship === 'parent' ? 'Parent' : 'Child'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Link Requests (for parents) */}
      {isParent && householdData.pending_requests.length > 0 && (
        <div className="bg-white border border-earth-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-earth-900 mb-4">
            Pending Link Requests ({householdData.pending_requests.length})
          </h3>
          <PendingLinksList onLinkApproved={fetchHouseholdData} onLinkDeclined={fetchHouseholdData} />
        </div>
      )}

      {/* Request Link (for children) */}
      {householdData.relationship !== 'parent' && !hasLinkedAccounts && (
        <div className="bg-white border border-earth-200 rounded-lg p-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-lg font-semibold text-earth-900">Link to Parent Account</h3>
            {!showLinkForm && (
              <button
                onClick={() => setShowLinkForm(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                New Link Request
              </button>
            )}
          </div>

          {showLinkForm ? (
            <LinkFamilyAccountForm
              onSuccess={() => {
                setShowLinkForm(false);
                fetchHouseholdData();
              }}
              onCancel={() => setShowLinkForm(false)}
            />
          ) : (
            <p className="text-earth-600">
              Request to link your account to your parent's account to access shared family
              features.
            </p>
          )}
        </div>
      )}

      {/* Aggregated Household Data */}
      {hasLinkedAccounts && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Holds Summary */}
          <div className="bg-white border border-earth-200 rounded-lg p-4">
            <p className="text-sm text-earth-600">Total Holds</p>
            <p className="text-3xl font-bold text-earth-900 mt-2">
              {householdData.total_holds}
            </p>
            {householdData.holds.length > 0 && (
              <p className="text-xs text-earth-600 mt-2">
                {householdData.holds.length} items on hold across family
              </p>
            )}
          </div>

          {/* Checkouts Summary */}
          <div className="bg-white border border-earth-200 rounded-lg p-4">
            <p className="text-sm text-earth-600">Total Checkouts</p>
            <p className="text-3xl font-bold text-earth-900 mt-2">
              {householdData.total_checkouts}
            </p>
            {householdData.checkouts.length > 0 && (
              <p className="text-xs text-earth-600 mt-2">
                {householdData.checkouts.length} items checked out
              </p>
            )}
          </div>

          {/* Fines Summary */}
          <div className="bg-white border border-earth-200 rounded-lg p-4">
            <p className="text-sm text-earth-600">Total Fines</p>
            <p className="text-3xl font-bold text-earth-900 mt-2">
              ${householdData.total_fines_amount.toFixed(2)}
            </p>
            {householdData.total_fines_amount > 0 && (
              <p className="text-xs text-red-600 mt-2">
                Outstanding family fines
              </p>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!hasLinkedAccounts && householdData.relationship === 'self' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <Users className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900">Get Started with Family Linking</h4>
              <p className="text-sm text-blue-800 mt-1">
                Link your account with family members to share holds, checkouts, and manage fines
                together. Request to link to a parent's account or wait for link requests from
                children.
              </p>
              <button
                onClick={() => setShowLinkForm(true)}
                className="mt-3 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
              >
                Request Family Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Button */}
      {onClose && (
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-earth-700 bg-white border border-earth-300 rounded hover:bg-earth-50"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};
