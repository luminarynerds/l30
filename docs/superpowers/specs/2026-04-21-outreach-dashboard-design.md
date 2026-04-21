# Unified Outreach & Communications Dashboard

**Date:** 2026-04-21
**Status:** Draft
**Scope:** Frontend consolidation of communication and marketing admin pages

## Problem

Patron communication tools are scattered across 9 pages in two Settings Hub
categories ("Marketing & Outreach" and "Communication"). A librarian asking
"how do we talk to patrons?" has to check 9 different pages to understand the
full picture. Worse, some pages in "Marketing & Outreach" are not actually
outreach tools -- Meta Tags is an SEO config page, Social Sharing is about
share buttons on catalog items, and Personalization is about UI themes and
fonts. These belong elsewhere.

After analysis of every page, the 9 items break into three natural groups:

- **Patron messaging** -- Email notifications, SMS, Mailchimp newsletters.
  These are "how we reach patrons directly."
- **Campaign tools** -- Marketing Hub (AI content generation), Marketing
  Campaigns (campaign management + subscribers), Event Marketing (event
  promotion). These are "how we plan and run outreach."
- **Web presence** -- Meta Tags (SEO), Social Sharing (share buttons + UTM).
  These are about how the site appears to search engines and social platforms,
  not about reaching patrons. They belong in a Web & SEO grouping, not
  outreach.
- **Personalization** -- themes, fonts, focus modes. This is about the patron
  UI experience, not communication. It belongs in Library Operations or
  Patron Experience.

## Goal

One page at `/staff/admin/outreach` that consolidates the 7 tools that are
genuinely about reaching patrons:

1. Shows all patron communication channels in one place
2. Uses plain language -- "how we talk to patrons" framing
3. Separates direct messaging from campaign planning
4. Is accessible and ND-friendly (same standards as AI and Compliance dashboards)

Meta Tags and Social Sharing move to a new "Web & SEO" category in the
Settings Hub. Personalization moves to "Patron Experience" (or stays in
Library Operations if that category already exists).

## Audience

Same as AI Settings and Compliance Dashboard: small-library staff and board
members who may be neurodivergent and need low cognitive load, clear
wayfinding, no surprises. These users think in terms of "I need to email
patrons about something" or "I need to set up a campaign for summer reading,"
not in terms of Mailchimp API keys or SendGrid configs.

## Architecture

### Landing: Dashboard Cards

The default view is a dashboard with 7 cards in two visual groups. Each card
shows:

- Plain-language name and 1-2 sentence description
- Current status (enabled/disabled, connected/not, count of recent activity)
- Channel badge (see below)
- Click-through to detail section

#### Group 1: Direct Messaging

These are the channels through which patrons actually receive messages.

**1. Email Notifications**
- Badge: Email channel (blue)
- Description: "Controls what emails patrons get -- due date reminders,
  hold alerts, event reminders. You set the rules, patrons set their
  preferences."
- Status indicators: Notifications ON/OFF, X of 6 types enabled,
  email/SMS defaults
- Hash: `#email-notifications`
- Detail: Existing content from AdminEmailNotificationConfigPage
  (SettingsFormPage with 8 cards: global toggle, courtesy notices, overdue
  notices, hold notifications, event reminders, patron defaults, templates,
  test email + audit trail)
- API: `useConfigurationSection('notification_settings')`,
  `POST /api/v1/notifications/send-test`,
  `GET /api/v1/admin/audit/staff-activity`

**2. SMS Settings**
- Badge: SMS channel (green)
- Description: "Text message notifications for patrons who prefer texts.
  Includes quiet hours so you never wake anyone up."
- Status indicators: Provider enabled/disabled, delivery rate, opt-in count
- Hash: `#sms`
- Detail: Existing content from AdminSMSSettingsPage (3 tabs: config,
  templates, stats)
- API: `GET/PUT /api/v1/sms/config`, `GET /api/v1/sms/stats`,
  `GET /api/v1/sms/templates`, `POST /api/v1/sms/test`

