/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Account page components - barrel export
 */

// Main section components
export { OverviewSection } from './OverviewSection'
export { CheckoutsSection } from './CheckoutsSection'
export { HoldsSection } from './HoldsSection'
export { FavoritesSection } from './FavoritesSection'
export { ListsSection } from './ListsSection'
export { HistorySection } from './HistorySection'
export { NotificationsSection } from './NotificationsSection'
export { SecuritySection } from './SecuritySection'
// SettingsSection: not currently used by AccountPage (uses inline settings instead)

// Family account components
export { FamilyOverview } from './FamilyOverview'
export { LinkFamilyAccountForm } from './LinkFamilyAccountForm'
export { FamilyAccountSwitcher } from './FamilyAccountSwitcher'
export { PendingLinksList } from './PendingLinksList'

// Accessibility components
export { AccessibilitySettingsSection } from './AccessibilitySettingsSection'

// Profile & Fines self-service components
// ProfileEditSection: not currently used (email change handled separately)
export { FinesReviewSection } from './FinesReviewSection'

// UI components
export { QuickActionsCard } from './QuickActionsCard'
export {
  StatusBadge,
  DueDate,
  ProgressBar,
  ItemStatus,
  StatCard,
} from './StatusIndicators'
export {
  Skeleton,
  ItemCardSkeleton,
  StatsCardSkeleton,
  OverviewSkeleton,
  ListSkeleton,
  GridSkeleton,
  NotificationsSkeleton,
  SecuritySkeleton,
  LoadingMessage,
} from './SkeletonLoaders'
export {
  EmptyCheckouts,
  EmptyHolds,
  EmptyFavorites,
  EmptyLists,
  EmptyHistory,
  EmptyNotifications,
  EmptySearchResults,
  SuccessState,
  ErrorState,
} from './EmptyStates'
