# Compliance Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consolidate 7 compliance admin pages into a single dashboard at `/staff/admin/compliance` with status badges, action items, and hash-based section routing.

**Architecture:** Same pattern as the AI Settings page: card-grid dashboard as default view, click a card to open a section (wrapping the old page content in SectionShell), URL hash for bookmarking. Reuses `SectionShell` from the AI settings implementation. New `ComplianceStatusBadge` and `ComplianceStatusCard` components handle the status-first framing.

**Tech Stack:** React, TypeScript, React Router (hash routing), existing AdminShell, SectionShell, lucide-react icons.

**Spec:** `docs/superpowers/specs/2026-04-21-compliance-dashboard-design.md`

---

## File Map

### New Files
| File | Responsibility |
|------|---------------|
| `frontend/src/components/admin/compliance/ComplianceStatusBadge.tsx` | Green/yellow/red badge with icon + text |
| `frontend/src/components/admin/compliance/ComplianceStatusCard.tsx` | Dashboard card with status badge + action items |
| `frontend/src/components/admin/compliance/ComplianceDashboard.tsx` | Card grid landing with status fetching |
| `frontend/src/components/admin/compliance/AuditSection.tsx` | Wraps UnifiedComplianceAuditPage content |
| `frontend/src/components/admin/compliance/CIPASection.tsx` | Wraps AdminCIPACompliancePage content |
| `frontend/src/components/admin/compliance/StateComplianceSection.tsx` | Wraps AdminStateCompliancePage content |
| `frontend/src/components/admin/compliance/LawEnforcementSection.tsx` | Wraps AdminLawEnforcementPage content |
| `frontend/src/components/admin/compliance/BanTrackerSection.tsx` | Wraps AdminBanTrackerPage content |
| `frontend/src/components/admin/compliance/PublicRecordsSection.tsx` | Wraps AdminPublicRecordsPage content |
| `frontend/src/components/admin/compliance/OpsAuditSection.tsx` | Wraps StaffAuditLogPage content |
| `frontend/src/pages/AdminComplianceDashboardPage.tsx` | Unified page: dashboard + hash routing + lazy loading |

### Modified Files
| File | Change |
|------|--------|
| `frontend/src/pages/AdminSettingsHubPage.tsx` | Update Compliance & Legal category |
| `frontend/src/routes/AdminRoutes.tsx` | Replace old routes with redirects |
| `frontend/src/routes/StaffRoutes.tsx` | Add new route, replace old routes with redirects |

### Deleted Files (Task 10, after verification)
| File | Replaced by |
|------|------------|
| `frontend/src/pages/UnifiedComplianceAuditPage.tsx` | AuditSection |
| `frontend/src/pages/AdminCIPACompliancePage.tsx` | CIPASection |
| `frontend/src/pages/AdminStateCompliancePage.tsx` | StateComplianceSection |
| `frontend/src/pages/AdminLawEnforcementPage.tsx` | LawEnforcementSection |
| `frontend/src/pages/AdminBanTrackerPage.tsx` | BanTrackerSection |
| `frontend/src/pages/AdminPublicRecordsPage.tsx` | PublicRecordsSection |

---

## Task 1: ComplianceStatusBadge Component

**Files:**
- Create: `frontend/src/components/admin/compliance/ComplianceStatusBadge.tsx`

- [ ] **Step 1: Create ComplianceStatusBadge**

```tsx
import { CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react'

type ComplianceStatus = 'compliant' | 'attention' | 'action-required' | 'info'

interface ComplianceStatusBadgeProps {
  status: ComplianceStatus
  className?: string
}

const CONFIG: Record<ComplianceStatus, { icon: typeof CheckCircle; label: string; ariaLabel: string; classes: string }> = {
  compliant: {
    icon: CheckCircle,
    label: 'Compliant',
    ariaLabel: 'No issues found',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  attention: {
    icon: AlertTriangle,
    label: 'Needs attention',
    ariaLabel: 'Some items need review',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
  },
  'action-required': {
    icon: AlertCircle,
    label: 'Action required',
    ariaLabel: 'Urgent items need immediate attention',
    classes: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800',
  },
  info: {
    icon: Info,
    label: 'Informational',
    ariaLabel: 'No action needed, view only',
    classes: 'bg-earth-50 text-earth-600 border-earth-200 dark:bg-earth-800/30 dark:text-earth-300 dark:border-earth-700',
  },
}

export type { ComplianceStatus }

export function ComplianceStatusBadge({ status, className = '' }: ComplianceStatusBadgeProps) {
  const { icon: Icon, label, ariaLabel, classes } = CONFIG[status]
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

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'ComplianceStatusBadge' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/compliance/ComplianceStatusBadge.tsx
git commit -m "feat: add ComplianceStatusBadge component"
```

