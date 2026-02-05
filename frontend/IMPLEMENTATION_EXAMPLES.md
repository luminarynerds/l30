# Implementation Examples: Before & After

This document shows exactly what to change in each major page to connect neurodivergent settings.

## EventsPage Updates

### Changes Needed:

1. **Import the hook at top of file** (Line 4-5 area):
```tsx
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { QuietModeToggle, FocusModeLayout } from '@/components/neurodivergent'
```

2. **Add hook after existing hooks** (Line 1100-1105 area):
```tsx
// BEFORE:
export default function EventsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { seriesSlug } = useParams<{ seriesSlug?: string }>()

// AFTER:
export default function EventsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { seriesSlug } = useParams<{ seriesSlug?: string }>()
  const {
    focusMode,
    quietMode,
    shouldHideFOMO,
    shouldShowBadge,
    simplifiedView
  } = useNeurodivergentUX()
```

3. **Hide filters in focus mode** (Line 1280-1289 area):
```tsx
// BEFORE:
      {/* Filters */}
      <EventFilters
        filters={filters}
        onChange={setFilters}
        showPastEvents={showPastEvents}
        onTogglePastEvents={setShowPastEvents}
        availableTags={availableTags}
      />

// AFTER:
      {/* Filters - Hidden in focus mode */}
      {!focusMode && (
        <EventFilters
          filters={filters}
          onChange={setFilters}
          showPastEvents={showPastEvents}
          onTogglePastEvents={setShowPastEvents}
          availableTags={availableTags}
        />
      )}
```

4. **Add Quiet Mode Toggle** (Line 1259-1279 area, right before filters):
```tsx
// ADD THIS SECTION:
      {/* Quiet Mode Toggle - Allow users to reduce urgency */}
      <div className="flex justify-end">
        <QuietModeToggle />
      </div>
```

5. **Update EventCard component to respect settings** (Line 523-796):

In the EventCard function, find the capacity urgency section (around line 725-745) and update:

```tsx
// BEFORE:
                  {/* Enhanced Capacity Urgency Messaging */}
                  {!isPast && capacityInfo.message && (
                    <span className={...}>
                      {capacityInfo.message}
                    </span>
                  )}

// AFTER:
                  {/* Enhanced Capacity Urgency Messaging - Hidden in quiet mode */}
                  {!isPast && !shouldHideFOMO && capacityInfo.message && (
                    <span className={...}>
                      {capacityInfo.message}
                    </span>
                  )}
```

Find the "New This Week Badge" section (around line 636-645) and update:

```tsx
// BEFORE:
                  {/* New This Week Badge */}
                  {isNew && !isPast && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm motion-safe:animate-pulse">

// AFTER:
                  {/* New This Week Badge - Hidden in quiet mode */}
                  {isNew && !isPast && shouldShowBadge('new') && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm motion-safe:animate-pulse">
```

Find the countdown timer section (around line 648-663) and update:

```tsx
// BEFORE:
                {/* Countdown Timer */}
                {timeLeft && (
                  <div className={...}>

// AFTER:
                {/* Countdown Timer - Hidden in quiet mode to reduce time pressure */}
                {timeLeft && !shouldHideFOMO && (
                  <div className={...}>
```

6. **Update HappeningNowSection** to respect quiet mode (Line 884-1007):

```tsx
// BEFORE:
function HappeningNowSection({
  events,
  onEventClick,
  onRegister,
}: { ... }): React.ReactElement | null {
  const { t } = useTranslation()

// AFTER:
function HappeningNowSection({
  events,
  onEventClick,
  onRegister,
}: { ... }): React.ReactElement | null {
  const { t } = useTranslation()
  const { quietMode } = useNeurodivergentUX()

  // Don't show "happening now" section in quiet mode to reduce urgency
  if (quietMode) return null
```

### Summary of EventsPage Changes:
- **Lines to modify**: 4-5, 1100-1105, 1259-1279, 1280-1289, 636-645, 648-663, 725-745, 884-1007
- **Impact**: Focus mode hides filters, quiet mode removes urgency indicators and countdown timers
- **Effort**: 2-3 hours

---

## AccountPage Updates

