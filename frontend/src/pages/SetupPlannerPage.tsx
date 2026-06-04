/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import SetupStepName from '@/components/setup/SetupStepName'
import SetupStepFeatures from '@/components/setup/SetupStepFeatures'
import SetupStepColors from '@/components/setup/SetupStepColors'
import SetupStepHero from '@/components/setup/SetupStepHero'
import SetupStepImport from '@/components/setup/SetupStepImport'
import SetupStepAi from '@/components/setup/SetupStepAi'
import { buildPlan, type PlanIls, type PlanAi } from '@/lib/setup-plan'

interface PlannerConfig {
  library_name: string; library_short_name: string; contact_email: string; phone: string
  address_line1: string; address_line2: string; admin_first_name: string; admin_last_name: string
  admin_email: string; admin_password: string
  feature_preset: 'barebones' | 'small_library' | 'full'; feature_overrides: Record<string, boolean>
  primary_color: string; accent_color: string
  hero_title: string; hero_subtitle: string; tagline: string
}

const INITIAL: PlannerConfig = {
  library_name: '', library_short_name: '', contact_email: '', phone: '',
  address_line1: '', address_line2: '', admin_first_name: '', admin_last_name: '',
  admin_email: '', admin_password: '',
  feature_preset: 'small_library', feature_overrides: {},
  primary_color: '#8B5E5E', accent_color: '#D49898',
  hero_title: '', hero_subtitle: 'You belong here.', tagline: '',
}
const INITIAL_ILS: PlanIls = { source_system: 'koha', field_mapping: {},
  options: { migrate_patrons: true, migrate_catalog: true, migrate_checkouts: false, migrate_fines: false } }
const INITIAL_AI: PlanAi = { model: 'qwen2.5:0.5b', temperature: 0.7, system_prompt: '', guardrails: {} }

export default function SetupPlannerPage(): React.ReactElement {
  const [config, setConfig] = useState(INITIAL)
  const [ils, setIls] = useState<PlanIls>(INITIAL_ILS)
  const [ai, setAi] = useState<PlanAi>(INITIAL_AI)

  function download() {
    const plan = buildPlan({
      plan_version: 1,
      generated_at: new Date().toISOString(),
      branding: {
        library_name: config.library_name, library_short_name: config.library_short_name,
        contact_email: config.contact_email, phone: config.phone,
        address_line1: config.address_line1, address_line2: config.address_line2,
        primary_color: config.primary_color, accent_color: config.accent_color,
        hero_title: config.hero_title, hero_subtitle: config.hero_subtitle, tagline: config.tagline,
      },
      features: { preset: config.feature_preset, overrides: config.feature_overrides },
      ai_prefs: ai,
      ils,
    })
    const blob = new Blob([plan], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'l30-setup-plan.json'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-10">
      <header>
        <h1 className="text-2xl font-serif">Plan your library</h1>
        <p className="text-sm text-earth-600 dark:text-earth-400">
          Map out your options before you set up. Nothing here is final. Download a plan and import it when you are ready.
        </p>
      </header>
      <section><h2 className="font-semibold mb-3">Library basics and branding</h2>
        <SetupStepName config={config} onChange={setConfig} onNext={() => {}} embedded hideAdminAccount />
        <SetupStepColors config={config} onChange={setConfig} onBack={() => {}} onNext={() => {}} embedded />
        <SetupStepHero config={config} onChange={setConfig} onBack={() => {}} onNext={() => {}} embedded />
      </section>
      <section><h2 className="font-semibold mb-3">Features</h2>
        <SetupStepFeatures config={config} onChange={setConfig} onBack={() => {}} onNext={() => {}} embedded />
      </section>
      <section><h2 className="font-semibold mb-3">Conversion from your current system</h2>
        <SetupStepImport value={ils} onChange={setIls} />
      </section>
      <section><h2 className="font-semibold mb-3">AI assistant</h2>
        <SetupStepAi value={ai} onChange={setAi} />
      </section>
      <button type="button" onClick={download}
        className="bg-lsc-rose text-white px-6 py-2 rounded-lg">Download plan</button>
    </div>
  )
}
