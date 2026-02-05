# Implementation Guide & Before/After Examples

Complete guide with code examples showing how to migrate from dual contexts to unified context.

---

## Overview

This guide provides before/after code examples for three common component types:
1. **Settings Panel Component** (AccessibilitySettingsSection)
2. **Feature Toggle Component** (QuickAccessibilityWidget)
3. **Page Component** (CatalogPage)

---

## Example 1: Settings Panel Component

### BEFORE: Using NeurodivergentSettingsContext + PreferencesContext

**File**: `/opt/lsc/frontend/src/components/account/AccessibilitySettingsSection.tsx`

```typescript
import React, { useState } from 'react'
import { usePreferences } from '../../contexts/PreferencesContext'
import { useNeurodivergentSettings } from '../../contexts/NeurodivergentSettingsContext'
import { PRESETS } from '../../lib/neurodivergent-presets'
import type { SettingsPreset } from '../../types/neurodivergent-settings'

export const AccessibilitySettingsSection: React.FC = () => {
  // TWO separate contexts - they don't sync!
  const { preferences, updatePreferences, loading } = usePreferences()
  const { settings, updateCategory, applyPreset, resetToDefaults } = useNeurodivergentSettings()
  const [saving, setSaving] = useState(false)

  // Have to manually handle two different update mechanisms
  const handlePreferenceChange = async (key: string, value: boolean | string) => {
    setSaving(true)
    try {
      // This goes to PreferencesContext, not NeurodivergentSettingsContext
      await updatePreferences({ [key]: value })
      toast.success('Settings updated')
    } catch {
      toast.error('Could not save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handlePresetSelect = (presetId: SettingsPreset) => {
    // This only updates NeurodivergentSettingsContext
    applyPreset(presetId)
    toast.success(`Applied "${PRESETS.find(p => p.id === presetId)?.name}" settings`)
  }

  const handleReset = () => {
    // Only resets NeurodivergentSettingsContext, not PreferencesContext
    resetToDefaults()
    toast.success('Settings reset to defaults')
  }

  return (
    <div className="space-y-8">
      <h2>Accessibility Settings</h2>

      {/* Settings are reading from BOTH contexts, causing confusion */}
      <SettingToggle
        label="Dyslexia-Friendly Font"
        checked={preferences.dyslexia_font}  {/* From PreferencesContext */}
        onChange={(checked) => handlePreferenceChange('dyslexia_font', checked)}
      />

      {/* But these read from NeurodivergentSettingsContext */}
      <SettingSlider
        label="Line Spacing"
        value={settings.sensory.lineHeight}  {/* From NeurodivergentSettingsContext */}
        onChange={(value) => updateCategory('sensory', { lineHeight: value })}
      />

      {/* PROBLEM: User has to navigate two different UIs and remember which is which */}
    </div>
  )
}
```

**Problems with this approach**:
- Two separate contexts that don't sync
- Settings scattered between PreferencesContext and NeurodivergentSettingsContext
- Manual handling of two different update mechanisms
- Users see inconsistent behavior
- Code is harder to understand and maintain

---

### AFTER: Using UnifiedAccessibilityContext

