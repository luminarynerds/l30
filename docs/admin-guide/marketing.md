# Marketing

Sidebar "Marketing" group. Gated by `marketing_enabled`. Most pages send
external comms (email/SMS/social), so every action here is audit-logged
and most have a "test send" path. Use it.

---

### Marketing Dashboard (`/staff/marketing-nav`)
Navigation hub for the marketing module. Tile grid linking to campaigns,
AI hub, email/event marketing, beta invites, analytics. Start here when
you don't know which marketing surface you need.

### AI Marketing Hub (`/staff/marketing-hub`)
AI-assisted campaign generation: copy drafts, segment suggestions, send
time predictions. Requires `ai_tools_enabled`. Outputs are drafts —
nothing is sent until you explicitly schedule it from Campaigns.

### Campaigns (`/staff/marketing`)
Manage email/SMS marketing campaigns end-to-end: audience, content,
schedule, send. Requires `outreach_enabled`. Always send a test to
yourself before scheduling to a real segment.
See also: [Patron Segmentation](admin-settings.md#patron-segmentation-staffpatron-segmentation).

### Email Marketing (`/staff/admin/email-marketing`)
Redirects to Outreach & Communications with the email-marketing hash.
Templates, sender domain config, opt-out compliance lives here.
See also: [Outreach & Communications](admin-settings.md#outreach--communications-staffadminoutreach).

### Event Marketing (`/staff/admin/event-marketing`)
Redirects to Outreach & Communications with the event-marketing hash.
Event-specific promo templates and pre-event reminder cadence.

### Beta Invites (`/staff/admin/beta-invites`)
Generate and manage beta invite codes for feature previews. AdminAuth.
Codes are single-use unless you tick "reusable".
See also: [Beta Invites under Admin](admin-settings.md#beta-invites-staffadminbeta-invites).

### Sharing Analytics (`/staff/admin/analytics/sharing`)
Which titles/programs/pages are being shared externally and through
which channel. Use this to figure out what's resonating before you
spend marketing budget on it.
