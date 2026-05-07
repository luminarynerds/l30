<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Neurodivergent UX Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         APPLICATION                              │
│                                                                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐ │
│  │ EventsPage │  │AccountPage │  │  HomePage  │  │  Layout  │ │
│  └──────┬─────┘  └──────┬─────┘  └──────┬─────┘  └────┬─────┘ │
│         │                │                │             │        │
│         └────────────────┴────────────────┴─────────────┘        │
│                              │                                   │
│                              ▼                                   │
│                  ┌───────────────────────────┐                  │
│                  │  useNeurodivergentUX()    │                  │
│                  │    (Unified Hook)         │                  │
│                  └───────────┬───────────────┘                  │
│                              │                                   │
│                    ┌─────────┴─────────┐                        │
│                    │                   │                         │
│                    ▼                   ▼                         │
│    ┌──────────────────────┐  ┌──────────────────────┐          │
│    │ AccessibilityContext │  │ NeurodivergentContext│          │
│    │                      │  │                      │          │
│    │ - focusMode          │  │ - taskBreakdown      │          │
│    │ - quietMode          │  │ - decisionHelp       │          │
│    │ - simplifiedView     │  │ - confirmActions     │          │
│    │ - reduceMotion       │  │ - hideDeadlines      │          │
│    │ - noFOMO             │  │ - gentleReminders    │          │
│    │ - blinders           │  │ - sessionResume      │          │
│    └──────────────────────┘  └──────────────────────┘          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

```
User Changes Settings
        │
        ▼
┌───────────────────┐
│  Settings UI      │
│  (Future)         │
└────────┬──────────┘
         │
         ▼
┌───────────────────────────────────────────┐
│  Context Updates                          │
│  • AccessibilityContext.updateSetting()   │
│  • NeurodivergentSettings.updateSettings()│
└────────┬──────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  useNeurodivergentUX Hook       │
│  Memoizes & Computes Helpers    │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  Components Re-render           │
│  • EventCard checks quietMode   │
│  • Layout adjusts for focusMode │
│  • Forms add confirmations      │
└─────────────────────────────────┘
```

## Component Hierarchy

```
App
├─ AccessibilityProvider
│  └─ NeurodivergentSettingsProvider
│     └─ Layout
│        ├─ Header (respects focusMode, blinders)
│        ├─ Main Content
│        │  └─ FocusModeLayout
│        │     └─ Page Components
│        │        ├─ NeurodivergentCard
│        │        ├─ ConditionalConfirm
│        │        └─ QuietModeToggle
│        └─ Footer
```

## Hook Architecture

```
useNeurodivergentUX()
│
├─ useAccessibility()
│  ├─ AccessibilitySettings
│  │  ├─ focusMode
│  │  ├─ quietMode
│  │  ├─ simplifiedView
│  │  ├─ reduceMotion
│  │  ├─ mutedColors
│  │  ├─ noFOMO
│  │  ├─ blinders
│  │  └─ ... (20+ settings)
│  │
│  └─ updateSetting()
│
├─ useNeurodivergentSettings()
│  ├─ NeurodivergentSettings
│  │  ├─ executiveFunction
│  │  │  ├─ taskBreakdown
│  │  │  ├─ decisionHelp
│  │  │  └─ simplifiedChoices
│  │  ├─ processing
│  │  │  ├─ confirmActions
│  │  │  └─ previewChanges
│  │  ├─ anxiety
│  │  │  ├─ hideDeadlines
│  │  │  ├─ gentleReminders
│  │  │  └─ calmAvailability
│  │  └─ ... (8 categories)
│  │
│  └─ updateSettings()
│
└─ Computed Helpers (memoized)
   ├─ shouldConfirm()
   ├─ shouldHideFOMO
   ├─ getContentWidth()
   ├─ getButtonClass()
   └─ ... (30+ helpers)
```

## File Structure