---

## Task 2: ComplianceStatusCard Component

**Files:**
- Create: `frontend/src/components/admin/compliance/ComplianceStatusCard.tsx`

- [ ] **Step 1: Create ComplianceStatusCard**

```tsx
import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { ComplianceStatusBadge, type ComplianceStatus } from './ComplianceStatusBadge'

interface ActionItem {
  label: string
  urgent?: boolean | undefined
}

interface ComplianceStatusCardProps {
  id: string
  icon: ReactNode
  title: string
  description: string
  status: ComplianceStatus
  actionItems: ActionItem[]
  onClick: (id: string) => void
}

export function ComplianceStatusCard({
  id,
  icon,
  title,
  description,
  status,
  actionItems,
  onClick,
}: ComplianceStatusCardProps) {
  return (
    <button
      onClick={() => onClick(id)}
      className="w-full text-left bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-lsc-orange/50 dark:hover:border-lsc-orange/50 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 focus:ring-offset-2 dark:focus:ring-offset-earth-900 group"
      aria-label={`${title}. ${description}. Click to view details.`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg" aria-hidden="true">
            {icon}
          </div>
          <div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h3>
            <ComplianceStatusBadge status={status} className="mt-1" />
          </div>
        </div>
        <ChevronRight
          className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/30 group-hover:text-lsc-orange transition-colors flex-shrink-0 mt-1"
          aria-hidden="true"
        />
      </div>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
        {description}
      </p>
      {actionItems.length > 0 && (
        <div className="flex flex-col gap-1">
          {actionItems.map((item) => (
            <span
              key={item.label}
              className={`text-xs font-medium ${
                item.urgent
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {item.label}
            </span>
          ))}
        </div>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'ComplianceStatusCard' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/compliance/ComplianceStatusCard.tsx
git commit -m "feat: add ComplianceStatusCard component"
```

---

## Task 3: ComplianceDashboard Component

**Files:**
- Create: `frontend/src/components/admin/compliance/ComplianceDashboard.tsx`

- [ ] **Step 1: Create ComplianceDashboard**

The dashboard fetches lightweight status from existing endpoints using `Promise.allSettled`. Each card's status is computed from the API response.

```tsx
import { useEffect, useState } from 'react'
import {
  Shield, Monitor, MapPin, Scale, ShieldAlert, FileText, ClipboardCheck,
} from 'lucide-react'
import { API_BASE } from '@/api/types'
import { useAuth } from '@/contexts/AuthContext'
import { getDashboard } from '@/api/unified-compliance-api'
import { ComplianceStatusCard } from './ComplianceStatusCard'
import type { ComplianceStatus } from './ComplianceStatusBadge'

export type SectionId = 'audit' | 'cipa' | 'state' | 'law-enforcement' | 'ban-tracker' | 'public-records' | 'ops-audit'

interface DashboardData {
  // Compliance overview
  openViolations: number
  unresolvedIncidents: number
  overallScore: number
  // CIPA
  filteringRate: number
  pendingBypasses: number
  overtimeSessions: number
  // State
  overdueReports: number
  nextDeadline: string | null
  // Law enforcement
  openLERequests: number
  pastDueLERequests: number
  // Ban tracker
  activeChallenges: number
  catalogMatches: number
  // Public records
  openPRRequests: number
  overduePRRequests: number
}

