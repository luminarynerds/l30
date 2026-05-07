/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Undo and Confirmation Action Types
 *
 * Provides type definitions for undoable and confirmable destructive actions
 * in the application. These are used in conjunction with hooks to manage
 * state reversals and user confirmations for potentially dangerous operations.
 */

/**
 * Represents an action that can be undone
 * The state can be rolled back to a previous version
 */
export interface UndoableAction<T = unknown> {
  id: string
  description: string
  previousState: T
  currentState: T
  timestamp: number
  duration: number // milliseconds to show undo
}

/**
 * State of an undoable action
 */
export type UndoActionState = 'pending' | 'executed' | 'undone'

/**
 * Configuration for an undoable action
 */
export interface UndoConfig {
  duration?: number // milliseconds to allow undo (default: 5000)
  onUndo?: () => void | Promise<void>
  onExecute?: () => void | Promise<void>
  autoClose?: boolean // auto-close toast after duration
}

/**
 * Response from undo action execution
 */
export interface UndoActionResult {
  success: boolean
  actionId: string
  previousState?: unknown
  error?: Error | null
}

/**
 * Action that requires user confirmation before execution
 */
export interface ConfirmableAction {
  id: string
  type: 'destructive' | 'important' | 'normal'
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  isDangerous?: boolean // extra warning styling for destructive actions
}

/**
 * Configuration for confirmation dialog
 */
export interface ConfirmationConfig {
  title: string
  message: string
  confirmText?: string // default: 'Confirm'
  cancelText?: string // default: 'Cancel'
  type?: 'destructive' | 'important' | 'normal' // default: 'normal'
  isDangerous?: boolean // Add extra warning styling
  requiresConfirmText?: boolean // User must type confirmation text
}

/**
 * Result of user confirmation
 */
export interface ConfirmationResult {
  confirmed: boolean
  timestamp: number
}

/**
 * Destructive action that requires confirmation before execution
 * and can be undone after execution
 */
export interface DestructiveActionConfig extends ConfirmationConfig, UndoConfig {
  shouldShowUndo?: boolean // whether to show undo option after execution
  shouldConfirm?: boolean // whether to show confirmation before execution
}

/**
 * Hook return type for undoable actions
 */
export interface UseUndoableActionReturn {
  executeUndoable: <T>(
    action: () => Promise<T> | T,
    config: UndoConfig & { description: string }
  ) => Promise<T | null>
  canUndo: boolean
  undo: () => Promise<void>
  lastAction: UndoableAction | null
  isLoading: boolean
}

/**
 * Hook return type for confirmed actions
 */
export interface UseConfirmedActionReturn {
  executeWithConfirmation: <T>(
    action: () => Promise<T> | T,
    config: ConfirmationConfig
  ) => Promise<T | null>
  isLoading: boolean
}

/**
 * Hook return type for destructive actions
 * Combines confirmation and undo functionality
 */
export interface UseDestructiveActionReturn {
  executeDestructive: <T>(
    action: () => Promise<T> | T,
    config: DestructiveActionConfig & { description: string }
  ) => Promise<T | null>
  canUndo: boolean
  undo: () => Promise<void>
  isLoading: boolean
  isConfirming: boolean
  // Dialog state and handlers
  showConfirmDialog: boolean
  confirmConfig: DestructiveActionConfig | null
  handleConfirm: () => void
  handleCancel: () => void
}

/**
 * Settings for undo/confirmation behavior
 */
export interface UndoConfirmationSettings {
  confirmActions: boolean // Show confirmation dialogs
  undoEnabled: boolean // Enable undo functionality
  undoWindowSeconds: number // How long to show undo (5-30 seconds)
  autoConfirm: boolean // Automatically confirm non-destructive actions
}

/**
 * Toast configuration for undo notifications
 */
export interface UndoToastConfig {
  actionId: string
  description: string
  duration: number
  onUndo: () => void | Promise<void>
  onDismiss?: () => void
}

/**
 * Error types for undo/confirmation operations
 */
export class UndoActionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UndoActionError'
  }
}

export class ConfirmationCancelledError extends Error {
  constructor(message = 'Action cancelled by user') {
    super(message)
    this.name = 'ConfirmationCancelledError'
  }
}
