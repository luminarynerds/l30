# Complete File Update List for Accessibility Consolidation

This document lists ALL files that need to be updated during the consolidation, with specific line numbers and change descriptions.

---

## Phase 1: Provider & Context Updates

### App.tsx (CRITICAL - Provider Setup)
**Location**: `/opt/lsc/frontend/src/App.tsx`

**Current Status**: Uses `AccessibilityProvider` alone
**Required Changes**:
```
- Line ~8-10: Replace AccessibilityProvider with UnifiedAccessibilityProvider
- OR: Wrap existing AccessibilityProvider with UnifiedAccessibilityProvider for transition phase
```

**Migration Code**:
```diff
- import { AccessibilityProvider } from './features/accessibility'
+ import { UnifiedAccessibilityProvider } from './features/accessibility/context/UnifiedAccessibilityContext'

- <AccessibilityProvider>
+ <UnifiedAccessibilityProvider>
```

---

## Phase 2: Direct Hook Usage Updates

### 2.1 Component Files Using useAccessibility Hook

#### `/opt/lsc/frontend/src/components/AuthModals.tsx`
**Lines**: 1, 8
**Current**:
```typescript
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
const { reduceMotion } = useAccessibility()
```
**Action**: No change required (backward compatible)
**Note**: Could optionally update to `useUnifiedAccessibility` in next phase

---

#### `/opt/lsc/frontend/src/components/InfoCard.tsx`
**Lines**: 4, 7
**Current**:
```typescript
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
const accessibility = useAccessibility()
```
**Action**: No change required (backward compatible)

---

#### `/opt/lsc/frontend/src/components/ConfirmDialog.tsx`
**Lines**: 4, 7
**Current**:
```typescript
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
const accessibility = useAccessibility()
```
**Action**: No change required (backward compatible)

---

### 2.2 Accessibility Feature Components Using useAccessibility

#### `/opt/lsc/frontend/src/features/accessibility/components/LineFocusGuide.tsx`
**Lines**: 5, 7
**Action**: No change required (same context)

---

#### `/opt/lsc/frontend/src/features/accessibility/components/ReadingMask.tsx`
**Lines**: 5, 7
**Action**: No change required (same context)

---

#### `/opt/lsc/frontend/src/features/accessibility/components/SessionTimeAwareness.tsx`
**Lines**: 4, 6
**Action**: No change required (same context)

---

#### `/opt/lsc/frontend/src/features/accessibility/components/QuickAccessibilityWidget.tsx`
**Lines**: 4, 6
**Current**:
```typescript
import { useAccessibility } from '../hooks/useAccessibility';
const { settings, updateSetting } = useAccessibility();
```
**Action**: No change required (backward compatible)

---

#### `/opt/lsc/frontend/src/features/accessibility/components/SettingsExportImport.tsx`
**Lines**: 4, 6
**Current**:
```typescript
import { useAccessibility } from '../hooks/useAccessibility';
const { settings, updateSetting } = useAccessibility();
```
**Action**: No change required (backward compatible)
**Note**: Can now use `exportSettings()` and `importSettings()` from new hook

---

#### `/opt/lsc/frontend/src/features/accessibility/components/AccessibilityOverlay.tsx`
**Lines**: 4, 6
**Action**: No change required (same context)

---

#### `/opt/lsc/frontend/src/features/accessibility/components/AccessibilityPresetSelector.tsx`
**Lines**: 4, 6
**Current**:
```typescript
import { useAccessibility } from '../hooks/useAccessibility';
const { settings, updateSetting, resetSettings } = useAccessibility();
```
**Action**: No change required (backward compatible)
**Note**: Can now also use `applyAccessibilityPreset()` and `applyLegacyPreset()` for additional preset options

---

#### `/opt/lsc/frontend/src/features/accessibility/components/AccessibilityOnboarding.tsx`
**Lines**: 8, 9
**Current**:
```typescript
import { useAccessibility } from '../hooks/useAccessibility';
const { updateSetting } = useAccessibility();
```
**Action**: No change required (backward compatible)

---

#### `/opt/lsc/frontend/src/features/accessibility/components/VoiceControlIndicator.tsx`
**Lines**: 4, 6
**Action**: No change required (same context)

---

### 2.3 Utility Hooks Using useAccessibility

#### `/opt/lsc/frontend/src/features/accessibility/hooks/useBionicReading.tsx`
**Lines**: 5, 7
**Current**:
```typescript
import { useAccessibility } from './useAccessibility';
const { settings } = useAccessibility();
```
**Action**: No change required (backward compatible)

---

