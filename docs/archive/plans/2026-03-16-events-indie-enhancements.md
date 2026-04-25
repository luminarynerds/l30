# Events & Indie Page Enhancements — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Elevate the Events and Indie ebook pages with staff-curated featured content, better discovery UX, accessibility-first social features, and neurodivergent-friendly design — all under full librarian control.

**Architecture:** Frontend-only changes using existing API endpoints and data models. Events already have `is_featured` flag. Indie already has `DiscoveryPageData` with `featured`, `staff_picks`, `new_arrivals` arrays from `getDiscoveryPage()`. New components follow existing patterns (Tailwind, lucide-react, i18n, accessibility hooks). All promoted content is staff-controlled — empty sections don't render.

**Tech Stack:** React 18 / TypeScript / Tailwind CSS / Vite / lucide-react / react-hot-toast / @tanstack/react-query

**Accessibility principles (apply to ALL tasks):**
- `reduceMotion`: no entrance animations, instant scroll, no transitions
- `noFOMO`: hide attendance counts, trending indicators, social pressure
- `noUrgentLanguage`: replace urgency framing with plain facts ("4 spots available" not "Almost Full!")
- WCAG 2.1 AA: 4.5:1 contrast, keyboard nav, ARIA labels, focus management
- Access settings via: `const { settings } = useAccessibility()`

---

## PHASE 1: Events Page Enhancements

### Task 1: Social Proof Language — "X going" and noFOMO/noUrgentLanguage

**Files:**
- Modify: `/opt/l30/frontend/src/i18n/translations/en.json`
- Modify: `/opt/l30/frontend/src/pages/events/utils/eventsPageUtils.ts`
- Modify: `/opt/l30/frontend/src/pages/events/components/EventCard.tsx`

**Step 1: Update i18n translations**

In `en.json`, update the `events` section:

```json
"registeredCount": "{count} going",
"capacityUrgent": "Only {count} spots left",
"capacityUrgentAria": "Only {count} spots remaining.",
"capacityLast": "1 spot left",
"capacityLastAria": "Only one spot remaining.",
"capacityNoFomo": "{remaining} of {total} spots available",
"registeredCountNoFomo": ""
```

Change `"registeredCount": "{count} registered"` → `"registeredCount": "{count} going"`

**Step 2: Update EventCard to respect noFOMO and noUrgentLanguage**

In `EventCard.tsx`, import `useAccessibility`:

```typescript
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'
```

Inside the component, get settings:

```typescript
const { settings } = useAccessibility()
```

Where the registered count is rendered, wrap with noFOMO check:

```typescript
{!settings.noFOMO && event.registration_count > 0 && (
  <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
    {t('events.registeredCount', { count: event.registration_count })}
  </span>
)}
```

Where capacity urgency is rendered, use noUrgentLanguage to switch between urgent and plain messaging:

```typescript
const urgency = getCapacityUrgency(event.spots_remaining, event.max_attendees, t, settings.noUrgentLanguage)
```

**Step 3: Update getCapacityUrgency to accept noUrgentLanguage flag**

In `eventsPageUtils.ts`, modify the function signature:

```typescript
export function getCapacityUrgency(
  spotsRemaining: number | null,
  maxAttendees: number | null,
  t: (key: string, params?: Record<string, unknown>) => string,
  noUrgentLanguage = false
)
```

When `noUrgentLanguage` is true, always return the `normal` level with plain factual messaging regardless of how few spots remain:

```typescript
if (noUrgentLanguage && spotsRemaining !== null && maxAttendees !== null) {
  return {
    message: t('events.capacityNormal', { remaining: spotsRemaining, total: maxAttendees }),
    level: 'normal' as const,
    ariaLabel: t('events.capacityNormalAria', { remaining: spotsRemaining, total: maxAttendees }),
  }
}
```

Place this check at the top of the function, before any urgency logic.