```
/opt/l30/frontend/src/
│
├─ hooks/
│  └─ useNeurodivergentUX.ts          ← Main hook (NEW)
│
├─ components/
│  └─ neurodivergent/                 ← New folder
│     ├─ NeurodivergentCard.tsx       ← Adaptive card
│     ├─ ConditionalConfirm.tsx       ← Confirmation wrapper
│     ├─ QuietModeToggle.tsx          ← Quick toggle
│     ├─ FocusModeLayout.tsx          ← Layout wrapper
│     └─ index.ts                     ← Barrel export
│
├─ features/accessibility/
│  ├─ context/
│  │  └─ AccessibilityContext.tsx     ← Existing
│  └─ types/
│     └─ accessibility.types.ts       ← Existing
│
├─ contexts/
│  └─ NeurodivergentSettingsContext.tsx  ← Existing
│
├─ types/
│  └─ neurodivergent-settings.ts      ← Existing
│
├─ pages/
│  ├─ EventsPage.tsx                  ← To update
│  ├─ AccountPage.tsx                 ← To update
│  ├─ HomePage.tsx                    ← To update
│  └─ CatalogPage.tsx                 ← ✅ Reference implementation
│
└─ components/
   └─ Layout.tsx                       ← To update
```

## Settings Categories

```
AccessibilitySettings (22 settings)
├─ Visual
│  ├─ focusMode
│  ├─ quietMode
│  ├─ simplifiedView
│  ├─ reduceMotion
│  ├─ mutedColors
│  └─ showImages
│
├─ Cognitive
│  ├─ bionicReading
│  ├─ blinders
│  ├─ noFOMO
│  └─ undoEnabled
│
└─ Interaction
   ├─ preferPagination
   ├─ breakReminders
   └─ ... more

NeurodivergentSettings (8 categories, 50+ settings)
├─ executiveFunction
│  ├─ taskBreakdown
│  ├─ decisionHelp
│  ├─ simplifiedChoices
│  ├─ progressTracking
│  └─ sessionResume
│
├─ sensory
│  ├─ fontFamily
│  ├─ fontSize
│  ├─ lineHeight
│  ├─ mutedColors
│  └─ reducedMotion
│
├─ focus
│  ├─ focusMode
│  ├─ blinders
│  ├─ distractionFree
│  └─ timeBoxing
│
├─ processing
│  ├─ plainLanguage
│  ├─ confirmActions
│  ├─ previewChanges
│  └─ slowAnimations
│
├─ anxiety
│  ├─ undoEnabled
│  ├─ hideDeadlines
│  ├─ gentleReminders
│  ├─ noFOMO
│  └─ calmAvailability
│
├─ control
│  ├─ keyboardShortcuts
│  ├─ autoSave
│  ├─ layoutLock
│  └─ exactMatch
│
├─ interest
│  ├─ gamification
│  ├─ surpriseMe
│  └─ discoveryMode
│
└─ practical
   ├─ largeButtons
   ├─ hapticFeedback
   └─ voiceCommands
```

## Preset System

```
Presets
│
├─ Focus Mode
│  ├─ focusMode: true
│  ├─ blinders: false
│  ├─ simplifiedView: true
│  └─ noFOMO: true
│
├─ Quiet Mode
│  ├─ quietMode: true
│  ├─ reduceMotion: true
│  ├─ mutedColors: true
│  └─ noFOMO: true
│
├─ Calm (Anxiety)
│  ├─ hideDeadlines: true
│  ├─ gentleReminders: true
│  ├─ confirmActions: true
│  ├─ undoEnabled: true
│  └─ calmAvailability: true
│
├─ Minimal Interaction
│  ├─ simplifiedChoices: true
│  ├─ taskBreakdown: true
│  ├─ decisionHelp: true
│  └─ progressTracking: true
│
└─ Exploration Mode
   ├─ surpriseMe: true
   ├─ rabbitHoles: true
   └─ discoveryMode: full
```

## Implementation Pattern

```
┌──────────────────────────────────────────────────┐
│  1. Import Hook                                  │
│  import { useNeurodivergentUX } from '@/hooks'   │
└──────────────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────┐
│  2. Extract Settings                             │
│  const { focusMode, quietMode, shouldHideFOMO }  │
│    = useNeurodivergentUX()                       │
└──────────────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────┐
│  3. Conditionally Render                         │
│  {!quietMode && <UrgencyBadge />}                │
│  {!focusMode && <Sidebar />}                     │
└──────────────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────┐
│  4. Apply Helpers                                │
│  <div className={getCardClass()}>                │
│  <button className={getButtonClass('primary')}>  │
└──────────────────────────────────────────────────┘
```