### Changes Needed:

1. **Import the hook** (Line 1-2 area):
```tsx
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { ConditionalConfirm } from '@/components/neurodivergent'
```

2. **Add hook in component** (Line 52-56 area):
```tsx
// AFTER:
export default function AccountPage(): React.ReactElement {
  const { user, token, isLoading, isAuthenticated, login, register, logout, updateProfile } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const {
    confirmActions,
    shouldHideDeadlines,
    shouldUseGentleLanguage,
    focusMode
  } = useNeurodivergentUX()
```

3. **Wrap destructive actions with ConditionalConfirm** (Line 886-897):

```tsx
// BEFORE:
                            {(hold.status === 'pending' || hold.status === 'ready') && (
                              <button
                                onClick={() => handleCancelHold(hold.id)}
                                disabled={cancellingId === hold.id}
                                className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                              >

// AFTER:
                            {(hold.status === 'pending' || hold.status === 'ready') && (
                              <ConditionalConfirm
                                action="destructive"
                                title="Cancel this hold?"
                                message="Your hold reservation will be cancelled."
                                onConfirm={() => handleCancelHold(hold.id)}
                              >
                                <button
                                  disabled={cancellingId === hold.id}
                                  className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                  {cancellingId === hold.id ? (
                                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                  ) : (
                                    'Cancel'
                                  )}
                                </button>
                              </ConditionalConfirm>
                            )}
```

Similarly for favorites delete (Line 948-961):

```tsx
// BEFORE:
                            <button
                              onClick={() => handleRemoveFavorite(favorite.catalog_item_id)}
                              disabled={removingFavId === favorite.catalog_item_id}

// AFTER:
                            <ConditionalConfirm
                              action="important"
                              title="Remove from favorites?"
                              message="This item will be removed from your favorites list."
                              onConfirm={() => handleRemoveFavorite(favorite.catalog_item_id)}
                            >
                              <button
                                disabled={removingFavId === favorite.catalog_item_id}
```

4. **Hide deadline pressure in checkouts** (Line 788-800):

```tsx
// BEFORE:
                                <div className={`flex items-center gap-1 ${
                                  isOverdue(checkout.due_date) ? 'text-red-600 font-semibold' : 'text-lsc-dark/70'
                                }`}>
                                  <Clock className="w-4 h-4" />
                                  <span>Due: {formatDate(checkout.due_date)}</span>
                                  {isOverdue(checkout.due_date) && <AlertCircle className="w-4 h-4 ml-1" />}
                                </div>

// AFTER:
                                {!shouldHideDeadlines && (
                                  <div className={`flex items-center gap-1 ${
                                    isOverdue(checkout.due_date) ? 'text-red-600 font-semibold' : 'text-lsc-dark/70'
                                  }`}>
                                    <Clock className="w-4 h-4" />
                                    <span>Due: {formatDate(checkout.due_date)}</span>
                                    {isOverdue(checkout.due_date) && !shouldUseGentleLanguage && <AlertCircle className="w-4 h-4 ml-1" />}
                                  </div>
                                )}
```

5. **Simplify sidebar in focus mode** (Line 414-482):

```tsx
// BEFORE:
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-md p-4">
              <nav className="space-y-1">

// AFTER:
          {/* Navigation Sidebar - Hidden in focus mode */}
          {!focusMode && (
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-md p-4">
                <nav className="space-y-1">
          )}

// And close it after the nav section (Line 482):
          {!focusMode && (
            </div>
          )}
```

6. **Update grid layout for focus mode** (Line 412):

```tsx
// BEFORE:
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

// AFTER:
          <div className={`grid grid-cols-1 ${!focusMode ? 'lg:grid-cols-4' : 'lg:grid-cols-1'} gap-6`}>
```

### Summary of AccountPage Changes:
- **Lines to modify**: 1-2, 52-56, 412, 414-482, 788-800, 886-897, 948-961
- **Impact**: Confirmations on destructive actions, hide deadlines, simplify in focus mode
- **Effort**: 3-4 hours

---

## HomePage Updates

### Changes Needed:

1. **Import the hook** (Line 1-2 area):
```tsx
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { FocusModeLayout } from '@/components/neurodivergent'
```