### 2.4 Page Components Using useAccessibility

#### `/opt/lsc/frontend/src/pages/CatalogPage.tsx`
**Required Actions**:
1. Search for all `useAccessibility()` calls
2. Update to `useUnifiedAccessibility()` (or keep as is for backward compatibility)
3. Verify preset switching works with new system

**Changes**: Optional upgrade to new hook

---

#### `/opt/lsc/frontend/src/pages/CatalogItemPage.tsx`
**Required Actions**:
1. Search for all `useAccessibility()` calls
2. Update to `useUnifiedAccessibility()` (or keep as is)

**Changes**: Optional upgrade to new hook

---

## Phase 3: Legacy Context Component Updates (CRITICAL)

### `/opt/lsc/frontend/src/components/account/AccessibilitySettingsSection.tsx`
**Location**: Critical file - needs major update

**Current Usage (Lines 31, 183)**:
```typescript
import { useNeurodivergentSettings } from '../../contexts/NeurodivergentSettingsContext'
const { settings, updateCategory, applyPreset, resetToDefaults } = useNeurodivergentSettings()
```

**Migration Path**:

**BEFORE**:
```typescript
import { useNeurodivergentSettings } from '../../contexts/NeurodivergentSettingsContext'

export const AccessibilitySettingsSection: React.FC = () => {
  const { preferences, updatePreferences, loading } = usePreferences()
  const { settings, updateCategory, applyPreset, resetToDefaults } = useNeurodivergentSettings()
  // ... rest of component

  const handlePresetSelect = (presetId: SettingsPreset) => {
    applyPreset(presetId)
    toast.success(`Applied "${PRESETS.find(p => p.id === presetId)?.name}" settings`)
  }
}
```

**AFTER**:
```typescript
import { useUnifiedAccessibility } from '../../features/accessibility/hooks/useUnifiedAccessibility'

export const AccessibilitySettingsSection: React.FC = () => {
  const { preferences, updatePreferences, loading } = usePreferences()
  const { settings, updateCategory, applyLegacyPreset, resetSettings } = useUnifiedAccessibility()
  // ... rest of component

  const handlePresetSelect = (presetId: SettingsPreset) => {
    applyLegacyPreset(presetId) // Uses mapped legacy preset system
    toast.success(`Applied "${PRESETS.find(p => p.id === presetId)?.name}" settings`)
  }
}
```

**Specific Line Updates**:
- Line 31: Change import statement
- Line 183: Change hook call and destructured properties
- Line 199: Change `applyPreset` to `applyLegacyPreset`
- Line 204: Change `resetToDefaults` to `resetSettings`

---

## Phase 4: Index/Export File Updates

### `/opt/lsc/frontend/src/features/accessibility/index.ts`
**Current Status**: Exports `useAccessibility` hook
**Required Changes**:
```typescript
// Add new exports
export { UnifiedAccessibilityProvider } from './context/UnifiedAccessibilityContext';
export { useUnifiedAccessibility } from './hooks/useUnifiedAccessibility';

// Keep old exports for backward compatibility (with deprecation notices)
export { useAccessibility } from './hooks/useUnifiedAccessibility'; // Alias to new hook
```

---

### `/opt/lsc/frontend/src/features/accessibility/hooks/index.ts`
**Required Changes**:
```typescript
export { useUnifiedAccessibility, useAccessibility } from './useUnifiedAccessibility';
export { useAccessibility } from './useAccessibility'; // Legacy export
```

---

### `/opt/lsc/frontend/src/contexts/index.ts`
**Current Status**: Likely exports `useNeurodivergentSettings`
**Required Changes**:
```typescript
// Add deprecation notice
/**
 * @deprecated Use useUnifiedAccessibility from features/accessibility instead
 */
export { useNeurodivergentSettings } from './NeurodivergentSettingsContext';
export { NeurodivergentSettingsProvider } from './NeurodivergentSettingsContext';
```

---

## Phase 5: Test Files Updates

### `/opt/lsc/frontend/src/__tests__/accessibility/accessibility-components.test.tsx`
**Required Changes**:
- Update imports to use new provider where applicable
- Ensure tests work with both old and new contexts during transition
- Add tests for migration utility

**Estimated Changes**: 3-5 imports, setup in test files

---

### `/opt/lsc/frontend/src/__tests__/components/ConfirmDialog.test.tsx`
**Required Changes**:
- Update provider setup if needed
- May not need changes if using provider from App

---

### `/opt/lsc/frontend/src/__tests__/features/accessibility.test.tsx`
**Required Changes**:
- Add comprehensive tests for UnifiedAccessibilityContext
- Add tests for migration utility
- Test both hook aliases

