# Outreach & Communications Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Consolidate communication and marketing admin pages into a single dashboard at `/staff/admin/outreach`.
**Architecture:** Same pattern as AI Settings and Compliance dashboards.
**Tech Stack:** React, TypeScript, React Router (hash routing), SectionShell, lucide-react.

**Spec:** `docs/superpowers/specs/2026-04-21-outreach-dashboard-design.md`

---

## File Map

### New Files
| File | Responsibility |
|------|---------------|
| `frontend/src/components/admin/outreach/ChannelBadge.tsx` | Blue/green/orange/purple badge with icon + text |
| `frontend/src/components/admin/outreach/OutreachStatusCard.tsx` | Dashboard card with channel badge + status line |
| `frontend/src/components/admin/outreach/OutreachDashboard.tsx` | Card grid landing with status fetching via Promise.allSettled |
| `frontend/src/components/admin/outreach/EmailNotificationsSection.tsx` | Wraps AdminEmailNotificationConfigPage content |
| `frontend/src/components/admin/outreach/SMSSection.tsx` | Wraps AdminSMSSettingsPage content |
| `frontend/src/components/admin/outreach/EmailMarketingSection.tsx` | Wraps AdminMailchimpSettingsPage content |
| `frontend/src/components/admin/outreach/MarketingHubSection.tsx` | Wraps MarketingHubPage content |
| `frontend/src/components/admin/outreach/CampaignsSection.tsx` | Wraps MarketingCampaignsPage content |
| `frontend/src/components/admin/outreach/EventMarketingSection.tsx` | Wraps EventMarketingDashboard content |
| `frontend/src/pages/AdminOutreachDashboardPage.tsx` | Unified page: dashboard + hash routing + lazy loading |

### Modified Files
| File | Change |
|------|--------|
| `frontend/src/pages/AdminSettingsHubPage.tsx` | Replace "Marketing & Outreach" + "Communication" with single "Outreach & Communications" entry; move Meta Tags + Social Sharing to "Web & SEO"; move Personalization to Library Operations |
| `frontend/src/routes/AdminRoutes.tsx` | Add outreach route, replace old routes with redirects |
| `frontend/src/routes/StaffRoutes.tsx` | Add outreach route, replace old routes with redirects |

### Deleted Files (Task 7, after verification)
| File | Replaced by |
|------|------------|
| `frontend/src/pages/AdminEmailNotificationConfigPage.tsx` | EmailNotificationsSection |
| `frontend/src/pages/AdminSMSSettingsPage.tsx` | SMSSection |
| `frontend/src/pages/AdminMailchimpSettingsPage.tsx` | EmailMarketingSection |
| `frontend/src/pages/MarketingHubPage.tsx` | MarketingHubSection |
| `frontend/src/pages/MarketingCampaignsPage.tsx` | CampaignsSection |

### Files That Stay (just move categories in Settings Hub)
| File | Why |
|------|-----|
| `frontend/src/pages/AdminMetaTagsPage.tsx` | Moves to Web & SEO, keeps its own route |
| `frontend/src/pages/AdminSocialSharingPage.tsx` | Moves to Web & SEO, keeps its own route |
| `frontend/src/pages/AdminPersonalizationConfigPage.tsx` | Moves to Library Operations, keeps its own route |
| `frontend/src/components/EventMarketingDashboard.tsx` | Already a component, wraps into EventMarketingSection |

---

## Task 1: ChannelBadge Component

**Files:**
- Create: `frontend/src/components/admin/outreach/ChannelBadge.tsx`

- [ ] **Step 1: Create ChannelBadge**

Unlike ComplianceStatusBadge (which has health states), ChannelBadge identifies the communication channel type. Four channel types, each with color + icon + text (never color alone for a11y).