const EMPTY: DashboardData = {
  openViolations: 0, unresolvedIncidents: 0, overallScore: 100,
  filteringRate: 100, pendingBypasses: 0, overtimeSessions: 0,
  overdueReports: 0, nextDeadline: null,
  openLERequests: 0, pastDueLERequests: 0,
  activeChallenges: 0, catalogMatches: 0,
  openPRRequests: 0, overduePRRequests: 0,
}

interface ComplianceDashboardProps {
  onSelectSection: (id: SectionId) => void
}

async function fetchJson(url: string, token: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

export function ComplianceDashboard({ onSelectSection }: ComplianceDashboardProps) {
  const { token } = useAuth()
  const [data, setData] = useState<DashboardData>(EMPTY)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) return
    const load = async () => {
      const d = { ...EMPTY }
      const results = await Promise.allSettled([
        getDashboard(),
        fetchJson(`${API_BASE}/cipa/dashboard`, token),
        fetchJson(`${API_BASE}/state-compliance/deadlines?days_ahead=90`, token),
        fetchJson(`${API_BASE}/law-enforcement/stats`, token),
        fetchJson(`${API_BASE}/ban-tracker/reports/stats`, token),
        fetchJson(`${API_BASE}/public-records/stats`, token),
      ])

      if (results[0].status === 'fulfilled') {
        const r = results[0].value
        d.openViolations = r.open_violations ?? 0
        d.unresolvedIncidents = r.unresolved_incidents ?? 0
        d.overallScore = r.overall_score ?? 100
      }
      if (results[1].status === 'fulfilled') {
        const r = results[1].value
        d.filteringRate = r.filtering_enabled_rate ?? 100
        d.pendingBypasses = r.active_bypasses ?? 0
        d.overtimeSessions = r.overtime_sessions ?? 0
      }
      if (results[2].status === 'fulfilled') {
        const deadlines = results[2].value
        if (Array.isArray(deadlines) && deadlines.length > 0) {
          const overdue = deadlines.filter((dl: { days_until_due: number }) => dl.days_until_due < 0)
          d.overdueReports = overdue.length
          d.nextDeadline = deadlines[0]?.due_date ?? null
        }
      }
      if (results[3].status === 'fulfilled') {
        const r = results[3].value
        d.openLERequests = r.open ?? r.pending ?? 0
        d.pastDueLERequests = r.overdue ?? 0
      }
      if (results[4].status === 'fulfilled') {
        const r = results[4].value
        d.activeChallenges = r.active_challenges ?? r.challenged ?? 0
        d.catalogMatches = r.catalog_matches ?? 0
      }
      if (results[5].status === 'fulfilled') {
        const r = results[5].value
        d.openPRRequests = (r.pending ?? 0) + (r.in_progress ?? 0)
        d.overduePRRequests = r.overdue ?? 0
      }
      setData(d)
      setLoading(false)
    }
    void load()
  }, [token])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading compliance dashboard">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-52 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
        ))}
      </div>
    )
  }

  function auditStatus(): ComplianceStatus {
    if (data.openViolations > 0) return data.overallScore < 70 ? 'action-required' : 'attention'
    return 'compliant'
  }
  function cipaStatus(): ComplianceStatus {
    if (data.filteringRate < 80) return 'action-required'
    if (data.filteringRate < 95 || data.pendingBypasses > 0) return 'attention'
    return 'compliant'
  }
  function stateStatus(): ComplianceStatus {
    if (data.overdueReports > 0) return 'action-required'
    if (data.nextDeadline) return 'attention'
    return 'compliant'
  }
  function leStatus(): ComplianceStatus {
    if (data.pastDueLERequests > 0) return 'action-required'
    if (data.openLERequests > 0) return 'attention'
    return 'compliant'
  }
  function banStatus(): ComplianceStatus {
    if (data.activeChallenges > 0) return 'attention'
    return 'compliant'
  }
  function prStatus(): ComplianceStatus {
    if (data.overduePRRequests > 0) return 'action-required'
    if (data.openPRRequests > 0) return 'attention'
    return 'compliant'
  }

  const cards: {
    id: SectionId
    icon: React.ReactNode
    title: string
    description: string
    status: ComplianceStatus
    actionItems: { label: string; urgent?: boolean | undefined }[]
  }[] = [
    {
      id: 'audit',
      icon: <Shield className="w-5 h-5 text-lsc-orange" />,
      title: 'Compliance Overview',
      description: 'Cross-regulation compliance overview. Shows where your library stands across all requirements.',
      status: auditStatus(),
      actionItems: [
        ...(data.openViolations > 0 ? [{ label: `${data.openViolations} open violation${data.openViolations !== 1 ? 's' : ''}`, urgent: true }] : []),
        ...(data.unresolvedIncidents > 0 ? [{ label: `${data.unresolvedIncidents} unresolved incident${data.unresolvedIncidents !== 1 ? 's' : ''}` }] : []),
      ],
    },
    {
      id: 'cipa',
      icon: <Monitor className="w-5 h-5 text-lsc-orange" />,
      title: 'Internet Filtering (CIPA)',
      description: "Internet filtering for children's safety. Required for E-Rate funding.",
      status: cipaStatus(),
      actionItems: [
        ...(data.pendingBypasses > 0 ? [{ label: `${data.pendingBypasses} bypass request${data.pendingBypasses !== 1 ? 's' : ''} pending` }] : []),
        ...(data.overtimeSessions > 0 ? [{ label: `${data.overtimeSessions} overtime session${data.overtimeSessions !== 1 ? 's' : ''}` }] : []),
      ],
    },
    {
      id: 'state',
      icon: <MapPin className="w-5 h-5 text-lsc-orange" />,
      title: 'State Reporting',
      description: 'State library reporting requirements. Tracks deadlines and submissions so nothing slips through.',
      status: stateStatus(),
      actionItems: [
        ...(data.overdueReports > 0 ? [{ label: `${data.overdueReports} report${data.overdueReports !== 1 ? 's' : ''} overdue`, urgent: true }] : []),
        ...(data.nextDeadline ? [{ label: `Next deadline: ${data.nextDeadline}` }] : []),
      ],
    },
    {
      id: 'law-enforcement',
      icon: <Scale className="w-5 h-5 text-lsc-orange" />,
      title: 'Law Enforcement Requests',
      description: 'Track and respond to law enforcement requests for patron records. Every request is logged.',
      status: leStatus(),
      actionItems: [
        ...(data.pastDueLERequests > 0 ? [{ label: `${data.pastDueLERequests} past response deadline`, urgent: true }] : []),
        ...(data.openLERequests > 0 ? [{ label: `${data.openLERequests} open request${data.openLERequests !== 1 ? 's' : ''}` }] : []),
      ],
    },
    {
      id: 'ban-tracker',
      icon: <ShieldAlert className="w-5 h-5 text-lsc-orange" />,
      title: 'Book Challenge Tracker',
      description: "Track book challenges, bans, and your library's response. Public transparency page included.",
      status: banStatus(),
      actionItems: [
        ...(data.activeChallenges > 0 ? [{ label: `${data.activeChallenges} active challenge${data.activeChallenges !== 1 ? 's' : ''}` }] : []),
        ...(data.catalogMatches > 0 ? [{ label: `${data.catalogMatches} catalog match${data.catalogMatches !== 1 ? 'es' : ''}` }] : []),
      ],
    },
    {
      id: 'public-records',
      icon: <FileText className="w-5 h-5 text-lsc-orange" />,
      title: 'Public Records Requests',
      description: 'Manage public records requests. Track deadlines and maintain response documentation.',
      status: prStatus(),
      actionItems: [
        ...(data.overduePRRequests > 0 ? [{ label: `${data.overduePRRequests} past due date`, urgent: true }] : []),
        ...(data.openPRRequests > 0 ? [{ label: `${data.openPRRequests} open request${data.openPRRequests !== 1 ? 's' : ''}` }] : []),
      ],
    },
    {
      id: 'ops-audit',
      icon: <ClipboardCheck className="w-5 h-5 text-lsc-orange" />,
      title: 'Operations Audit',
      description: 'Who did what and when. Searchable activity trail for board questions and internal review.',
      status: 'info' as ComplianceStatus,
      actionItems: [],
    },
  ]

  return (
    <nav aria-label="Compliance sections">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((card) => (
          <ComplianceStatusCard
            key={card.id}
            id={card.id}
            icon={card.icon}
            title={card.title}
            description={card.description}
            status={card.status}
            actionItems={card.actionItems}
            onClick={onSelectSection as (id: string) => void}
          />
        ))}
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'ComplianceDashboard' | head -10`
Expected: No errors (or only errors about not-yet-imported unified-compliance-api, which will resolve).

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/compliance/
git commit -m "feat: add ComplianceDashboard with status cards and action items"
```