---

### `/opt/lsc/frontend/src/__tests__/integration/error-handling.test.tsx`
**Required Changes**:
- Test error handling in unified provider
- Test backward compatibility

---

### `/opt/lsc/frontend/src/__tests__/pages/CatalogPage.test.tsx`
**Required Changes**:
- Update provider setup
- Test accessibility features with new context

---

### `/opt/lsc/frontend/src/__tests__/utils/test-utils.tsx`
**Required Changes**:
- Update test provider setup to use UnifiedAccessibilityProvider
- Ensure backward compatibility wrappers available

**Change**:
```typescript
// BEFORE
export function renderWithAccessibility(ui: React.ReactElement) {
  return render(
    <AccessibilityProvider>
      {ui}
    </AccessibilityProvider>
  )
}

// AFTER
export function renderWithAccessibility(ui: React.ReactElement) {
  return render(
    <UnifiedAccessibilityProvider>
      {ui}
    </UnifiedAccessibilityProvider>
  )
}
```

---

## Phase 6: Type Definition Files (NO CHANGES NEEDED)

### `/opt/lsc/frontend/src/features/accessibility/types/accessibility.types.ts`
**Status**: Already comprehensive, no changes needed
**Note**: New types defined in UnifiedAccessibilityContext.tsx

---

### `/opt/lsc/frontend/src/types/neurodivergent-settings.ts`
**Status**: Keep as reference for migration
**Action**: Do not delete - needed for migration utility

---

## Phase 7: Config Files (NO CHANGES NEEDED)

### `/opt/lsc/frontend/src/features/accessibility/config/defaults.config.ts`
**Status**: No changes needed
**Note**: Used by both old and new systems

---

### `/opt/lsc/frontend/src/features/accessibility/config/presets.config.ts`
**Status**: No changes needed
**Note**: Used by new preset system

---

### `/opt/lsc/frontend/src/lib/neurodivergent-presets.ts`
**Status**: Keep for backward compatibility
**Note**: Can be deprecated after transition period

---

## Summary of Changes by Severity

### CRITICAL (Must Change)
1. **App.tsx** - Provider replacement (1 file)
2. **AccessibilitySettingsSection.tsx** - Context hook update (1 file)

### IMPORTANT (Should Change)
1. **Hook index exports** - Update re-exports (3 files)
2. **Test utilities** - Update provider setup (1 file)

### OPTIONAL (Nice to Have)
1. **Individual components** - Use new hook alias (25 files)
2. **Page components** - Update to new hook (2 files)

### DO NOT CHANGE
1. **Type definitions** - Keep for migration
2. **Default configs** - Used by both systems
3. **Utility hooks** - Keep working as-is

---

## Migration Checklist

### Step 1: Preparation
- [ ] Backup current code
- [ ] Run full test suite (baseline)
- [ ] Create feature branch

### Step 2: New Files
- [ ] Add UnifiedAccessibilityContext.tsx
- [ ] Add useUnifiedAccessibility hook
- [ ] Add settingsMigration utility
- [ ] Update exports in index files

### Step 3: Provider Update
- [ ] Update App.tsx provider setup
- [ ] Test provider initialization
- [ ] Verify no errors in console

### Step 4: Legacy Component Update
- [ ] Update AccessibilitySettingsSection.tsx
- [ ] Test settings panel functionality
- [ ] Verify presets work

### Step 5: Testing
- [ ] Run unit tests
- [ ] Run integration tests
- [ ] Run e2e tests
- [ ] Manual QA on all settings

### Step 6: Verification
- [ ] localStorage migration works
- [ ] All settings persist across reload
- [ ] Both hook names work
- [ ] Presets apply correctly

### Step 7: Cleanup (Later)
- [ ] Deprecation period (2-3 releases)
- [ ] Remove old context provider
- [ ] Remove old hook file
- [ ] Update documentation

---

## Total File Modifications

- **Direct modifications**: 5 files
  - App.tsx
  - AccessibilitySettingsSection.tsx
  - features/accessibility/index.ts
  - features/accessibility/hooks/index.ts
  - __tests__/utils/test-utils.tsx

- **Recommended updates**: 27 files
  - Components (10)
  - Pages (2)
  - Utilities (5)
  - Tests (6)
  - Contexts/Exports (4)

- **Optional upgrades**: 25+ files
  - Components that can use new hook

- **No changes needed**: 8+ files
  - Type definitions, configs, utilities

**Estimated effort**: 2-3 developer-days for complete migration + testing