```tsx
import { Mail, MessageSquare, Megaphone, Sparkles } from 'lucide-react'

type ChannelType = 'email' | 'sms' | 'campaign' | 'ai'

interface ChannelBadgeProps {
  channel: ChannelType
  className?: string
}

const CONFIG: Record<ChannelType, { icon: typeof Mail; label: string; classes: string }> = {
  email: {
    icon: Mail,
    label: 'Email channel',
    classes: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800',
  },
  sms: {
    icon: MessageSquare,
    label: 'Text message channel',
    classes: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
  },
  campaign: {
    icon: Megaphone,
    label: 'Campaign tool',
    classes: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800',
  },
  ai: {
    icon: Sparkles,
    label: 'AI-powered tool',
    classes: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800',
  },
}

export type { ChannelType }

export function ChannelBadge({ channel, className = '' }: ChannelBadgeProps) {
  const { icon: Icon, label, classes } = CONFIG[channel]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border rounded-full ${classes} ${className}`}
      aria-label={label}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {label}
    </span>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'ChannelBadge' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/outreach/ChannelBadge.tsx
git commit -m "feat: add ChannelBadge component for outreach dashboard"
```

---

## Task 2: OutreachStatusCard Component

**Files:**
- Create: `frontend/src/components/admin/outreach/OutreachStatusCard.tsx`

- [ ] **Step 1: Create OutreachStatusCard**

Same visual structure as ComplianceStatusCard but uses ChannelBadge instead of ComplianceStatusBadge, and shows a status line (text string like "Active", "Not configured", "3 types enabled") instead of action items.

```tsx
import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { ChannelBadge, type ChannelType } from './ChannelBadge'

interface OutreachStatusCardProps {
  id: string
  icon: ReactNode
  title: string
  description: string
  channel: ChannelType
  statusLine: string | null
  statusError?: boolean
  onClick: (id: string) => void
}