**3. Email Marketing (Mailchimp)**
- Badge: Email channel (blue)
- Description: "Connect to Mailchimp for newsletters and bulk email.
  Also configures SendGrid for transactional mail delivery."
- Status indicators: Mailchimp connected/not, SendGrid configured/not,
  daily send cap
- Hash: `#email-marketing`
- Detail: Existing content from AdminMailchimpSettingsPage
  (SettingsFormPage with 3 cards: Mailchimp integration, SendGrid/
  transactional, email safeguards)
- API: `useConfigurationSection('email_marketing')`

#### Group 2: Campaigns & Promotion

These are tools for planning and executing outreach activities.

**4. Marketing Hub**
- Badge: AI-powered (purple)
- Description: "Generate marketing copy, social posts, and newsletter
  content with AI. Save and reuse what works."
- Status indicators: X saved items, X favorites
- Hash: `#marketing-hub`
- Detail: Existing content from MarketingHubPage (4 tabs: create, history,
  campaigns link, analytics link). Note: the "campaigns" and "analytics"
  tabs just link out to Marketing Campaigns -- in the unified dashboard,
  those become direct navigation to card 5 instead.
- API: `GET /api/v1/marketing-hub/content` (via react-query),
  `DELETE/PATCH /api/v1/marketing-hub/content/{id}`

**5. Marketing Campaigns**
- Badge: Campaign channel (orange)
- Description: "Create and manage email campaigns, track subscribers,
  and measure what resonates."
- Status indicators: X active campaigns, X subscribers
- Hash: `#campaigns`
- Detail: Existing content from MarketingCampaignsPage (4 tabs: campaigns,
  subscribers, analytics, interest categories)
- API: Internal component APIs via CampaignsTab, SubscribersTab,
  AnalyticsTab, InterestsTab

**6. Event Marketing**
- Badge: Campaign channel (orange)
- Description: "Promote upcoming events across channels -- email, social,
  flyers, calendar feeds. Track which promotions drive attendance."
- Status indicators: X active campaigns, X archived
- Hash: `#event-marketing`
- Detail: Existing content from EventMarketingDashboard (2 tabs: active
  campaigns, archived). Feature-gated behind `events_enabled`.
- API: `GET /api/v1/event-marketing/campaigns`,
  `POST /api/v1/event-marketing/campaigns/{id}/distribute`,
  plus analytics, flyers, graphics, tracking-links endpoints

### Channel Badges

Each card displays a badge indicating the communication channel. Uses color
+ icon + text (never color alone):

- **Email** -- blue badge, Mail icon. "Email channel"
- **SMS** -- green badge, MessageSquare icon. "Text message channel"
- **Campaign** -- orange badge, Megaphone icon. "Campaign tool"
- **AI-powered** -- purple badge, Sparkles icon. "AI-powered tool"

### Navigation

Identical pattern to AI Settings and Compliance Dashboard:

- Dashboard is the default view at `/staff/admin/outreach`
- Clicking a card opens that section (card grid hides, section appears)
- Persistent "Back to Outreach Dashboard" button at top-left
- URL updates with hash (`/staff/admin/outreach#sms`,
  `/staff/admin/outreach#campaigns`, etc.) for bookmarking/sharing
- Browser back button works correctly
- Escape key returns from section to dashboard

### Dashboard Status Fetching

Use `Promise.allSettled` so one failed endpoint does not break the dashboard.

1. **Email Notifications**: `useConfigurationSection('notification_settings')`
   -- read `notifications_enabled` and count enabled types
2. **SMS**: `GET /api/v1/sms/config` -- read `provider_enabled`; optionally
   `GET /api/v1/sms/stats` for delivery rate
3. **Email Marketing**: `useConfigurationSection('email_marketing')` -- check
   if `mailchimp_api_key` and `sendgrid_api_key` are set
4. **Marketing Hub**: `GET /api/v1/marketing-hub/content?limit=1` -- get total
   count from response
