/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { usePreferences } from '../contexts/PreferencesContext';
import { useCallback } from 'react';

interface FavoriteAction {
  id: string;
  label: string;
  icon: string;
  action: string;
  metadata?: Record<string, unknown>;
}

export function useFavoriteActions() {
  const { preferences, updatePreferences } = usePreferences();

  const isFavorite = useCallback((actionId: string): boolean => {
    return preferences.favorite_actions.some((fav: FavoriteAction | string) => 
      typeof fav === 'string' ? fav === actionId : fav.id === actionId
    );
  }, [preferences.favorite_actions]);

  const addFavorite = useCallback(async (action: FavoriteAction | string) => {
    const actionId = typeof action === 'string' ? action : action.id;
    if (!isFavorite(actionId)) {
      const updated = [...preferences.favorite_actions, action];
      await updatePreferences({ favorite_actions: updated });
    }
  }, [isFavorite, preferences.favorite_actions, updatePreferences]);

  const removeFavorite = useCallback(async (actionId: string) => {
    const updated = preferences.favorite_actions.filter((fav: FavoriteAction | string) =>
      typeof fav === 'string' ? fav !== actionId : fav.id !== actionId
    );
    await updatePreferences({ favorite_actions: updated });
  }, [preferences.favorite_actions, updatePreferences]);

  const reorderFavorites = useCallback(async (reordered: (FavoriteAction | string)[]) => {
    await updatePreferences({ favorite_actions: reordered });
  }, [updatePreferences]);

  return {
    favorites: preferences.favorite_actions as (FavoriteAction | string)[],
    isFavorite,
    addFavorite,
    removeFavorite,
    reorderFavorites,
  };
}