```typescript
import React, { useState } from 'react'
import { useUnifiedAccessibility } from '../../features/accessibility/hooks/useUnifiedAccessibility'
import { ACCESSIBILITY_PRESETS } from '../../features/accessibility/config/presets.config'
import type { AccessibilityPreset } from '../../features/accessibility/config/presets.config'

export const AccessibilitySettingsSection: React.FC = () => {
  // SINGLE unified context - everything syncs automatically
  const {
    settings,
    updateSetting,
    updateCategory,
    applyAccessibilityPreset,
    applyLegacyPreset,
    resetSettings,
    announceToScreenReader,
  } = useUnifiedAccessibility()
  const [saving, setSaving] = useState(false)

  // ONE update mechanism for all settings
  const handleSettingChange = async (key: string, value: unknown) => {
    setSaving(true)
    try {
      updateSetting(key as any, value)
      // Settings auto-persist to localStorage
      // All components automatically re-render with new values
      announceToScreenReader(`${key} setting updated`)
      toast.success('Settings updated')
    } catch {
      toast.error('Could not save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // UNIFIED preset system supporting both modern and legacy presets
  const handlePresetSelect = (preset: AccessibilityPreset | LegacyPreset) => {
    if (typeof preset === 'string') {
      // Legacy preset (string like 'calm', 'focus', etc)
      applyLegacyPreset(preset)
    } else {
      // Modern preset (object with id, settings, etc)
      applyAccessibilityPreset(preset.id)
    }
    announceToScreenReader(`Applied ${preset.name} settings`)
    toast.success(`Applied settings`)
  }

  // Reset everything in one call
  const handleReset = () => {
    resetSettings()
    announceToScreenReader('All settings reset to defaults')
    toast.success('Settings reset to defaults')
  }

  return (
    <div className="space-y-8">
      <h2>Accessibility Settings</h2>

      {/* ALL settings from unified context */}
      <SettingToggle
        label="Dyslexia-Friendly Font"
        checked={settings.dyslexiaFont}  {/* Modern system */}
        onChange={(checked) => updateSetting('dyslexiaFont', checked)}
      />

      {/* Category-based updates still work */}
      <SettingSlider
        label="Line Spacing"
        value={settings.lineSpacing === 'loose' ? 2.0 : settings.lineSpacing === 'relaxed' ? 1.7 : 1.5}
        onChange={(value) => {
          const spacing = value >= 2.0 ? 'loose' : value >= 1.7 ? 'relaxed' : 'normal'
          updateSetting('lineSpacing', spacing)
        }}
      />

      {/* All presets work seamlessly */}
      {ACCESSIBILITY_PRESETS.map((preset) => (
        <PresetButton
          key={preset.id}
          preset={preset}
          onClick={() => handlePresetSelect(preset)}
        />
      ))}

      {/* ONE reset button for everything */}
      <button onClick={handleReset}>Reset All Settings</button>
    </div>
  )
}
```

**Benefits**:
- Single unified context with automatic syncing
- All settings in one place
- Consistent update mechanism
- Better TypeScript support
- Automatic persistence
- Screen reader announcements built-in
- Supports both preset systems seamlessly

---

## Example 2: Feature Toggle Component

### BEFORE: Using useAccessibility Hook

**File**: `/opt/lsc/frontend/src/features/accessibility/components/QuickAccessibilityWidget.tsx`

```typescript
import React from 'react'
import { useAccessibility } from '../hooks/useAccessibility'

export function QuickAccessibilityWidget() {
  // Only gets modern system settings
  const { settings, updateSetting } = useAccessibility()

  return (
    <div className="flex gap-2">
      {/* Direct setting updates */}
      <button
        aria-pressed={settings.focusMode}
        onClick={() => updateSetting('focusMode', !settings.focusMode)}
      >
        Focus Mode
      </button>

      <button
        aria-pressed={settings.reduceMotion}
        onClick={() => updateSetting('reduceMotion', !settings.reduceMotion)}
      >
        Reduce Motion
      </button>

      {/* Can't easily access category-based helpers */}
      {/* This is fine for simple toggles, but limiting for complex features */}
    </div>
  )
}
```

---

### AFTER: Using useUnifiedAccessibility Hook

