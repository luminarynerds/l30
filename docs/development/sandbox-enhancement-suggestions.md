# Sandbox Area: Enhancement Suggestions

## First wave (already proposed)

### 1) Add learner progress snapshots across tiles

**Why this helps**
- The current sandbox flow is modular, but learners lose momentum if they leave and return.
- Persisting progress (completed tiles, last scenario attempted, confidence rating) would make the experience feel continuous and reduce repeat effort.

**Suggested implementation**
- Track tile completion in local storage first, then optionally sync to user profile later.
- Add a small progress summary at the top of `/sandbox` (for example, `2 of 5 activities completed`).
- Include a simple `Resume where I left off` action that scrolls to the next incomplete tile.

**Success criteria**
- Returning learners can pick up exactly where they stopped.
- Learners can reset progress with one clear action.
- Progress state survives refresh and navigation.

### 2) Add adaptive coaching feedback after each activity

**Why this helps**
- Existing tiles provide static guidance, but learners could benefit from feedback tuned to their choices.
- Adaptive, plain-language coaching would reinforce habits without feeling punitive.

**Suggested implementation**
- Introduce a lightweight feedback engine that maps activity outcomes to coaching snippets.
- Example: if a learner repeatedly misses privacy red flags, show a short `Try this next time` tip focused on PII minimization.
- Reuse a consistent feedback pattern across Prompt Makeover, Red Flag Highlighter, and Deepfake Spotting so guidance feels familiar.

**Success criteria**
- Every activity ends with one personalized reinforcement and one practical next step.
- Feedback copy remains low-pressure and action-oriented.
- Learners report clearer understanding of what to improve next.

### 3) Add facilitator-ready export and debrief mode

**Why this helps**
- Library trainers and supervisors need quick ways to run workshops and debrief outcomes.
- A facilitator mode would make the sandbox more useful for team training, not just self-guided learning.

**Suggested implementation**
- Add a `Facilitator mode` toggle that reveals discussion prompts per tile.
- Provide an export (print/PDF-friendly) of completed responses, safer rewrites, and debrief notes.
- Include anonymization by default so exported content avoids personal data.

**Success criteria**
- Staff can run a 15–30 minute group session using built-in prompts.
- Exports are readable, structured, and safe to share internally.
- Debrief artifacts support reflection without exposing sensitive details.

---

## Second wave (continuation)

### 4) Add scenario difficulty levels and progression paths

**Why this helps**
- New learners and experienced staff need different challenge levels.
- Structured progression (Starter → Core → Advanced) improves confidence and creates clearer milestones.

**Suggested implementation**
- Add a `difficulty` attribute to local scenario datasets used by sandbox tiles.
- Default users to `Starter`, then unlock `Core` and `Advanced` after completion thresholds.
- Show a short label beside each tile (for example, `Starter: 5 min`).

**Success criteria**
- Learners can select an appropriate challenge level without confusion.
- Completion rates increase for first-time users due to easier onboarding.
- Advanced users report scenarios feel less repetitive.

### 5) Add lightweight assessment rubric + reflection prompts

**Why this helps**
- Learners benefit from reflecting on *why* a response is safer, not only seeing the right answer.
- A simple rubric supports consistent self-assessment across activities.

**Suggested implementation**
- Add a post-activity rubric with three criteria scored 1–3:
  - Privacy protection
  - Clarity of response
  - Patron communication tone
- Include one reflection prompt such as `What would you phrase differently next time?`
- Store rubric history in local progress data for trend visibility.

**Success criteria**
- Each completed tile captures a quick self-rating and reflection note.
- Learners can review their prior reflections from a small history view.
- Facilitators can use rubric trends to guide coaching priorities.

### 6) Add accessibility-first interaction mode for all sandbox tiles

**Why this helps**
- Sandbox activities rely on interactive controls that should be equally usable with keyboard and assistive technology.
- A dedicated accessibility mode improves inclusion and supports public-service training contexts.

**Suggested implementation**
- Add an `Accessibility mode` toggle to increase spacing, focus contrast, and text size.
- Ensure all interactive spans/buttons include robust ARIA labels and clear state announcements.
- Add per-tile `Skip to summary` links for learners who cannot or prefer not to complete full interaction patterns.

**Success criteria**
- All sandbox tiles are fully keyboard-operable.
- Screen-reader users can complete each exercise without losing context.
- Learners can switch to high-contrast, larger-text mode without layout breakage.

---

## Suggested rollout order

1. **Progress snapshots (1)** + **difficulty levels (4)**
   - Builds learner continuity and immediate personalization.
2. **Adaptive feedback (2)** + **assessment rubric (5)**
   - Strengthens coaching loops and measurable learning outcomes.
3. **Facilitator mode (3)** + **accessibility-first mode (6)**
   - Expands workshop utility and inclusive delivery.

## Suggested implementation notes

- Keep all new features behind small feature flags while iterating copy and UX behavior.
- Favor client-side defaults first (`localStorage`, local datasets) before introducing backend dependencies.
- Reuse shared primitives for cards, buttons, and feedback banners so all tiles stay visually consistent.
