/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Shift Swap Components Index
 *
 * Central export point for all shift swap components
 */

export { ShiftSwapBoard as default } from './ShiftSwapBoard'
export { ShiftSwapBoard } from './ShiftSwapBoard'

// Components
export { ShiftSwapBoardView } from '../components/shift-swap/ShiftSwapBoardView'
export { CreateListingModal } from '../components/shift-swap/CreateListingModal'
export { ListingDetailsModal } from '../components/shift-swap/ListingDetailsModal'
export { ShiftSwapNotifications } from '../components/shift-swap/ShiftSwapNotifications'
export { PreferencesPanel } from '../components/shift-swap/PreferencesPanel'
export { ReliabilityScore } from '../components/shift-swap/ReliabilityScore'

// Types
export type { Listing } from './ShiftSwapBoard'
export type { Notification } from '../components/shift-swap/ShiftSwapNotifications'
