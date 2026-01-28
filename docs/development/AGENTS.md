# AGENTS: Sandbox Expansions

Specs for three new learning tiles under `/sandbox`. Each AGENT includes the story, desired UX, copy, and acceptance checks so another contributor can start building without more context.

---

## Agent 1 · Prompt Makeover (GIGO Lab)

Status: Implemented in `src/app/(dashboard)/sandbox/prompt-makeover-lab.tsx` with tests in `src/app/(dashboard)/sandbox/__tests__/prompt-makeover-lab*.test.ts*`.

**Intent**  
Teach “garbage in, garbage out” by letting librarians iteratively improve a messy patron prompt and see how the AI reply changes.

**User flow**
1. Learner lands on the tile (goes near Step 1 on `src/app/(dashboard)/sandbox/page.tsx`).  
2. They see a short scenario (e.g., “Patron: Write my essay about climate change”).  
3. They edit two textareas:  
   - `Original prompt` (locked / read‑only to show the bad example)  
   - `Your safer / clearer prompt` (editable)  
4. They click `Run base prompt` and `Run improved prompt`.  
5. Side-by-side cards show the two AI replies plus a quick checklist of what improved (tone, specificity, safety).

**Implementation sketch**
- Create `PromptMakeoverLab` in `src/app/(dashboard)/sandbox/prompt-makeover-lab.tsx`. Export and mount as a new section in `sandbox/page.tsx` right after LLMDataFlow (still “Step 1” theme).  
- Component state:  
  - `improvedPrompt` (default to a slightly better prompt but encourage edits)  
  - `loading` state per button (base/improved)  
  - `responses` object with `base` and `improved` strings  
  - `insights` derived client-side by diffing:  
    - If improved prompt length > base, mark “More context”  
    - If includes “don’t” or privacy language, mark “Safer wording”  
    - If includes `please` or `tone` words, mark “Tone guidance”
- API usage: reuse `/api/llm-sandbox` with `mode: "trained"` but pass different `messages`. The dataset summary can describe “Good examples emphasise safety and specifics” to bias outputs.  
- UI: card with description, textareas, buttons, side-by-side response boxes, and a bullet list “What changed?”.

**Acceptance criteria**
- Buttons disabled while request running or textarea empty.  
- Handles missing API keys gracefully (show simulated response from backend fallback).  
- Copy stays plain-language (grade 7).  
- Mobile friendly (stacked layout).  
- Added tests: simple React component test confirming derived insights toggle when prompt includes privacy keywords (Vitest + RTL).

---

## Agent 2 · Red Flag Highlighter (PII Safety Coach)

Status: Implemented in `src/app/(dashboard)/sandbox/red-flag-highlighter.tsx` with tests in `src/app/(dashboard)/sandbox/__tests__/red-flag-highlighter.test.ts`.

**Intent**  
Help librarians practice spotting information that should *not* be pasted into AI tools. Learners click the risky phrases, then compare with a safer rewrite and patron-facing script.

**User flow**
1. Tile shows a patron or staff message block (3–4 sentences).  
2. Instruction: “Tap anything that feels risky to paste into AI.”  
3. Each sensitive span is highlighted when clicked; correct picks get a subtle check. Mis-clicks show gentle tooltip guidance.  
4. After selecting all required spans, reveal panel with:  
   - `Safer rewrite` (system-provided text)  
   - `How to explain this to the patron` (short script)  
   - `Checklist` (e.g., “Removed names”, “Kept situation high-level”)

**Implementation sketch**
- New file `src/app/(dashboard)/sandbox/red-flag-highlighter.tsx`. Section sits right after Prompt Makeover and before Patron Talk Coach (still Step 2 vibe).  
- Hardcode a small dataset array of scenarios:
  ```ts
  type Scenario = {
    id: string;
    text: Array<{ id: string; content: string; isSensitive: boolean }>;
    saferRewrite: string;
    patronScript: string;
    checklist: string[];
  };
  ```
  Render spans inline so each `span` can be clicked.  
- State:  
  - `activeScenario` (rotate via Select or “Try another” button).  
  - `selectedIds` Set for tracking chosen spans.  
  - `showAnswers` boolean once all required sensitive spans are selected (compare `selectedIds` to `sensitives`).  
  - Optional `feedback` string to show gentle hint when user clicks a safe span.  
- Accessibility: use buttons for spans (`role="switch"` with `aria-pressed`). Provide text alternative of the paragraph below.

**Acceptance criteria**
- Learner can finish scenario without ever needing backend calls.  
- All sensitive spans must be selected before reveal button activates.  
- Works with keyboard (tab through spans, press Enter to toggle).  
- Visual states for untouched / selected / correct.  
- Jest/Vitest test verifying sensitivity completion logic.

---

## Agent 3 · Deepfake Spotting Gallery

Status: Implemented in `src/app/(dashboard)/sandbox/deepfake-spotting-gallery.tsx` with tests in `src/app/(dashboard)/sandbox/__tests__/deepfake-spotting-gallery.test.ts`.

**Intent**  
Give librarians confidence to slow down and verify suspicious media. Focus on questions to ask, not technical detection.

**User flow**
1. Carousel/grid of 4 cards. Each card shows:  
   - Title (e.g., “Viral screenshot: City closing the library forever”)  
   - Short description + “What you notice” bullet list (fabricated details).  
   - Buttons: `Seems okay`, `Needs more checking`.  
2. After choosing, reveal follow-up checklist: “If you see this, ask: Who posted first? Does it cite a real source? Can I find the original photo?”  
3. Provide quick action chips (copy-to-clipboard text) with recommended patron questions.

**Implementation sketch**
- Component `DeepfakeSpottingGallery` in `src/app/(dashboard)/sandbox/deepfake-spotting-gallery.tsx`. Add to `/sandbox` page after Red Flag Highlighter.  
- Data array for cards:
  ```ts
  type MediaCard = {
    id: string;
    title: string;
    summary: string;
    clues: string[];
    reality: "benign" | "suspicious";
    followUps: string[];
    patronQuestions: string[];
  };
  ```
- For UI, use existing card + button primitives. When user clicks, store `answers[id] = "ok" | "check"`. Reveal follow-ups immediately with success/error tone (green for correct, amber for mismatch).  
- Add “Copy questions” button that copies `patronQuestions.join("\n")`.  
- No network calls.

**Acceptance criteria**
- Works fully offline; all data client side.  
- Visual feedback indicates if learner chose the cautious option when it matters.  
- Copy button uses `navigator.clipboard` but shows fallback tooltip if unsupported.  
- Screen-reader labels for each card’s decision buttons.  
- Unit test verifying copy helper and answer evaluation logic.

---

### Notes for future expansion
- Once these three land, we can add Agents for Reference Interview + Vendor Policy practice.  
- Keep tone low-pressure (avoid “correct/incorrect” language; use “needs more checking”).  
- All new sections should be optional tiles; user can stop after any tile and still feel successful.
