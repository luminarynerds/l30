# Search & Replace Patterns
## Safe Regex for Design Consistency Updates

This document provides safe search-and-replace patterns for updating design consistency issues.

**IMPORTANT:** Always use version control and test changes thoroughly!

---

## How to Use These Patterns

### VS Code:
1. Press `Cmd/Ctrl + Shift + F` (Find in Files)
2. Enable regex mode (click `.*` button)
3. Enter search pattern in "Search" field
4. Enter replacement pattern in "Replace" field
5. Click "Replace All" or review individually

### Command Line (grep/sed):
```bash
# Find occurrences
grep -rn "pattern" src/

# Replace (backup first!)
find src/ -name "*.tsx" -exec sed -i 's/pattern/replacement/g' {} \;
```

---

## 1. Border Radius Patterns

### Pattern 1: Primary Button Border Radius

**Context:** Primary CTA buttons (Join, Submit, Save, etc.)

**Search:**
```regex
className="([^"]*)(rounded-2xl|rounded-xl)([^"]*)"([^>]*)>([^<]*)(Join|Submit|Save|Send|Register|Confirm|Continue)
```

**Replace:**
```
className="$1rounded-button-primary$3"$4>$5$6
```

**Example:**
```tsx
// BEFORE
<button className="bg-lsc-orange text-white px-6 py-2 rounded-2xl">Join Now</button>

// AFTER
<button className="bg-lsc-orange text-white px-6 py-2 rounded-button-primary">Join Now</button>
```

---

### Pattern 2: Secondary Button Border Radius

**Context:** Cancel, Close, Back buttons

**Search:**
```regex
className="([^"]*)(rounded-lg|rounded-xl)([^"]*)"([^>]*)>([^<]*)(Cancel|Close|Back|Maybe later|Go back|Never mind)
```

**Replace:**
```
className="$1rounded-button-secondary$3"$4>$5$6
```

**Example:**
```tsx
// BEFORE
<button className="border px-4 py-2 rounded-lg">Cancel</button>

// AFTER
<button className="border px-4 py-2 rounded-button-secondary">Cancel</button>
```

---

### Pattern 3: Card Border Radius

**Context:** Card containers with bg-white and border

**Search:**
```regex
className="([^"]*)(bg-white|bg-lsc-cream)([^"]*)border([^"]*)(rounded-lg|rounded-2xl)
```

**Replace:**
```
className="$1$2$3border$4rounded-card
```

**Example:**
```tsx
// BEFORE
<div className="bg-white border border-lsc-border rounded-lg p-4">

// AFTER
<div className="bg-white border border-lsc-border rounded-card p-4">
```

---

### Pattern 4: Input Border Radius

**Context:** Form inputs (input, textarea, select)

**Search (Input):**
```regex
<input([^>]*)className="([^"]*)(rounded-lg|rounded-xl)
```

**Replace:**
```
<input$1className="$2rounded-input
```

**Search (Textarea):**
```regex
<textarea([^>]*)className="([^"]*)(rounded-lg|rounded-xl)
```

**Replace:**
```
<textarea$1className="$2rounded-input
```

**Search (Select):**
```regex
<select([^>]*)className="([^"]*)(rounded-lg|rounded-xl)
```

**Replace:**
```
<select$1className="$2rounded-input
```

**Example:**
```tsx
// BEFORE
<input type="text" className="border px-4 py-2 rounded-lg" />

// AFTER
<input type="text" className="border px-4 py-2 rounded-input" />
```

---

### Pattern 5: Modal Border Radius

**Context:** Modal/dialog containers

**Search:**
```regex
(role="dialog"|aria-modal="true")([^>]*)className="([^"]*)(rounded-2xl|rounded-3xl)
```

**Replace:**
```
$1$2className="$3rounded-modal
```

**Example:**
```tsx
// BEFORE
<div role="dialog" className="bg-white shadow-xl rounded-2xl">

// AFTER
<div role="dialog" className="bg-white shadow-xl rounded-modal">
```

---

### Pattern 6: Badge Border Radius (Semantic)

**Context:** Status badges and pills

**Search:**
```regex
className="([^"]*)rounded-full([^"]*)"([^>]*)>(Available|Active|Pending|Completed|Limited)
```

**Replace:**
```
className="$1rounded-badge$2"$3>$4
```

**Note:** While `rounded-full` and `rounded-badge` are the same value, using semantic name clarifies intent.

