import React, { useState, useEffect, useRef } from 'react';
import { Search, Filter, Loader2, Users } from 'lucide-react';
import type { UserSkillProgress, ProficiencyLevel } from './types';
import { skillsApi } from './api';
import { Modal } from '../ui/Modal';
import { useTranslation } from '@/i18n'

interface Props {
  isOpen: boolean;
  skillId: string | null;
  skillName: string | null;
  onClose: () => void;
  onShowToast?: (message: string, type: 'success' | 'error') => void;
}

interface FiltersState {
  search: string;
  proficiency: ProficiencyLevel | '';
}

const PROFICIENCY_COLORS: Record<ProficiencyLevel, { bg: string; text: string; dot: string }> = {
  beginner: {
    bg: 'bg-brand-cream dark:bg-brand-surface',
    text: 'text-brand-dark dark:text-brand-cream',
    dot: 'bg-brand-accent',
  },
  intermediate: {
    bg: 'bg-brand-cream dark:bg-brand-dark/30',
    text: 'text-brand-accent dark:text-brand-accent-light',
    dot: 'bg-brand-accent',
  },
  advanced: {
    bg: 'bg-brand-cream dark:bg-brand-surface/30',
    text: 'text-brand-accent dark:text-brand-accent-light',
    dot: 'bg-brand-accent',
  },
};

