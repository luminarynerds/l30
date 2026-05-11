/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FamilyAccountSwitcher Component
 *
 * Displays a dropdown of linked family accounts.
 * Currently shows linked accounts but account switching is deferred to later phase.
 */

import React, { useEffect, useState } from 'react';
import { Users, ChevronDown, Loader } from 'lucide-react';
import { API_BASE } from '@/api/types'

interface LinkedAccount {
  id: number;
  name: string;
  email: string;
  relationship: string; // "self", "parent", "child"
}

interface FamilyAccountSwitcherProps {
  currentUserName: string;
  onAccountSelect?: (accountId: number) => void;
}

export const FamilyAccountSwitcher: React.FC<FamilyAccountSwitcherProps> = ({
  currentUserName,
  onAccountSelect: _onAccountSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [linkedAccounts, setLinkedAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchHouseholdMembers();
    }
  }, [isOpen]);

  const fetchHouseholdMembers = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/households/me`);

      if (!response.ok) {
        throw new Error('Failed to load household information');
      }

      const data = await response.json();

      // Map household members to linked accounts
      const accounts = data.household_members.map(
        (member: { id: number; first_name: string; last_name: string; email: string; relationship: string }) => ({
          id: member.id,
          name: `${member.first_name} ${member.last_name}`,
          email: member.email,
          relationship: member.relationship,
        })
      );

      setLinkedAccounts(accounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load accounts');
      setLinkedAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  // No linked accounts to display
  if (linkedAccounts.length === 0) {
    return null;
  }

  const getRelationshipLabel = (relationship: string) => {
    switch (relationship) {
      case 'parent':
        return 'Parent';
      case 'child':
        return 'Child';
      default:
        return 'You';
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:hover:bg-earth-700 rounded-lg transition-colors"
        title="Family Accounts"
      >
        <Users className="w-4 h-4" />
        <span className="text-sm font-medium">{currentUserName}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg shadow-lg z-50">
          {loading ? (
            <div className="p-4 flex items-center justify-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
              <Loader className="w-4 h-4 motion-safe:animate-spin" />
              <span className="text-sm">Loading accounts...</span>
            </div>
          ) : error ? (
            <div className="p-4 text-sm text-status-danger-600">{error}</div>
          ) : (
            <div className="py-1">
              {linkedAccounts.map((account) => (
                <div
                  key={account.id}
                  className="px-4 py-2 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 cursor-pointer transition-colors border-b last:border-b-0"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{account.name}</p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{account.email}</p>
                    </div>
                    <span className="text-xs bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light px-2 py-1 rounded">
                      {getRelationshipLabel(account.relationship)}
                    </span>
                  </div>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Additional accounts can be managed from the Family tab.
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isOpen && (
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};