**Step 4: Build and verify**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d frontend
```

Verify: events show "X going", urgency badges are plain when noUrgentLanguage is on, counts hidden when noFOMO is on.

**Step 5: Commit**

```bash
git add frontend/src/i18n/translations/en.json frontend/src/pages/events/utils/eventsPageUtils.ts frontend/src/pages/events/components/EventCard.tsx
git commit -m "feat(events): social proof language and noFOMO/noUrgentLanguage support"
```

---

### Task 2: Share Button on Event Cards

**Files:**
- Modify: `/opt/l30/frontend/src/pages/events/components/EventCard.tsx`

**Step 1: Add ShareButton import and render**

In `EventCard.tsx`, add import:

```typescript
import ShareButton from '@/components/ShareButton'
```

Next to the existing bookmark button (look for `onToggleBookmark`), add the share button:

```typescript
<ShareButton
  resourceType="event"
  resourceId={event.id}
  title={event.title}
  description={event.description || undefined}
  date={event.start_time}
  imageUrl={event.image_url || undefined}
  variant="compact"
  platforms={['copy_link', 'email', 'whatsapp']}
  className="ml-1"
/>
```

Ensure it appears next to the bookmark icon, sharing the same flex container.

**Step 2: Build and verify**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d frontend
```

Verify: share icon appears on each event card next to the bookmark icon.

**Step 3: Commit**

```bash
git add frontend/src/pages/events/components/EventCard.tsx
git commit -m "feat(events): add share button to event cards"
```

---

### Task 3: Featured Event Hero Banner

**Files:**
- Create: `/opt/l30/frontend/src/pages/events/components/FeaturedEventHero.tsx`
- Modify: `/opt/l30/frontend/src/pages/events/components/EventsPageContent.tsx`

**Step 1: Create FeaturedEventHero component**

Create `/opt/l30/frontend/src/pages/events/components/FeaturedEventHero.tsx`:

```typescript
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'
import { formatTime } from '@/pages/events/utils/formatters'
import ShareButton from '@/components/ShareButton'
import type { Event } from '@/api/api'

interface FeaturedEventHeroProps {
  event: Event
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
  isRegistered?: boolean
}

export default function FeaturedEventHero({
  event,
  onEventClick,
  onRegister,
  isRegistered,
}: FeaturedEventHeroProps): React.ReactElement {
  const { t } = useTranslation()
  const { settings } = useAccessibility()

  const eventDate = new Date(event.start_time)
  const dateStr = eventDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  // Days until event (plain language, not a ticking countdown)
  const now = new Date()
  const diffDays = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const timeLabel = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : `In ${diffDays} days`

  return (
    <section
      className="relative mb-8 rounded-2xl overflow-hidden bg-earth-800 dark:bg-earth-900"
      aria-label={t('events.featuredEventLabel', { title: event.title })}
    >
      {/* Background image with overlay */}
      {event.image_url && (
        <div className="absolute inset-0">
          <img
            src={event.image_url}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-earth-900/95 via-earth-900/80 to-earth-900/60" />
        </div>
      )}

      <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6 p-6 md:p-10">
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-lsc-orange/20 text-lsc-orange-light border border-lsc-orange/30">
              {t('events.featured')}
            </span>
            {event.category && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-cream-100/10 text-cream-200">
                {event.category}
              </span>
            )}
            {!settings.noFOMO && diffDays <= 7 && diffDays >= 0 && (
              <span className="text-xs text-lsc-orange-light">{timeLabel}</span>
            )}
          </div>

          <h2 className="text-2xl md:text-3xl font-serif font-bold text-cream-50 mb-2 line-clamp-2">
            {event.title}
          </h2>

          <div className="flex flex-wrap items-center gap-4 text-sm text-cream-200 mb-3">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              {dateStr} at {formatTime(event.start_time)}
            </span>
            {event.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {event.location}
              </span>
            )}
            {!settings.noFOMO && event.spots_remaining !== null && event.max_attendees && (
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4" aria-hidden="true" />
                {t('events.capacityNormal', { remaining: event.spots_remaining, total: event.max_attendees })}
              </span>
            )}
          </div>

          {event.description && (
            <p className="text-cream-300 text-sm md:text-base line-clamp-2 mb-4 max-w-2xl">
              {event.description}
            </p>
          )}

          <div className="flex items-center gap-3">
            {event.registration_required && !isRegistered && (
              <button
                onClick={(e) => { e.stopPropagation(); onRegister(event) }}
                className="px-5 py-2.5 rounded-xl font-medium bg-lsc-orange text-white hover:bg-lsc-orange/90 transition-colors focus-ring"
              >
                {event.spots_remaining === 0 ? t('events.waitlist') : t('events.registerNow')}
              </button>
            )}
            {isRegistered && (
              <span className="px-4 py-2 rounded-xl text-sm font-medium bg-green-500/20 text-green-300 border border-green-500/30">
                {t('events.registered')}
              </span>
            )}
            <button
              onClick={() => onEventClick(event)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-cream-200 hover:text-cream-50 hover:bg-cream-100/10 transition-colors focus-ring"
            >
              Learn more <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <ShareButton
              resourceType="event"
              resourceId={event.id}
              title={event.title}
              description={event.description || undefined}
              date={event.start_time}
              imageUrl={event.image_url || undefined}
              variant="ghost"
              platforms={['copy_link', 'email', 'whatsapp']}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
```

