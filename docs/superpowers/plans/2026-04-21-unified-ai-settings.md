# Unified AI Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consolidate 6 separate AI admin pages into a single dashboard-and-section page at `/staff/admin/ai` with plain-language framing, data locality badges, and ND-friendly accessibility.

**Architecture:** The new page uses a card-grid dashboard as its default view. Clicking a card renders a section with tabs (reusing existing tab components). State-based routing with URL hash (`#tools`, `#agents`, etc.) enables bookmarking and browser-back. Old routes redirect to the unified page.

**Tech Stack:** React, TypeScript, React Router (hash-based section state), existing AdminShell, existing tab components, lucide-react icons.

**Spec:** `docs/superpowers/specs/2026-04-21-unified-ai-settings-design.md`

---

## File Map

### New Files
| File | Responsibility |
|------|---------------|
| `frontend/src/components/admin/ai-settings/DataLocalityBadge.tsx` | Green/amber badge with icon + text for local vs cloud |
| `frontend/src/components/admin/ai-settings/AIStatusCard.tsx` | Individual dashboard card (icon, title, description, status, badge, click handler) |
| `frontend/src/components/admin/ai-settings/AIDashboard.tsx` | Card grid landing view, fetches summary status for each card |
| `frontend/src/components/admin/ai-settings/SectionShell.tsx` | Wrapper: back button + tab bar + tab panel, used by each section |
| `frontend/src/components/admin/ai-settings/SearchEmbeddingsSection.tsx` | Combines semantic search admin + embedding config into tabs |
| `frontend/src/components/admin/ai-settings/AgentsSection.tsx` | Wraps library agents tab components with data fetching |
| `frontend/src/components/admin/ai-settings/TrainingSection.tsx` | Wraps training pipeline tab components with data fetching |
| `frontend/src/components/admin/ai-settings/RecommendationsSection.tsx` | Wraps recommendations tab components with data fetching |
| `frontend/src/components/admin/ai-settings/ToolsSection.tsx` | Wraps AI tools + guardrails + limits + audit tabs |
| `frontend/src/components/admin/ai-settings/ModelsServerSection.tsx` | Wraps server status + model allowlist + fine-tuning + test tabs |
| `frontend/src/components/training-pipeline/DashboardTab.tsx` | Extracted from AdminTrainingPipelinePage |
| `frontend/src/components/training-pipeline/ReviewQueueTab.tsx` | Extracted from AdminTrainingPipelinePage |
| `frontend/src/components/training-pipeline/SettingsTab.tsx` | Extracted from AdminTrainingPipelinePage |
| `frontend/src/components/training-pipeline/training-primitives.tsx` | Extracted StatCard, ProgressBar, BucketBadge, ScoreBar helpers |

### Modified Files
| File | Change |
|------|--------|
| `frontend/src/pages/AdminAISettingsPage.tsx` | Complete rewrite: dashboard + section routing |
| `frontend/src/pages/AdminTrainingPipelinePage.tsx` | Gut to re-export from extracted components (keep for redirect) |
| `frontend/src/pages/AdminSearchEngineSettingsPage.tsx` | Remove embedding config card |
| `frontend/src/pages/AdminSettingsHubPage.tsx` | Collapse 6 AI links to 1 |
| `frontend/src/routes/AdminRoutes.tsx` | Replace old routes with redirects |
| `frontend/src/routes/StaffRoutes.tsx` | Replace old routes with redirects |

### Deleted Files (Task 9, after redirects work)
| File | Replaced by |
|------|------------|
| `frontend/src/pages/AdminLibraryAgentsPage.tsx` | AgentsSection in unified page |
| `frontend/src/pages/AdminRecommendationsPage.tsx` | RecommendationsSection in unified page |
| `frontend/src/pages/AdminSemanticSearchPage.tsx` | SearchEmbeddingsSection in unified page |

---

## Task 1: DataLocalityBadge Component

**Files:**
- Create: `frontend/src/components/admin/ai-settings/DataLocalityBadge.tsx`

- [ ] **Step 1: Create DataLocalityBadge**