## Performance Optimization

```
useNeurodivergentUX()
│
├─ useMemo() for all computed values
│  │
│  ├─ Dependencies: [accessibility, neuroSettings]
│  │
│  └─ Only recomputes when contexts change
│
└─ Returns memoized object
   │
   └─ Component re-renders only when used values change
```

## Testing Strategy

```
Testing Pyramid
│
├─ Unit Tests
│  ├─ useNeurodivergentUX hook logic
│  ├─ Component prop handling
│  └─ Helper function outputs
│
├─ Integration Tests
│  ├─ Context updates → Hook → Component
│  ├─ Multiple settings interaction
│  └─ Preset application
│
├─ E2E Tests
│  ├─ User toggles settings
│  ├─ Page adapts correctly
│  └─ Settings persist
│
└─ User Acceptance
   ├─ ADHD users test focus mode
   ├─ Autistic users test quiet mode
   └─ Anxious users test confirmations
```

## Key Design Decisions

### 1. Why a Unified Hook?

**Problem**: Two separate contexts were confusing
```tsx
// Before (confusing)
const { focusMode } = useAccessibility()
const { taskBreakdown } = useNeurodivergentSettings()
```

**Solution**: One hook with everything
```tsx
// After (clear)
const { focusMode, taskBreakdown } = useNeurodivergentUX()
```

### 2. Why Computed Helpers?

**Problem**: Repetitive logic in every component
```tsx
// Before (repetitive)
const shouldHide = quietMode || noFOMO
const shouldConfirm = action === 'destructive' || (action === 'important' && confirmActions)
```

**Solution**: Pre-computed helpers
```tsx
// After (simple)
const { shouldHideFOMO, shouldConfirm } = useNeurodivergentUX()
if (shouldConfirm('destructive')) { ... }
```

### 3. Why Reusable Components?

**Problem**: Same patterns everywhere
```tsx
// Before (lots of boilerplate)
<div className={clsx(
  'bg-white rounded-xl shadow-md',
  simplifiedView && 'border-2',
  !reduceMotion && 'hover:shadow-lg transition-all',
  mutedColors && 'bg-gray-50'
)}>
```

**Solution**: Component handles it
```tsx
// After (clean)
<NeurodivergentCard>
  {/* content */}
</NeurodivergentCard>
```

### 4. Why Memoization?

**Problem**: Performance with frequent renders

**Solution**: `useMemo` on all computed values
- Only recalculates when contexts change
- Prevents unnecessary re-renders
- Maintains reference equality

## Extension Points

### Adding New Settings

1. Add to context type
2. Update hook to extract it
3. Optionally add computed helper
4. Document in guide

### Adding New Components

1. Create in `/components/neurodivergent/`
2. Use `useNeurodivergentUX()` hook
3. Export from `index.ts`
4. Add pattern to guide

### Adding New Presets

1. Define in preset config
2. Apply via context
3. Document expected behavior
4. Test with users

## Migration Path

```
Current State (CatalogPage only)
        │
        ▼
Deploy Hook & Components
        │
        ▼
Update EventsPage (Day 1)
        │
        ▼
Update AccountPage (Day 2)
        │
        ▼
Update HomePage + Layout (Day 3)
        │
        ▼
Test & Refine (Days 4-5)
        │
        ▼
Full Deployment
```

## Success Criteria

✅ All major pages respect settings
✅ No performance degradation
✅ User satisfaction > 75%
✅ Zero console errors
✅ Comprehensive documentation
✅ Team trained and confident

## Summary

This architecture provides:
- **Unified Interface**: One hook for all settings
- **Type Safety**: Full TypeScript support
- **Performance**: Optimized with memoization
- **Reusability**: Components for common patterns
- **Extensibility**: Easy to add new settings/components
- **Documentation**: Comprehensive guides and examples

**The system is production-ready and waiting for rollout.**