**Step 2: Integrate into EventsPageContent**

In `EventsPageContent.tsx`, import the new component:

```typescript
import FeaturedEventHero from './FeaturedEventHero'
```

Find the first featured event and render the hero above all other sections (before MyEventsSection), only in list view and not showing past events:

```typescript
const heroEvent = useMemo(() => {
  if (showPastEvents || viewMode !== 'list') return null
  return filteredEvents.find(e => e.is_featured)
}, [filteredEvents, showPastEvents, viewMode])
```

Render before the personalization sections:

```typescript
{heroEvent && (
  <FeaturedEventHero
    event={heroEvent}
    onEventClick={(e) => setDetailEvent(e)}
    onRegister={(e) => setSelectedEvent(e)}
    isRegistered={personalization.isRegistered(heroEvent.id)}
  />
)}
```

**Step 3: Exclude hero event from FeaturedEventsSection**

In the section where `FeaturedEventsSection` is rendered, filter out the hero event so it's not shown twice:

```typescript
<FeaturedEventsSection
  events={filteredEvents.filter(e => heroEvent ? e.id !== heroEvent.id : true)}
  onEventClick={(e) => setDetailEvent(e)}
  onRegister={(e) => setSelectedEvent(e)}
/>
```

**Step 4: Build and verify**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d frontend
```

Verify: hero banner appears at top when a featured event exists. Does not appear when no events are featured.

**Step 5: Commit**

```bash
git add frontend/src/pages/events/components/FeaturedEventHero.tsx frontend/src/pages/events/components/EventsPageContent.tsx
git commit -m "feat(events): add staff-controlled featured event hero banner"
```

---

### Task 4: "For You" Horizontal Carousel

**Files:**
- Create: `/opt/l30/frontend/src/components/events/HorizontalEventCarousel.tsx`
- Modify: `/opt/l30/frontend/src/components/events/RecommendedEventsSection.tsx`

**Step 1: Create HorizontalEventCarousel component**

Create `/opt/l30/frontend/src/components/events/HorizontalEventCarousel.tsx`:

```typescript
import { useRef, useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Bookmark } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'
import { formatTime } from '@/pages/events/utils/formatters'
import ShareButton from '@/components/ShareButton'
import type { Event } from '@/api/api'