export function OutreachStatusCard({
  id,
  icon,
  title,
  description,
  channel,
  statusLine,
  statusError,
  onClick,
}: OutreachStatusCardProps) {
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
            <ChannelBadge channel={channel} className="mt-1" />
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
      {statusLine && (
        <span className={`text-xs font-medium ${
          statusError
            ? 'text-lsc-dark/40 dark:text-lsc-cream/40'
            : 'text-lsc-dark/60 dark:text-lsc-cream/60'
        }`}>
          {statusLine}
        </span>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'OutreachStatusCard' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/outreach/OutreachStatusCard.tsx
git commit -m "feat: add OutreachStatusCard component for outreach dashboard"
```

---

## Task 3: OutreachDashboard Component

**Files:**
- Create: `frontend/src/components/admin/outreach/OutreachDashboard.tsx`

- [ ] **Step 1: Create OutreachDashboard**

Fetches lightweight status from existing endpoints using `Promise.allSettled`. Cards are split into two visual groups with headings: "Direct Messaging" (3 cards) and "Campaigns & Promotion" (3 cards).

```tsx
import { useEffect, useState } from 'react'
import {
  Mail, MessageSquare, Send, Sparkles, Megaphone, CalendarDays,
} from 'lucide-react'
import { API_BASE } from '@/api/types'
import { useAuth } from '@/contexts/AuthContext'
import { OutreachStatusCard } from './OutreachStatusCard'
import type { ChannelType } from './ChannelBadge'

export type SectionId = 'email-notifications' | 'sms' | 'email-marketing' | 'marketing-hub' | 'campaigns' | 'event-marketing'

interface OutreachDashboardProps {
  onSelectSection: (id: SectionId) => void
}

interface StatusData {
  notificationsEnabled: boolean | null
  enabledNotifTypes: number | null
  smsProviderEnabled: boolean | null
  mailchimpConnected: boolean | null
  sendgridConnected: boolean | null
  savedContentCount: number | null
  activeEventCampaigns: number | null
}

const EMPTY: StatusData = {
  notificationsEnabled: null,
  enabledNotifTypes: null,
  smsProviderEnabled: null,
  mailchimpConnected: null,
  sendgridConnected: null,
  savedContentCount: null,
  activeEventCampaigns: null,
}

async function fetchJson(url: string, token: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

export function OutreachDashboard({ onSelectSection }: OutreachDashboardProps) {
  const { token } = useAuth()
  const [data, setData] = useState<StatusData>(EMPTY)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) return
    const load = async () => {
      const d = { ...EMPTY }
      const results = await Promise.allSettled([
        fetchJson(`${API_BASE}/configuration/notification_settings`, token),
        fetchJson(`${API_BASE}/sms/config`, token),
        fetchJson(`${API_BASE}/configuration/email_marketing`, token),
        fetchJson(`${API_BASE}/marketing-hub/content?limit=1`, token),
        fetchJson(`${API_BASE}/event-marketing/campaigns`, token),
      ])

      if (results[0].status === 'fulfilled') {
        const r = results[0].value
        const cfg = r.value ?? r
        d.notificationsEnabled = cfg.notifications_enabled ?? false
        let count = 0
        if (cfg.courtesy_notice_enabled) count++
        if (cfg.overdue_notice_enabled) count++
        if (cfg.hold_notification_enabled) count++
        if (cfg.event_reminder_enabled) count++
        if (cfg.predue_notice_enabled) count++
        if (cfg.auto_renewal_notice_enabled) count++
        d.enabledNotifTypes = count
      }
      if (results[1].status === 'fulfilled') {
        const r = results[1].value
        d.smsProviderEnabled = r.provider_enabled ?? false
      }
      if (results[2].status === 'fulfilled') {
        const r = results[2].value
        const cfg = r.value ?? r
        d.mailchimpConnected = !!(cfg.mailchimp_api_key)
        d.sendgridConnected = !!(cfg.sendgrid_api_key)
      }
      if (results[3].status === 'fulfilled') {
        const r = results[3].value
        d.savedContentCount = r.total ?? (Array.isArray(r) ? r.length : 0)
      }
      if (results[4].status === 'fulfilled') {
        const r = results[4].value
        const campaigns = Array.isArray(r) ? r : (r.campaigns ?? [])
        d.activeEventCampaigns = campaigns.filter(
          (c: { status?: string }) => c.status === 'active' || c.status === 'scheduled'
        ).length
      }
      setData(d)
      setLoading(false)
    }
    void load()
  }, [token])

  if (loading) {
    return (
      <div aria-busy="true" aria-label="Loading outreach dashboard">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  function emailStatus(): string | null {
    if (data.notificationsEnabled === null) return 'Could not load status'
    if (!data.notificationsEnabled) return 'Notifications OFF'
    return `Notifications ON -- ${data.enabledNotifTypes ?? 0} of 6 types enabled`
  }

  function smsStatus(): string | null {
    if (data.smsProviderEnabled === null) return 'Could not load status'
    return data.smsProviderEnabled ? 'Provider enabled' : 'Provider not configured'
  }

  function emailMarketingStatus(): string | null {
    if (data.mailchimpConnected === null) return 'Could not load status'
    const parts: string[] = []
    parts.push(data.mailchimpConnected ? 'Mailchimp connected' : 'Mailchimp not connected')
    parts.push(data.sendgridConnected ? 'SendGrid configured' : 'SendGrid not configured')
    return parts.join(' -- ')
  }

  function hubStatus(): string | null {
    if (data.savedContentCount === null) return 'Could not load status'
    return `${data.savedContentCount} saved item${data.savedContentCount !== 1 ? 's' : ''}`
  }

  function eventStatus(): string | null {
    if (data.activeEventCampaigns === null) return 'Could not load status'
    return `${data.activeEventCampaigns} active campaign${data.activeEventCampaigns !== 1 ? 's' : ''}`
  }

  type CardDef = {
    id: SectionId
    icon: React.ReactNode
    title: string
    description: string
    channel: ChannelType
    statusLine: string | null
    statusError: boolean
  }

  const directMessaging: CardDef[] = [
    {
      id: 'email-notifications',
      icon: <Mail className="w-5 h-5 text-lsc-orange" />,
      title: 'Email Notifications',
      description: 'Controls what emails patrons get -- due date reminders, hold alerts, event reminders. You set the rules, patrons set their preferences.',
      channel: 'email',
      statusLine: emailStatus(),
      statusError: data.notificationsEnabled === null,
    },
    {
      id: 'sms',
      icon: <MessageSquare className="w-5 h-5 text-lsc-orange" />,
      title: 'SMS Settings',
      description: 'Text message notifications for patrons who prefer texts. Includes quiet hours so you never wake anyone up.',
      channel: 'sms',
      statusLine: smsStatus(),
      statusError: data.smsProviderEnabled === null,
    },
    {
      id: 'email-marketing',
      icon: <Send className="w-5 h-5 text-lsc-orange" />,
      title: 'Email Marketing (Mailchimp)',
      description: 'Connect to Mailchimp for newsletters and bulk email. Also configures SendGrid for transactional mail delivery.',
      channel: 'email',
      statusLine: emailMarketingStatus(),
      statusError: data.mailchimpConnected === null,
    },
  ]

  const campaignTools: CardDef[] = [
    {
      id: 'marketing-hub',
      icon: <Sparkles className="w-5 h-5 text-lsc-orange" />,
      title: 'Marketing Hub',
      description: 'Generate marketing copy, social posts, and newsletter content with AI. Save and reuse what works.',
      channel: 'ai',
      statusLine: hubStatus(),
      statusError: data.savedContentCount === null,
    },
    {
      id: 'campaigns',
      icon: <Megaphone className="w-5 h-5 text-lsc-orange" />,
      title: 'Marketing Campaigns',
      description: 'Create and manage email campaigns, track subscribers, and measure what resonates.',
      channel: 'campaign',
      statusLine: null,
      statusError: false,
    },
    {
      id: 'event-marketing',
      icon: <CalendarDays className="w-5 h-5 text-lsc-orange" />,
      title: 'Event Marketing',
      description: 'Promote upcoming events across channels -- email, social, flyers, calendar feeds. Track which promotions drive attendance.',
      channel: 'campaign',
      statusLine: eventStatus(),
      statusError: data.activeEventCampaigns === null,
    },
  ]

  return (
    <nav aria-label="Outreach settings">
      <h3 className="text-sm font-semibold text-lsc-dark/50 dark:text-lsc-cream/50 uppercase tracking-wide mb-3">
        Direct Messaging
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
        {directMessaging.map((card) => (
          <OutreachStatusCard
            key={card.id}
            id={card.id}
            icon={card.icon}
            title={card.title}
            description={card.description}
            channel={card.channel}
            statusLine={card.statusLine}
            statusError={card.statusError}
            onClick={onSelectSection as (id: string) => void}
          />
        ))}
      </div>
      <h3 className="text-sm font-semibold text-lsc-dark/50 dark:text-lsc-cream/50 uppercase tracking-wide mb-3">
        Campaigns & Promotion
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {campaignTools.map((card) => (
          <OutreachStatusCard
            key={card.id}
            id={card.id}
            icon={card.icon}
            title={card.title}
            description={card.description}
            channel={card.channel}
            statusLine={card.statusLine}
            statusError={card.statusError}
            onClick={onSelectSection as (id: string) => void}
          />
        ))}
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'OutreachDashboard' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/outreach/
git commit -m "feat: add OutreachDashboard with status cards and channel badges"
```

---

## Task 4: Build 6 Section Wrappers

Each section wrapper ports data-fetching from the old standalone page into a `SectionShell`-based component. Same pattern as the AI and Compliance sections.

**Files:**
- Create: `frontend/src/components/admin/outreach/EmailNotificationsSection.tsx`
- Create: `frontend/src/components/admin/outreach/SMSSection.tsx`
- Create: `frontend/src/components/admin/outreach/EmailMarketingSection.tsx`
- Create: `frontend/src/components/admin/outreach/MarketingHubSection.tsx`
- Create: `frontend/src/components/admin/outreach/CampaignsSection.tsx`
- Create: `frontend/src/components/admin/outreach/EventMarketingSection.tsx`

Each section wrapper follows this pattern:
1. Accept `onBack: () => void` prop
2. Port data-fetching and state from the old standalone page
3. Render `SectionShell` from `../ai-settings/SectionShell` with `backLabel="Back to Outreach Dashboard"`
4. For single-view pages (no tabs), use a SectionShell with a single tab

- [ ] **Step 1: Create EmailNotificationsSection.tsx**

Port from `AdminEmailNotificationConfigPage.tsx`. That page uses `useConfigurationSection('notification_settings')` and renders a `SettingsFormPage` with 8 `SettingsCard` items (global toggle, courtesy notices, overdue notices, hold notifications, event reminders, patron defaults, templates, test email + audit trail). It also has a test-email sender and audit trail.

Since the existing page is a single-view `SettingsFormPage` (not tabbed), wrap it in `SectionShell` with a single tab:
- `{ id: 'settings', label: 'Notification Settings', icon: Mail }`

Section title: "Email Notifications"
Section description: "Controls what emails patrons get -- due date reminders, hold alerts, event reminders."

Port all state, hooks, and JSX from the old page. Drop the AdminShell wrapper and auth guard.

- [ ] **Step 2: Create SMSSection.tsx**

Port from `AdminSMSSettingsPage.tsx`. That page has 3 inline tabs (config, templates, stats) using `AdminTabs`. Uses direct `fetch` with `API_BASE` for SMS endpoints.

Render `SectionShell` with 3 tabs:
- `{ id: 'config', label: 'Configuration', icon: Settings }`
- `{ id: 'templates', label: 'Templates', icon: FileText }`
- `{ id: 'stats', label: 'Statistics', icon: BarChart3 }`

Section title: "SMS Settings"
Section description: "Text message notifications for patrons who prefer texts. Includes quiet hours."

Port all state, effects, and tab content from the old page. Drop AdminShell wrapper and auth guard.

- [ ] **Step 3: Create EmailMarketingSection.tsx**

Port from `AdminMailchimpSettingsPage.tsx`. That page uses `useConfigurationSection('email_marketing')` and renders a `SettingsFormPage` with 3 `SettingsCard` items (Mailchimp integration, SendGrid/transactional, email safeguards).

Single-view, wrap in `SectionShell` with a single tab:
- `{ id: 'settings', label: 'Email Marketing Settings', icon: Send }`

Section title: "Email Marketing (Mailchimp)"
Section description: "Mailchimp for newsletters and bulk email, SendGrid for transactional delivery."

- [ ] **Step 4: Create MarketingHubSection.tsx**

Port from `MarketingHubPage.tsx`. That page has 4 tabs (create, history, campaigns, analytics) using inline tab switching. Uses `@tanstack/react-query` for content fetching via `marketing-hub-api`. Also imports `AIContentGenerator` component and uses `StaffLayout` shell.

Render `SectionShell` with 2 tabs (the "campaigns" and "analytics" tabs just link to MarketingCampaignsPage -- in the unified dashboard, skip them and let users navigate to the Campaigns card instead):
- `{ id: 'create', label: 'Create Content', icon: Sparkles }`
- `{ id: 'history', label: 'Saved Content', icon: Clock }`

Section title: "Marketing Hub"
Section description: "Generate marketing copy, social posts, and newsletter content with AI."

Port content generation and saved content management. Drop StaffLayout wrapper. Replace the "campaigns" and "analytics" tab links with a note pointing to the Campaigns card on the dashboard.

- [ ] **Step 5: Create CampaignsSection.tsx**

Port from `MarketingCampaignsPage.tsx`. That page has 4 tabs (campaigns, subscribers, analytics, interests) using inline tab switching. Tab content is rendered via extracted components: `CampaignsTab`, `SubscribersTab`, `AnalyticsTab`, `InterestsTab` from `@/components/marketing/`.

Render `SectionShell` with 4 tabs:
- `{ id: 'campaigns', label: 'Campaigns', icon: Mail }`
- `{ id: 'subscribers', label: 'Subscribers', icon: Users }`
- `{ id: 'analytics', label: 'Analytics', icon: BarChart3 }`
- `{ id: 'interests', label: 'Interest Categories', icon: Tag }`

Section title: "Marketing Campaigns"
Section description: "Create and manage email campaigns, track subscribers, and measure what resonates."

Since tab content is already extracted into components, this is mostly re-rendering them inside SectionShell. Drop AdminShell wrapper and auth guard.

- [ ] **Step 6: Create EventMarketingSection.tsx**

Wrap `EventMarketingDashboard` from `@/components/EventMarketingDashboard`. That component is already self-contained (fetches its own data, has its own tab UI for active/archived campaigns).

Render `SectionShell` with a single tab:
- `{ id: 'dashboard', label: 'Event Campaigns', icon: CalendarDays }`

Section title: "Event Marketing"
Section description: "Promote upcoming events across channels. Track which promotions drive attendance."

Since EventMarketingDashboard is already a component (not a page), render it directly inside SectionShell. Feature-gate behind `events_enabled` check at the card level if needed (the route already gates it).

- [ ] **Step 7: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'outreach/' | head -20`
Expected: No errors in outreach components.

- [ ] **Step 8: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/admin/outreach/
git commit -m "feat: add 6 section wrappers for outreach dashboard"
```

---

## Task 5: AdminOutreachDashboardPage

**Files:**
- Create: `frontend/src/pages/AdminOutreachDashboardPage.tsx`

- [ ] **Step 1: Create the unified page**

Same pattern as `AdminComplianceDashboardPage.tsx`: reads URL hash, shows dashboard or lazy-loaded section.

```tsx
import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Megaphone, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import { OutreachDashboard, type SectionId } from '../components/admin/outreach/OutreachDashboard'

const EmailNotificationsSection = lazy(() =>
  import('../components/admin/outreach/EmailNotificationsSection').then(m => ({ default: m.EmailNotificationsSection }))
)
const SMSSection = lazy(() =>
  import('../components/admin/outreach/SMSSection').then(m => ({ default: m.SMSSection }))
)
const EmailMarketingSection = lazy(() =>
  import('../components/admin/outreach/EmailMarketingSection').then(m => ({ default: m.EmailMarketingSection }))
)
const MarketingHubSection = lazy(() =>
  import('../components/admin/outreach/MarketingHubSection').then(m => ({ default: m.MarketingHubSection }))
)
const CampaignsSection = lazy(() =>
  import('../components/admin/outreach/CampaignsSection').then(m => ({ default: m.CampaignsSection }))
)
const EventMarketingSection = lazy(() =>
  import('../components/admin/outreach/EventMarketingSection').then(m => ({ default: m.EventMarketingSection }))
)

const VALID_SECTIONS: SectionId[] = [
  'email-notifications', 'sms', 'email-marketing',
  'marketing-hub', 'campaigns', 'event-marketing',
]

function parseSectionFromHash(hash: string): SectionId | null {
  const id = hash.replace('#', '') as SectionId
  return VALID_SECTIONS.includes(id) ? id : null
}

const SectionFallback = () => (
  <div className="flex items-center justify-center h-48">
    <Loader2 className="h-6 w-6 motion-safe:animate-spin text-lsc-orange" />
  </div>
)

export default function AdminOutreachDashboardPage() {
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
    'email-notifications': <EmailNotificationsSection onBack={handleBack} />,
    sms: <SMSSection onBack={handleBack} />,
    'email-marketing': <EmailMarketingSection onBack={handleBack} />,
    'marketing-hub': <MarketingHubSection onBack={handleBack} />,
    campaigns: <CampaignsSection onBack={handleBack} />,
    'event-marketing': <EventMarketingSection onBack={handleBack} />,
  }

  return (
    <AdminShell
      title="Outreach & Communications"
      {...(!activeSection && { subtitle: 'All patron messaging, campaigns, and promotion tools in one place' })}
      {...(!activeSection && { icon: <Megaphone className="h-8 w-8" /> })}
      maxWidth="max-w-6xl"
    >
      {activeSection ? (
        <Suspense fallback={<SectionFallback />}>
          {sectionMap[activeSection]}
        </Suspense>
      ) : (
        <OutreachDashboard onSelectSection={handleSelectSection} />
      )}
    </AdminShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep 'OutreachDashboardPage' | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminOutreachDashboardPage.tsx
git commit -m "feat: add AdminOutreachDashboardPage with hash-based section routing"
```

---

## Task 6: Update Routes and Settings Hub

**Files:**
- Modify: `frontend/src/routes/AdminRoutes.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`
- Modify: `frontend/src/pages/AdminSettingsHubPage.tsx`

- [ ] **Step 1: Update AdminRoutes.tsx**

Add lazy import:
```tsx
const AdminOutreachDashboardPage = lazy(() => import('../pages/AdminOutreachDashboardPage'))
```

Add new route:
```tsx
<Route path="outreach" element={<AdminAuth><AdminOutreachDashboardPage /></AdminAuth>} />
```

Replace old routes with redirects:
```tsx
<Route path="email-notifications" element={<Navigate to="/staff/admin/outreach#email-notifications" replace />} />
<Route path="sms" element={<Navigate to="/staff/admin/outreach#sms" replace />} />
<Route path="email-marketing" element={<Navigate to="/staff/admin/outreach#email-marketing" replace />} />
<Route path="event-marketing" element={<Navigate to="/staff/admin/outreach#event-marketing" replace />} />
```

Remove lazy imports for: `AdminEmailNotificationConfigPage`, `AdminSMSSettingsPage`, `AdminMailchimpSettingsPage`, `EventMarketingDashboard` (from AdminRoutes only).

- [ ] **Step 2: Update StaffRoutes.tsx**

Add lazy import:
```tsx
const AdminOutreachDashboardPage = lazy(() => import('../pages/AdminOutreachDashboardPage'))
```

Add new route:
```tsx
<Route path="admin/outreach" element={<AdminAuth><AdminOutreachDashboardPage /></AdminAuth>} />
```

Replace old routes with redirects:
```tsx
<Route path="admin/email-notifications" element={<Navigate to="/staff/admin/outreach#email-notifications" replace />} />
<Route path="admin/sms" element={<Navigate to="/staff/admin/outreach#sms" replace />} />
<Route path="admin/email-marketing" element={<Navigate to="/staff/admin/outreach#email-marketing" replace />} />
<Route path="admin/event-marketing" element={<Navigate to="/staff/admin/outreach#event-marketing" replace />} />
<Route path="marketing-hub" element={<Navigate to="/staff/admin/outreach#marketing-hub" replace />} />
<Route path="marketing" element={<Navigate to="/staff/admin/outreach#campaigns" replace />} />
```

Remove lazy imports for: `MarketingCampaignsPage`, `MarketingHubPage`, `AdminEmailNotificationConfigPage`, `AdminSMSSettingsPage`, `AdminMailchimpSettingsPage`, `EventMarketingDashboard` (from StaffRoutes).

- [ ] **Step 3: Update AdminSettingsHubPage.tsx**

Replace the "Marketing & Outreach" category (currently 6 items) with:
```tsx
{
  title: "Outreach & Communications",
  icon: Megaphone,
  items: [
    { label: "Outreach Dashboard", path: "/staff/admin/outreach", description: "All patron messaging, campaigns, and promotion tools" },
  ],
},
```

Remove the "Communication" category entirely (currently 3 items: Email & Notifications, SMS Settings, Personalization).

Move Personalization to "Library Operations":
```tsx
{ label: "Personalization", path: "/staff/admin/personalization", description: "Themes, fonts, and focus modes available to patrons" },
```

Move Meta Tags and Social Sharing to the existing "Web & SEO" category:
```tsx
{
  title: "Web & SEO",
  icon: Globe,
  items: [
    { label: "About Us Page", path: "/staff/admin/about", description: "Public about page content" },
    { label: "Link Health", path: "/staff/admin/link-health", description: "Broken link detection" },
    { label: "Meta Tags / SEO", path: "/staff/admin/meta-tags", description: "Page titles, descriptions, and search engine settings" },
    { label: "Social Sharing", path: "/staff/admin/social-sharing", description: "Share buttons, platform handles, and link tracking" },
  ],
},
```

- [ ] **Step 4: Verify the build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'AdminRoutes|StaffRoutes|SettingsHub|OutreachDashboard' | head -10`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
cd /opt/l30 && git add frontend/src/routes/AdminRoutes.tsx frontend/src/routes/StaffRoutes.tsx frontend/src/pages/AdminSettingsHubPage.tsx
git commit -m "feat: consolidate outreach routes and settings hub categories"
```

---

## Task 7: Delete Old Standalone Pages

Only after verifying the unified page works.

**Files:**
- Delete: `frontend/src/pages/AdminEmailNotificationConfigPage.tsx`
- Delete: `frontend/src/pages/AdminSMSSettingsPage.tsx`
- Delete: `frontend/src/pages/AdminMailchimpSettingsPage.tsx`
- Delete: `frontend/src/pages/MarketingHubPage.tsx`
- Delete: `frontend/src/pages/MarketingCampaignsPage.tsx`

Note: `EventMarketingDashboard.tsx` lives in `components/` (not `pages/`) and is reused by `EventMarketingSection`. Do NOT delete it.

- [ ] **Step 1: Build and deploy**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d
```

Verify: `/staff/admin/outreach` shows 6-card dashboard in 2 groups. Click each card. Back button works. Old URLs redirect.

- [ ] **Step 2: Delete old pages**

```bash
cd /opt/l30
git rm frontend/src/pages/AdminEmailNotificationConfigPage.tsx
git rm frontend/src/pages/AdminSMSSettingsPage.tsx
git rm frontend/src/pages/AdminMailchimpSettingsPage.tsx
git rm frontend/src/pages/MarketingHubPage.tsx
git rm frontend/src/pages/MarketingCampaignsPage.tsx
```

- [ ] **Step 3: Verify build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -E 'EmailNotification|SMSSettings|Mailchimp|MarketingHub|MarketingCampaigns' | head -10`
Expected: No broken imports referencing deleted files.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add -A
git commit -m "chore: remove old standalone outreach pages"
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

- [ ] **Step 3: Functional spot-check**

Navigate to each of these and verify they work:
- `/staff/admin/outreach` -- 6-card dashboard in 2 groups
- `/staff/admin/outreach#email-notifications` -- notification settings load
- `/staff/admin/outreach#sms` -- SMS config/templates/stats tabs work
- `/staff/admin/outreach#email-marketing` -- Mailchimp/SendGrid settings load
- `/staff/admin/outreach#marketing-hub` -- AI content generator works
- `/staff/admin/outreach#campaigns` -- campaigns/subscribers/analytics/interests tabs work
- `/staff/admin/outreach#event-marketing` -- event campaigns load

Old URL redirects:
- `/staff/admin/email-notifications` -> `/staff/admin/outreach#email-notifications`
- `/staff/admin/sms` -> `/staff/admin/outreach#sms`
- `/staff/admin/email-marketing` -> `/staff/admin/outreach#email-marketing`
- `/staff/marketing-hub` -> `/staff/admin/outreach#marketing-hub`
- `/staff/marketing` -> `/staff/admin/outreach#campaigns`
- `/staff/admin/event-marketing` -> `/staff/admin/outreach#event-marketing`

Pages that should still work at their own URLs:
- `/staff/admin/meta-tags` -- now in Web & SEO category
- `/staff/admin/social-sharing` -- now in Web & SEO category
- `/staff/admin/personalization` -- now in Library Operations

Settings Hub check:
- "Marketing & Outreach" category is gone
- "Communication" category is gone
- "Outreach & Communications" has single "Outreach Dashboard" entry
- "Web & SEO" has Meta Tags and Social Sharing added
- "Library Operations" has Personalization added

- [ ] **Step 4: Accessibility spot-check**

- Tab through dashboard cards with keyboard -- focus indicators visible
- Press Enter on a card -- section opens
- Press Escape -- returns to dashboard
- Channel badges show icon + text (not color-only)
- Group headings ("Direct Messaging", "Campaigns & Promotion") are visible
- Skeleton loading matches final card dimensions
- Back button says "Back to Outreach Dashboard"
- `prefers-reduced-motion` disables pulse animations

- [ ] **Step 5: Commit any fixes**

```bash
cd /opt/l30 && git add -A
git commit -m "fix: final cleanup for outreach dashboard"
```
