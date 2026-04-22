/* eslint-disable react-refresh/only-export-components */
import {
  Smartphone,
  Trophy,
  PenTool,
  Calendar,
  GraduationCap,
  Wrench,
} from 'lucide-react'

// ---------------------------------------------------------------------------
// Shelf configuration for landing page
// ---------------------------------------------------------------------------

const EXPLORE_ICONS = { Smartphone, Trophy, PenTool, Calendar, GraduationCap, Wrench } as const

export function ExploreIcon({ name }: { name: string }) {
  const Icon = EXPLORE_ICONS[name as keyof typeof EXPLORE_ICONS]
  if (!Icon) return null
  return <Icon className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-0.5" aria-hidden="true" />
}

export const EXPLORE_CARDS = [
  { titleKey: 'catalog.landing.ebooksAndAudiobooks', descKey: 'catalog.landing.ebooksDesc', link: '/digital', icon: 'Smartphone' },
  { titleKey: 'catalog.landing.readingPrograms', descKey: 'catalog.landing.readingProgramsDesc', link: '/programs', icon: 'Trophy' },
  { titleKey: 'catalog.landing.localAuthors', descKey: 'catalog.landing.localAuthorsDesc', link: '/indie/author/browse', icon: 'PenTool' },
  { titleKey: 'catalog.landing.eventsAndPrograms', descKey: 'catalog.landing.eventsDesc', link: '/events', icon: 'Calendar' },
  { titleKey: 'catalog.landing.learningAndClasses', descKey: 'catalog.landing.learningDesc', link: '/learn', icon: 'GraduationCap' },
  { titleKey: 'catalog.landing.makerspace', descKey: 'catalog.landing.makerspaceDesc', link: '/makerspace', icon: 'Wrench' },
] as const

export const SHELF_CONFIG = [
  { titleKey: 'catalog.shelves.quickAndGentle', itemIds: [22, 3, 21, 13] },
  { titleKey: 'catalog.shelves.storiesToGetLostIn', itemIds: [1, 2, 9, 6, 7, 8] },
  { titleKey: 'catalog.shelves.learnSomethingNew', itemIds: [24, 23, 10, 11] },
  { titleKey: 'catalog.shelves.seeYourselfHere', itemIds: [4, 5, 18, 12, 17] },
]
