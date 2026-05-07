/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Undo Action Hook
 *
 * Provides undo functionality for destructive operations when
 * the undoEnabled accessibility setting is active.
 *
 * Usage:
 *   const { withUndo } = useUndo()
 *   withUndo({
 *     action: () => deleteItem(id),
 *     undo: () => restoreItem(id),
 *     message: "Item deleted",
 *   })
 */

import { useCallback, useRef } from "react";
import { useToast } from "./useToast";
import { useUnifiedAccessibility } from "@/features/accessibility/hooks/useUnifiedAccessibility";

interface UndoOptions {
  /** The action to perform (delayed if undo is enabled) */
  action: () => void | Promise<void>;
  /** How to reverse the action */
  undo: () => void | Promise<void>;
  /** Message to show in the undo toast */
  message: string;
}

export function useUndo() {
  const { toast, dismiss } = useToast();
  const { settings } = useUnifiedAccessibility();
  const pendingRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const withUndo = useCallback(
    (options: UndoOptions) => {
      const undoEnabled = settings.undoEnabled;
      const windowSeconds = settings.undoWindowSeconds ?? 60;

      if (!undoEnabled) {
        // No undo -- execute immediately
        options.action();
        toast({ message: options.message, type: "success" });
        return;
      }

      // Show undo toast and delay the action
      const id = `undo-${Date.now()}`;

      const timer = setTimeout(async () => {
        pendingRef.current.delete(id);
        dismiss(id);
        await options.action();
      }, windowSeconds * 1000);

      pendingRef.current.set(id, timer);

      toast({
        message: options.message,
        type: "info",
        duration: windowSeconds * 1000,
        dismissible: false,
        action: {
          label: "Undo",
          onClick: () => {
            clearTimeout(timer);
            pendingRef.current.delete(id);
            options.undo();
          },
        },
      });
    },
    [settings.undoEnabled, settings.undoWindowSeconds, toast, dismiss]
  );

  return { withUndo };
}

export default useUndo;
