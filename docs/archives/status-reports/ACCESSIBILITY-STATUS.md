# LSC Library Neurodivergent-Friendly & Accessible UI - Implementation Status

## ✅ Completed

### 1. Core Infrastructure Ported
- **neurodivergent-presets.ts** → Copied to `/opt/lsc-library/frontend/src/lib/`
- **neurodivergent-settings types** → Copied to `/opt/lsc-library/frontend/src/types/`
- **Accessibility feature directory** → Copied to `/opt/lsc-library/frontend/src/features/accessibility/`
  - Includes: AccessibilityContext, AccessibilityPanel, hooks, config, types, utils
- **PresetSwitcher component** → Created at `/opt/lsc-library/frontend/src/components/PresetSwitcher.tsx`
- **App.tsx** → Updated to include AccessibilityProvider wrapper

### 2. Features Available
- 5 neurodivergent presets: Calm Mode, Focus Mode, Explorer Mode, Calm Browsing, Minimal Interaction
- 8 setting categories: Executive Function, Sensory, Focus, Processing, Anxiety, Control, Interest, Practical
- Comprehensive accessibility settings infrastructure

## ⚠️ Needs Attention

### 1. Missing Dependencies
The accessibility feature from lscrls has dependencies that don't exist in lsc-library:

```typescript
// Missing hooks
- ../../../hooks/useFocusTrap
- @/hooks/use-branding

// Missing components
- ../../../components/NeuroInclusiveControls

// Missing utils/libs
- ../../../lib/logger
- ../../../utils/api
- @/utils/themeLoader

// Missing i18n
- ../../../i18n/translations
- ../../../i18n/config
```

**Solutions:**
1. **Quick fix**: Comment out/stub these dependencies temporarily
2. **Proper fix**: Port these missing pieces from lscrls or create simplified versions

### 2. Layout Integration
- Accessibility button trigger not yet added to Layout.tsx header
- No modal/panel opener for PresetSwitcher yet
- Keyboard shortcuts not wired up

### 3. Copy Updates (In Progress)
- ❌ HomePage.tsx - needs warm, welcoming copy
- ❌ AboutPage.tsx - needs honest staff bios with personality
- ❌ ContactPage.tsx - needs friendly, transparent language
- ❌ AccessibilityPage.tsx - needs plain language explanations

## 📋 Next Steps (Priority Order)

### High Priority
1. **Fix build errors** - Stub out missing dependencies so frontend builds
2. **Update copy** - Port warm, honest, transparent verbiage from lscrls
3. **Add accessibility trigger** - Simple button in header to open PresetSwitcher

### Medium Priority
4. **Create missing hooks** - useFocusTrap, simplified logger
5. **Wire up keyboard shortcuts** - Esc to close, Tab navigation
6. **Test presets** - Verify each preset applies settings correctly

### Low Priority
7. **Port NeuroInclusiveControls** - Advanced neurodivergent UI components
8. **Add i18n** - If multilingual support needed
9. **Analytics** - Track which presets users prefer

## 🎯 Quick Wins

### To get homepage working TODAY:
1. Create stubs in `/opt/lsc-library/frontend/src/lib/logger.ts`:
   ```ts
   export const logger = {
     info: console.log,
     error: console.error,
     warn: console.warn
   }
   ```

2. Create stub in `/opt/lsc-library/frontend/src/hooks/useFocusTrap.ts`:
   ```ts
   export function useFocusTrap() {
     return { /* no-op */ }
   }
   ```

3. Comment out i18n imports in accessibility hooks

4. Update HomePage with warm copy from lscrls

5. Add simple accessibility button to Layout header

## 📝 Key Copy Differences (lscrls vs lsc-library)

| Element | lscrls (Good) | lsc-library (Update) |
|---------|---------------|----------------------|
| Homepage heading | "What are you looking for?" | "Search the library catalog" |
| Tone | Warm, inviting, personal | Functional, institutional |
| Staff bios | Real personalities, quirks | Generic or missing |
| About page | Honest, transparent history | Standard library description |
| Accessibility page | Plain language, welcoming | Technical, formal |

## 🎨 Verbiage Principles (from lscrls)

1. **Honest**: "still leaks," "not in the budget, nobody cares"
2. **Personal**: Staff quirks, real personalities
3. **Transparent**: Show the humanity behind the library
4. **Welcoming**: "What are you looking for?" not "Search our catalog"
5. **Accessible**: Plain language, no jargon

## 🔗 Files to Reference

- **lscrls About page**: `/opt/lscrls/frontend/src/pages/lscrl/LSCRLAbout.tsx`
- **lscrls Landing page**: `/opt/lscrls/frontend/src/pages/LittleSchittCreekLanding.tsx`
- **lscrls neurodivergent presets**: `/opt/lscrls/frontend/src/lib/neurodivergent-presets.ts`
- **lscrls AccessibilityProvider**: `/opt/lscrls/frontend/src/features/accessibility/`