---

## 2. Color Token Patterns

### Pattern 7: Amber to LSC Orange (Non-Alert Context)

**Context:** Status badges, availability indicators, brand elements

**Search:**
```regex
(bg-amber-100|bg-amber-200) (text-amber-800|text-amber-900)
```

**Replace:**
```
bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light
```

**Example:**
```tsx
// BEFORE
<span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full">
  Limited
</span>

// AFTER
<span className="bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light px-3 py-1 rounded-badge">
  Limited
</span>
```

**IMPORTANT:** Do NOT replace amber in warning/alert contexts!

---

### Pattern 8: Add Dark Mode to Colors

**Context:** Elements missing dark mode variants

**Search:**
```regex
className="([^"]*)bg-white([^"]*)text-lsc-dark([^"]*)"
```

**Replace:**
```
className="$1bg-white dark:bg-dark-card$2text-lsc-dark dark:text-lsc-cream$3"
```

**Example:**
```tsx
// BEFORE
<div className="bg-white text-lsc-dark p-4">

// AFTER
<div className="bg-white dark:bg-dark-card text-lsc-dark dark:text-lsc-cream p-4">
```

---

## 3. Microcopy Patterns

### Pattern 9: Cancel → Maybe Later (Registration Context)

**Context:** Program/event registration modals

**Search:**
```regex
>Cancel</button>
```

**Manual Review Required!** Context matters:
- Registration flows: "Maybe later" or "Not now"
- Form editing: "Keep editing" or "Go back"
- Confirmations: Use CONFIRM_MESSAGES patterns

**Example:**
```tsx
// BEFORE (Registration context)
<button onClick={onClose}>Cancel</button>

// AFTER
<button onClick={onClose}>Maybe later</button>
```

---

### Pattern 10: Cancel → Keep Editing (Form Context)

**Context:** Form editors, content composers

**Search:**
```regex
>Cancel</button>
```

**Replace (manual):**
```
>Keep editing</button>
```

or

```
>Go back</button>
```

**Example:**
```tsx
// BEFORE
<button onClick={onClose}>Cancel</button>

// AFTER (if editing content)
<button onClick={onClose}>Keep editing</button>
```

---

### Pattern 11: Loading... → Branded Messages

**Context:** Generic loading states

**Search:**
```regex
<p([^>]*)>Loading\.\.\.</p>
```

**Replace:**
```tsx
// Option 1: Random message
import { getRandomLoadingMessage } from '@/constants/brandMessages'
<p$1>{getRandomLoadingMessage()}</p>

// Option 2: Context-specific
<p$1>Getting that ready for you...</p>
```

**Example:**
```tsx
// BEFORE
<p className="text-center">Loading...</p>

// AFTER
<p className="text-center">{getRandomLoadingMessage()}</p>
```

---

## 4. Specific File Patterns

### CatalogSearchWidget.tsx Patterns

**Line 305 - Availability Badge Color:**

**Search:**
```typescript
case 'limited':
  return 'bg-amber-100 text-amber-800'
```

**Replace:**
```typescript
case 'limited':
  return 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light'
```

**Line 351 - Search Input:**

**Search:**
```regex
rounded-lg
```

**Replace:**
```
rounded-input
```

---

### ProgramRegistrationModal.tsx Patterns

**Lines 140-142 - Cancel Button:**

**Search:**
```tsx
<button
  type="button"
  onClick={onClose}
  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
>
  Cancel
</button>
```

**Replace:**
```tsx
<button
  type="button"
  onClick={onClose}
  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-button-secondary hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
>
  Maybe later
</button>
```

---

### ResponseComposerDialog.tsx Patterns

**Line 112 - Modal Container:**

**Search:**
```regex
rounded-2xl
```

**Replace:**
```
rounded-modal
```

**Line 157 - Textarea:**

**Search:**
```regex
rounded-lg
```

**Replace:**
```
rounded-input
```

**Line 190 - Cancel Button:**

**Search:**
```tsx
>Cancel</button>
```

**Replace:**
```tsx
>Keep editing</button>
```

---

## 5. Batch Operations

### Safe Batch Replace Script