export const SkillUserProgress: React.FC<Props> = ({ isOpen, skillId, skillName, onClose, onShowToast }) => {
  const { t } = useTranslation()
  const [users, setUsers] = useState<UserSkillProgress[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<FiltersState>({
    search: '',
    proficiency: '',
  });

  // Track mounted state to prevent state updates after unmount
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadUserProgress = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await skillsApi.getUserProgress(skillId!);
      if (mountedRef.current) {
        setUsers(data);
      }
    } catch (_err) {
      if (mountedRef.current) {
        const errorMessage = _err instanceof Error ? _err.message : 'Failed to load staff progress';
        onShowToast?.(errorMessage, 'error');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [skillId, onShowToast]);

  useEffect(() => {
    if (isOpen && skillId) {
      loadUserProgress();
    }
  }, [isOpen, skillId, loadUserProgress]);

  const filteredUsers = users
    .filter((user) => {
      const matchesSearch = user.user_name.toLowerCase().includes(filters.search.toLowerCase());
      const matchesProficiency = !filters.proficiency || user.current_proficiency === filters.proficiency;
      return matchesSearch && matchesProficiency;
    })
    .sort((a, b) => {
      const proficiencyOrder = { beginner: 1, intermediate: 2, advanced: 3 };
      const profDiff = proficiencyOrder[b.current_proficiency] - proficiencyOrder[a.current_proficiency];
      if (profDiff !== 0) return profDiff;
      return a.user_name.localeCompare(b.user_name);
    });

  const getProficiencyBadgeColor = (level: ProficiencyLevel) => {
    return PROFICIENCY_COLORS[level];
  };

  const getProgressPercentage = (user: UserSkillProgress): number => {
    if (user.total_assessments === 0) return 0;
    return Math.round((user.assessments_passed / user.total_assessments) * 100);
  };

  if (!isOpen || !skillId) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Staff Progress"
      size="2xl"
    >
      {/* Subtitle */}
      <div className="mb-6 pb-4 border-b border-brand-border dark:border-earth-700">
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{skillName}</p>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-3 rounded-xl bg-brand-cream dark:bg-brand-surface/50 p-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
          <input
            type="text"
            placeholder={t('components.training.skillUserProgress.searchStaffByName')}
            aria-label={t('components.training.skillUserProgress.searchStaffByName2')}
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full rounded-xl border border-brand-border bg-white py-2.5 pl-10 pr-4 text-brand-dark placeholder-earth-500 dark:placeholder-earth-500 dark:border-earth-700 dark:bg-earth-800 dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-amber-400"
          />
        </div>

        {/* Proficiency Filter */}
        <div className="flex items-center gap-2">
          <Filter aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
          <select
            id="proficiency-level-filter"
            aria-label={t('components.training.skillUserProgress.filterByProficiencyLevel')}
            value={filters.proficiency}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                proficiency: e.target.value as FiltersState['proficiency'],
              }))
            }
            className="flex-1 rounded-xl border border-brand-border bg-white px-3 py-2.5 text-brand-dark dark:border-earth-700 dark:bg-earth-800 dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-amber-400"
          >
            <option value="">All Proficiency Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
        </div>
      )}

      {/* Empty state */}
      {!loading && users.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-brand-border bg-brand-cream dark:border-earth-700 dark:bg-brand-surface/50 p-12 text-center">
          <Users aria-hidden="true" className="w-12 h-12 mx-auto text-brand-dark/70 dark:text-brand-cream/80 mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('components.training.skillUserProgress.noStaffHaveStartedThis')}</p>
        </div>
      )}

      {/* No results */}
      {!loading && users.length > 0 && filteredUsers.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-brand-border bg-brand-cream dark:border-earth-700 dark:bg-brand-surface/50 p-12 text-center">
          <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('components.training.skillUserProgress.noStaffMatchYourFilters')}</p>
        </div>
      )}

      {/* Table */}
      {!loading && filteredUsers.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-brand-border dark:border-earth-700">
          <table className="w-full">
            <thead className="border-b border-brand-border bg-brand-cream dark:border-earth-700 dark:bg-brand-surface/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Staff Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Proficiency Level
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Assessments Passed
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Last Assessed
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border bg-white dark:divide-earth-700 dark:bg-earth-800">
              {filteredUsers.map((user) => {
                const colors = getProficiencyBadgeColor(user.current_proficiency);
                const progressPercent = getProgressPercentage(user);
                const lastAssessedDate = user.last_assessed ? new Date(user.last_assessed) : null;

                return (
                  <tr key={user.user_id} className="hover:bg-brand-cream dark:hover:bg-brand-surface/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-brand-dark dark:text-brand-cream">
                      {user.user_name}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 ${colors.bg}`}>
                        <span className={`h-2 w-2 rounded-full ${colors.dot}`}></span>
                        <span className={`capitalize font-medium ${colors.text}`}>
                          {user.current_proficiency}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-brand-dark dark:text-brand-cream">
                      <div className="flex items-center gap-2">
                        <span>
                          {user.assessments_passed}/{user.total_assessments}
                        </span>
                        {user.total_assessments > 0 && (
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-brand-cream dark:bg-brand-surface">
                            <div
                              className={`h-full ${
                                progressPercent >= 80
                                  ? 'bg-brand-accent'
                                  : progressPercent >= 50
                                    ? 'bg-brand-accent'
                                    : 'bg-red-500'
                              }`}
                              style={{ width: `${progressPercent}%` }}
                            ></div>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-brand-cream dark:bg-brand-surface">
                          <div
                            className={`h-full ${
                              user.score >= 80
                                ? 'bg-brand-accent'
                                : user.score >= 50
                                  ? 'bg-brand-accent'
                                  : 'bg-red-500'
                            }`}
                            style={{ width: `${Math.min(user.score, 100)}%` }}
                          ></div>
                        </div>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">{user.score.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {lastAssessedDate ? (
                        <>
                          <div>{lastAssessedDate.toLocaleDateString()}</div>
                          <div className="text-xs text-brand-dark/70 dark:text-brand-cream/80">
                            {lastAssessedDate.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </>
                      ) : (
                        <span className="text-brand-dark/70 dark:text-brand-cream/80">Not yet assessed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="mt-6 flex items-center justify-between pt-6 border-t border-brand-border dark:border-earth-700">
        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          Showing {filteredUsers.length} of {users.length} staff
        </div>
        <button
          onClick={onClose}
          className="rounded-xl border border-brand-border px-6 py-2.5 font-medium text-brand-dark hover:bg-brand-cream dark:border-earth-700 dark:text-brand-cream/70 dark:hover:bg-brand-surface transition-colors"
        >
          Close
        </button>
      </div>
    </Modal>
  );
};
