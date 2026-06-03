/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchApi } from '@/lib/api-client'
import SetupStepName from '@/components/setup/SetupStepName'
import SetupStepFeatures from '@/components/setup/SetupStepFeatures'
import SetupStepColors from '@/components/setup/SetupStepColors'
import SetupStepHero from '@/components/setup/SetupStepHero'
import SetupStepReview from '@/components/setup/SetupStepReview'

interface SetupConfig {
  library_name: string
  library_short_name: string
  contact_email: string
  phone: string
  address_line1: string
  address_line2: string
  admin_first_name: string
  admin_last_name: string
  admin_email: string
  admin_password: string
  feature_preset: 'small' | 'medium' | 'full'
  feature_overrides: Record<string, boolean>
  primary_color: string
  accent_color: string
  hero_title: string
  hero_subtitle: string
  tagline: string
}

const INITIAL_CONFIG: SetupConfig = {
  library_name: '',
  library_short_name: '',
  contact_email: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  admin_first_name: '',
  admin_last_name: '',
  admin_email: '',
  admin_password: '',
  feature_preset: 'medium',
  feature_overrides: {},
  primary_color: '#8B5E5E',
  accent_color: '#D49898',
  hero_title: '',
  hero_subtitle: 'You belong here.',
  tagline: '',
}

const STEPS = [
  { number: 1, label: 'Name' },
  { number: 2, label: 'Features' },
  { number: 3, label: 'Style' },
  { number: 4, label: 'Welcome' },
  { number: 5, label: 'Launch' },
]

const ALWAYS_ON = [
  'email_notifications_enabled',
  'notifications_enabled',
  'processing_queue_enabled',
  'patron_portal_enabled',
]

const PRESETS: Record<string, string[]> = {
  small: ['events_enabled', ...ALWAYS_ON],
  medium: [
    'events_enabled', 'meeting_rooms_enabled', 'reading_programs_enabled', 'book_clubs_enabled',
    'digital_access_enabled', 'free_ebooks_enabled', 'makerspace_enabled', 'genealogy_enabled',
    'legal_services_enabled', 'volunteers_enabled', 'learning_platform_enabled', 'storytime_enabled',
    'collection_management_enabled', 'home_delivery_enabled', 'staff_scheduling_enabled',
    'training_modules_enabled', 'board_features_enabled', 'printing_enabled',
    'outreach_enabled', 'literacy_programs_enabled', 'compliance_enabled', ...ALWAYS_ON,
  ],
  full: [
    'events_enabled', 'meeting_rooms_enabled', 'printing_enabled', 'sip2_rfid_enabled',
    'reading_programs_enabled', 'book_clubs_enabled', 'storytime_enabled', 'learning_platform_enabled',
    'digital_access_enabled', 'free_ebooks_enabled', 'ai_tools_enabled', 'streaming_enabled',
    'makerspace_enabled', 'genealogy_enabled', 'legal_services_enabled', 'volunteers_enabled',
    'home_delivery_enabled', 'staff_scheduling_enabled', 'training_modules_enabled',
    'collection_management_enabled', 'board_features_enabled',
    'outreach_enabled', 'literacy_programs_enabled', 'compliance_enabled', ...ALWAYS_ON,
  ],
}

export default function SetupWizardPage(): React.ReactElement {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [config, setConfig] = useState<SetupConfig>(INITIAL_CONFIG)

  const handleSubmit = useCallback(async () => {
    // 1. Create admin
    await fetchApi('/branding/create-first-admin', {
      method: 'POST',
      body: JSON.stringify({
        name: `${config.admin_first_name} ${config.admin_last_name}`.trim(),
        email: config.admin_email,
        password: config.admin_password,
      }),
    })

    // 2. Update branding
    await fetchApi('/branding', {
      method: 'PUT',
      body: JSON.stringify({
        library_name: config.library_name,
        library_short_name: config.library_short_name,
        contact_email: config.contact_email,
        phone: config.phone,
        address_line1: config.address_line1,
        address_line2: config.address_line2,
        primary_color: config.primary_color,
        accent_color: config.accent_color,
        hero_title: config.hero_title || `Welcome to ${config.library_name}`,
        hero_subtitle: config.hero_subtitle,
        tagline: config.tagline,
      }),
    })

    // 3. Set features
    const hasOverrides = Object.keys(config.feature_overrides).length > 0
    if (hasOverrides) {
      const presetKeys = (PRESETS[config.feature_preset] ?? PRESETS.medium) as string[]
      const base: Record<string, boolean> = {}
      for (const key of presetKeys) base[key] = true
      const merged = { ...base, ...config.feature_overrides }
      await fetchApi('/organization-features', {
        method: 'PUT',
        body: JSON.stringify(merged),
      })
    } else {
      await fetchApi(`/organization-features/preset/${config.feature_preset}`, {
        method: 'PUT',
      })
    }

    // 4. Complete setup
    await fetchApi('/branding/complete-setup', {
      method: 'POST',
    })

    navigate('/')
  }, [config, navigate])

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Progress bar */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 px-4 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between">
            {STEPS.map((s, i) => (
              <div key={s.number} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                      step >= s.number
                        ? 'bg-lsc-rose text-white'
                        : 'bg-earth-200 dark:bg-earth-700 text-earth-500 dark:text-earth-400'
                    }`}
                  >
                    {s.number}
                  </div>
                  <span
                    className={`text-xs mt-1 hidden sm:block ${
                      step >= s.number
                        ? 'text-lsc-rose font-medium'
                        : 'text-earth-500 dark:text-earth-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`w-8 sm:w-16 h-0.5 mx-1 sm:mx-2 ${
                      step > s.number
                        ? 'bg-lsc-rose'
                        : 'bg-earth-200 dark:bg-earth-700'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step content */}
      {step === 1 && (
        <SetupStepName
          config={config}
          onChange={setConfig}
          onNext={() => setStep(2)}
        />
      )}
      {step === 2 && (
        <SetupStepFeatures
          config={config}
          onChange={setConfig}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
        />
      )}
      {step === 3 && (
        <SetupStepColors
          config={config}
          onChange={setConfig}
          onBack={() => setStep(2)}
          onNext={() => setStep(4)}
        />
      )}
      {step === 4 && (
        <SetupStepHero
          config={config}
          onChange={setConfig}
          onBack={() => setStep(3)}
          onNext={() => setStep(5)}
        />
      )}
      {step === 5 && (
        <SetupStepReview
          config={config}
          onBack={() => setStep(4)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}