```typescript
import React from 'react'
import { useUnifiedAccessibility } from '../hooks/useUnifiedAccessibility'
import { ACCESSIBILITY_PRESETS } from '../config/presets.config'

export function QuickAccessibilityWidget() {
  // Gets unified context with all helpers
  const {
    settings,
    updateSetting,
    updateCategory,
    applyAccessibilityPreset,
    announceToScreenReader,
  } = useUnifiedAccessibility()

  // All the same functionality, but with additional helpers
  const handleToggleFocus = () => {
    const newValue = !settings.focusMode
    updateSetting('focusMode', newValue)
    announceToScreenReader(
      `Focus mode ${newValue ? 'enabled' : 'disabled'}`
    )
  }

  const handleApplyPreset = (presetId: string) => {
    applyAccessibilityPreset(presetId)
    const preset = ACCESSIBILITY_PRESETS.find(p => p.id === presetId)
    announceToScreenReader(`Applied ${preset?.name} preset`)
  }

  // Can also use category-based updates if needed
  const handleAdjustReadingTools = () => {
    updateCategory('readingTool', 'guide')  // Works the same way
  }

  return (
    <div className="flex gap-2">
      {/* Toggle buttons - same as before */}
      <button
        aria-pressed={settings.focusMode}
        onClick={handleToggleFocus}
        aria-label="Toggle focus mode. Currently enabled"
      >
        Focus Mode
      </button>

      <button
        aria-pressed={settings.reduceMotion}
        onClick={() => updateSetting('reduceMotion', !settings.reduceMotion)}
        aria-label="Toggle reduce motion. Currently disabled"
      >
        Reduce Motion
      </button>

      {/* Now can easily include quick presets */}
      <div className="preset-menu">
        {ACCESSIBILITY_PRESETS.slice(0, 3).map((preset) => (
          <button
            key={preset.id}
            onClick={() => handleApplyPreset(preset.id)}
            aria-label={`Apply ${preset.name} preset`}
          >
            {preset.name}
          </button>
        ))}
      </div>
    </div>
  )
}
```

**Improvements**:
- Full access to preset system
- Better accessibility announcements
- Category-based updates available
- Single consistent API
- All settings auto-persist
- No manual state management needed

---

## Example 3: Page Component

### BEFORE: Using useAccessibility Hook

**File**: `/opt/lsc/frontend/src/pages/CatalogPage.tsx` (partial example)

```typescript
import React, { useEffect, useState } from 'react'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
import { CatalogList } from '../components/CatalogList'

export function CatalogPage() {
  const { settings } = useAccessibility()
  const [displayMode, setDisplayMode] = useState('grid')

  // Have to manually manage layout based on settings
  useEffect(() => {
    // Adjust display based on accessibility settings
    if (settings.focusMode) {
      setDisplayMode('list')  // Simpler in focus mode
    } else if (settings.contentDensity === 'spacious') {
      setDisplayMode('grid-spacious')
    } else if (settings.contentDensity === 'compact') {
      setDisplayMode('grid-compact')
    } else {
      setDisplayMode('grid')
    }
  }, [settings.focusMode, settings.contentDensity])

  // Have to duplicate accessibility checks in multiple places
  const shouldShowImages = settings.showImages
  const shouldShowDecorations = !settings.simplifiedView

  return (
    <div>
      <header>
        {/* Manually checking settings for each element */}
        <h1>Library Catalog</h1>
        {!settings.focusMode && shouldShowDecorations && (
          <div className="decorative-banner">Browse our collection</div>
        )}
      </header>

      <CatalogList
        displayMode={displayMode}
        showImages={shouldShowImages}
        // Have to pass settings through props
        contentDensity={settings.contentDensity}
        focusMode={settings.focusMode}
      />
    </div>
  )
}
```

**Issues**:
- Settings checking scattered throughout component
- Manual derivation of display modes
- Props drilling to pass settings
- Hard to test with different setting combinations

---

### AFTER: Using useUnifiedAccessibility Hook

