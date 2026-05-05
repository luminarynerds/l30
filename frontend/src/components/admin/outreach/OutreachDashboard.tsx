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
        fetchJson(`${API_BASE}/organization-features`, token),
        fetchJson(`${API_BASE}/sms/staff/stats`, token),
        fetchJson(`${API_BASE}/marketing-hub/history?limit=1`, token),
        fetchJson(`${API_BASE}/event-marketing/campaigns`, token),
      ])

      // Organization features contains notification_settings and email_marketing config
      if (results[0].status === 'fulfilled') {
        const r = results[0].value
        const config = r.configuration ?? {}

        // Notification settings
        const notifCfg = config.notification_settings
        if (notifCfg) {
          d.notificationsEnabled = notifCfg.notifications_enabled ?? false
          let count = 0
          if (notifCfg.courtesy_notice_enabled) count++
          if (notifCfg.overdue_notice_enabled) count++
          if (notifCfg.hold_notification_enabled) count++
          if (notifCfg.event_reminder_enabled) count++
          if (notifCfg.predue_notice_enabled) count++
          if (notifCfg.auto_renewal_notice_enabled) count++
          d.enabledNotifTypes = count
        }

        // Email marketing settings
        const emailCfg = config.email_marketing
        if (emailCfg) {
          d.mailchimpConnected = !!(emailCfg.mailchimp_api_key)
          d.sendgridConnected = !!(emailCfg.sendgrid_api_key)
        }
      }

      // SMS staff stats -- if reachable, provider is enabled
      if (results[1].status === 'fulfilled') {
        d.smsProviderEnabled = true
      }

      // Marketing hub history
      if (results[2].status === 'fulfilled') {
        const r = results[2].value
        d.savedContentCount = r.total ?? (Array.isArray(r.items) ? r.items.length : 0)
      }

      // Event marketing campaigns
      if (results[3].status === 'fulfilled') {
        const r = results[3].value
        const campaigns = Array.isArray(r) ? r : (r.campaigns ?? r.data ?? [])
        d.activeEventCampaigns = campaigns.filter(
          (c: { status?: string; archive_status?: string }) =>
            c.status === 'active' || c.status === 'scheduled' || c.archive_status === 'active'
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
      <h3 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-wide mb-3">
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
      <h3 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-wide mb-3">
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