```tsx
import { Lock, Cloud } from 'lucide-react'

type Locality = 'local' | 'cloud' | 'mixed'

interface DataLocalityBadgeProps {
  locality: Locality
  className?: string
}

const CONFIG: Record<Locality, { icon: typeof Lock; label: string; ariaLabel: string; classes: string }> = {
  local: {
    icon: Lock,
    label: 'Runs locally',
    ariaLabel: 'All data stays on your server',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  cloud: {
    icon: Cloud,
    label: 'Uses cloud API',
    ariaLabel: 'Some data is sent to an external service',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
  mixed: {
    icon: Cloud,
    label: 'Mixed',
    ariaLabel: 'Some features use a cloud API, others run locally',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
}

export function DataLocalityBadge({ locality, className = '' }: DataLocalityBadgeProps) {
  const { icon: Icon, label, ariaLabel, classes } = CONFIG[locality]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-full ${classes} ${className}`}
      aria-label={ariaLabel}
      role="status"
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {label}
    </span>
  )
}
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | grep -i 'DataLocalityBadge\|error' | head -20`
Expected: No errors related to this file.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/ai-settings/DataLocalityBadge.tsx
git commit -m "feat: add DataLocalityBadge component for AI settings"
```

---

## Task 2: AIStatusCard Component

**Files:**
- Create: `frontend/src/components/admin/ai-settings/AIStatusCard.tsx`

- [ ] **Step 1: Create AIStatusCard**

```tsx
import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { DataLocalityBadge } from './DataLocalityBadge'

type Locality = 'local' | 'cloud' | 'mixed'

interface AIStatusCardProps {
  id: string
  icon: ReactNode
  title: string
  description: string
  locality: Locality
  statusItems: { label: string; value: string | number; ok?: boolean }[]
  onClick: (id: string) => void
}

export function AIStatusCard({
  id,
  icon,
  title,
  description,
  locality,
  statusItems,
  onClick,
}: AIStatusCardProps) {
  return (
    <button
      onClick={() => onClick(id)}
      className="w-full text-left bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-lsc-orange/50 dark:hover:border-lsc-orange/50 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 focus:ring-offset-2 dark:focus:ring-offset-earth-900 group"
      aria-label={`${title}. ${description}. Click to configure.`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg" aria-hidden="true">
            {icon}
          </div>
          <div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h3>
            <DataLocalityBadge locality={locality} className="mt-1" />
          </div>
        </div>
        <ChevronRight
          className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/30 group-hover:text-lsc-orange transition-colors flex-shrink-0 mt-1"
          aria-hidden="true"
        />
      </div>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
        {description}
      </p>
      {statusItems.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {statusItems.map((item) => (
            <div key={item.label} className="text-xs">
              <span className="text-lsc-dark/50 dark:text-lsc-cream/50">{item.label}: </span>
              <span className={`font-medium ${
                item.ok === true ? 'text-green-600 dark:text-green-400' :
                item.ok === false ? 'text-red-600 dark:text-red-400' :
                'text-lsc-dark dark:text-lsc-cream'
              }`}>{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | grep -i 'AIStatusCard\|error' | head -20`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/ai-settings/AIStatusCard.tsx