```typescript
import React, { useMemo } from 'react'
import { useUnifiedAccessibility } from '../features/accessibility/hooks/useUnifiedAccessibility'
import { CatalogList } from '../components/CatalogList'

export function CatalogPage() {
  const { settings, announceToScreenReader } = useUnifiedAccessibility()

  // Memoized derived values - cleaner and more efficient
  const displayMode = useMemo(() => {
    if (settings.focusMode) return 'list'
    if (settings.contentDensity === 'spacious') return 'grid-spacious'
    if (settings.contentDensity === 'compact') return 'grid-compact'
    return 'grid'
  }, [settings.focusMode, settings.contentDensity])

  const hasDecorations = !settings.simplifiedView && !settings.focusMode
  const showImages = settings.showImages

  // Can spread all settings as properties for convenience
  return (
    <div>
      <header>
        <h1>Library Catalog</h1>
        {hasDecorations && (
          <div className="decorative-banner">Browse our collection</div>
        )}
      </header>

      <CatalogList
        displayMode={displayMode}
        showImages={showImages}
        // Now all settings are available directly from hook
        contentDensity={settings.contentDensity}
        focusMode={settings.focusMode}
        // Additional unified context features available:
        blinders={settings.blinders}
        reduceMotion={settings.reduceMotion}
        mutedColors={settings.mutedColors}
      />
    </div>
  )
}
```

**Improvements**:
- Settings centralized in one place
- Cleaner memoized computations
- All unified settings directly available
- Better separation of concerns
- Easier to test and understand
- Automatic re-renders on setting changes
- Built-in persistence

---

## Example 4: Custom Hook Using Accessibility

### BEFORE: Multiple Hook Dependencies

```typescript
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'
import { useNeurodivergentSettings } from '../contexts/NeurodivergentSettingsContext'

export function useReadingAssistance() {
  // Have to use TWO hooks to get all reading features
  const { settings: a11ySettings } = useAccessibility()
  const { settings: ndSettings } = useNeurodivergentSettings()

  // Confusing - which setting comes from which system?
  return {
    lineFocusEnabled: a11ySettings.lineFocusGuide,
    bionicReadingEnabled: ndSettings.sensory.bionicReading,
    readingRulerEnabled: ndSettings.sensory.readingRuler,
    lineSpacing: a11ySettings.lineSpacing,
    letterSpacing: a11ySettings.letterSpacing,
    // Multiple sources of truth
  }
}
```

---

### AFTER: Single Hook Source of Truth

```typescript
import { useUnifiedAccessibility } from '../features/accessibility/hooks/useUnifiedAccessibility'

export function useReadingAssistance() {
  // Single hook provides everything
  const { settings } = useUnifiedAccessibility()

  // Clear and consistent
  return {
    lineFocusEnabled: settings.lineFocusGuide,
    bionicReadingEnabled: settings.bionicReading,
    readingRulerEnabled: settings.lineFocusGuide, // Unified name
    lineSpacing: settings.lineSpacing,
    letterSpacing: settings.letterSpacing,
    readingTool: settings.readingTool,
    readingMaskOpacity: settings.readingMaskOpacity,
    // All from one system
  }
}

// Usage in component
function ReadingPanel() {
  const {
    lineFocusEnabled,
    bionicReadingEnabled,
    readingRulerEnabled,
  } = useReadingAssistance()

  return (
    // Simple and clear
    <>
      {lineFocusEnabled && <LineFocusGuide />}
      {bionicReadingEnabled && <BionicReadingProcessor />}
      {readingRulerEnabled && <ReadingRuler />}
    </>
  )
}
```

---

## Migration Steps for Each Component Type

### Step 1: Settings Panel (AccessibilitySettingsSection)

1. **Change import**:
   ```typescript
   - import { useNeurodivergentSettings } from '../../contexts/NeurodivergentSettingsContext'
   + import { useUnifiedAccessibility } from '../../features/accessibility/hooks/useUnifiedAccessibility'
   ```

2. **Update hook call**:
   ```typescript
   - const { settings, updateCategory, applyPreset, resetToDefaults } = useNeurodivergentSettings()
   + const { settings, updateCategory, applyLegacyPreset, resetSettings } = useUnifiedAccessibility()
   ```

3. **Update method calls**:
   ```typescript
   - applyPreset(presetId)
   + applyLegacyPreset(presetId)

   - resetToDefaults()
   + resetSettings()
   ```