5. **Marketing Campaigns**: Lightweight fetch from CampaignsTab API for count
6. **Event Marketing**: `GET /api/v1/event-marketing/campaigns` -- count
   active vs archived

If an endpoint fails, the card renders with status hidden and a "Could not
load status" message. The card is still clickable.

### Settings Hub Changes

"Marketing & Outreach" and "Communication" categories merge into one, and
the two web-presence pages move:

**Before (2 categories, 9 items):**

Marketing & Outreach (6): Marketing Hub, Marketing Campaigns, Email Marketing,
Event Marketing, Social Sharing, Meta Tags

Communication (3): Email & Notifications, SMS Settings, Personalization

**After (3 categories):**

Outreach & Communications (1 item):
- Outreach Dashboard -> `/staff/admin/outreach` -- "All patron messaging, campaigns, and promotion tools"

Web & SEO (2 items, new category or merged into existing):
- Meta Tags / SEO -> `/staff/admin/meta-tags` -- "Page titles, descriptions, and search engine settings"
- Social Sharing -> `/staff/admin/social-sharing` -- "Share buttons, platform handles, and UTM tracking"

Patron Experience (moved from Communication):
- Personalization -> `/staff/admin/personalization` -- "Themes, fonts, and focus modes available to patrons"

The exact category for "Web & SEO" depends on what exists in the Settings
Hub. If there is a "Website & Content" or "System" category, these may slot
in there. If not, create "Web & SEO" as a new small category.

Personalization fits best in a "Patron Experience" category if one exists, or
in "Library Operations" as a fallback.

### Route Changes

Old routes redirect to the unified page:

| Old route | Redirects to |
|-----------|-------------|
| `/staff/admin/email-notifications` | `/staff/admin/outreach#email-notifications` |
| `/staff/admin/sms` | `/staff/admin/outreach#sms` |
| `/staff/admin/email-marketing` | `/staff/admin/outreach#email-marketing` |
| `/staff/marketing-hub` | `/staff/admin/outreach#marketing-hub` |
| `/staff/marketing` | `/staff/admin/outreach#campaigns` |
| `/staff/admin/event-marketing` | `/staff/admin/outreach#event-marketing` |
| `/staff/admin/meta-tags` | stays (moved to Web & SEO category) |
| `/staff/admin/social-sharing` | stays (moved to Web & SEO category) |
| `/staff/admin/personalization` | stays (moved to Patron Experience) |

Route files modified:
- `routes/StaffRoutes.tsx`
- `routes/AdminRoutes.tsx`

## Accessibility & ND Requirements

Same hard requirements as AI Settings and Compliance Dashboard. Enforced by
reusing `SectionShell`:

### Spatial Consistency
- Dashboard cards always render in the same grid positions
- Two visual groups ("Direct Messaging" and "Campaigns & Promotion") are
  separated by a subtle heading, not a layout shift
- Back button is always top-left, same position in every section
- Tab bars within sections are always in the same vertical position
- Skeleton placeholders during loading match final dimensions

### Keyboard Navigation
- All cards, tabs, buttons, and form controls are keyboard-accessible
- Visible focus indicators on every interactive element
- Tab order follows visual reading order
- Escape key returns from section to dashboard
- Arrow keys navigate within tab bars

### Screen Reader Support
- Dashboard uses `<nav aria-label="Outreach settings">` landmark
- Each card section uses `<section aria-label="[card name]">`
- Channel badges have `aria-label` (e.g., "Email channel")
- Tab panels use proper `role="tablist"`, `role="tab"`, `role="tabpanel"`
  with `aria-selected` and `aria-controls`
- Loading states announced with `aria-live="polite"`

### Color Independence
- Channel badges use color + icon + text (never color alone)
- Status indicators use icon + text, not just color

### Motion & Timing
- Respect `prefers-reduced-motion`
- Toast notifications persist minimum 5 seconds