git commit -m "feat: add AIStatusCard component for AI dashboard"
```

---

## Task 3: SectionShell Component

**Files:**
- Create: `frontend/src/components/admin/ai-settings/SectionShell.tsx`

- [ ] **Step 1: Create SectionShell**

This wraps every section with a back button and tab bar. The tab bar follows WAI-ARIA tabs pattern with arrow-key navigation and Escape-to-back.

```tsx
import { useState, useId, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

interface Tab {
  id: string
  label: string
  icon: React.ElementType
}

interface SectionShellProps {
  title: string
  description: string
  tabs: Tab[]
  defaultTab?: string
  onBack: () => void
  children: (activeTab: string) => ReactNode
}

export function SectionShell({
  title,
  description,
  tabs,
  defaultTab,
  onBack,
  children,
}: SectionShellProps) {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id || '')
  const idPrefix = useId()

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (e.key === 'Escape') { onBack(); return }
    else return
    e.preventDefault()
    setActiveTab(tabs[nextIndex].id)
    const el = document.getElementById(`${idPrefix}-tab-${tabs[nextIndex].id}`)
    el?.focus()
  }

  return (
    <section aria-label={title}>
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange mb-4 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 rounded-lg px-2 py-1 -ml-2"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to AI Dashboard
      </button>
      <div className="mb-2">
        <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">{title}</h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{description}</p>
      </div>
      <div
        role="tablist"
        aria-label={`${title} tabs`}
        className="mb-6 border-b border-lsc-border dark:border-earth-700 overflow-x-auto"
      >
        <div className="flex gap-1 min-w-max">
          {tabs.map((tab, index) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                id={`${idPrefix}-tab-${tab.id}`}
                role="tab"
                aria-selected={isActive}
                aria-controls={`${idPrefix}-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-lsc-orange text-lsc-orange'
                    : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-lsc-border'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>
      <div
        id={`${idPrefix}-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`${idPrefix}-tab-${activeTab}`}
        tabIndex={0}
      >
        {children(activeTab)}
      </div>
    </section>
  )
}
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | grep -i 'SectionShell\|error' | head -20`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/ai-settings/SectionShell.tsx
git commit -m "feat: add SectionShell with ARIA tabs for AI settings sections"
```

---

## Task 4: Extract Training Pipeline Tab Components

The training pipeline page has 3 tab components + 4 helpers defined inline. Extract them so the unified page can import them.

**Files:**
- Create: `frontend/src/components/training-pipeline/training-primitives.tsx`
- Create: `frontend/src/components/training-pipeline/DashboardTab.tsx`
- Create: `frontend/src/components/training-pipeline/ReviewQueueTab.tsx`
- Create: `frontend/src/components/training-pipeline/SettingsTab.tsx`
- Modify: `frontend/src/pages/AdminTrainingPipelinePage.tsx`

- [ ] **Step 1: Create training-primitives.tsx**

Extract the `StatCard`, `ProgressBar`, `BucketBadge`, and `ScoreBar` helper components from `AdminTrainingPipelinePage.tsx` lines 25-86 into this new file. Add `export` to each function. Keep the exact same code, just move it and add the needed imports at the top:

```tsx
import { TrendingUp } from 'lucide-react'

// Copy these four functions from AdminTrainingPipelinePage.tsx lines 25-86,
// adding 'export' before each 'function' keyword:
// - StatCard (lines 25-43)
// - ProgressBar (lines 44-60)
// - BucketBadge (lines 61-73)
// - ScoreBar (lines 74-86)
```

- [ ] **Step 2: Create DashboardTab.tsx**

Extract the `DashboardTab` function from `AdminTrainingPipelinePage.tsx` (lines 88-190) into this new file. Add the needed imports:

```tsx
import { Brain, Zap, Users, Database, Shield, TrendingUp, FileText, AlertTriangle } from 'lucide-react'
import { StatCard, ProgressBar } from './training-primitives'
import type { TrainingStats, PipelineStats, ReadinessResult } from '../../api/training-pipeline-api'
import { t } from '@/i18n'
```

Export the function: `export function DashboardTab(...)`.

- [ ] **Step 3: Create ReviewQueueTab.tsx**

Extract the `ReviewQueueTab` function from `AdminTrainingPipelinePage.tsx` (lines 191-364) into this new file. Import `BucketBadge` and `ScoreBar` from `./training-primitives`. Import the API functions (`getReviewQueue`, `approveExample`, `rejectExample`, `overrideExample`) and types (`TrainingExample`) from `../../api/training-pipeline-api`. Add other needed imports (`useState`, `useEffect`, lucide icons).

Export the function: `export function ReviewQueueTab(...)`.

- [ ] **Step 4: Create SettingsTab.tsx**

Extract the `SettingsTab` function from `AdminTrainingPipelinePage.tsx` (lines 365-496) into this new file. Import the API functions (`getRetentionStats`, `triggerBatchProcessing`, `triggerRetentionCleanup`, `exportTrainingData`) and types (`RetentionStats`) from `../../api/training-pipeline-api`. Add other needed imports.

Export the function: `export function SettingsTab(...)`.

- [ ] **Step 5: Update AdminTrainingPipelinePage to import from extracted files**

Replace the inline component definitions with imports:

```tsx
import { DashboardTab } from '../components/training-pipeline/DashboardTab'
import { ReviewQueueTab } from '../components/training-pipeline/ReviewQueueTab'
import { SettingsTab } from '../components/training-pipeline/SettingsTab'
```

Remove the old inline function definitions for `StatCard`, `ProgressBar`, `BucketBadge`, `ScoreBar`, `DashboardTab`, `ReviewQueueTab`, `SettingsTab` (lines 25-496). Keep the `AdminTrainingPipelinePage` default export (lines 498-574) and its remaining imports.

- [ ] **Step 6: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | tail -5`
Expected: No errors.

- [ ] **Step 7: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/training-pipeline/ frontend/src/pages/AdminTrainingPipelinePage.tsx
git commit -m "refactor: extract training pipeline tabs into standalone components"
```

---

## Task 5: Build Section Wrappers

Each section wrapper pulls data-fetching logic out of the old standalone pages and presents the existing tab components inside a `SectionShell`. Build all 6 section wrappers.

**Files:**
- Create: `frontend/src/components/admin/ai-settings/ToolsSection.tsx`
- Create: `frontend/src/components/admin/ai-settings/ModelsServerSection.tsx`
- Create: `frontend/src/components/admin/ai-settings/AgentsSection.tsx`
- Create: `frontend/src/components/admin/ai-settings/SearchEmbeddingsSection.tsx`
- Create: `frontend/src/components/admin/ai-settings/RecommendationsSection.tsx`
- Create: `frontend/src/components/admin/ai-settings/TrainingSection.tsx`

Each section wrapper follows this pattern:
1. Accept `onBack: () => void` as a prop
2. Manage its own data-fetching state (ported from the old standalone page)
3. Render a `SectionShell` with tabs, passing a render function that returns the matching tab component

- [ ] **Step 1: Create ToolsSection.tsx**

This wraps the AI Tools + Guardrails + Usage Limits + Audit tabs. Port the data-fetching logic from `AdminAISettingsPage.tsx` -- specifically the `fetchGuardrails`, `fetchAiTools`, `fetchUsageLimits`, `fetchAuditData` functions and their state (`guardrails`, `allowedModels`, `usageLimits`, `aiTools`, `usageLogs`, `usageSummary`, editing state, CRUD handlers: `toggleTool`, `saveToolPrompt`, `saveGuardrail`, `deleteGuardrail`, `saveUsageLimit`, `deleteUsageLimit`).

Render a `SectionShell` with tabs:
- `{ id: 'tools', label: 'Tools', icon: Bot }`
- `{ id: 'guardrails', label: 'Guardrails', icon: Shield }`
- `{ id: 'limits', label: 'Usage Limits', icon: Gauge }`
- `{ id: 'audit', label: 'Audit Log', icon: ScrollText }`

In the render function, return the matching existing tab component (`ToolsTab`, `GuardrailsTab`, `LimitsTab`, `AuditTab`), passing the same props they already expect.

Section title: "AI Tools & Chatbots"
Section description: "AI assistants that run on your library's own server. No patron conversations leave the building."

- [ ] **Step 2: Create ModelsServerSection.tsx**

Wraps Server Status + Model Allowlist + Fine-Tuning + Test Playground tabs. Port from `AdminAISettingsPage.tsx`: the `fetchCoreData` function, Ollama status/configs/stats state, `saveConfig`, `runTest`, `pullModel`, model allowlist CRUD (`saveAllowedModel`, `deleteAllowedModel`).

Tabs:
- `{ id: 'status', label: 'Server Status', icon: Cpu }`
- `{ id: 'models', label: 'Model Allowlist', icon: Sparkles }`
- `{ id: 'config', label: 'Fine-Tuning', icon: Settings }`
- `{ id: 'test', label: 'Test Playground', icon: TestTube }`

Use existing: `StatusTab`, `ModelsTab`, `ConfigTab`, `TestTab`.

Section title: "Models & Server"
Section description: "Manage the AI server and which models are available. Everything runs on hardware you control."

- [ ] **Step 3: Create AgentsSection.tsx**

Port data-fetching and state management from `AdminLibraryAgentsPage.tsx` (agent CRUD via `getAgents`/`createAgent`/`updateAgent`/`toggleAgentStatus`, conversations via `getConversations`, stats via `getAgentStats`, editing state, success/error state).

Tabs:
- `{ id: 'agents', label: 'Agents', icon: Bot }`
- `{ id: 'conversations', label: 'Conversations', icon: MessageCircle }`
- `{ id: 'knowledge', label: 'Knowledge Base', icon: BookOpen }`
- `{ id: 'analytics', label: 'Analytics', icon: BarChart2 }`

Use existing: `AgentsTab`, `ConversationsTab`, `KnowledgeTab`, `AnalyticsTab`.

Section title: "Library Agents"
Section description: "Specialized AI personalities for your library. Fully private -- all conversations stay on your server."

- [ ] **Step 4: Create SearchEmbeddingsSection.tsx**

Combines content from `AdminSemanticSearchPage.tsx` (embedding health, stats, generation, documents, discovery) and the embedding config fields from `AdminSearchEngineSettingsPage.tsx`.

Port the data-fetching from AdminSemanticSearchPage (queries for `getSemanticHealth`, `getEmbeddingStats`, document CRUD, generation triggers). Reuse the existing primitive components from `components/admin/semantic-search/`.

The embedding config tab uses the `useConfigurationSection` hook with config key `'search_engine'`, but only renders the embedding fields (API URL, model, dimension).

Tabs:
- `{ id: 'health', label: 'Health & Stats', icon: Activity }`
- `{ id: 'generation', label: 'Generation', icon: Zap }`
- `{ id: 'documents', label: 'Documents', icon: FileText }`
- `{ id: 'config', label: 'Embedding Config', icon: Settings }`

Section title: "Search & Embeddings"
Section description: "Powers 'search by meaning' in the catalog. Embedding generation currently uses a cloud API (OpenAI). Search queries stay on your server."

- [ ] **Step 5: Create RecommendationsSection.tsx**

Port data-fetching and mutation logic from `AdminRecommendationsPage.tsx` (react-query queries for settings, algorithms, stats; mutations for update, cache clear, index rebuild).

Tabs:
- `{ id: 'settings', label: 'Settings', icon: Settings }`
- `{ id: 'algorithms', label: 'Algorithms', icon: Sliders }`
- `{ id: 'statistics', label: 'Statistics', icon: BarChart3 }`

Use existing: `SettingsTab`, `AlgorithmsTab`, `StatisticsTab` from `components/recommendations/`.

Section title: "Recommendations"
Section description: "Suggests similar books based on catalog data. Runs locally using your existing embeddings."

- [ ] **Step 6: Create TrainingSection.tsx**

Port data-fetching from `AdminTrainingPipelinePage.tsx` (`loadDashboard` callback, training/pipeline/readiness state).

Tabs:
- `{ id: 'dashboard', label: 'Dashboard', icon: BarChart3 }`
- `{ id: 'review', label: 'Review Queue', icon: ClipboardCheck }`
- `{ id: 'settings', label: 'Settings', icon: Settings }`

Use extracted components from Task 4: `DashboardTab`, `ReviewQueueTab`, `SettingsTab`.

Section title: "Training Pipeline"
Section description: "Review and approve training data before it is used. You control what the AI learns."

- [ ] **Step 7: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | tail -10`
Expected: No errors.

- [ ] **Step 8: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/ai-settings/ToolsSection.tsx frontend/src/components/admin/ai-settings/ModelsServerSection.tsx frontend/src/components/admin/ai-settings/AgentsSection.tsx frontend/src/components/admin/ai-settings/SearchEmbeddingsSection.tsx frontend/src/components/admin/ai-settings/RecommendationsSection.tsx frontend/src/components/admin/ai-settings/TrainingSection.tsx
git commit -m "feat: add section wrappers for unified AI settings page"
```

---

## Task 6: AIDashboard Component

**Files:**
- Create: `frontend/src/components/admin/ai-settings/AIDashboard.tsx`

- [ ] **Step 1: Create AIDashboard**

This is the card grid landing view. It fetches lightweight summary data for each card's status indicators using `Promise.allSettled` so one failed endpoint doesn't break the whole dashboard.

```tsx
import { useEffect, useState } from 'react'
import {
  Bot, Brain, Search, Sparkles, Cpu, GraduationCap,
} from 'lucide-react'
import api from '@/api/api'
import { AIStatusCard } from './AIStatusCard'

export type SectionId = 'tools' | 'agents' | 'search' | 'recommendations' | 'models' | 'training'

interface DashboardStatus {
  ollamaConnected: boolean
  modelsLoaded: number
}

interface AIDashboardProps {
  onSelectSection: (id: SectionId) => void
}

export function AIDashboard({ onSelectSection }: AIDashboardProps) {
  const [status, setStatus] = useState<DashboardStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [ollamaRes] = await Promise.allSettled([
          api.get('/api/v1/admin/ai/ollama/status'),
        ])
        setStatus({
          ollamaConnected: ollamaRes.status === 'fulfilled' && ollamaRes.value?.connected,
          modelsLoaded: ollamaRes.status === 'fulfilled' ? ollamaRes.value?.models?.length || 0 : 0,
        })
      } catch {
        setStatus({ ollamaConnected: false, modelsLoaded: 0 })
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  if (loading) {
    return (
      <div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        aria-busy="true"
        aria-label="Loading AI dashboard"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
        ))}
      </div>
    )
  }

  const cards: {
    id: SectionId
    icon: React.ReactNode
    title: string
    description: string
    locality: 'local' | 'cloud' | 'mixed'
    statusItems: { label: string; value: string | number; ok?: boolean }[]
  }[] = [
    {
      id: 'tools',
      icon: <Bot className="w-5 h-5 text-lsc-orange" />,
      title: 'AI Tools & Chatbots',
      description: "AI assistants that run on your library's own server. No patron conversations leave the building.",
      locality: 'local',
      statusItems: [
        { label: 'Server', value: status?.ollamaConnected ? 'Connected' : 'Disconnected', ok: status?.ollamaConnected },
      ],
    },
    {
      id: 'agents',
      icon: <Brain className="w-5 h-5 text-lsc-orange" />,
      title: 'Library Agents',
      description: "Specialized AI personalities for your library -- reader's advisory, gardening help, etc. Fully private.",
      locality: 'local',
      statusItems: [],
    },
    {
      id: 'search',
      icon: <Search className="w-5 h-5 text-lsc-orange" />,
      title: 'Search & Embeddings',
      description: 'Powers "search by meaning" in the catalog. Embedding generation currently uses a cloud API (OpenAI). Search queries stay on your server.',
      locality: 'cloud',
      statusItems: [],
    },
    {
      id: 'recommendations',
      icon: <Sparkles className="w-5 h-5 text-lsc-orange" />,
      title: 'Recommendations',
      description: 'Suggests similar books based on catalog data. Runs locally using your existing embeddings.',
      locality: 'local',
      statusItems: [],
    },
    {
      id: 'models',
      icon: <Cpu className="w-5 h-5 text-lsc-orange" />,
      title: 'Models & Server',
      description: 'Manage the AI server and which models are available. Everything runs on hardware you control.',
      locality: 'local',
      statusItems: [
        { label: 'Server', value: status?.ollamaConnected ? 'Connected' : 'Disconnected', ok: status?.ollamaConnected },
        { label: 'Models', value: status?.modelsLoaded || 0 },
      ],
    },
    {
      id: 'training',
      icon: <GraduationCap className="w-5 h-5 text-lsc-orange" />,
      title: 'Training Pipeline',
      description: 'Review and approve training data before it is used. You control what the AI learns.',
      locality: 'local',
      statusItems: [],
    },
  ]

  return (
    <nav aria-label="AI settings sections">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((card) => (
          <AIStatusCard
            key={card.id}
            id={card.id}
            icon={card.icon}
            title={card.title}
            description={card.description}
            locality={card.locality}
            statusItems={card.statusItems}
            onClick={onSelectSection}
          />
        ))}
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | grep -i 'AIDashboard\|error' | head -20`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/ai-settings/AIDashboard.tsx
git commit -m "feat: add AIDashboard card grid for unified AI settings"
```

---

## Task 7: Rewrite AdminAISettingsPage as Unified Page

**Files:**
- Modify: `frontend/src/pages/AdminAISettingsPage.tsx` (complete rewrite)

- [ ] **Step 1: Rewrite AdminAISettingsPage**

Replace the entire file. The new page reads the URL hash on mount, shows `AIDashboard` when no section is selected, and lazy-loads the matching section wrapper when a section is selected.

```tsx
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Settings, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import { AIDashboard, type SectionId } from '../components/admin/ai-settings/AIDashboard'

const ToolsSection = lazy(() =>
  import('../components/admin/ai-settings/ToolsSection').then(m => ({ default: m.ToolsSection }))
)
const ModelsServerSection = lazy(() =>
  import('../components/admin/ai-settings/ModelsServerSection').then(m => ({ default: m.ModelsServerSection }))
)
const AgentsSection = lazy(() =>
  import('../components/admin/ai-settings/AgentsSection').then(m => ({ default: m.AgentsSection }))
)
const SearchEmbeddingsSection = lazy(() =>
  import('../components/admin/ai-settings/SearchEmbeddingsSection').then(m => ({ default: m.SearchEmbeddingsSection }))
)
const RecommendationsSection = lazy(() =>
  import('../components/admin/ai-settings/RecommendationsSection').then(m => ({ default: m.RecommendationsSection }))
)
const TrainingSection = lazy(() =>
  import('../components/admin/ai-settings/TrainingSection').then(m => ({ default: m.TrainingSection }))
)

const VALID_SECTIONS: SectionId[] = ['tools', 'agents', 'search', 'recommendations', 'models', 'training']

function parseSectionFromHash(hash: string): SectionId | null {
  const id = hash.replace('#', '') as SectionId
  return VALID_SECTIONS.includes(id) ? id : null
}

const SectionFallback = () => (
  <div className="flex items-center justify-center h-48">
    <Loader2 className="h-6 w-6 motion-safe:animate-spin text-lsc-orange" />
  </div>
)

export default function AdminAISettingsPage() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState<SectionId | null>(
    parseSectionFromHash(location.hash)
  )

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  // Sync hash changes (browser back/forward)
  useEffect(() => {
    setActiveSection(parseSectionFromHash(location.hash))
  }, [location.hash])

  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSection(id)
    navigate(`#${id}`, { replace: false })
  }, [navigate])

  const handleBack = useCallback(() => {
    setActiveSection(null)
    navigate('#', { replace: false })
  }, [navigate])

  const sectionMap: Record<SectionId, React.ReactNode> = {
    tools: <ToolsSection onBack={handleBack} />,
    agents: <AgentsSection onBack={handleBack} />,
    search: <SearchEmbeddingsSection onBack={handleBack} />,
    recommendations: <RecommendationsSection onBack={handleBack} />,
    models: <ModelsServerSection onBack={handleBack} />,
    training: <TrainingSection onBack={handleBack} />,
  }

  return (
    <AdminShell
      title="AI Settings"
      subtitle={activeSection ? undefined : 'All AI features, models, and controls in one place'}
      icon={activeSection ? undefined : <Settings className="h-8 w-8" />}
      maxWidth="max-w-6xl"
    >
      {activeSection ? (
        <Suspense fallback={<SectionFallback />}>
          {sectionMap[activeSection]}
        </Suspense>
      ) : (
        <AIDashboard onSelectSection={handleSelectSection} />
      )}
    </AdminShell>
  )
}
```

- [ ] **Step 2: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | tail -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminAISettingsPage.tsx
git commit -m "feat: rewrite AdminAISettingsPage as unified dashboard"
```