---

## Task 4: Build 7 Section Wrappers

Each section wrapper ports data-fetching from the old standalone page into a `SectionShell`-based component. Same pattern as the AI settings sections.

**Files:**
- Create: `frontend/src/components/admin/compliance/AuditSection.tsx`
- Create: `frontend/src/components/admin/compliance/CIPASection.tsx`
- Create: `frontend/src/components/admin/compliance/StateComplianceSection.tsx`
- Create: `frontend/src/components/admin/compliance/LawEnforcementSection.tsx`
- Create: `frontend/src/components/admin/compliance/BanTrackerSection.tsx`
- Create: `frontend/src/components/admin/compliance/PublicRecordsSection.tsx`
- Create: `frontend/src/components/admin/compliance/OpsAuditSection.tsx`

Each section wrapper follows this pattern:
1. Accept `onBack: () => void` prop
2. Port data-fetching and state from the old standalone page
3. Render `SectionShell` from `../ai-settings/SectionShell` with appropriate title, description, and tabs
4. For single-view pages (no tabs), use a SectionShell with a single tab

- [ ] **Step 1: Create AuditSection.tsx**

Port data-fetching from `UnifiedComplianceAuditPage.tsx`. That page has 5 inline tabs (overview, violations, incidents, audit-trail, reports) and uses `getDashboard`/`runComplianceScan` from `@/api/unified-compliance-api`. The page also has an inline `ScoreRing` component.

