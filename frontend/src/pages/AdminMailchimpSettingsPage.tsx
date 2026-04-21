import { Mail, Key, Globe, Send } from 'lucide-react'
import { useTranslation } from '@/i18n'
import {
  SettingsFormPage,
  SettingsCard,
  SettingsGrid,
  TextField,
  NumberField,
  InfoBanner,
} from '@/components/admin'
import { useConfigurationSection } from '@/hooks/useConfigurationSection'
import { AdminShell } from '../components/shells'

interface MailchimpConfig extends Record<string, unknown> {
  mailchimp_api_key: string
  mailchimp_server_prefix: string
  mailchimp_list_id: string
  email_domain: string
  sendgrid_api_key: string
  from_email: string
  email_daily_send_cap: number
  email_dedup_window_hours: number
  email_alert_threshold: number
}

const DEFAULT_MAILCHIMP_CONFIG: MailchimpConfig = {
  mailchimp_api_key: '',
  mailchimp_server_prefix: '',
  mailchimp_list_id: '',
  email_domain: 'l30.org',
  sendgrid_api_key: '',
  from_email: 'noreply@l30.org',
  email_daily_send_cap: 500,
  email_dedup_window_hours: 24,
  email_alert_threshold: 100,
}

export default function AdminMailchimpSettingsPage() {
  const { t } = useTranslation()
  const { value: config, setField, loading, saving, save } =
    useConfigurationSection<MailchimpConfig>('email_marketing', DEFAULT_MAILCHIMP_CONFIG, {
      successMessage: t('admin.adminMailchimpSettings.emailMarketingSettingsUpdatedSuccessfully'),
      errorMessage: t('toast.adminMailchimpSettings.failedToUpdateEmailMarketing'),
      defaultReason: 'Admin update via email marketing settings UI',
    })

  return (
    <AdminShell title="Mailchimp Settings">
      <SettingsFormPage
        title="Email Marketing Settings"
        icon={Mail}
        loading={loading}
        saving={saving}
        onSave={() => save()}
        banner={
          <InfoBanner tone="info">
            Configure Mailchimp integration for newsletter campaigns and SendGrid for transactional
            emails. API keys are stored securely and never displayed in full after saving.
          </InfoBanner>
        }
      >
        <SettingsCard title="Mailchimp Integration" icon={Send}>
          <TextField
            label="API Key"
            type="password"
            value={config.mailchimp_api_key}
            onChange={(v) => setField('mailchimp_api_key', v)}
            placeholder={t('admin.adminMailchimpSettings.enterMailchimpApiKey')}
          />
          <SettingsGrid cols={2}>
            <TextField
              label="Server Prefix"
              value={config.mailchimp_server_prefix}
              onChange={(v) => setField('mailchimp_server_prefix', v)}
              placeholder={t('placeholder.adminMailchimpSettings.us1')}
              help={t('admin.adminMailchimpSettings.foundInYourMailchimpApi')}
            />
            <TextField
              label="Audience/List ID"
              value={config.mailchimp_list_id}
              onChange={(v) => setField('mailchimp_list_id', v)}
              placeholder={t('placeholder.adminMailchimpSettings.abc123def4')}
              help={t('admin.adminMailchimpSettings.defaultAudienceForNewsletterSubscriptions')}
            />
          </SettingsGrid>
        </SettingsCard>

        <SettingsCard title="Transactional Email (SendGrid)" icon={Key}>
          <TextField
            label="SendGrid API Key"
            type="password"
            value={config.sendgrid_api_key}
            onChange={(v) => setField('sendgrid_api_key', v)}
            placeholder={t('placeholder.adminMailchimpSettings.sg')}
          />
          <SettingsGrid cols={2}>
            <TextField
              label="From Email"
              type="email"
              value={config.from_email}
              onChange={(v) => setField('from_email', v)}
            />
            <TextField
              label="Email Domain"
              value={config.email_domain}
              onChange={(v) => setField('email_domain', v)}
            />
          </SettingsGrid>
        </SettingsCard>

        <SettingsCard title="Email Safeguards" icon={Globe}>
          <SettingsGrid cols={3}>
            <NumberField
              label="Daily Send Cap"
              min={10}
              max={10000}
              value={config.email_daily_send_cap}
              onChange={(v) => setField('email_daily_send_cap', v)}
              help={t('admin.adminMailchimpSettings.maxEmailsPerDayTo')}
            />
            <NumberField
              label="Dedup Window"
              unit="hours"
              min={1}
              max={168}
              value={config.email_dedup_window_hours}
              onChange={(v) => setField('email_dedup_window_hours', v)}
              help={t('admin.adminMailchimpSettings.suppressDuplicateEmailsWithinThis')}
            />
            <NumberField
              label="Alert Threshold"
              unit="per hour"
              min={10}
              max={5000}
              value={config.email_alert_threshold}
              onChange={(v) => setField('email_alert_threshold', v)}
              help={t('admin.adminMailchimpSettings.alertAfterThisManyEmails')}
            />
          </SettingsGrid>
        </SettingsCard>
      </SettingsFormPage>
    </AdminShell>
  )
}
