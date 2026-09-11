/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { StrictMode } from "react";

// --- Mocks ---
const apiCalls: Array<{
  path: string;
  method: string;
  body?: string;
  params?: Record<string, unknown>;
}> = [];

// Two layers: the spy is the inner mock used to set up per-test resolutions;
// the outer wrapper records every call into `apiCalls` regardless of which
// resolution path runs.
const apiSpy = vi.fn();
async function apiClientImpl(path: string, options: Record<string, unknown> = {}): Promise<unknown> {
  apiCalls.push({
    path,
    method: (options.method as string) ?? "GET",
    body: options.body as string | undefined,
    params: options.params as Record<string, unknown> | undefined,
  });
  return apiSpy(path, options);
}

vi.mock("@/lib/api-client", () => ({
  apiClient: (path: string, options?: Record<string, unknown>) => apiClientImpl(path, options),
}));

const mockAuth = { isAuthenticated: true, user: { id: 1 } };
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => mockAuth,
}));

// Import after mocks so the hook uses them.
import { useHubFavorites } from "../useHubFavorites";
import { useAllHubFavorites } from "../useAllHubFavorites";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const reportFavorite = {
  id: "1", hub_slug: "report-hub", item_path: "/staff/reports", created_at: "",
};

beforeEach(() => {
  apiCalls.length = 0;
  apiSpy.mockReset();
  apiSpy.mockResolvedValue([]);
  mockAuth.isAuthenticated = true;
  mockAuth.user = { id: 1 };
});