Render `SectionShell` with tabs:
- `{ id: 'overview', label: 'Overview', icon: Shield }`
- `{ id: 'violations', label: 'Violations', icon: AlertTriangle }`
- `{ id: 'incidents', label: 'Incidents', icon: AlertCircle }`
- `{ id: 'audit-trail', label: 'Audit Trail', icon: ClipboardCheck }`
- `{ id: 'reports', label: 'Reports', icon: FileBarChart }`

Section title: "Compliance Overview"
Section description: "Cross-regulation compliance overview. Shows where your library stands across all requirements."

The tab content is currently inline in the old page (not extracted into components). Port the tab content directly into the section wrapper's render function, switching on `activeTab`.

- [ ] **Step 2: Create CIPASection.tsx**

Port from `AdminCIPACompliancePage.tsx` (520 lines, single view, no tabs). Uses `fetch` with `API_BASE` for CIPA endpoints (`/cipa/dashboard`, `/cipa/sessions/active`, `/cipa/bypass`, etc.).

Render `SectionShell` with a single tab:
- `{ id: 'dashboard', label: 'Dashboard', icon: Monitor }`

Section title: "Internet Filtering (CIPA)"
Section description: "Internet filtering for children's safety. Required for E-Rate funding."

Port the entire page's state, effects, and JSX into this component. Drop the auth guard and navigation logic.

- [ ] **Step 3: Create StateComplianceSection.tsx**

Port from `AdminStateCompliancePage.tsx` (503 lines, single view). Uses `fetch` with `API_BASE` for state compliance endpoints (`/state-compliance/states`, `/state-compliance/deadlines`, `/state-compliance/alerts`, etc.).

Render `SectionShell` with a single tab:
- `{ id: 'management', label: 'Management', icon: MapPin }`

Section title: "State Reporting"
Section description: "State library reporting requirements. Tracks deadlines and submissions so nothing slips through."