interface HorizontalEventCarouselProps {
  events: Event[]
  onEventClick: (event: Event) => void
  onRegister: (event: Event) => void
  onToggleBookmark: (eventId: number) => void
  isBookmarked: (eventId: number) => boolean
  isRegistered: (eventId: number) => boolean
}

export default function HorizontalEventCarousel({
  events,
  onEventClick,
  onRegister,
  onToggleBookmark,
  isBookmarked,
  isRegistered,
}: HorizontalEventCarouselProps): React.ReactElement | null {
  const { t } = useTranslation()
  const { settings } = useAccessibility()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 0)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 10)
  }, [])

  const scroll = useCallback((direction: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    const cardWidth = 296 // 280px card + 16px gap
    const scrollBehavior = settings.reduceMotion ? 'auto' : 'smooth'
    el.scrollBy({ left: direction === 'left' ? -cardWidth * 2 : cardWidth * 2, behavior: scrollBehavior })
    setTimeout(updateScrollState, 300)
  }, [settings.reduceMotion, updateScrollState])

  if (events.length === 0) return null

  return (
    <div className="relative" role="region" aria-label={t('events.recommendedForYou')}>
      {/* Scroll buttons */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-700 shadow-soft-md flex items-center justify-center hover:bg-cream-100 dark:hover:bg-earth-600 transition-colors focus-ring"
          aria-label="Show previous recommendations"
        >
          <ChevronLeft className="w-5 h-5 text-earth-600 dark:text-cream-200" />
        </button>
      )}
      {canScrollRight && events.length > 3 && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-700 shadow-soft-md flex items-center justify-center hover:bg-cream-100 dark:hover:bg-earth-600 transition-colors focus-ring"
          aria-label="Show next recommendations"
        >
          <ChevronRight className="w-5 h-5 text-earth-600 dark:text-cream-200" />
        </button>
      )}

      {/* Scrollable card row */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth px-1 py-2"
        onScroll={updateScrollState}
        role="list"
      >
        {events.map((event) => {
          const eventDate = new Date(event.start_time)
          return (
            <div
              key={event.id}
              role="listitem"
              className="flex-shrink-0 w-[280px] bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-sm hover:shadow-soft-md transition-shadow cursor-pointer overflow-hidden border border-lsc-border dark:border-earth-700"
              onClick={() => onEventClick(event)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEventClick(event) } }}
              tabIndex={0}
              aria-label={t('events.eventLabel', { title: event.title })}
            >
              {/* Image */}
              {event.image_url ? (
                <img src={event.image_url} alt="" aria-hidden="true" className="w-full h-36 object-cover" />
              ) : (
                <div className="w-full h-36 bg-gradient-to-br from-cream-100 to-cream-200 dark:from-earth-700 dark:to-earth-800" />
              )}

              <div className="p-3">
                {/* Date badge */}
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-bold text-lsc-orange dark:text-lsc-orange-light">
                    {eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  <span className="text-xs text-earth-400 dark:text-cream-400">
                    {formatTime(event.start_time)}
                  </span>
                </div>

                {/* Title */}
                <h3 className="font-medium text-sm text-lsc-dark dark:text-cream-100 line-clamp-2 mb-1">
                  {event.title}
                </h3>

                {/* Location */}
                {event.location && (
                  <p className="text-xs text-earth-400 dark:text-cream-400 line-clamp-1 mb-2">
                    {event.location}
                  </p>
                )}

                {/* Category + actions */}
                <div className="flex items-center justify-between">
                  {event.category && (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-cream-100 dark:bg-earth-700 text-earth-600 dark:text-cream-300">
                      {event.category}
                    </span>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); onToggleBookmark(event.id) }}
                      className="p-1 rounded-lg hover:bg-cream-100 dark:hover:bg-earth-700 transition-colors focus-ring"
                      aria-label={isBookmarked(event.id) ? t('events.removeFromSaved', { title: event.title }) : t('events.saveForLater', { title: event.title })}
                      aria-pressed={isBookmarked(event.id)}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked(event.id) ? 'fill-lsc-orange text-lsc-orange' : 'text-earth-400 dark:text-cream-400'}`} />
                    </button>
                    <ShareButton
                      resourceType="event"
                      resourceId={event.id}
                      title={event.title}
                      variant="compact"
                      platforms={['copy_link', 'email', 'whatsapp']}
                    />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
```

**Step 2: Update RecommendedEventsSection to use carousel**

In `RecommendedEventsSection.tsx`, replace the current list layout with `HorizontalEventCarousel`. Import and render the carousel in place of the existing event card list.

**Step 3: Build and verify**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d frontend
```

Verify: "For You" section shows as horizontal scrollable carousel. Arrow buttons work. Keyboard navigation works.

**Step 4: Commit**

```bash
git add frontend/src/components/events/HorizontalEventCarousel.tsx frontend/src/components/events/RecommendedEventsSection.tsx
git commit -m "feat(events): horizontal carousel for For You section"
```

---

### Task 5: Sticky Collapsed Filter Bar

**Files:**
- Create: `/opt/l30/frontend/src/pages/events/components/StickyFilterBar.tsx`
- Modify: `/opt/l30/frontend/src/pages/events/components/EventsPageContent.tsx`

**Step 1: Create StickyFilterBar component**

Create `/opt/l30/frontend/src/pages/events/components/StickyFilterBar.tsx`:

A 48px-tall bar that appears when the user scrolls past the inline filters. Shows:
- Search icon (click to expand full filters as overlay)
- Active filter count badge ("2 filters")
- "Clear" link if any filters active

Uses `IntersectionObserver` on the inline filter element to detect when it scrolls out of view. When expanded, shows the full filter panel as a fixed overlay with `useFocusTrap` and Escape to close.

Key implementation details:
- `position: sticky; top: 0; z-index: 40` (below modal overlays)
- `aria-label="Event filters"` on the bar
- `aria-live="polite"` on filter count so screen readers announce changes
- `reduceMotion`: no slide/fade animation, just appears/disappears
- Escape key closes expanded overlay via existing `useEscapeKey` hook

**Step 2: Integrate into EventsPageContent**

Add a ref to the inline filter section. Pass it to StickyFilterBar. Render StickyFilterBar above the main content area.

**Step 3: Build, verify, commit**

```bash
git add frontend/src/pages/events/components/StickyFilterBar.tsx frontend/src/pages/events/components/EventsPageContent.tsx
git commit -m "feat(events): sticky collapsed filter bar with overlay expand"
```

---

### Task 6: Waitlist for Full Events

**Files:**
- Modify: `/opt/l30/frontend/src/pages/events/components/EventCard.tsx`
- Modify: `/opt/l30/frontend/src/pages/events/components/FeaturedEventHero.tsx`

**Step 1: Update EventCard waitlist logic**

In `EventCard.tsx`, where the registration button is rendered, update the logic:

```typescript
{event.registration_required && !isRegistered && (
  <button
    onClick={(e) => { e.stopPropagation(); onRegister(event) }}
    className="..."
  >
    {event.spots_remaining === 0 ? t('events.waitlist') : t('events.register')}
  </button>
)}
```

The existing `joinWaitlist` behavior should already be handled by the registration modal — the button label just needs to change. The `capacityFull` message in `getCapacityUrgency` already says "Event Full - Join Waitlist".

When `noUrgentLanguage` is on and spots are 0:
```typescript
// The noUrgentLanguage handler in getCapacityUrgency should show:
// "0 of {total} spots available" — factual, no pressure
```

**Step 2: Build, verify, commit**

```bash
git add frontend/src/pages/events/components/EventCard.tsx frontend/src/pages/events/components/FeaturedEventHero.tsx
git commit -m "feat(events): waitlist button when events are full"
```

---

## PHASE 2: Indie Page Enhancements

### Task 7: Featured Book Hero Banner

**Files:**
- Create: `/opt/l30/frontend/src/components/indie/FeaturedBookHero.tsx`
- Modify: `/opt/l30/frontend/src/pages/IndieCatalogPage.tsx`

**Step 1: Create FeaturedBookHero component**

Create `/opt/l30/frontend/src/components/indie/FeaturedBookHero.tsx`:

Uses the existing `DiscoveryPageData.featured` array. Takes the first featured book. Renders a full-width hero with:
- Large book cover on the left (or background)
- Title in serif font (font-serif / DM Serif Display)
- Author name (linked to author profile)
- Genre tags (display names, not snake_case)
- Star rating + reader count (unless noFOMO)
- Description (2-3 lines)
- "Borrow" CTA (using existing `EbookActionPanel` logic)
- "Featured" badge (subtle)

Pattern mirrors `FeaturedEventHero.tsx` but adapted for books.

Key accessibility:
- `aria-label="Featured book: {title} by {author}"`
- Cover image has `alt` with book title
- All interactive elements keyboard accessible

**Step 2: Integrate into IndieCatalogPage**

Call `getDiscoveryPage()` (existing API) to get featured books. Render `FeaturedBookHero` with the first featured book, above the search/listing area. Only renders if `featured` array is non-empty.

**Step 3: Build, verify, commit**

```bash
git add frontend/src/components/indie/FeaturedBookHero.tsx frontend/src/pages/IndieCatalogPage.tsx
git commit -m "feat(indie): staff-controlled featured book hero banner"
```

---

### Task 8: Staff Picks Section

**Files:**
- Create: `/opt/l30/frontend/src/components/indie/StaffPicksSection.tsx`
- Modify: `/opt/l30/frontend/src/pages/IndieCatalogPage.tsx`

**Step 1: Create StaffPicksSection component**

Create `/opt/l30/frontend/src/components/indie/StaffPicksSection.tsx`:

Uses `DiscoveryPageData.staff_picks` array. Renders a horizontal scrollable row (same carousel pattern as events) with book cover cards. Each card shows:
- Cover image (prominent)
- Title + author
- Star rating
- Genre badge (display name)

Section header: "Staff Picks" with a small library icon.

Only renders if `staff_picks` array is non-empty.

**Step 2: Integrate into IndieCatalogPage**

Render below the hero, above the main listing.

**Step 3: Build, verify, commit**

```bash
git add frontend/src/components/indie/StaffPicksSection.tsx frontend/src/pages/IndieCatalogPage.tsx
git commit -m "feat(indie): staff-curated picks section"
```

---

### Task 9: "New This Week" Horizontal Strip

**Files:**
- Create: `/opt/l30/frontend/src/components/indie/NewThisWeekSection.tsx`
- Modify: `/opt/l30/frontend/src/pages/IndieCatalogPage.tsx`

**Step 1: Create NewThisWeekSection component**

Create `/opt/l30/frontend/src/components/indie/NewThisWeekSection.tsx`:

Uses `DiscoveryPageData.new_arrivals` array. Small cover cards in a horizontal scrollable row. Each card:
- Cover image
- Title
- Author
- "New" badge

Section header: "New This Week" with a sparkle icon.

Only renders if `new_arrivals` array is non-empty.

**Step 2: Integrate into IndieCatalogPage**

Render between Staff Picks and the main search/listing area.

**Step 3: Build, verify, commit**

```bash
git add frontend/src/components/indie/NewThisWeekSection.tsx frontend/src/pages/IndieCatalogPage.tsx
git commit -m "feat(indie): new this week horizontal strip"
```

---

### Task 10: Indie Social Proof + Share + Genre Display Names

**Files:**
- Modify: `/opt/l30/frontend/src/pages/IndieCatalogPage.tsx` (ebook cards)
- Modify: `/opt/l30/frontend/src/pages/IndieBookDetailPage.tsx`

**Step 1: Change "X borrows" → "X readers"**

In the ebook card rendering within `IndieCatalogPage.tsx`, find where `total_borrows` is displayed and change the label from "borrows" to "readers":

```typescript
// Before: {book.total_borrows} borrows
// After:  {book.total_borrows} readers
```

When `noFOMO` is on, hide the reader count entirely.

**Step 2: Add ShareButton to ebook cards**

Add `ShareButton` (compact variant) to each ebook card, next to the existing actions:

```typescript
<ShareButton
  resourceType="indie_ebook"
  resourceId={book.id}
  title={book.title}
  author={book.author_pen_name}
  imageUrl={book.cover_url || undefined}
  variant="compact"
  platforms={['copy_link', 'email', 'whatsapp']}
/>
```

**Step 3: Genre display name formatting**

Create a simple utility function to convert snake_case genre to display name:

```typescript
function formatGenre(genre: string): string {
  return genre
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
```

Apply to genre badges in both the catalog listing and detail page. Examples:
- `literary_fiction` → "Literary Fiction"
- `cozy_fantasy` → "Cozy Fantasy"
- `speculative_fiction` → "Speculative Fiction"
- `middle_grade` → "Middle Grade"

**Step 4: Build, verify, commit**

```bash
git add frontend/src/pages/IndieCatalogPage.tsx frontend/src/pages/IndieBookDetailPage.tsx
git commit -m "feat(indie): social proof language, share buttons, genre display names"
```

---

## PHASE 3: Final Polish

### Task 11: Deduplication — Remove "For You" events from main list

**Files:**
- Modify: `/opt/l30/frontend/src/pages/events/components/EventsPageContent.tsx`

**Step 1: Filter recommended events from main list**

In `EventsPageContent.tsx`, collect the IDs of events shown in the recommended/For You carousel, and exclude them from the main event list below:

```typescript
const recommendedEventIds = useMemo(() => {
  if (!personalization.preferences?.categories?.length) return new Set<number>()
  return new Set(
    filteredEvents
      .filter(e => personalization.matchesPreferences(e.category, e.audience))
      .slice(0, 6)
      .map(e => e.id)
  )
}, [filteredEvents, personalization])

// In the main list rendering, filter out recommended events:
const mainListEvents = filteredEvents.filter(e => !recommendedEventIds.has(e.id))
```

**Step 2: Build, verify, commit**

```bash
git add frontend/src/pages/events/components/EventsPageContent.tsx
git commit -m "feat(events): deduplicate For You events from main list"
```

---

### Task 12: Build, Full Verification, Final Commit

**Step 1: Full rebuild**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d frontend
```

**Step 2: Visual verification checklist**

- [ ] Events page: hero banner shows when featured event exists
- [ ] Events page: hero banner hidden when no featured events
- [ ] Events page: "For You" shows as horizontal carousel
- [ ] Events page: share button on every event card
- [ ] Events page: "X going" instead of "X registered"
- [ ] Events page: sticky filter bar appears on scroll
- [ ] Events page: waitlist button on full events
- [ ] Events page: noFOMO hides counts and urgency
- [ ] Events page: noUrgentLanguage shows plain capacity text
- [ ] Events page: reduceMotion disables animations
- [ ] Events page: keyboard navigation works throughout
- [ ] Indie page: featured book hero when staff pick exists
- [ ] Indie page: staff picks section renders
- [ ] Indie page: new this week strip renders
- [ ] Indie page: "X readers" instead of "X borrows"
- [ ] Indie page: share button on ebook cards
- [ ] Indie page: genre names properly formatted (no snake_case)
- [ ] Both pages: dark mode renders correctly
- [ ] Both pages: mobile responsive

**Step 3: Final commit if any cleanup needed**

```bash
git add -A && git commit -m "chore: final polish for events and indie enhancements"
```