```bash
#!/bin/bash
# Run from /opt/lsc/frontend

# Backup first!
git checkout -b design-consistency-updates

# Pattern 1: Card border radius
find src/ -name "*.tsx" -exec sed -i 's/bg-white\([^"]*\)border\([^"]*\)rounded-lg/bg-white\1border\2rounded-card/g' {} \;

# Pattern 2: Input border radius
find src/ -name "*.tsx" -exec sed -i 's/<input\([^>]*\)rounded-lg/<input\1rounded-input/g' {} \;
find src/ -name "*.tsx" -exec sed -i 's/<textarea\([^>]*\)rounded-lg/<textarea\1rounded-input/g' {} \;
find src/ -name "*.tsx" -exec sed -i 's/<select\([^>]*\)rounded-lg/<select\1rounded-input/g' {} \;

# Review changes
git diff --stat

echo "Review changes carefully before committing!"
```

---

## 6. VS Code Snippets

Add these to your VS Code settings for quick replacements:

```json
{
  "Button Primary": {
    "prefix": "btn-primary",
    "body": [
      "<button className=\"px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-button-primary transition-colors\">",
      "  $1",
      "</button>"
    ]
  },
  "Button Secondary": {
    "prefix": "btn-secondary",
    "body": [
      "<button className=\"px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-button-secondary hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors\">",
      "  $1",
      "</button>"
    ]
  },
  "Card Container": {
    "prefix": "card",
    "body": [
      "<div className=\"bg-white dark:bg-dark-card border border-lsc-border dark:border-earth-700 rounded-card p-$1\">",
      "  $2",
      "</div>"
    ]
  },
  "Text Input": {
    "prefix": "input-text",
    "body": [
      "<input",
      "  type=\"text\"",
      "  className=\"w-full px-4 py-2 border border-lsc-border dark:border-earth-700 bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-input focus:ring-2 focus:ring-lsc-orange\"",
      "  placeholder=\"$1\"",
      "/>"
    ]
  }
}
```

---

## 7. Testing Patterns After Replace

### Verify Border Radius:

```bash
# Check for remaining mixed usage
grep -rn "rounded-\(lg\|xl\|2xl\)" src/components/ | grep -v "rounded-button\|rounded-card\|rounded-input\|rounded-modal\|rounded-badge"
```

### Verify Color Tokens:

```bash
# Find remaining amber usage (review manually)
grep -rn "amber-" src/components/ | grep -v "WARNING\|ALERT\|ERROR"
```

### Verify Microcopy:

```bash
# Find remaining generic Cancel buttons
grep -rn ">Cancel<" src/components/
```

---

## 8. Rollback Patterns

If something goes wrong:

```bash
# Discard all changes
git checkout .

# Discard specific file
git checkout src/components/ProgramRegistrationModal.tsx

# Restore from backup branch
git checkout backup-branch-name -- src/
```

---

## Safety Checklist

Before running any batch operations:

- [ ] Create git backup branch
- [ ] Test patterns on a single file first
- [ ] Use `--dry-run` flags when available
- [ ] Review diff before committing
- [ ] Test in development environment
- [ ] Run visual tests
- [ ] Get peer review

---

## Common Mistakes to Avoid

1. **Don't** replace amber in warning/alert contexts
2. **Don't** use regex on multi-line className attributes without care
3. **Don't** batch replace without testing
4. **Don't** forget to add dark mode variants when adding colors
5. **Don't** change Cancel to Maybe later in confirmation dialogs (use context-specific)
6. **Don't** run find-replace on node_modules/
7. **Don't** forget to update imports when adding new utilities

---

## Getting Help

If patterns don't work as expected:

1. Test on a single file manually first
2. Use VS Code's "Replace in Files" with preview
3. Check regex syntax (use https://regex101.com)
4. Review git diff carefully
5. Ask for code review before committing
6. Document any custom patterns you create

---

## Additional Resources

- Tailwind CSS Docs: https://tailwindcss.com/docs
- Regex Testing: https://regex101.com
- VS Code Regex: https://code.visualstudio.com/docs/editor/codebasics#_advanced-search-options
- Git Workflows: https://git-scm.com/docs

---

## Pattern Template

Use this template to document new patterns:

```markdown
### Pattern N: [Description]

**Context:** [When to use this pattern]

**Search:**
\`\`\`regex
[search pattern]
\`\`\`

**Replace:**
\`\`\`
[replacement pattern]
\`\`\`

**Example:**
\`\`\`tsx
// BEFORE
[before code]

// AFTER
[after code]
\`\`\`

**Notes:** [Any caveats or special considerations]
```