---

## Task 8: Update Routes and Settings Hub

**Files:**
- Modify: `frontend/src/routes/AdminRoutes.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`
- Modify: `frontend/src/pages/AdminSettingsHubPage.tsx`
- Modify: `frontend/src/pages/AdminSearchEngineSettingsPage.tsx`

- [ ] **Step 1: Update AdminRoutes.tsx**

Remove the lazy imports for `AdminLibraryAgentsPage`, `AdminRecommendationsPage`, `AdminSemanticSearchPage` (lines 8, 51, 52).

Add `import { Navigate } from 'react-router-dom'` if not already present.

Replace the individual routes (lines 99, 149, 150) with redirects:

```tsx
// Keep line 98 as-is:
<Route path="ai" element={<RequireFeature feature="ai_tools_enabled"><StaffAuth><AdminAISettingsPage /></StaffAuth></RequireFeature>} />

// Replace line 99:
<Route path="ai/agents" element={<Navigate to="/staff/admin/ai#agents" replace />} />

// Replace lines 149-150:
<Route path="recommendations" element={<Navigate to="/staff/admin/ai#recommendations" replace />} />
<Route path="semantic-search" element={<Navigate to="/staff/admin/ai#search" replace />} />
```

- [ ] **Step 2: Update StaffRoutes.tsx**