- [ ] **Step 4: Create LawEnforcementSection.tsx**

Port from `AdminLawEnforcementPage.tsx` (601 lines, single view with detail panel). Uses `fetch` with `API_BASE` for law enforcement endpoints. Also imports components from `@/components/law-enforcement/` (CreateRequestModal, WorkflowActionModal, DetailPanel).

Render `SectionShell` with a single tab:
- `{ id: 'requests', label: 'Requests', icon: Scale }`

Section title: "Law Enforcement Requests"
Section description: "Track and respond to law enforcement requests for patron records. Every request is logged."

- [ ] **Step 5: Create BanTrackerSection.tsx**

Port from `AdminBanTrackerPage.tsx` (591 lines, 3 tabs). Uses `api` from `@/lib/api-client` with `API_BASE` for ban tracker endpoints. Already has extracted tab components: `MatchesTab`, `AllReportsTab`, `LetterTemplatesTab` from `@/components/ban-tracker/`.

Render `SectionShell` with 3 tabs:
- `{ id: 'matches', label: 'Catalog Matches', icon: ShieldAlert }`
- `{ id: 'all', label: 'All Reports', icon: BookOpen }`
- `{ id: 'templates', label: 'Letter Templates', icon: FileText }`

Section title: "Book Challenge Tracker"
Section description: "Track book challenges, bans, and your library's response. Public transparency page included."

Port data-fetching (stats, matches, reports, templates, sync status, alert counts) and CRUD handlers (create report, delete template, sync, mark alerts seen).

- [ ] **Step 6: Create PublicRecordsSection.tsx**

Port from `AdminPublicRecordsPage.tsx` (569 lines, single view). Uses `fetch` with `API_BASE` for public records endpoints.

Render `SectionShell` with a single tab:
- `{ id: 'requests', label: 'Requests', icon: FileText }`

Section title: "Public Records Requests"
Section description: "Manage public records requests. Track deadlines and maintain response documentation."

- [ ] **Step 7: Create OpsAuditSection.tsx**

Port from `StaffAuditLogPage.tsx` (547 lines, single view). Uses `getStaffAuditLogs` from the existing API. Has filters (staff email, action, date range) and pagination.

Render `SectionShell` with a single tab:
- `{ id: 'logs', label: 'Activity Log', icon: ClipboardCheck }`

Section title: "Operations Audit"
Section description: "Who did what and when. Searchable activity trail for board questions and internal review."

- [ ] **Step 8: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'compliance/' | head -20`
Expected: No errors in compliance components.

- [ ] **Step 9: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/compliance/
git commit -m "feat: add 7 section wrappers for compliance dashboard"
```

---

## Task 5: AdminComplianceDashboardPage

**Files:**
- Create: `frontend/src/pages/AdminComplianceDashboardPage.tsx`

- [ ] **Step 1: Create the unified page**

Same pattern as `AdminAISettingsPage.tsx`: reads URL hash, shows dashboard or lazy-loaded section.