### Cognitive Load
- Maximum 7 cards on dashboard (current design has exactly 7, split into
  two labeled groups of 3 and 3-4)
- Maximum 5 tabs per section (largest is Email Notifications with 8 cards
  in a single scrollable form, not 8 tabs)
- Descriptions use short sentences, common words
- Group headings ("Direct Messaging", "Campaigns & Promotion") help
  librarians scan for what they need

### Plain Language Standards
- No label says "Mailchimp" without context ("Email Marketing (Mailchimp)")
- No label says "SendGrid" without context ("transactional mail delivery")
- "UTM tracking" is described as "link tracking parameters" in descriptions
- Error messages describe what went wrong and what to do

## Component Reuse

### Reused from AI Settings / Compliance (already built)
- `SectionShell` -- back button + ARIA tab bar wrapper
- Dashboard card grid pattern from `AIDashboard` / `ComplianceDashboard`

### New Components
| File | Responsibility |
|------|---------------|
| `components/admin/outreach/ChannelBadge.tsx` | Blue/green/orange/purple badge with icon + text |
| `components/admin/outreach/OutreachStatusCard.tsx` | Dashboard card with channel badge + status |
| `components/admin/outreach/OutreachDashboard.tsx` | Card grid landing with status fetching |
| `components/admin/outreach/EmailNotificationsSection.tsx` | Wraps AdminEmailNotificationConfigPage content |
| `components/admin/outreach/SMSSection.tsx` | Wraps AdminSMSSettingsPage content |
| `components/admin/outreach/EmailMarketingSection.tsx` | Wraps AdminMailchimpSettingsPage content |
| `components/admin/outreach/MarketingHubSection.tsx` | Wraps MarketingHubPage content |
| `components/admin/outreach/CampaignsSection.tsx` | Wraps MarketingCampaignsPage content |
| `components/admin/outreach/EventMarketingSection.tsx` | Wraps EventMarketingDashboard content |

### New Page
- `pages/AdminOutreachDashboardPage.tsx` -- unified page with dashboard +
  hash-based section routing + lazy loading (same pattern as
  AdminAISettingsPage and AdminComplianceDashboardPage)

### Modified Files
| File | Change |
|------|--------|
| `pages/AdminSettingsHubPage.tsx` | Replace 2 categories with 1; add Web & SEO; move Personalization |
| `routes/StaffRoutes.tsx` | Add new route, replace old routes with redirects |
| `routes/AdminRoutes.tsx` | Replace old routes with redirects |

### Deleted Files (after redirects work)
| File | Replaced by |
|------|------------|
| `pages/AdminEmailNotificationConfigPage.tsx` | EmailNotificationsSection |
| `pages/AdminSMSSettingsPage.tsx` | SMSSection |
| `pages/AdminMailchimpSettingsPage.tsx` | EmailMarketingSection |
| `pages/MarketingHubPage.tsx` | MarketingHubSection |
| `pages/MarketingCampaignsPage.tsx` | CampaignsSection |

Note: `EventMarketingDashboard.tsx` lives in `components/` not `pages/`, so
it is already structured as a reusable component. It wraps directly into
EventMarketingSection with minimal changes. The component file is kept.

### Pages That Stay
| File | Why |
|------|-----|
| `pages/AdminMetaTagsPage.tsx` | Moves to Web & SEO, keeps its own route |
| `pages/AdminSocialSharingPage.tsx` | Moves to Web & SEO, keeps its own route |
| `pages/AdminPersonalizationConfigPage.tsx` | Moves to Patron Experience, keeps its own route |

## Out of Scope

- Backend API changes (all existing endpoints stay the same)
- Changing what any communication feature does
- Adding new communication features
- Meta Tags page redesign (it just moves categories)
- Social Sharing page redesign (it just moves categories)
- Personalization page redesign (it just moves categories)
- Public-facing pages (patron notification preferences, public event pages)
- The MarketingHub AI content generator itself (AIContentGenerator component
  is untouched)
