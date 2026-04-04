'use client';

import { useState } from 'react';
import { useFavoriteActions } from '../../hooks/useFavoriteActions';
import { SettingsSection } from './SettingsSection';
import { SaveBar } from './SaveBar';

const PREDEFINED_ACTIONS = [
  { id: 'search', label: 'Search', icon: 'magnifying-glass' },
  { id: 'create_item', label: 'Create Item', icon: 'plus' },
  { id: 'bulk_edit', label: 'Bulk Edit', icon: 'pencil-square' },
  { id: 'export', label: 'Export', icon: 'arrow-up-tray' },
  { id: 'import', label: 'Import', icon: 'arrow-down-tray' },
  { id: 'settings', label: 'Settings', icon: 'cog-6-tooth' },
  { id: 'filters', label: 'Filters', icon: 'funnel' },
  { id: 'reports', label: 'Reports', icon: 'chart-bar' },
];

export function FavoriteActionsSettings() {
  const { favorites, reorderFavorites } = useFavoriteActions();
  const [draft, setDraft] = useState(favorites || []);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(favorites);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await reorderFavorites(draft);
      setDraft(draft);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(favorites || []);
  };

  const handleToggleFavorite = (action: (typeof PREDEFINED_ACTIONS)[0]) => {
    const isFavorited = draft.some(
      (f: string | { id: string; label: string; icon: string }) =>
        (typeof f === 'string' ? f : f.id) === action.id
    );

    if (isFavorited) {
      setDraft((prev: typeof draft) =>
        prev.filter((f) => (typeof f === 'string' ? f : f.id) !== action.id)
      );
      return;
    }

    setDraft((prev: typeof draft) => [...prev, action as typeof draft[number]]);
  };

  const moveFavorite = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= draft.length) return;

    const reordered = [...draft];
    const [current] = reordered.splice(index, 1);
    if (current) reordered.splice(nextIndex, 0, current);
    setDraft(reordered);
  };

  const isFavorited = (actionId: string) => {
    return draft.some(
      (f: string | { id: string; label: string; icon: string }) =>
        (typeof f === 'string' ? f : f.id) === actionId
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">
        Favorite Actions
      </h2>

      <div className="bg-earth-50 dark:bg-earth-800 border border-earth-200 dark:border-earth-600 rounded-lg p-4">
        <p className="text-earth-800 dark:text-earth-200 text-sm">
          Pin your most-used actions to the action menu for quick access
          throughout the app.
        </p>
      </div>

      <SettingsSection
        title="Pinned Actions"
        description="Click to add or remove actions from your favorites"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PREDEFINED_ACTIONS.map((action) => {
            const favorited = isFavorited(action.id);
            return (
              <button
                key={action.id}
                onClick={() => handleToggleFavorite(action)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  favorited
                    ? 'border-lsc-orange/50 bg-earth-50 dark:bg-earth-800/30'
                    : 'border-earth-200 dark:border-earth-500 bg-earth-50 dark:bg-earth-700/50 hover:border-earth-300 dark:hover:border-earth-500'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-earth-900 dark:text-white">
                      {action.label}
                    </h4>
                    <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                      {action.id}
                    </p>
                  </div>
                  <div
                    className={`text-xl ${
                      favorited
                        ? 'text-lsc-orange dark:text-lsc-orange-light'
                        : 'text-earth-300 dark:text-earth-300'
                    }`}
                  >
                    ★
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </SettingsSection>

      {draft.length > 0 && (
        <SettingsSection title="Current Favorites">
          <div className="space-y-2 bg-earth-50 dark:bg-earth-700/30 rounded-lg p-4">
            {draft.map((fav: string | { id: string; label: string; icon: string }, idx: number) => {
              const label = typeof fav === 'string' ? fav : fav.label;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between text-earth-700 dark:text-earth-300 p-2"
                >
                  <span className="text-sm font-medium">{label}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moveFavorite(idx, -1)}
                      disabled={idx === 0}
                      className="px-2 py-1 rounded text-xs border border-earth-300 dark:border-earth-500 disabled:opacity-50"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFavorite(idx, 1)}
                      disabled={idx === draft.length - 1}
                      className="px-2 py-1 rounded text-xs border border-earth-300 dark:border-earth-500 disabled:opacity-50"
                    >
                      ↓
                    </button>
                    <span className="text-yellow-500 text-lg">★</span>
                  </div>
                </div>
              );
            })}
          </div>
        </SettingsSection>
      )}

      <SaveBar
        isDirty={isDirty}
        isSaving={isSaving}
        onSave={handleSave}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