```tsx
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Shield, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import { ComplianceDashboard, type SectionId } from '../components/admin/compliance/ComplianceDashboard'

const AuditSection = lazy(() =>
  import('../components/admin/compliance/AuditSection').then(m => ({ default: m.AuditSection }))
)
const CIPASection = lazy(() =>
  import('../components/admin/compliance/CIPASection').then(m => ({ default: m.CIPASection }))
)
const StateComplianceSection = lazy(() =>
  import('../components/admin/compliance/StateComplianceSection').then(m => ({ default: m.StateComplianceSection }))
)
const LawEnforcementSection = lazy(() =>
  import('../components/admin/compliance/LawEnforcementSection').then(m => ({ default: m.LawEnforcementSection }))
)
const BanTrackerSection = lazy(() =>
  import('../components/admin/compliance/BanTrackerSection').then(m => ({ default: m.BanTrackerSection }))
)
const PublicRecordsSection = lazy(() =>
  import('../components/admin/compliance/PublicRecordsSection').then(m => ({ default: m.PublicRecordsSection }))
)
const OpsAuditSection = lazy(() =>
  import('../components/admin/compliance/OpsAuditSection').then(m => ({ default: m.OpsAuditSection }))
)

const VALID_SECTIONS: SectionId[] = ['audit', 'cipa', 'state', 'law-enforcement', 'ban-tracker', 'public-records', 'ops-audit']

function parseSectionFromHash(hash: string): SectionId | null {
  const id = hash.replace('#', '') as SectionId
  return VALID_SECTIONS.includes(id) ? id : null
}

const SectionFallback = () => (
  <div className="flex items-center justify-center h-48">
    <Loader2 className="h-6 w-6 motion-safe:animate-spin text-lsc-orange" />
  </div>
)

export default function AdminComplianceDashboardPage() {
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
    audit: <AuditSection onBack={handleBack} />,
    cipa: <CIPASection onBack={handleBack} />,
    state: <StateComplianceSection onBack={handleBack} />,
    'law-enforcement': <LawEnforcementSection onBack={handleBack} />,
    'ban-tracker': <BanTrackerSection onBack={handleBack} />,
    'public-records': <PublicRecordsSection onBack={handleBack} />,
    'ops-audit': <OpsAuditSection onBack={handleBack} />,
  }

  return (
    <AdminShell
      title="Compliance Dashboard"
      {...(!activeSection && { subtitle: 'All compliance requirements, deadlines, and action items in one place' })}
      {...(!activeSection && { icon: <Shield className="h-8 w-8" /> })}
      maxWidth="max-w-6xl"
    >
      {activeSection ? (
        <Suspense fallback={<SectionFallback />}>
          {sectionMap[activeSection]}
        </Suspense>
      ) : (
        <ComplianceDashboard onSelectSection={handleSelectSection} />
      )}
    </AdminShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'ComplianceDashboardPage' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminComplianceDashboardPage.tsx
git commit -m "feat: add AdminComplianceDashboardPage with hash-based section routing"
```

---

## Task 6: Update Routes and Settings Hub

**Files:**
- Modify: `frontend/src/routes/AdminRoutes.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`
- Modify: `frontend/src/pages/AdminSettingsHubPage.tsx`

- [ ] **Step 1: Update AdminRoutes.tsx**

Add `Navigate` import if not present. Add `AdminComplianceDashboardPage` lazy import. Add new route for `/staff/admin/compliance`. Replace lines 136-142 (old compliance routes) with the new route + redirects:

```tsx
const AdminComplianceDashboardPage = lazy(() => import('../pages/AdminComplianceDashboardPage'))

// New route:
<Route path="compliance" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminComplianceDashboardPage /></AdminAuth></RequireFeature>} />

// Redirects (replace old routes):
<Route path="unified-compliance" element={<Navigate to="/staff/admin/compliance#audit" replace />} />
<Route path="cipa" element={<Navigate to="/staff/admin/compliance#cipa" replace />} />
<Route path="state-compliance" element={<Navigate to="/staff/admin/compliance#state" replace />} />
<Route path="law-enforcement" element={<Navigate to="/staff/admin/compliance#law-enforcement" replace />} />
<Route path="ban-tracker" element={<Navigate to="/staff/admin/compliance#ban-tracker" replace />} />
<Route path="public-records" element={<Navigate to="/staff/admin/compliance#public-records" replace />} />
```

Keep the `legal` route as-is (line 136).

Remove lazy imports for: `UnifiedComplianceAuditPage`, `AdminCIPACompliancePage`, `AdminStateCompliancePage`, `AdminLawEnforcementPage`, `AdminBanTrackerPage`, `AdminPublicRecordsPage`.

- [ ] **Step 2: Update StaffRoutes.tsx**

Same pattern. Add lazy import for `AdminComplianceDashboardPage`. Add new route. Replace lines 333-339 with redirects. Also add redirect for audit logs:

```tsx
<Route path="admin/compliance" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminComplianceDashboardPage /></AdminAuth></RequireFeature>} />

// Redirects:
<Route path="admin/unified-compliance" element={<Navigate to="/staff/admin/compliance#audit" replace />} />
<Route path="admin/cipa" element={<Navigate to="/staff/admin/compliance#cipa" replace />} />
<Route path="admin/state-compliance" element={<Navigate to="/staff/admin/compliance#state" replace />} />
<Route path="admin/law-enforcement" element={<Navigate to="/staff/admin/compliance#law-enforcement" replace />} />
<Route path="admin/ban-tracker" element={<Navigate to="/staff/admin/compliance#ban-tracker" replace />} />
<Route path="admin/public-records" element={<Navigate to="/staff/admin/compliance#public-records" replace />} />
```

Keep the `admin/legal` route as-is. Keep the `audit-logs` route as-is (non-admin staff may use it).

Remove lazy imports for the old pages.

- [ ] **Step 3: Update AdminSettingsHubPage.tsx**

Replace the "Compliance & Legal" items:

```tsx
{
  title: "Compliance & Legal",
  icon: Shield,
  items: [
    { label: "Compliance Dashboard", path: "/staff/admin/compliance", description: "All compliance requirements, deadlines, and action items in one place" },
    { label: "Legal Resources", path: "/staff/admin/legal", description: "Legal aid clinics, providers, forms, and guides for patrons" },
  ],
},
```

Move the Legal Resources entry to "Content & Programs" section:

```tsx
{ label: "Legal Resources", path: "/staff/admin/legal", description: "Legal aid clinics, providers, forms, and guides for patrons" },
```

- [ ] **Step 4: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'AdminRoutes|StaffRoutes|SettingsHub|ComplianceDashboard' | head -10`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
cd /opt/l30 && git add frontend/src/routes/AdminRoutes.tsx frontend/src/routes/StaffRoutes.tsx frontend/src/pages/AdminSettingsHubPage.tsx
git commit -m "feat: consolidate compliance routes and settings hub"
```

---

## Task 7: Delete Old Standalone Pages

Only after verifying the unified page works.

**Files:**
- Delete: `frontend/src/pages/UnifiedComplianceAuditPage.tsx`
- Delete: `frontend/src/pages/AdminCIPACompliancePage.tsx`
- Delete: `frontend/src/pages/AdminStateCompliancePage.tsx`
- Delete: `frontend/src/pages/AdminLawEnforcementPage.tsx`
- Delete: `frontend/src/pages/AdminBanTrackerPage.tsx`
- Delete: `frontend/src/pages/AdminPublicRecordsPage.tsx`

(Keep `StaffAuditLogPage.tsx` -- still used by non-admin staff route.)

- [ ] **Step 1: Build and deploy**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d
```

Verify: `/staff/admin/compliance` shows 7-card dashboard. Click each card. Back button works. Old URLs redirect.

- [ ] **Step 2: Delete old pages**

```bash
cd /opt/l30
git rm frontend/src/pages/UnifiedComplianceAuditPage.tsx
git rm frontend/src/pages/AdminCIPACompliancePage.tsx
git rm frontend/src/pages/AdminStateCompliancePage.tsx
git rm frontend/src/pages/AdminLawEnforcementPage.tsx
git rm frontend/src/pages/AdminBanTrackerPage.tsx
git rm frontend/src/pages/AdminPublicRecordsPage.tsx
```

- [ ] **Step 3: Verify build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'Compliance|CIPA|StateCompliance|LawEnforcement|BanTracker|PublicRecords' | head -10`
Expected: No broken imports.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add -A
git commit -m "chore: remove old standalone compliance pages"
```

---

## Task 8: Final Verification

- [ ] **Step 1: Full build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit --pretty && npm run build`
Expected: Clean build.

- [ ] **Step 2: Deploy and verify**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d
```

- [ ] **Step 3: Accessibility spot-check**

- Tab through dashboard cards with keyboard -- focus indicators visible
- Press Enter on a card -- section opens
- Press Escape -- returns to dashboard
- Status badges show icon + text (not color-only)
- Action items show in amber/red text
- Skeleton loading matches final card dimensions

- [ ] **Step 4: Commit any fixes**

```bash
cd /opt/l30 && git add -A
git commit -m "fix: final cleanup for compliance dashboard"
```