2. **Add hook to component** (Line 33-35 area):
```tsx
// AFTER:
export default function HomePage(): React.ReactElement {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const {
    focusMode,
    quietMode,
    shouldShowImages,
    shouldShowAnimation,
    getCardClass
  } = useNeurodivergentUX()
```

3. **Wrap content in FocusModeLayout** (Line 133-276):

```tsx
// BEFORE:
  return (
    <div className="space-y-10">
      {/* Welcome Section */}
      <HeroSection

// AFTER:
  return (
    <FocusModeLayout>
      {/* Welcome Section - Simplified in focus mode */}
      {!focusMode && <HeroSection
        onSearch={(query) => {
          navigate(`/catalog?q=${encodeURIComponent(query)}`)
        }}
      />}

      {focusMode && (
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Library Catalog
          </h1>
        </div>
      )}
```

4. **Simplify quick links in focus mode** (Line 148-175):

```tsx
// BEFORE:
      {/* Quick Links */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          {t('home.quickLinks.title')}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">

// AFTER:
      {/* Quick Links - Reduced in focus mode */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          {t('home.quickLinks.title')}
        </h2>
        <div className={`grid ${focusMode ? 'grid-cols-1 max-w-md mx-auto' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-4`}>
          {quickLinks.slice(0, focusMode ? 3 : quickLinks.length).map((item) => (
```

5. **Hide resource centers in focus mode** (Line 177-207):

```tsx
// BEFORE:
      {/* Resource Centers */}
      <section>

// AFTER:
      {/* Resource Centers - Hidden in focus mode */}
      {!focusMode && (
        <section>
          ...
        </section>
      )}
```

6. **Respect image settings** (Line 254-263):

```tsx
// BEFORE:
            {recentItems?.items?.slice(0, 3).map((item) => (
              <Link key={item.id} to={`/catalog/${item.id}`} className="flex items-center gap-3 group">
                <div className="w-8 h-10 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center border border-lsc-border dark:border-earth-700">
                  <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                </div>

// AFTER:
            {recentItems?.items?.slice(0, 3).map((item) => (
              <Link key={item.id} to={`/catalog/${item.id}`} className="flex items-center gap-3 group">
                {shouldShowImages('functional') && (
                  <div className="w-8 h-10 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center border border-lsc-border dark:border-earth-700">
                    <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                )}
```

7. **Close FocusModeLayout** (Line 276):

```tsx
// BEFORE:
    </div>
  )
}

// AFTER:
    </FocusModeLayout>
  )
}
```

### Summary of HomePage Changes:
- **Lines to modify**: 1-2, 33-35, 133-140, 148-155, 177-207, 254-263, 276
- **Impact**: Simplified hero in focus mode, reduced quick links, hidden decorative sections
- **Effort**: 2-3 hours

---

## Layout Component Updates

### Changes Needed:

1. **Import the hook** (Line 1-4 area):
```tsx
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
```

2. **Add hook to component** (Line 50-58 area):
```tsx
// AFTER:
export default function Layout(): React.ReactElement {
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const { t } = useTranslation()
  const { isDark, toggleTheme } = useThemeToggle()
  const { preferences } = usePreferences()
  const { isSticky, isVisible } = useStickyHeader(80)
  const {
    focusMode,
    blinders,
    getHeaderMode,
    getContentWidth
  } = useNeurodivergentUX()
```

3. **Adapt header based on focus mode** (Line 196-240):

```tsx
// BEFORE:
              {/* Desktop Navigation */}
              <div className="hidden lg:flex items-center gap-2 flex-1 justify-center">

// AFTER:
              {/* Desktop Navigation - Simplified in focus mode */}
              <div className={`hidden lg:flex items-center gap-2 flex-1 justify-center ${focusMode ? 'opacity-50' : ''}`}>
```

4. **Hide secondary nav items in focus mode** (Line 209-239):

```tsx
// For the Explore, Programs & Events, Genealogy, and Help dropdowns, wrap each in:
              {/* Explore dropdown - Hidden in minimal header mode */}
              {getHeaderMode() === 'full' && (
                <NavDropdown
                  label={t('navigation.explore')}
                  icon={Compass}
                  items={exploreItems}
                  isActive={isActive}
                />
              )}
```

5. **Adjust content width** (Line 442-450):

```tsx
// BEFORE:
      <main
        id="main-content"
        className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full pb-24 lg:pb-8"
        role="main"
        tabIndex={-1}
      >

// AFTER:
      <main
        id="main-content"
        className={`flex-1 ${
          blinders ? 'max-w-2xl' :
          focusMode ? 'max-w-4xl' :
          'max-w-7xl'
        } mx-auto px-4 py-8 w-full pb-24 lg:pb-8`}
        role="main"
        tabIndex={-1}
      >
```

6. **Hide mobile bottom nav in blinders mode** (Line 455-484):

```tsx
// BEFORE:
      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0...">

// AFTER:
      {/* Mobile Bottom Navigation - Hidden in blinders mode for focus */}
      {!blinders && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0...">
          ...
        </nav>
      )}
```

### Summary of Layout Changes:
- **Lines to modify**: 1-4, 50-58, 196-240, 209-239, 442-450, 455-484
- **Impact**: Minimal header in focus mode, narrow content with blinders, hidden secondary nav
- **Effort**: 2-3 hours

---

## Testing Checklist

### Per-Page Testing

For **each page** (Events, Account, Home, Layout), test:

#### Focus Mode Preset
- [ ] Non-essential UI hidden
- [ ] Content width narrowed appropriately
- [ ] Navigation simplified
- [ ] No decorative animations

#### Quiet Mode Preset
- [ ] No urgency messages visible
- [ ] No countdown timers
- [ ] No "new" or "trending" badges
- [ ] Calm color palette applied

#### Anxiety Support Preset
- [ ] Destructive actions require confirmation
- [ ] Deadlines hidden or de-emphasized
- [ ] Gentle language used
- [ ] Undo functionality visible where applicable

#### Simplified View Preset
- [ ] Decorative images hidden
- [ ] Extra details collapsed by default
- [ ] Clear borders on cards
- [ ] Reduced visual complexity

### Cross-Cutting Tests

Test these across **all pages**:

- [ ] Settings persist across page navigation
- [ ] No console errors when toggling settings
- [ ] Screen reader announcements work
- [ ] Keyboard navigation still functional
- [ ] Mobile view respects settings
- [ ] Dark mode works with all presets
- [ ] Performance is acceptable

### User Acceptance Testing

Have actual neurodivergent users test:

- [ ] ADHD user: Does focus mode help concentration?
- [ ] Autistic user: Does quiet mode reduce overwhelm?
- [ ] Anxious user: Do confirmations reduce anxiety?
- [ ] Dyslexic user: Are fonts and spacing helpful?

---

## Rollout Plan

### Phase 1: Core Infrastructure (Completed)
- ✅ `useNeurodivergentUX` hook
- ✅ Reusable components
- ✅ Pattern templates
- ✅ Testing checklist

### Phase 2: Major Pages (3 days)
- Day 1: EventsPage updates
- Day 2: AccountPage updates
- Day 3: HomePage and Layout updates

### Phase 3: Testing & Refinement (2 days)
- Day 4: Automated tests
- Day 5: User acceptance testing

### Phase 4: Documentation & Training (1 day)
- Day 6: Team training
- Day 6: Final documentation

**Total: 6 days**

---

## Quick Reference

### Most Common Changes

1. **Add import**: `import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'`
2. **Use hook**: `const { focusMode, quietMode, shouldHideFOMO } = useNeurodivergentUX()`
3. **Hide FOMO**: `{!shouldHideFOMO && <UrgencyBadge />}`
4. **Focus layout**: Wrap in `<FocusModeLayout>`
5. **Confirm actions**: Wrap buttons in `<ConditionalConfirm>`

### Settings Priority

If time is limited, implement in this order:

1. **Quiet Mode** (biggest impact, easiest implementation)
2. **Focus Mode** (high value for ADHD users)
3. **Confirmations** (reduces anxiety significantly)
4. **Simplified View** (helps with cognitive overload)
5. **Hide Deadlines** (lower priority, specific use case)
