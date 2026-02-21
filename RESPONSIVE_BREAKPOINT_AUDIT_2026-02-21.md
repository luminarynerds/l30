# Responsive Breakpoint Audit (2026-02-21)

## Scope
- Routes tested: `/`, `/catalog`, `/login`
- Viewports tested: `320px`, `480px`, `768px`, `1024px`, `1440px`
- Method:
  - Visual pass with full-page screenshots at each width.
  - DOM checks for horizontal overflow, off-screen controls, and small interactive hit areas.

## Findings by breakpoint

### 320px
**Status: BREAKS on primary navigation**

- `Home` and `Catalog` both show the mobile bottom nav overflowing horizontally.
- The `More` button is partially off-screen (`left: 280`, `right: 348`) on a `320px` viewport.
- Result: last navigation action is clipped and hard/impossible to tap reliably.

Other issues at 320px:
- Footer contact links are visually small (around `17px` tall hit area), which is below recommended touch target guidance.
- Login form is readable and usable overall, but the `Contact us` link remains a small target.

### 480px
**Status: USABLE**

- No horizontal overflow observed.
- Bottom nav fits and all actions are visible.
- Content remains readable on tested routes.

### 768px
**Status: USABLE**

- No layout breaks observed on tested routes.
- Grids and cards reflow acceptably.

### 1024px
**Status: MOSTLY USABLE (one tool-detected overflow anomaly)**

- Visual screenshots look correct.
- Automated check reported overflow on `/` and `/catalog` due an off-screen header control (`Switch to dark mode`) in one DOM state.
- This appears to be a hidden/positioned element side effect rather than a user-visible clipping issue in the captured page.

### 1440px+
**Status: USABLE**

- No visual breakpoints or clipping found in tested routes.
- Content scales and spacing remain consistent.

## Root cause for 320px nav break

The mobile bottom nav allocates each item with:
- `min-w-[68px]`
- `px-4`
- six total actions in one row (five links + `More`)

At `320px`, six items cannot fit while preserving `min-w-[68px]`, causing horizontal overflow and clipping.

## What is unreadable / unusable

1. **Unusable at 320px:**
   - Bottom-nav `More` item is clipped off-screen on `/` and `/catalog`.
2. **Harder to use (all sizes tested):**
   - Very small footer/login text links (`~17–24px` tall hit areas) are technically visible but suboptimal for touch use.

## Recommended fixes (priority order)

1. **Fix critical mobile nav overflow at 320px**
   - Remove `min-w-[68px]` below `sm` OR reduce horizontal padding/icon+label spacing.
   - Alternative: show 4 primary tabs + overflow sheet for remaining actions.
2. **Increase tap-targets for tiny text links**
   - Ensure minimum `min-h-[32px]` (preferably 40–44px for touch-critical links).
3. **Re-check 1024px header overflow warning**
   - Verify hidden popover/menu controls do not contribute to accidental horizontal scroll in interactive states.

## Commands used

```bash
npm run dev -- --host 0.0.0.0 --port 4173
```

```python
# Browser-tool Playwright script (executed) iterating widths/routes and checking:
# - document overflow
# - off-screen interactive controls
# - small interactive targets
# - screenshots per route/width
```