describe("useHubFavorites", () => {
  it("fetches favorites for the given hub slug on mount", async () => {
    apiSpy.mockResolvedValueOnce([
      { id: "1", hub_slug: "report-hub", item_path: "/staff/reports", created_at: "" },
      { id: "2", hub_slug: "report-hub", item_path: "/staff/fines", created_at: "" },
    ]);

    const { result } = renderHook(() => useHubFavorites("report-hub"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(apiCalls[0]).toMatchObject({
      path: "/hub-favorites",
      method: "GET",
      params: { hub_slug: "report-hub" },
    });
    expect(result.current.favorites.has("/staff/reports")).toBe(true);
    expect(result.current.favorites.has("/staff/fines")).toBe(true);
    expect(result.current.isFavorite("/staff/reports")).toBe(true);
    expect(result.current.isFavorite("/missing")).toBe(false);
  });

  it("does not fetch when unauthenticated and toggle is a no-op", async () => {
    mockAuth.isAuthenticated = false;
    const { result } = renderHook(() => useHubFavorites("report-hub"));

    // No GET issued for unauthenticated users.
    expect(apiCalls.length).toBe(0);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.favorites.size).toBe(0);

    await act(async () => {
      await result.current.toggle("/staff/reports");
    });

    expect(apiCalls.length).toBe(0);
    expect(result.current.favorites.size).toBe(0);
  });

  it("toggle adds optimistically and POSTs the favorite", async () => {
    apiSpy.mockResolvedValueOnce([]); // initial GET
    apiSpy.mockResolvedValueOnce({
      id: "1",
      hub_slug: "report-hub",
      item_path: "/staff/reports",
      created_at: "",
    });

    const { result } = renderHook(() => useHubFavorites("report-hub"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.toggle("/staff/reports");
    });

    // Final state: favorited.
    expect(result.current.favorites.has("/staff/reports")).toBe(true);

    // POST was made with the correct body.
    const post = apiCalls.find((c) => c.method === "POST");
    expect(post).toBeDefined();
    expect(post!.path).toBe("/hub-favorites");
    expect(JSON.parse(post!.body as string)).toEqual({
      hub_slug: "report-hub",
      item_path: "/staff/reports",
    });
  });

  it("toggle removes optimistically and DELETEs the favorite", async () => {
    apiSpy.mockResolvedValueOnce([
      { id: "1", hub_slug: "report-hub", item_path: "/staff/reports", created_at: "" },
    ]);
    apiSpy.mockResolvedValueOnce(null); // DELETE

    const { result } = renderHook(() => useHubFavorites("report-hub"));
    await waitFor(() => expect(result.current.favorites.has("/staff/reports")).toBe(true));

    await act(async () => {
      await result.current.toggle("/staff/reports");
    });

    expect(result.current.favorites.has("/staff/reports")).toBe(false);

    const del = apiCalls.find((c) => c.method === "DELETE");
    expect(del).toBeDefined();
    expect(JSON.parse(del!.body as string)).toEqual({
      hub_slug: "report-hub",
      item_path: "/staff/reports",
    });
  });

  it("rolls back optimistic add when the POST rejects", async () => {
    apiSpy.mockResolvedValueOnce([]); // initial GET
    apiSpy.mockRejectedValueOnce(new Error("boom")); // POST fails

    const { result } = renderHook(() => useHubFavorites("report-hub"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.toggle("/staff/reports");
    });

    // Rolled back to NOT favorite.
    expect(result.current.favorites.has("/staff/reports")).toBe(false);
  });

  it("rolls back optimistic remove when the DELETE rejects", async () => {
    apiSpy.mockResolvedValueOnce([
      { id: "1", hub_slug: "report-hub", item_path: "/staff/reports", created_at: "" },
    ]);
    apiSpy.mockRejectedValueOnce(new Error("boom")); // DELETE fails

    const { result } = renderHook(() => useHubFavorites("report-hub"));
    await waitFor(() => expect(result.current.favorites.has("/staff/reports")).toBe(true));

    await act(async () => {
      await result.current.toggle("/staff/reports");
    });

    // Rolled back to STILL favorite.
    expect(result.current.favorites.has("/staff/reports")).toBe(true);
  });

  it("dedups concurrent toggles for the same itemPath", async () => {
    apiSpy.mockResolvedValueOnce([]); // initial GET
    // We only set up ONE POST mock. A second POST call (if dedup is broken)
    // would resolve via the default fn impl.
    let postResolve: ((v: unknown) => void) | null = null;
    const pendingPost = new Promise((res) => {
      postResolve = res;
    });
    apiSpy.mockReturnValueOnce(pendingPost);

    const { result } = renderHook(() => useHubFavorites("report-hub"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let firstToggle!: Promise<void>;
    let secondToggle!: Promise<void>;
    await act(async () => {
      firstToggle = result.current.toggle("/staff/reports");
      // Second toggle while the first is still in-flight: should be deduped.
      secondToggle = result.current.toggle("/staff/reports");
    });

    // Resolve the pending POST so the awaits unwind.
    await act(async () => {
      postResolve!({
        id: "1",
        hub_slug: "report-hub",
        item_path: "/staff/reports",
        created_at: "",
      });
      await firstToggle;
      await secondToggle;
    });

    // Only ONE POST should have happened (the duplicate was deduped).
    const posts = apiCalls.filter((c) => c.method === "POST");
    expect(posts.length).toBe(1);
    expect(result.current.favorites.has("/staff/reports")).toBe(true);
  });

  it("does not load or save favorites without a hub slug", async () => {
    const { result } = renderHook(() => useHubFavorites(""));
    expect(result.current.isLoading).toBe(false);
    await act(() => result.current.toggle("/staff/reports"));
    expect(apiCalls).toEqual([]);
  });

  it("clears the previous hub while the next hub is loading", async () => {
    const nextHub = deferred<typeof reportFavorite[]>();
    apiSpy.mockResolvedValueOnce([reportFavorite]).mockReturnValueOnce(nextHub.promise);
    const { result, rerender } = renderHook(({ hub }) => useHubFavorites(hub), {
      initialProps: { hub: "report-hub" },
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({ hub: "collection" });
    expect(result.current.favorites.size).toBe(0);
    expect(result.current.isLoading).toBe(true);
    expect(apiCalls[apiCalls.length - 1]?.params).toEqual({ hub_slug: "collection" });

    await act(async () => { nextHub.resolve([]); });
    expect(result.current.isLoading).toBe(false);
  });

  it("ignores a previous hub response after switching hubs", async () => {
    const previousHub = deferred<typeof reportFavorite[]>();
    apiSpy.mockReturnValueOnce(previousHub.promise).mockResolvedValueOnce([]);
    const { result, rerender } = renderHook(({ hub }) => useHubFavorites(hub), {
      initialProps: { hub: "report-hub" },
    });
    rerender({ hub: "collection" });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => { previousHub.resolve([reportFavorite]); });
    expect(result.current.favorites.size).toBe(0);
  });

  it("loads on login and ignores a late response after logout", async () => {
    mockAuth.isAuthenticated = false;
    const pending = deferred<typeof reportFavorite[]>();
    apiSpy.mockReturnValueOnce(pending.promise);
    const { result, rerender } = renderHook(() => useHubFavorites("report-hub"));
    expect(apiCalls).toEqual([]);

    mockAuth.isAuthenticated = true;
    rerender();
    expect(result.current.isLoading).toBe(true);
    expect(apiCalls).toHaveLength(1);

    mockAuth.isAuthenticated = false;
    rerender();
    expect(result.current.favorites.size).toBe(0);
    expect(result.current.isLoading).toBe(false);
    await act(async () => { pending.resolve([reportFavorite]); });
    expect(result.current.favorites.size).toBe(0);
  });

  it("reloads when the authenticated user changes", async () => {
    const nextUser = deferred<typeof reportFavorite[]>();
    apiSpy.mockResolvedValueOnce([reportFavorite]).mockReturnValueOnce(nextUser.promise);
    const { result, rerender } = renderHook(() => useHubFavorites("report-hub"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    mockAuth.user = { id: 2 };
    rerender();
    expect(result.current.favorites.size).toBe(0);
    expect(result.current.isLoading).toBe(true);
    expect(apiCalls).toHaveLength(2);
    await act(async () => { nextUser.resolve([]); });
    expect(result.current.isLoading).toBe(false);
  });

  it.each(["hub", "user", "logout"] as const)(
    "does not roll a failed removal into a different %s scope",
    async (transition) => {
      const removal = deferred<null>();
      apiSpy.mockResolvedValueOnce([reportFavorite]).mockReturnValueOnce(removal.promise);
      const { result, rerender } = renderHook(({ hub }) => useHubFavorites(hub), {
        initialProps: { hub: "report-hub" },
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      let toggle!: Promise<void>;
      act(() => { toggle = result.current.toggle("/staff/reports"); });
      expect(result.current.isFavorite("/staff/reports")).toBe(false);

      if (transition === "user") mockAuth.user = { id: 2 };
      if (transition === "logout") mockAuth.isAuthenticated = false;
      rerender({ hub: transition === "hub" ? "collection" : "report-hub" });
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      await act(async () => {
        removal.reject(new Error("save failed"));
        await toggle;
      });
      expect(result.current.favorites.size).toBe(0);
    },
  );

  it("allows the same item to be toggled in a new hub while the old save is pending", async () => {
    const oldSave = deferred<unknown>();
    apiSpy.mockResolvedValueOnce([]).mockReturnValueOnce(oldSave.promise).mockResolvedValueOnce([]);
    const { result, rerender } = renderHook(({ hub }) => useHubFavorites(hub), {
      initialProps: { hub: "report-hub" },
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    let firstToggle!: Promise<void>;
    act(() => { firstToggle = result.current.toggle("/staff/reports"); });
    rerender({ hub: "collection" });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(() => result.current.toggle("/staff/reports"));
    const posts = apiCalls.filter((call) => call.method === "POST");
    expect(posts).toHaveLength(2);
    expect(JSON.parse(posts[1]!.body!)).toEqual({
      hub_slug: "collection", item_path: "/staff/reports",
    });

    await act(async () => {
      oldSave.reject(new Error("old save failed"));
      await firstToggle;
    });
    expect(result.current.isFavorite("/staff/reports")).toBe(true);
  });

  it.each([true, false])("refreshes the sidebar only after a successful save (success=%s)", async (success) => {
    const save = deferred<unknown>();
    let saved = false;
    apiSpy.mockImplementation((_path: string, options: { method: string }) => {
      if (options.method === "POST") return save.promise;
      return Promise.resolve(saved ? [reportFavorite] : []);
    });
    const { result } = renderHook(() => ({
      hub: useHubFavorites("report-hub"),
      sidebar: useAllHubFavorites(),
    }), { wrapper: StrictMode });
    await waitFor(() => {
      expect(result.current.hub.isLoading).toBe(false);
      expect(result.current.sidebar.isLoading).toBe(false);
    });
    const initialGets = apiCalls.filter((call) => call.method === "GET").length;
    let toggle!: Promise<void>;
    act(() => { toggle = result.current.hub.toggle("/staff/reports"); });
    expect(result.current.hub.isFavorite("/staff/reports")).toBe(true);
    expect(result.current.sidebar.favoritePaths).toEqual([]);
    expect(apiCalls.filter((call) => call.method === "GET")).toHaveLength(initialGets);

    await act(async () => {
      saved = success;
      if (success) save.resolve(reportFavorite);
      else save.reject(new Error("save failed"));
      await toggle;
    });
    await waitFor(() => expect(result.current.sidebar.isLoading).toBe(false));
    expect(result.current.hub.isFavorite("/staff/reports")).toBe(success);
    expect(result.current.sidebar.favoritePaths).toEqual(success ? ["/staff/reports"] : []);
    expect(apiCalls.filter((call) => call.method === "GET")).toHaveLength(initialGets + (success ? 1 : 0));
  });

  it.each(["save-first", "load-first"])(
    "merges untouched favorites without overwriting a newer add (%s)",
    async (order) => {
      const load = deferred<typeof reportFavorite[]>();
      const save = deferred<unknown>();
      apiSpy.mockReturnValueOnce(load.promise).mockReturnValueOnce(save.promise);
      const { result } = renderHook(() => useHubFavorites("report-hub"));
      let toggle!: Promise<void>;
      act(() => { toggle = result.current.toggle("/staff/reports"); });
      expect(result.current.isFavorite("/staff/reports")).toBe(true);

      if (order === "save-first") {
        await act(async () => { save.resolve(reportFavorite); await toggle; });
      }
      await act(async () => {
        load.resolve([{ ...reportFavorite, id: "2", item_path: "/staff/fines" }]);
      });
      expect(result.current.isLoading).toBe(false);
      expect([...result.current.favorites].sort()).toEqual(["/staff/fines", "/staff/reports"]);

      if (order === "load-first") {
        await act(async () => { save.resolve(reportFavorite); await toggle; });
      }
      expect(result.current.isFavorite("/staff/reports")).toBe(true);
      expect(apiCalls.map((call) => call.method)).toEqual(["GET", "POST"]);
    },
  );

  it.each(["save-first", "load-first"])(
    "a failed initial save reveals the loaded value for that item (%s)",
    async (order) => {
      const load = deferred<typeof reportFavorite[]>();
      const save = deferred<unknown>();
      apiSpy.mockReturnValueOnce(load.promise).mockReturnValueOnce(save.promise);
      const { result } = renderHook(() => useHubFavorites("report-hub"));
      let toggle!: Promise<void>;
      act(() => { toggle = result.current.toggle("/staff/reports"); });

      if (order === "save-first") {
        await act(async () => { save.reject(new Error("save failed")); await toggle; });
        expect(result.current.isFavorite("/staff/reports")).toBe(false);
      }
      await act(async () => { load.resolve([reportFavorite]); });
      if (order === "load-first") {
        await act(async () => { save.reject(new Error("save failed")); await toggle; });
      }
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isFavorite("/staff/reports")).toBe(true);
    },
  );

  it("keeps a successful save when the initial lookup fails", async () => {
    const load = deferred<typeof reportFavorite[]>();
    apiSpy.mockReturnValueOnce(load.promise).mockResolvedValueOnce(reportFavorite);
    const { result } = renderHook(() => useHubFavorites("report-hub"));

    await act(() => result.current.toggle("/staff/reports"));
    await act(async () => { load.reject(new Error("load failed")); });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFavorite("/staff/reports")).toBe(true);
  });

  it("keeps a pending add after a load failure but rolls it back if saving fails", async () => {
    const load = deferred<typeof reportFavorite[]>();
    const save = deferred<unknown>();
    apiSpy.mockReturnValueOnce(load.promise).mockReturnValueOnce(save.promise);
    const { result } = renderHook(() => useHubFavorites("report-hub"));
    let toggle!: Promise<void>;
    act(() => { toggle = result.current.toggle("/staff/reports"); });

    await act(async () => { load.reject(new Error("load failed")); });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFavorite("/staff/reports")).toBe(true);

    await act(async () => { save.reject(new Error("save failed")); await toggle; });
    expect(result.current.favorites.size).toBe(0);
  });

  it.each([
    { snapshotHasItem: true, removeSucceeds: true },
    { snapshotHasItem: true, removeSucceeds: false },
    { snapshotHasItem: false, removeSucceeds: false },
  ])(
    "keeps the latest removal or restores the prior save ($snapshotHasItem, $removeSucceeds)",
    async ({ snapshotHasItem, removeSucceeds }) => {
      const load = deferred<typeof reportFavorite[]>();
      const removal = deferred<null>();
      apiSpy.mockReturnValueOnce(load.promise).mockResolvedValueOnce(reportFavorite)
        .mockReturnValueOnce(removal.promise);
      const { result } = renderHook(() => useHubFavorites("report-hub"));
      await act(() => result.current.toggle("/staff/reports"));
      let toggle!: Promise<void>;
      act(() => { toggle = result.current.toggle("/staff/reports"); });

      await act(async () => { load.resolve(snapshotHasItem ? [reportFavorite] : []); });
      expect(result.current.isFavorite("/staff/reports")).toBe(false);
      expect(result.current.isLoading).toBe(false);

      await act(async () => {
        if (removeSucceeds) removal.resolve(null);
        else removal.reject(new Error("remove failed"));
        await toggle;
      });
      expect(result.current.isFavorite("/staff/reports")).toBe(!removeSucceeds);
      expect(apiCalls.map((call) => call.method)).toEqual(["GET", "POST", "DELETE"]);
    },
  );
});