Remove lazy imports for `AdminLibraryAgentsPage`, `AdminTrainingPipelinePage`, `AdminRecommendationsPage`, `AdminSemanticSearchPage` (lines 104, 105, 149, 150, 166).

Add `import { Navigate } from 'react-router-dom'` if not already present.

Replace routes (lines 297-298, 348-349, 381) with redirects:

```tsx
// Keep line 296 as-is:
<Route path="admin/ai" element={<RequireFeature feature="ai_tools_enabled"><Auth><AdminAISettingsPage /></Auth></RequireFeature>} />

// Replace lines 297-298:
<Route path="admin/ai/agents" element={<Navigate to="/staff/admin/ai#agents" replace />} />
<Route path="admin/ai/training" element={<Navigate to="/staff/admin/ai#training" replace />} />

// Replace lines 348-349:
<Route path="admin/recommendations" element={<Navigate to="/staff/admin/ai#recommendations" replace />} />
<Route path="admin/semantic-search" element={<Navigate to="/staff/admin/ai#search" replace />} />
```

- [ ] **Step 3: Update AdminSettingsHubPage.tsx**

Replace the "Technology & AI" items array (lines 52-59). Change from 6 items to 2:

```tsx
{
  title: "Technology & AI",
  icon: Cpu,
  items: [
    { label: "AI Settings", path: "/staff/admin/ai", description: "All AI features, models, and controls in one place" },
    { label: "Search Engine", path: "/staff/admin/search-engine", description: "Catalog search backend (PostgreSQL or Elasticsearch)" },
  ],
},
```

