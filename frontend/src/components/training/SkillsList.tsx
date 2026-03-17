import React, { useState, useEffect, useMemo } from 'react';
import { Trash2, Edit, Eye, Plus, Search, Filter, Loader2, GraduationCap } from 'lucide-react';
import type { Skill } from './types';
import { skillsApi } from './api';
import ConfirmDialog from '../ConfirmDialog';
import { useTranslation } from '@/i18n'

interface FiltersState {
  search: string;
  category: string;
  sort: 'name' | 'category' | 'recently_created';
}

export const SkillsList: React.FC<{
  onAddClick: () => void;
  onEditClick: (skill: Skill) => void;
  onViewClick: (skill: Skill) => void;
  onAssessmentClick: (skill: Skill) => void;
}> = ({ onAddClick, onEditClick, onViewClick, onAssessmentClick }) => {
  const { t } = useTranslation()
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FiltersState>({
    search: '',
    category: '',
    sort: 'name',
  });
  const [categories, setCategories] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteSkillConfirm, setDeleteSkillConfirm] = useState<{ id: string; name: string } | null>(null);

  const loadSkills = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const apiFilters: { category?: string; search?: string } = {};
      if (filters.category) apiFilters.category = filters.category;
      if (filters.search) apiFilters.search = filters.search;
      const data = await skillsApi.listSkills(apiFilters);
      setSkills(data);
      const uniqueCategories = Array.from(new Set(data.map((s) => s.category))).sort();
      setCategories(uniqueCategories);
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Failed to load skills');
    } finally {
      setLoading(false);
    }
  }, [filters.category, filters.search]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleDelete = async (id: string) => {
    try {
      setDeleting(id);
      await skillsApi.deleteSkill(id);
      setSkills((prev) => prev.filter((s) => s.id !== id));
      setDeleteSkillConfirm(null);
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Failed to delete skill');
    } finally {
      setDeleting(null);
    }
  };

  const sortedSkills = useMemo(() => {
    return [...skills].sort((a, b) => {
      switch (filters.sort) {
        case 'category':
          return a.category.localeCompare(b.category);
        case 'recently_created':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'name':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [filters.sort, skills]);

  if (loading && skills.length === 0) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Staff Skills & Training
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            Manage staff competencies and assessments
          </p>
        </div>
        <button
          onClick={onAddClick}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-accent px-4 py-2.5 font-medium text-white hover:bg-brand-accent dark:bg-brand-accent-light dark:hover:bg-brand-accent transition-colors"
        >
          <Plus aria-hidden="true" className="w-5 h-5" />
          Add Skill
        </button>
      </div>

      {/* Filters */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
          <input
            type="text"
            placeholder={t('components.training.skillsList.searchSkillsByName')}
            aria-label={t('components.training.skillsList.searchSkillsByName2')}
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full rounded-xl border border-brand-border bg-white py-2.5 pl-10 pr-4 text-brand-dark placeholder-earth-500 dark:placeholder-earth-500 dark:border-earth-700 dark:bg-brand-surface dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-amber-400"
          />
        </div>

        {/* Filters row */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <Filter aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
            <select
              id="skills-category-filter"
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="flex-1 rounded-xl border border-brand-border bg-white px-3 py-2.5 text-brand-dark dark:border-earth-700 dark:bg-brand-surface dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-amber-400"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <select
            id="skills-sort-filter"
            aria-label="Sort skills by"
            value={filters.sort}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                sort: e.target.value as FiltersState['sort'],
              }))
            }
            className="rounded-xl border border-brand-border bg-white px-3 py-2.5 text-brand-dark dark:border-earth-700 dark:bg-brand-surface dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-amber-400"
          >
            <option value="name">Sort by Name</option>
            <option value="category">Sort by Category</option>
            <option value="recently_created">Recently Created</option>
          </select>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Empty state */}
      {sortedSkills.length === 0 && !loading && (
        <div className="rounded-xl border-2 border-dashed border-brand-border bg-brand-cream dark:border-earth-700 dark:bg-earth-800 p-12 text-center">
          <GraduationCap aria-hidden="true" className="w-12 h-12 mx-auto text-brand-dark/70 dark:text-brand-cream/70 mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            No skills found. Create your first skill to get started.
          </p>
        </div>
      )}

      {/* Table */}
      {sortedSkills.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-brand-border bg-white dark:border-earth-700 dark:bg-earth-800 shadow-sm">
          <table className="w-full">
            <thead className="border-b border-brand-border bg-brand-cream dark:border-earth-700 dark:bg-brand-surface/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Proficiency Levels
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Assessments
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-brand-dark/70 dark:text-brand-cream/80">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border dark:divide-earth-700">
              {sortedSkills.map((skill) => (
                <tr
                  key={skill.id}
                  className="hover:bg-brand-cream dark:hover:bg-brand-surface/50 transition-colors"
                >
                  <td className="px-6 py-4 text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {skill.name}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className="inline-block rounded-full bg-brand-cream dark:bg-brand-surface/30 px-3 py-1 text-xs font-medium text-brand-accent dark:text-brand-cream">
                      {skill.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="flex flex-wrap gap-2">
                      {skill.proficiency_levels?.map((level) => (
                        <span
                          key={level}
                          className={`inline-block rounded-full px-2 py-1 text-xs font-medium capitalize ${
                            level === 'beginner'
                              ? 'bg-brand-cream text-brand-dark dark:bg-brand-surface dark:text-earth-300'
                              : level === 'intermediate'
                              ? 'bg-brand-cream text-brand-accent dark:bg-brand-dark/30 dark:text-brand-accent-light'
                              : 'bg-brand-cream text-brand-accent dark:bg-brand-surface/30 dark:text-brand-accent-light'
                          }`}
                        >
                          {level}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    <button
                      onClick={() => onAssessmentClick(skill)}
                      className="hover:text-brand-accent dark:hover:text-brand-accent transition-colors"
                    >
                      {skill.assessments_count} question{skill.assessments_count !== 1 ? 's' : ''}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onViewClick(skill)}
                        className="rounded-xl p-2 text-brand-accent hover:bg-brand-cream dark:text-brand-accent-light dark:hover:bg-brand-surface transition-colors"
                        title="View progress"
                      >
                        <Eye aria-hidden="true" className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onEditClick(skill)}
                        className="rounded-xl p-2 text-brand-accent hover:bg-brand-cream dark:text-brand-accent-light dark:hover:bg-brand-surface transition-colors"
                        title="Edit skill"
                      >
                        <Edit aria-hidden="true" className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteSkillConfirm({ id: skill.id, name: skill.name })}
                        disabled={deleting === skill.id}
                        className="rounded-xl p-2 text-red-600 hover:bg-red-50 dark:bg-red-900/20 disabled:opacity-50 dark:text-red-400 dark:hover:bg-brand-surface transition-colors"
                        aria-label={`Delete skill ${skill.name}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer info */}
      <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
        Showing {sortedSkills.length} of {skills.length} skills
      </div>

      <ConfirmDialog
        isOpen={!!deleteSkillConfirm}
        title="Delete Skill?"
        message={`Are you sure you want to delete "${deleteSkillConfirm?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => { if (deleteSkillConfirm) handleDelete(deleteSkillConfirm.id) }}
        onCancel={() => setDeleteSkillConfirm(null)}
        loading={!!deleting}
      />
    </div>
  );
};
