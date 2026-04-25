# Unified AI Settings Page

**Date:** 2026-04-21
**Status:** Draft
**Scope:** Frontend consolidation of 6 admin AI pages into one

## Problem

AI settings are spread across 6 separate admin pages. Admins (skeptical librarians
who distrust AI) cannot find what they have, cannot tell what is running, and cannot
tell what data goes where. The current layout assumes technical familiarity with terms
like "Ollama," "semantic search," and "embeddings."

## Goal

One page at `/staff/admin/ai` that:

1. Shows everything AI-related in one place
2. Uses plain language -- no unexplained jargon
3. Makes local vs. cloud data flow transparent
4. Puts control (on/off, configure, audit) front and center
5. Is accessible and ND-friendly first

## Audience

Small-library staff and board members who:
- Are skeptical of AI (energy use, ethics, hype)
- Do not know what "local models" means
- Need to see they are in control before they trust anything
- May be neurodivergent -- need low cognitive load, clear wayfinding, no surprises

## Architecture

### Landing: Dashboard Cards

The default view is a dashboard with 6 status cards. Each card shows:

- Plain-language name and 1-2 sentence description
- Current status (connected/disconnected, X enabled, X pending)
- Data locality badge (see below)
- Click-through to detail section

#### Cards

**1. AI Tools & Chatbots**
- Badge: Runs locally (green)
- Description: "AI assistants that run on your library's own server.
  No patron conversations leave the building."
- Status indicators: X tools enabled, Ollama connected/disconnected
- Detail tabs: Tools, Guardrails, Usage Limits, Audit Log

**2. Library Agents**
- Badge: Runs locally (green)
- Description: "Specialized AI personalities for your library --
  reader's advisory, gardening help, etc. Fully private."
- Status indicators: X agents active, X conversations this week
- Detail tabs: Agents, Conversations, Knowledge Base

**3. Search & Embeddings**
- Badge: Uses cloud API (amber)
- Description: "Powers 'search by meaning' in the catalog.
  Embedding generation currently uses a cloud API (OpenAI).
  Search queries stay on your server."
- Status indicators: Embedding health, X items embedded, engine type
- Detail tabs: Health & Stats, Generation, Search Backend, Documents

**4. Recommendations**
- Badge: Runs locally (green)
- Description: "Suggests similar books based on catalog data.
  Runs locally using your existing embeddings."
- Status indicators: Algorithm active, cache status
- Detail tabs: Settings, Algorithms, Statistics

**5. Models & Server**
- Badge: Runs locally (green)
- Description: "Manage the AI server and which models are available.
  Everything runs on hardware you control."
- Status indicators: Ollama connected/disconnected, X models loaded,
  avg response time
- Detail tabs: Server Status, Model Allowlist, Pull Models,
  Fine-Tuning, Test Playground

**6. Training Pipeline**
- Badge: Runs locally (green)
- Description: "Review and approve training data before it is used.
  You control what the AI learns."
- Status indicators: X examples pending review, last batch run
- Detail tabs: Dashboard, Review Queue, Settings

### Data Locality Badges

Each card displays a badge using both color and text (never color alone):

- **Runs locally** -- green badge with lock icon. All processing and
  data stays on the library's server.
- **Uses cloud API** -- amber badge with cloud icon. Some data is sent
  to an external service. The card description explains exactly what.
- **Mixed** -- amber badge with cloud icon. Description clarifies
  which parts are local and which are not.

### Navigation

- Dashboard is the default view at `/staff/admin/ai`
- Clicking a card opens that section (tabs appear, card grid hides)
- A persistent "Back to AI Dashboard" button at top-left returns to
  the card grid. Always in the same screen position.
- URL updates with hash (`/staff/admin/ai#agents`,
  `/staff/admin/ai#search`, etc.) for bookmarking/sharing
- Browser back button works correctly

### Settings Hub Changes

`AdminSettingsHubPage` "Technology & AI" category collapses from
6 items to 1:

```
{ label: "AI Settings",
  path: "/staff/admin/ai",
  description: "All AI features, models, and controls in one place" }
```

The standalone `AdminSearchEngineSettingsPage` keeps its search
backend fields (postgres vs. elasticsearch) but loses the embedding
configuration card -- that moves into the unified page under
Search & Embeddings.

### Route Changes

Old routes redirect to the unified page:

| Old route | Redirects to |
|-----------|-------------|
| `/staff/admin/ai/agents` | `/staff/admin/ai#agents` |
| `/staff/admin/ai/training` | `/staff/admin/ai#training` |
| `/staff/admin/recommendations` | `/staff/admin/ai#recommendations` |
| `/staff/admin/semantic-search` | `/staff/admin/ai#search` |
| `/staff/admin/search-engine` | stays (minus embedding section) |

## Accessibility & ND Requirements

These are not nice-to-haves. They are hard requirements.

### Spatial Consistency
- Dashboard cards always render in the same grid positions
- Back button is always top-left, same position in every section
- Tab bars within sections are always in the same vertical position
- No layout shift when data loads (skeleton placeholders match
  final dimensions)

### Keyboard Navigation
- All cards, tabs, buttons, and form controls are keyboard-accessible
- Visible focus indicators on every interactive element
- Tab order follows visual reading order (left-to-right, top-to-bottom)
- Escape key returns from section to dashboard
- Arrow keys navigate within tab bars

### Screen Reader Support
- Dashboard uses `<nav aria-label="AI settings">` landmark
- Each card section uses `<section aria-label="[card name]">`
- Status badges have `aria-label` (e.g., "Data stays on your server")
- Tab panels use `role="tablist"`, `role="tab"`, `role="tabpanel"`
  with proper `aria-selected` and `aria-controls`
- Loading states announced with `aria-live="polite"`

### Color Independence
- Status badges use color + icon + text (never color alone)
- Connected/disconnected uses green/red + checkmark/X + text label
- All charts/graphs (in stats tabs) include text alternatives

### Motion & Timing
- Respect `prefers-reduced-motion`: no transitions, no animations
- Toast notifications persist for minimum 5 seconds (configurable)
- No auto-advancing content, no timed dismissals on important info

### Cognitive Load
- Maximum 6 cards on dashboard (current design has exactly 6)
- Maximum 5 tabs per section
- Descriptions use short sentences, common words, no acronyms
  without explanation on first use
- Destructive actions (delete, disable) require a confirmation dialog
  that describes what will happen in plain language
- Form validation shows errors inline next to the field, not in a
  summary at top

### Plain Language Standards
- No label says "Ollama" without context ("AI Server (Ollama)" or similar)
- No label says "embeddings" without explanation
- Technical terms are followed by a plain-language parenthetical
  on first use within each section
- Error messages describe what went wrong and what to do about it

## Component Reuse

### Reused As-Is (existing tab components)
- `components/admin/ai-settings/`: StatusTab, ToolsTab, GuardrailsTab,
  ModelsTab, LimitsTab, ConfigTab, TestTab, AuditTab
- `components/recommendations/`: SettingsTab, AlgorithmsTab, StatisticsTab
- `components/library-agents/`: AgentsTab, ConversationsTab, KnowledgeTab
- Training pipeline tabs (inline in AdminTrainingPipelinePage -- extract first)

### New Components
- `components/admin/ai-settings/AIDashboard.tsx` -- card grid landing
- `components/admin/ai-settings/AIStatusCard.tsx` -- individual card
- `components/admin/ai-settings/DataLocalityBadge.tsx` -- green/amber badge
- `components/admin/ai-settings/SectionShell.tsx` -- wrapper for
  back-button + tabs within a section
- `components/admin/ai-settings/SearchEmbeddingsSection.tsx` -- absorbs
  semantic search admin + embedding config

### Rewritten
- `AdminAISettingsPage.tsx` -- becomes the unified page with dashboard
  + section routing + data fetching orchestration

### Modified
- `AdminSearchEngineSettingsPage.tsx` -- remove embedding card
- `AdminSettingsHubPage.tsx` -- collapse 6 links to 1

### Deleted (after redirects are in place)
- `AdminLibraryAgentsPage.tsx` (standalone)
- `AdminTrainingPipelinePage.tsx` (standalone)
- `AdminRecommendationsPage.tsx` (standalone)
- `AdminSemanticSearchPage.tsx` (standalone)

### Route Files Modified
- `routes/AdminRoutes.tsx` -- remove old routes, add redirects
- `routes/StaffRoutes.tsx` -- remove old routes, add redirects

## Out of Scope

- Backend API changes (all existing endpoints stay the same)
- Changing what AI features do (only changing where settings live)
- Adding new AI features
- Migrating embeddings from OpenAI to local (future work)
- The public-facing SemanticSearchPage (patron search, not admin)
- The public-facing AIToolsPage or LibraryAgentsPage
