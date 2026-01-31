# Accessibility & Neurodivergence-First Design for Phase 1

**Vision:** Little Schitt's public website should be the **most accessible library system in the world**, with built-in support for neurodivergent users.

**Principle:** Neurodiversity is not an afterthought—it's the foundation.

---

## Why This Matters

### Current State
- Most library websites are designed for neurotypical, sighted users
- No accommodation for ADHD, autism, anxiety, dyslexia, etc.
- Complex navigation causes cognitive overwhelm
- Sensory overload from animations, colors, noise
- Forms and workflows designed without understanding executive dysfunction

### Our Approach
- **Neurodivergent-first design** (serves everyone better)
- **Built-in presets** for different needs
- **Sensory awareness** throughout
- **Choice and control** for users
- **Plain language** by default
- **Zero stigma** (accessibility is universal design)

---

## Core Design Principles

### 1. **Calm by Default**
```
❌ Bright colors, animations, notifications
✅ Muted palette, gentle transitions, intentional interactions
```

### 2. **Choice and Control**
```
❌ One way to use the site
✅ Multiple modes/presets + granular customization
```

### 3. **Cognitive Load Reduction**
```
❌ 10 options per page
✅ 3 options, clear hierarchy
```

### 4. **Sensory Awareness**
```
❌ Autoplay videos, sound effects, motion
✅ Opt-in media, plain language, reduced motion
```

### 5. **Plain Language**
```
❌ "Utilize our digital repository to locate materials"
✅ "Search for books"
```

### 6. **Predictability**
```
❌ Surprise modals, popup ads, layout changes
✅ Consistent patterns, no surprises, stable layout
```

### 7. **Time Flexibility**
```
❌ Countdown timers, session limits
✅ Sessions that persist, undo everything, no time pressure
```

### 8. **Non-Judgmental**
```
❌ "You have X overdue items" (shame trigger)
✅ "Items due soon" (matter-of-fact)
```

---

## Built-In Neurodivergent Presets

### Use LSC's Existing Presets (Already Built!)

```typescript
// From /opt/lsc/frontend/src/lib/neurodivergent-presets.ts
1. Calm Mode          - Reduced everything, maximum calm
2. Focus Mode         - No distractions, single task
3. Explorer Mode      - Full discovery, surprise me
4. Calm Browsing      - Gentle, predictable, stress-free
5. Minimal Interaction - Anonymous, non-verbal, no social
6. Custom            - User-defined settings
```

### Settings Users Can Control