- [ ] **Step 4: Remove embedding card from AdminSearchEngineSettingsPage.tsx**

Remove the `Zap` import from lucide-react. Remove `embedding_api_url`, `embedding_model`, `embedding_dimension` from the `SearchEngineConfig` interface and `DEFAULT_SEARCH_ENGINE_CONFIG`. Remove the entire second `<SettingsCard title="Embedding Configuration" icon={Zap}>` block.

- [ ] **Step 5: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | tail -10`
Expected: No errors.

- [ ] **Step 6: Commit**

```bash
cd /opt/l30 && git add frontend/src/routes/AdminRoutes.tsx frontend/src/routes/StaffRoutes.tsx frontend/src/pages/AdminSettingsHubPage.tsx frontend/src/pages/AdminSearchEngineSettingsPage.tsx
git commit -m "feat: consolidate AI routes and settings hub to unified page"
```

---

## Task 9: Delete Old Standalone Pages

Only do this after verifying the unified page works with all sections.

**Files:**
- Delete: `frontend/src/pages/AdminLibraryAgentsPage.tsx`
- Delete: `frontend/src/pages/AdminRecommendationsPage.tsx`
- Delete: `frontend/src/pages/AdminSemanticSearchPage.tsx`

(Keep `AdminTrainingPipelinePage.tsx` -- it was refactored to import from extracted components and may be referenced elsewhere.)

- [ ] **Step 1: Verify the unified page renders all 6 sections**

Run: `cd /opt/l30 && docker compose build frontend && docker compose up -d`

Manually verify:
- `/staff/admin/ai` shows the 6-card dashboard
- Clicking each card opens the correct section with tabs
- Back button returns to dashboard
- Browser back button works
- `/staff/admin/ai/agents` redirects to `/staff/admin/ai#agents`
- `/staff/admin/recommendations` redirects to `/staff/admin/ai#recommendations`
- `/staff/admin/semantic-search` redirects to `/staff/admin/ai#search`
- `/staff/admin/search-engine` still works (no embedding card)

