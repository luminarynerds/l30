/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/contexts/AuthContext";
import { STAFF_FAVORITES_CHANGED_EVENT } from "@/hooks/useAllHubFavorites";

interface HubFavoriteResponse {
  id: string;
  hub_slug: string;
  item_path: string;
  created_at: string;
}

interface UseHubFavoritesResult {
  favorites: Set<string>;
  isLoading: boolean;
  toggle: (itemPath: string) => Promise<void>;
  isFavorite: (itemPath: string) => boolean;
}

export function useHubFavorites(hubSlug: string): UseHubFavoritesResult {
  const { isAuthenticated, user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState(() => ({
    scope: { isAuthenticated, userId, hubSlug },
    loadedFavorites: new Set<string>(),
    overrides: new Map<string, boolean>(),
    isLoading: isAuthenticated && Boolean(hubSlug),
  }));
  const { scope, loadedFavorites, overrides, isLoading } = state;
  // A new scope also invalidates pending saves, even when returning to a hub.
  if (
    scope.isAuthenticated !== isAuthenticated ||
    scope.userId !== userId ||
    scope.hubSlug !== hubSlug
  ) {
    setState({
      scope: { isAuthenticated, userId, hubSlug },
      loadedFavorites: new Set(),
      overrides: new Map(),
      isLoading: isAuthenticated && Boolean(hubSlug),
    });
  }

  // The initial snapshot cannot overwrite newer local choices. Removing an
  // override on save failure reveals the loaded value, even if it arrived late.
  const favorites = useMemo(() => {
    const next = new Set(loadedFavorites);
    for (const [itemPath, favorite] of overrides) {
      if (favorite) next.add(itemPath);
      else next.delete(itemPath);
    }
    return next;
  }, [loadedFavorites, overrides]);

  const inFlightRef = useRef(new WeakMap<typeof scope, Set<string>>());

  useEffect(() => {
    // An empty slug would fetch all hubs instead of disabling favorites.
    if (!scope.isAuthenticated || !scope.hubSlug) return;
    let cancelled = false;
    apiClient<HubFavoriteResponse[]>("/hub-favorites", {
      method: "GET",
      params: { hub_slug: scope.hubSlug },
    })
      .then((rows) => {
        if (cancelled) return;
        setState((prev) => prev.scope === scope ? {
          ...prev,
          loadedFavorites: new Set((rows ?? []).map((r) => r.item_path)),
          isLoading: false,
        } : prev);
      })
      .catch(() => {
        if (cancelled) return;
        // A failed lookup must not discard optimistic or already-saved choices.
        setState((prev) => prev.scope === scope ? {
          ...prev, loadedFavorites: new Set(), isLoading: false,
        } : prev);
      });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const isFavorite = useCallback(
    (itemPath: string) => favorites.has(itemPath),
    [favorites],
  );

  const toggle = useCallback(
    async (itemPath: string) => {
      if (!scope.isAuthenticated || !scope.hubSlug) return;
      let inFlight = inFlightRef.current.get(scope);
      if (!inFlight) {
        inFlight = new Set();
        inFlightRef.current.set(scope, inFlight);
      }
      if (inFlight.has(itemPath)) return;
      inFlight.add(itemPath);

      const wasFavorite = favorites.has(itemPath);
      const previousOverride = overrides.get(itemPath);
      // Optimistic update
      setState((prev) => {
        if (prev.scope !== scope) return prev;
        const next = new Map(prev.overrides);
        next.set(itemPath, !wasFavorite);
        return { ...prev, overrides: next };
      });

      try {
        if (wasFavorite) {
          await apiClient<null>("/hub-favorites", {
            method: "DELETE",
            body: JSON.stringify({ hub_slug: scope.hubSlug, item_path: itemPath }),
          });
        } else {
          await apiClient<HubFavoriteResponse>("/hub-favorites", {
            method: "POST",
            body: JSON.stringify({ hub_slug: scope.hubSlug, item_path: itemPath }),
          });
        }
        // Notify the staff sidebar's all-favorites view to refetch immediately
        // (it otherwise only refreshes on navigation). See useAllHubFavorites.
        window.dispatchEvent(new Event(STAFF_FAVORITES_CHANGED_EVENT));
      } catch {
        // Roll back
        setState((prev) => {
          if (prev.scope !== scope) return prev;
          const next = new Map(prev.overrides);
          if (previousOverride === undefined) next.delete(itemPath);
          else next.set(itemPath, previousOverride);
          return { ...prev, overrides: next };
        });
      } finally {
        inFlight.delete(itemPath);
      }
    },
    [favorites, overrides, scope],
  );

  return useMemo(
    () => ({ favorites, isLoading, toggle, isFavorite }),
    [favorites, isLoading, toggle, isFavorite],
  );
}

export default useHubFavorites;