**Executive Function**
- [ ] Resume previous session (don't lose context)
- [ ] Decision help (recommend instead of choice)
- [ ] Simplified choices (fewer options)
- [ ] Task breakdown (split complex actions)
- [ ] Progress tracking (show progress bars)

**Sensory**
- [ ] Font family (dyslexia-friendly: OpenDyslexic, Atkinson Hyperlegible)
- [ ] Font size (12px-24px+)
- [ ] Line height (1.5x-2.5x)
- [ ] Letter spacing (normal to wide)
- [ ] Theme (light, dark, high contrast, custom)
- [ ] Muted colors (reduce saturations 30-50%)
- [ ] Reduced motion (no animations, instant transitions)
- [ ] Reading ruler (visual guide line)
- [ ] Bionic reading (highlight word starts)
- [ ] Visual noise (none, low, medium)
- [ ] Show images (toggle, especially for ADHD hyperfocus)
- [ ] Autoplay videos (off by default)

**Focus**
- [ ] Focus mode (hide non-essential UI)
- [ ] Blinders (hide everything but current task)
- [ ] Distraction-free mode (fullscreen, no notifications)
- [ ] Single task (one action per page)
- [ ] Time boxing (visual timer for breaks)
- [ ] Hyperfocus protection (gentle reminders to break, move)

**Processing**
- [ ] Plain language (simple words, short sentences)
- [ ] Audio descriptions (screen reader hints + descriptions)
- [ ] Content warnings (trigger warnings, spoiler alerts)
- [ ] Slow animations (double animation duration)
- [ ] Confirm actions (no accidental deletions)
- [ ] Preview changes (see before you commit)

**Anxiety**
- [ ] Undo enabled (always reversible)
- [ ] Preview mode (preview before you act)
- [ ] Calm availability (don't show "X people waiting")
- [ ] No FOMO (hide trending, limited time)
- [ ] Anonymous mode (no social features, no profile)
- [ ] Hide deadlines (remove pressure)
- [ ] Gentle reminders (soft notifications, no urgency)

**Control**
- [ ] Routines (saved workflows, remember preferences)
- [ ] Exact match (disable fuzzy search for precise people)
- [ ] Layout lock (freeze position, no surprises)
- [ ] Custom defaults (set your preferences)
- [ ] Keyboard shortcuts (power users)
- [ ] Auto-save (no lost work)

**Interest**
- [ ] Gamification (points, badges, progress bars)
- [ ] Surprise me (show random recommendations)
- [ ] Rabbit holes (enable deep diving, related items)
- [ ] Discovery mode (off/minimal/full browsing)
- [ ] Hide spoilers (don't ruin surprises)

**Practical**
- [ ] Offline mode (cache searches, reading list)
- [ ] Voice commands (hands-free)
- [ ] Non-verbal mode (icons, minimal text)
- [ ] Large buttons (easier to click)
- [ ] Haptic feedback (vibration feedback, if supported)

---

## Implementation Details for Phase 1

### 1.1 Accessibility Settings Panel (High Priority)

**Location:** Hamburger menu → Settings → Accessibility

**Component:** `AccessibilitySettings.tsx`

```typescript
<AccessibilitySettings>
  {/* Quick presets */}
  <PresetButtons>
    <PresetButton id="calm" label="Calm Mode" icon="Moon" />
    <PresetButton id="focus" label="Focus Mode" icon="Target" />
    <PresetButton id="exploration" label="Explorer Mode" icon="Compass" />
    <PresetButton id="minimal" label="Minimal" icon="Minus" />
  </PresetButtons>

  {/* Custom settings tabs */}
  <SettingsTabs>
    <Tab label="Visual">
      <FontFamilySelect default="roboto" options={["roboto", "opendyslexic", "atkinson"]} />
      <FontSizeSlider min={12} max={28} default={16} />
      <LineHeightSlider min={1.2} max={2.5} default={1.5} />
      <LetterSpacingSlider min={0} max={3} default={0} />
      <ThemeSelect options={["light", "dark", "high-contrast", "custom"]} />
      <Checkbox label="Muted Colors" default={false} />
      <Checkbox label="Reduced Motion" default={false} />
      <Checkbox label="Reading Ruler" default={false} />
      <Checkbox label="Bionic Reading" default={false} />
    </Tab>

    <Tab label="Cognitive">
      <Checkbox label="Simplified Choices" />
      <Checkbox label="Plain Language" />
      <Checkbox label="Task Breakdown" />
      <Checkbox label="Confirm Actions" />
      <Checkbox label="Preview Changes" />
      <Checkbox label="Auto-save" />
    </Tab>

    <Tab label="Sensory">
      <Checkbox label="Disable Autoplay" />
      <Checkbox label="Hide Images" />
      <Checkbox label="Content Warnings" />
      <Checkbox label="Audio Descriptions" />
      <RadioGroup label="Visual Noise" options={["none", "low", "medium"]} />
    </Tab>

    <Tab label="Anxiety">
      <Checkbox label="Undo Everything" />
      <Checkbox label="Hide Deadlines" />
      <Checkbox label="No FOMO (hide trending)" />
      <Checkbox label="Anonymous Mode" />
      <Checkbox label="Gentle Reminders Only" />
    </Tab>

    <Tab label="Focus">
      <Checkbox label="Focus Mode" />
      <Checkbox label="Distraction-Free" />
      <Checkbox label="Hyperfocus Protection" />
      <Checkbox label="Time Boxing" />
    </Tab>

    <Tab label="Control">
      <Checkbox label="Layout Lock" />
      <Checkbox label="Keyboard Shortcuts" />
      <Checkbox label="Exact Match Search" />
    </Tab>
  </SettingsTabs>

  {/* Reset and save buttons */}
  <Button>Save Settings</Button>
  <Button variant="secondary">Reset to Default</Button>
  <Link to="/accessibility-statement">Full Accessibility Statement</Link>
</AccessibilitySettings>
```

### 1.2 Preset Buttons (Persistent & Prominent)

**Location:** Top right of navigation, or in sticky sidebar

```
[Calm Mode 🌙] [Focus Mode 🎯] [Explorer 🧭] [Settings ⚙️]
```

**Behavior:**
- One-click preset application
- Show current active preset
- Allow quick switching
- Save user preference in localStorage + database

### 1.3 Color Palette for Accessibility

**Default (Standard)**
```css
Primary Blue: #005fc0
Dark Blue: #00468d
Light Gray: #f0f0f0
Dark Gray: #474747
Text: #0a0a0a
Links: #0043a1 (4.5:1 contrast on white)
```

**Muted Colors Preset** (Saturation -50%)
```css
Primary Blue: #5a8bb8
Dark Blue: #4a7a9a
Light Gray: #e0e0e0
Dark Gray: #656565
Text: #404040 (same contrast, lower saturation)
Links: #4a7a9a
```

**High Contrast Preset** (WCAG AAA)
```css
Background: #ffffff
Text: #000000 (7:1 contrast)
Links: #0000ee (9:1 contrast)
Error: #cc0000 (7:1 contrast)
```

### 1.4 Typography for Dyslexia

**Default Font:** Roboto (clean, highly legible)

**Dyslexic-Friendly Options:**
- [OpenDyslexic](https://opendyslexicfont.com/) - Open source, designed for dyslexia
- [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) - High legibility, UN/WCAG recommended
- Comic Sans MS (non-judgmental option, helpful for some)

**Typography Settings:**
```css
Line-height: 1.6-2.0 (wider spacing helps)
Letter-spacing: 0.1em (prevent letter confusion)
Word-spacing: 0.2em (clearer word boundaries)
Font-weight: 400-500 (not too thin)
```

### 1.5 Motion & Animation Strategy

**By Default: REDUCED-MOTION FIRST**

```css
/* Respects prefers-reduced-motion */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* For users who WANT motion: explicit opt-in */
@media (prefers-reduced-motion: no-preference) {
  .has-motion {
    transition: all 300ms ease-out;
  }
}
```

**Animation Examples:**
- ❌ Page slides, fade-ins (distracting)
- ✅ Transitions on hover (optional, helpful)
- ❌ Floating objects, parallax (motion sickness)
- ✅ Icon rotations on click (feedback)

### 1.6 Focus Management & Keyboard Navigation

**Every interactive element must be:**
- ✅ Keyboard accessible (Tab, Enter, Space, Escape)
- ✅ Have visible focus indicators (not hidden)
- ✅ Have logical tab order (left-to-right, top-to-bottom)
- ✅ Support arrow keys for lists/menus
- ✅ Support Escape to close modals

**Implementation:**
```typescript
// Focus outline (always visible)
:focus {
  outline: 3px solid #005fc0;
  outline-offset: 2px;
}

// Keyboard navigation helpers
<button onKeyDown={(e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    handleClick();
  }
}}>
  Click me (keyboard accessible)
</button>
```

### 1.7 ARIA Labels & Screen Reader Support

**All interactive elements must have aria-labels:**

```tsx
// Good: Clear label
<button aria-label="Place hold for this book">
  <Icon>+</Icon>
</button>

// Bad: No context
<button>+</button>

// Forms
<label htmlFor="search">Search our catalog</label>
<input id="search" placeholder="Title, author, subject..." />

// Lists
<ul aria-label="Search filters">
  <li><label><input type="checkbox" /> Fiction</label></li>
  <li><label><input type="checkbox" /> Non-fiction</label></li>
</ul>

// Dynamic content
<div role="status" aria-live="polite">
  Searching... (loading message)
</div>

// Image alt text
<img src="cover.jpg" alt="Cover of 'The Midnight Library' by Matt Haig" />
```

### 1.8 Plain Language & Cognitive Load

**Principles:**
- Average 5-8 words per sentence
- 6th grade reading level (Flesch-Kincaid Grade Level < 8)
- Short paragraphs (2-3 sentences max)
- Bullet points instead of prose
- Active voice
- Concrete language

**Examples:**

❌ **Complex:** "Utilize our comprehensive digital repository to facilitate the location of materials aligned with your informational requirements"

✅ **Plain:** "Search our collection of books, movies, and more"

❌ **Jargon:** "Interlibrary loan request workflow"

✅ **Plain:** "Request a book from another library"

❌ **Passive:** "It is recommended that items be returned"

✅ **Active:** "Please return items on time"

### 1.9 Anxiety-Reducing Design

**No Time Pressure**
```typescript
❌ "Your hold expires in 3 days"
✅ "Your hold is ready"
❌ "X people waiting"
✅ (Hidden in "calm availability" mode)
```

**Reversible Actions**
```typescript
// Always allow undo
<Button onClick={() => deleteItem()}>
  Delete
  <Icon>Trash</Icon>
</Button>

// Show undo toast after action
<Toast>
  Item deleted
  <Button onClick={() => restore()}>Undo</Button>
</Toast>
```

**Preview Before Commit**
```typescript
// Show what happens before user confirms
<Modal title="Place Hold">
  <Summary>
    <div>Book: {item.title}</div>
    <div>Pickup: {selectedBranch.name}</div>
    <div>Position in queue: {item.holdQueue}</div>
  </Summary>
  <Button onClick={placeHold}>Confirm Hold</Button>
  <Button onClick={cancel}>Cancel</Button>
</Modal>
```

### 1.10 Executive Function Support

**Session Resume**
```typescript
// Save user's search state
useEffect(() => {
  localStorage.setItem('lastSearch', JSON.stringify({
    query: searchTerm,
    filters: activeFilters,
    results: searchResults,
    timestamp: Date.now()
  }));
}, [searchTerm, activeFilters, searchResults]);

// On return, restore state
useEffect(() => {
  const saved = localStorage.getItem('lastSearch');
  if (saved) {
    const { query, filters, results } = JSON.parse(saved);
    setSearchTerm(query);
    setActiveFilters(filters);
    // Show "Continue your search?" prompt
  }
}, []);
```

**Task Breakdown**
```typescript
// Complex action broken into steps
<Stepper>
  <Step title="Select Book" />
  <Step title="Choose Branch" />
  <Step title="Confirm" />
  <Step title="Done!" />
</Stepper>

// Show progress
<ProgressBar current={1} total={4} />
```

**Simplified Choices**
```typescript
// Instead of 10 options, show 3
❌ [All Formats v]
✅ [📚 Books] [🎬 Movies] [See All Formats v]

// Or use presets
[Recommended] [Popular] [New Arrivals]
```

---

## Testing & Validation

### Automated Testing

```bash
# Accessibility scanning
npm install --save-dev @axe-core/react jest-axe

# Test file
describe('SearchPage', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<SearchPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

### Manual Testing

**Keyboard-Only Testing**
- Tab through entire page
- Test all interactions without mouse
- Verify focus order is logical

**Screen Reader Testing**
- NVDA (Windows, free)
- JAWS (Windows, paid)
- VoiceOver (Mac, built-in)
- TalkBack (Android, built-in)
- VoiceOver (iOS, built-in)

**Sensory Testing**
- Disable images (check alt text helpful)
- Turn on reduced motion (check site works)
- Use high contrast mode (check readability)
- Disable CSS/JavaScript (check content accessible)

**Neurodivergent Testing**
- Test with each preset applied
- Verify settings persist
- Check plain language
- Confirm no time pressure
- Test undo functionality

---

## Accessibility Statement (Public Page)

**Location:** `/accessibility`

**Content:**
```markdown
# Accessibility Statement

We're committed to making this website accessible to everyone.

## What We Support
- ✅ WCAG 2.1 Level AA accessibility standard
- ✅ Screen readers (NVDA, JAWS, VoiceOver, TalkBack)
- ✅ Keyboard navigation (Tab, arrows, Enter)
- ✅ High contrast and dark mode
- ✅ Neurodivergent presets (ADHD, autism, dyslexia, anxiety, etc)
- ✅ Font size adjustment
- ✅ Reduced motion
- ✅ Plain language content

## Neurodivergent Presets
We offer built-in settings for:
- [Calm Mode](#calm) - For anxiety and overwhelm
- [Focus Mode](#focus) - For ADHD and distractions
- [Minimal Interaction](#minimal) - For non-verbal communication
- [Explorer Mode](#explorer) - For curiosity-driven browsing
- [Custom](#custom) - Mix and match what you need

No judgment. All modes are equally supported.

## Accessibility Features
- **Font settings:** Size, family, spacing, contrast
- **Motion control:** Disable animations and transitions
- **Sensory options:** Muted colors, hide images, content warnings
- **Cognitive support:** Simplified choices, task breakdown, undo everything
- **Time flexibility:** No session limits, no countdowns, reversible actions

## Known Issues
(List any known limitations honestly, with workarounds)

## Give Us Feedback
Found an accessibility issue?
- Email: accessibility@library.local
- Phone: 555-LIBRARY
- Form: [Accessibility Feedback Form](#)

We take accessibility seriously. Tell us how we can improve.
```

---

## Success Metrics

### WCAG Compliance
- [ ] 100% WCAG 2.1 AA compliance (verified by axe-core)
- [ ] Zero critical issues
- [ ] Zero major issues
- [ ] <5 minor issues (with workarounds)

### Neurodivergent User Testing
- [ ] Tested with actual neurodivergent users
- [ ] Gather feedback from:
  - ADHD community (task completion, distractions)
  - Autistic community (sensory, predictability)
  - Anxiety community (pressure, reversibility)
  - Dyslexia community (reading experience)
  - Low-vision community (contrast, zoom)

### Performance Metrics
- [ ] 100% keyboard navigable
- [ ] 100% screen reader compatible
- [ ] All presets functional
- [ ] Settings persist across sessions
- [ ] Load time <3s in all presets

### User Satisfaction
- [ ] NPS score for accessibility > 50
- [ ] Neurodivergent users report reduced overwhelm
- [ ] Anxiety community reports increased comfort
- [ ] ADHD users report better focus

---

## Phase 1 Accessibility Checklist

### Week 1: Foundation
- [ ] Install axe-core, jest-axe, ESLint a11y plugin
- [ ] Finalize color palettes (standard + muted + high-contrast)
- [ ] Choose dyslexia-friendly fonts (OpenDyslexic + Atkinson)
- [ ] Create ARIA label guide for team

### Week 2: Presets
- [ ] Implement neurodivergent preset system (reuse LSC code)
- [ ] Build AccessibilitySettings component
- [ ] Create preset buttons in navigation
- [ ] Implement localStorage persistence

### Week 3-4: Core Pages
- [ ] Add aria-labels to all interactive elements
- [ ] Ensure keyboard navigation (no tabindex traps)
- [ ] Test color contrast (WAVE tool)
- [ ] Add alt text to all images

### Week 5-6: Motion & Sensory
- [ ] Implement prefers-reduced-motion
- [ ] Reduce default animations
- [ ] Add image toggle for accessibility
- [ ] Implement muted color mode

### Week 7: Testing & Refinement
- [ ] Run axe-core scan (should be 0 issues)
- [ ] Keyboard-only testing (full workflow)
- [ ] Screen reader testing (3 readers minimum)
- [ ] Neurodivergent user testing (5+ users)

### Week 8: Polish & Launch
- [ ] Fix all accessibility issues found
- [ ] Update accessibility statement
- [ ] Create accessibility guide for staff
- [ ] Train support team on accessibility features

---

## Resources

### Guidelines & Standards
- [WCAG 2.1](https://www.w3.org/WAI/WCAG21/quickref/) - Web Content Accessibility Guidelines
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) - How to write ARIA
- [WebAIM](https://webaim.org/) - Accessibility tutorials and articles

### Neurodiversity & Design
- [Neurodiversity and Design](https://www.nngroup.com/articles/neurodiversity-accessibility/) - Nielsen Norman Group
- [The Autistic User Experience](https://www.nngroup.com/articles/autistic-users/) - Nielsen Norman Group
- [ADHD-Friendly Web Design](https://www.nngroup.com/articles/adhd-web-design/) - Nielsen Norman Group
- [Anxiety-Aware Design](https://www.nngroup.com/articles/anxiety-ux/) - Nielsen Norman Group

### Fonts for Dyslexia
- [OpenDyslexic](https://opendyslexicfont.com/) - Free, designed for dyslexia
- [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) - Google Fonts, highly legible
- [Lexend](https://www.lexend.com/) - Variable font, reduces cognitive load

### Tools
- [axe DevTools](https://www.deque.com/axe/devtools/) - Browser extension for accessibility testing
- [WAVE](https://wave.webaim.org/) - Web accessibility evaluation tool
- [Lighthouse](https://developers.google.com/web/tools/lighthouse) - Google's audit tool
- [NVDA Screen Reader](https://www.nvaccess.org/) - Free screen reader for Windows
- [Color Contrast Analyzer](https://www.tpgi.com/color-contrast-checker/) - Check color contrast

### Communities
- [A11y Slack](https://a11y.slack.com/) - Accessibility professionals community
- [Autistic Self Advocacy Network](https://autisticadvocacy.org/) - ASAN
- [CHADD](https://chadd.org/) - Attention-Deficit/Hyperactivity Disorder Association
- [Neurodivergent Pride Day](https://neurodiversitypride.org/) - Community resources

---

## Conclusion

**Building an accessible, neurodivergent-friendly website isn't extra—it's essential.**

When we design for neurodivergent users first, we create a better experience for everyone:
- Dyslexic users benefit from readability improvements → everyone reads faster
- ADHD users need less distraction → cleaner, simpler design → universal improvement
- Anxious users need reversibility → everyone feels safe
- Autistic users need predictability → everyone understands the system better

**This is not compliance. This is compassion. This is excellent design.**

---

**Version:** 1.0
**Created:** 2026-01-31
**Status:** Ready for Implementation