- [ ] **Step 2: Delete old pages**

```bash
cd /opt/l30
git rm frontend/src/pages/AdminLibraryAgentsPage.tsx
git rm frontend/src/pages/AdminRecommendationsPage.tsx
git rm frontend/src/pages/AdminSemanticSearchPage.tsx
```

- [ ] **Step 3: Verify the build still passes**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty 2>&1 | tail -10`
Expected: No errors. If there are import errors, check for remaining references to the deleted files and update them.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add -A
git commit -m "chore: remove old standalone AI settings pages"
```

---

## Task 10: Final Verification and Cleanup

- [ ] **Step 1: Full build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty && npm run build`
Expected: Clean build, no errors, no warnings about missing imports.

- [ ] **Step 2: Accessibility spot-check**

Verify on the running site:
- Tab through the dashboard cards with keyboard only -- focus indicators visible on every card
- Press Enter on a card -- section opens
- Press Escape in a section -- returns to dashboard
- Arrow keys navigate between tabs within a section
- Data locality badges show icon + text (not color-only)
- Skeleton loading placeholders match final card dimensions (no layout shift)
- Screen reader announces card labels and badge status correctly

- [ ] **Step 3: Commit any final fixes**

```bash
cd /opt/l30 && git add -A
git commit -m "fix: final cleanup for unified AI settings page"
```
