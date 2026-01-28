/**
 * Icon utility module for consistent icon rendering
 * Replaces emoji characters with SVG icons from lucide-react
 */

import {
  Package,
  PackageCheck,
  FileText,
  CheckCircle,
  PlusCircle,
  BookOpen,
  ArrowUpFromLine,
  RefreshCw,
  Bookmark,
  Wrench,
  AlertTriangle,
  Settings,
  Clipboard,
  HelpCircle,
  Search,
  Tag,
  Check,
  X,
  Recycle,
  Trash2,
  MapPin,
  ArrowLeftRight,
  Pin,
  FileQuestion,
  Sun,
  Moon,
  Circle,
  Lightbulb,
  Coffee,
  Laugh,
  BookHeart,
  Trophy,
  Star,
  Snowflake,
  PartyPopper,
  Pause,
  Lock,
  type LucideIcon,
} from 'lucide-react'
import { createElement } from 'react'

/**
 * Lifecycle event type to icon mapping
 */
export const lifecycleEventIcons: Record<string, LucideIcon> = {
  ordered: Package,
  received: PackageCheck,
  cataloging_started: FileText,
  cataloged: CheckCircle,
  copy_created: PlusCircle,
  shelved: BookOpen,
  checked_out: ArrowUpFromLine,
  returned: PackageCheck,
  renewed: RefreshCw,
  hold_placed: Bookmark,
  hold_filled: CheckCircle,
  condition_changed: Wrench,
  damaged: AlertTriangle,
  repaired: Settings,
  inventoried: Clipboard,
  missing: HelpCircle,
  found: Search,
  marked_for_weeding: Tag,
  weeding_approved: Check,
  weeding_rejected: X,
  weeded: Recycle,
  disposed: Trash2,
  location_changed: MapPin,
  transferred: ArrowLeftRight,
  note_added: Pin,
  other: FileQuestion,
}

/**
 * Theme option icons
 */
export const themeIcons = {
  light: Sun,
  dark: Moon,
  'high-contrast': Circle,
}

/**
 * Program type icons
 */
export const programTypeIcons = {
  summer: Sun,
  winter: Snowflake,
  year_round: BookOpen,
  special: PartyPopper,
}

/**
 * Miscellaneous icons
 */
export const miscIcons = {
  funFact: Lightbulb,
  favoriteBook: BookOpen,
  cozy: Coffee,
  exciting: BookHeart,
  funny: Laugh,
  trophy: Trophy,
  star: Star,
  pause: Pause,
  lock: Lock,
  books: BookOpen,
}

/**
 * Get a lifecycle event icon component
 */
export function getLifecycleIcon(eventType: string, className?: string): React.ReactNode {
  const IconComponent = lifecycleEventIcons[eventType] || FileQuestion
  return createElement(IconComponent, { className: className || 'w-4 h-4', 'aria-hidden': true })
}

/**
 * Get a theme icon component
 */
export function getThemeIcon(theme: 'light' | 'dark' | 'high-contrast', className?: string): React.ReactNode {
  const IconComponent = themeIcons[theme]
  return createElement(IconComponent, { className: className || 'w-4 h-4', 'aria-hidden': true })
}

/**
 * Get a program type icon component
 */
export function getProgramTypeIcon(programType: string, className?: string): React.ReactNode {
  const IconComponent = programTypeIcons[programType as keyof typeof programTypeIcons] || BookOpen
  return createElement(IconComponent, { className: className || 'w-4 h-4', 'aria-hidden': true })
}

/**
 * Render stars as icon array
 */
export function renderStars(count: number, className?: string): React.ReactNode {
  return Array.from({ length: count }, (_, i) =>
    createElement(Star, {
      key: i,
      className: `${className || 'w-4 h-4'} fill-current text-yellow-400`,
      'aria-hidden': true
    })
  )
}
