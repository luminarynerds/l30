/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { Building2, Save, RefreshCw, Mail, MapPin, Palette, Globe, Accessibility } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import { useBrandingContext, type Branding } from '../contexts/BrandingContext'
import api from '@/lib/api-client'

type EditableKey =
  | 'library_name' | 'library_short_name' | 'tagline' | 'domain'
  | 'contact_email' | 'privacy_email' | 'indie_email' | 'giving_email'
  | 'events_email' | 'print_email' | 'makerspace_email'
  | 'phone' | 'address_line1' | 'address_line2' | 'city' | 'state' | 'zip_code'
  | 'primary_color' | 'accent_color'
  | 'hero_title' | 'hero_subtitle'
  | 'bluesky_url' | 'mastodon_url'
  | 'quiet_hours' | 'sensory_friendly_times' | 'low_stim_seating'

const EDITABLE_KEYS: EditableKey[] = [
  'library_name', 'library_short_name', 'tagline', 'domain',
  'contact_email', 'privacy_email', 'indie_email', 'giving_email',
  'events_email', 'print_email', 'makerspace_email',
  'phone', 'address_line1', 'address_line2', 'city', 'state', 'zip_code',
  'primary_color', 'accent_color',
  'hero_title', 'hero_subtitle',
  'bluesky_url', 'mastodon_url',
  'quiet_hours', 'sensory_friendly_times', 'low_stim_seating',
]

type FormState = Pick<Branding, EditableKey>

function pickEditable(b: Branding): FormState {
  const out = {} as FormState
  for (const k of EDITABLE_KEYS) out[k] = b[k] ?? ''
  return out
}

function Field({
  label, value, onChange, type = 'text', placeholder, helper,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  helper?: string
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-md border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
      />
      {helper && (
        <span className="block mt-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{helper}</span>
      )}
    </label>
  )
}

function Section({
  title, icon: Icon, children,
}: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-lsc-border dark:border-earth-700">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-5 h-5 text-lsc-rose" />
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">{title}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  )
}

export default function AdminBrandingPage() {
  const { branding, loading: contextLoading, refetch } = useBrandingContext()
  const [form, setForm] = useState<FormState>(() => pickEditable(branding))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!contextLoading) setForm(pickEditable(branding))
  }, [contextLoading, branding])

  const update = (k: EditableKey) => (v: string) => setForm((prev) => ({ ...prev, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.put('/branding', form)
      await refetch()
      toast.success('Branding updated')
    } catch (err) {
      const e = err as { message?: string }
      toast.error(e.message || 'Failed to update branding')
    } finally {
      setSaving(false)
    }
  }

  if (contextLoading) {
    return (
      <AdminShell title="Branding & Contact">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
        </div>
      </AdminShell>
    )
  }

  return (
    <AdminShell title="Branding & Contact">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-lsc-rose" />
            <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Branding & Contact
            </h1>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-lsc-rose text-white font-medium hover:bg-lsc-rose/90 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>

        <Section title="Library identity" icon={Building2}>
          <Field label="Library name" value={form.library_name} onChange={update('library_name')} />
          <Field label="Short name" value={form.library_short_name} onChange={update('library_short_name')} helper="Used in tight spaces (e.g. card prefix labels)" />
          <Field label="Tagline" value={form.tagline} onChange={update('tagline')} />
          <Field label="Primary domain" value={form.domain} onChange={update('domain')} placeholder="l30.org" />
        </Section>

        <Section title="Contact emails" icon={Mail}>
          <Field label="General contact" value={form.contact_email} onChange={update('contact_email')} type="email" helper="Shown as 'Email Us' in the footer" />
          <Field label="Privacy / data requests" value={form.privacy_email} onChange={update('privacy_email')} type="email" />
          <Field label="Indie press / catalog submissions" value={form.indie_email} onChange={update('indie_email')} type="email" />
          <Field label="Giving / donations" value={form.giving_email} onChange={update('giving_email')} type="email" />
          <Field label="Events" value={form.events_email} onChange={update('events_email')} type="email" />
          <Field label="Print services" value={form.print_email} onChange={update('print_email')} type="email" />
          <Field label="Makerspace" value={form.makerspace_email} onChange={update('makerspace_email')} type="email" />
          <Field label="Phone" value={form.phone} onChange={update('phone')} type="tel" />
        </Section>

        <Section title="Mailing address" icon={MapPin}>
          <Field label="Address line 1" value={form.address_line1} onChange={update('address_line1')} />
          <Field label="Address line 2" value={form.address_line2} onChange={update('address_line2')} />
          <Field label="City" value={form.city} onChange={update('city')} />
          <Field label="State" value={form.state} onChange={update('state')} />
          <Field label="ZIP" value={form.zip_code} onChange={update('zip_code')} />
        </Section>

        <Section title="Brand colors" icon={Palette}>
          <Field label="Primary color (hex)" value={form.primary_color} onChange={update('primary_color')} placeholder="#8B5E5E" helper="Used for buttons, accents, focus rings" />
          <Field label="Accent color (hex)" value={form.accent_color} onChange={update('accent_color')} placeholder="#D49898" helper="Derives the warm accent palette" />
        </Section>

        <Section title="Hero & social" icon={Globe}>
          <Field label="Hero title" value={form.hero_title} onChange={update('hero_title')} helper="Leave blank to use the default copy from translations" />
          <Field label="Hero subtitle" value={form.hero_subtitle} onChange={update('hero_subtitle')} helper="Leave blank to use the default copy from translations" />
          <Field label="Bluesky URL" value={form.bluesky_url} onChange={update('bluesky_url')} placeholder="https://bsky.app/profile/..." />
          <Field label="Mastodon URL" value={form.mastodon_url} onChange={update('mastodon_url')} placeholder="https://mastodon.social/@..." />
        </Section>

        <Section title="Sensory access info" icon={Accessibility}>
          <div className="md:col-span-2 space-y-4">
            <Field
              label="Quiet hours"
              value={form.quiet_hours ?? ''}
              onChange={update('quiet_hours')}
              helper="Shown on the homepage to help patrons plan their visit. Example: Weekday mornings, 9–11am"
            />
            <Field
              label="Sensory-friendly times"
              value={form.sensory_friendly_times ?? ''}
              onChange={update('sensory_friendly_times')}
              helper="Times when the library reduces lights, noise, and announcements. Example: First Saturday monthly, 10am–noon"
            />
            <Field
              label="Low-stimulation seating area"
              value={form.low_stim_seating ?? ''}
              onChange={update('low_stim_seating')}
              helper="Where patrons can find a quieter spot. Example: Quiet reading nook, NE corner past the stacks"
            />
          </div>
        </Section>

        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
          Changes save to <code>library_branding</code> and refresh the live site immediately.
          Browser HTTP cache may keep the old value visible for a few minutes for users with
          recently-loaded tabs.
        </p>
      </div>
    </AdminShell>
  )
}