4. **Test thoroughly**:
   - All settings persist
   - All presets work
   - Reset clears all settings

---

### Step 2: Feature Components (Toggles, Widgets)

1. **Update import** (if different location):
   ```typescript
   - import { useAccessibility } from '../hooks/useAccessibility'
   + import { useAccessibility } from '../hooks/useAccessibility'  // Alias still works
   ```

2. **Update to new hook** (optional, but recommended):
   ```typescript
   import { useUnifiedAccessibility } from '../hooks/useUnifiedAccessibility'
   ```

3. **Use new features**:
   - Access to `announceToScreenReader`
   - Access to preset methods
   - All category helpers available

---

### Step 3: Page Components

1. **Update imports**:
   ```typescript
   + import { useUnifiedAccessibility } from '../features/accessibility/hooks/useUnifiedAccessibility'
   - import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'  // Still works
   ```

2. **Refactor settings access**:
   - Use memoized derived values
   - Reduce manual setting checks
   - Use announceToScreenReader for important changes

3. **Test rendering**:
   - Verify layout changes with different settings
   - Test with extreme settings combinations
   - Ensure no performance regressions

---

## Testing Migration

### Unit Tests

```typescript
describe('useUnifiedAccessibility', () => {
  it('should migrate legacy neurodivergent settings on first load', () => {
    // Test migration utility
    const legacy = { /* ... */ }
    const modern = migrateNeurodivergentToAccessibility(legacy)
    expect(modern.focusMode).toBe(legacy.focus.focusMode)
  })

  it('should support both updateSetting and updateCategory', () => {
    const { updateSetting, updateCategory } = useUnifiedAccessibility()
    // Test both APIs work
  })

  it('should support both preset systems', () => {
    const { applyAccessibilityPreset, applyLegacyPreset } = useUnifiedAccessibility()
    // Test both methods work
  })
})
```

### Integration Tests

```typescript
describe('Accessibility Settings Integration', () => {
  it('should persist settings to localStorage', () => {
    // Change settings, reload, verify they persist
  })

  it('should sync settings across components', () => {
    // Change in one component, verify in another
  })

  it('should backward-compatible with old hook names', () => {
    // useAccessibility and useNeurodivergentSettings should still work
  })
})
```

---

## Troubleshooting Common Issues

### Issue: "useUnifiedAccessibility must be used within UnifiedAccessibilityProvider"

**Solution**: Verify provider is in place at app level:
```typescript
// App.tsx
<UnifiedAccessibilityProvider>
  <YourApp />
</UnifiedAccessibilityProvider>
```

### Issue: Settings not persisting across reload

**Solution**: Check localStorage is enabled and not full:
```typescript
// In browser console
localStorage.setItem('test', 'test')  // Should succeed
```

### Issue: Old imports still work but new ones don't

**Solution**: Build cache issue, clear and rebuild:
```bash
rm -rf node_modules/.vite
npm run build
```

### Issue: Presets don't apply all settings

**Solution**: Check preset definition includes all expected settings:
```typescript
const preset = ACCESSIBILITY_PRESETS.find(p => p.id === presetId)
console.log(preset.settings)  // Verify all keys present
```

---

## Performance Considerations

1. **No performance regression expected** - unified context is more efficient
2. **localStorage access** - occurs once on mount and after each change
3. **Provider memoization** - prevents unnecessary re-renders
4. **Selector pattern** - if needed later:
   ```typescript
   // Only subscribe to specific settings
   const focusMode = settings.focusMode
   const reduceMotion = settings.reduceMotion
   ```

---

## Rollback Plan

If issues arise during migration:

1. Keep old contexts runnable in parallel (remove UnifiedAccessibilityProvider, restore old providers)
2. Revert imports back to old hooks
3. Restore old App.tsx provider setup
4. Investigate issue in isolation
5. All changes are backward compatible, so no data loss

**Estimated rollback time**: 15 minutes
