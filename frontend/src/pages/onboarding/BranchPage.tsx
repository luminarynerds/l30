import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { API_BASE } from '@/api/types';
import {
  MapPin, Clock, Calendar, ArrowRight, ArrowLeft,
  Check, Building2,
} from 'lucide-react'
import api from '@/lib/api-client'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { useTranslation } from '@/i18n'

interface Branch {
  id: number
  name: string
  short_name?: string
  address_line1?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  latitude?: number
  longitude?: number
  is_ada_accessible?: boolean
  has_meeting_rooms?: boolean
  has_makerspace?: boolean
  has_self_checkout?: boolean
}

export default function BranchPage(): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { skipWelcomeWizard } = useOnboarding()
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  const { data: branchesData, isLoading } = useQuery({
    queryKey: ['branches'],
    queryFn: () => api.get(`${API_BASE}/branches`) as Promise<{ data: Branch[] }>,
  })

  const branches: Branch[] = branchesData?.data ?? (Array.isArray(branchesData) ? branchesData as Branch[] : [])

  const handleContinue = async () => {
    if (!selectedBranchId) return
    setSaving(true)
    try {
      await api.patch(`${API_BASE}/patrons/me/home-branch`, { branch_id: selectedBranchId })
    } catch {
      // Continue even if save fails
    }
    setSaving(false)
    navigate('/onboarding/tour')
  }

  const handleSkip = async () => {
    try {
      await api.post(`${API_BASE}/patrons/me/onboarding/skip`, { current_step: 3 })
    } catch {
      // ignore
    }
    skipWelcomeWizard()
    navigate('/catalog')
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-brand-dark dark:text-brand-cream">
            Which branch is closest to you?
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Set your home branch for pickup locations and local events.
          </p>
        </div>

        {/* Branch list */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 bg-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 motion-safe:animate-pulse" />
              ))}
            </div>
          ) : branches.length === 0 ? (
            <div className="text-center py-8 text-brand-dark/60 dark:text-brand-cream/70">
              <Building2 className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>{t('branch.noBranchesFoundYouCan')}</p>
            </div>
          ) : (
            branches.map((branch) => {
              const selected = selectedBranchId === branch.id
              return (
                <button
                  key={branch.id}
                  onClick={() => setSelectedBranchId(branch.id)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    selected
                      ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                      : 'border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-brand-accent/50'
                  }`}
                  aria-pressed={selected}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      selected ? 'bg-brand-accent text-white' : 'bg-brand-cream dark:bg-brand-surface'
                    }`}>
                      {selected
                        ? <Check className="w-5 h-5" aria-hidden="true" />
                        : <MapPin className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-serif font-semibold ${selected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream'}`}>
                        {branch.name}
                      </h3>
                      {branch.address_line1 && (
                        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-0.5">
                          {branch.address_line1}{branch.city ? `, ${branch.city}` : ''}{branch.state ? `, ${branch.state}` : ''} {branch.zip_code || ''}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-brand-dark/50 dark:text-brand-cream/70">
                        {branch.phone && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {branch.phone}
                          </span>
                        )}
                        {branch.is_ada_accessible && (
                          <span className="bg-sage-100 dark:bg-sage-900 text-sage-700 dark:text-sage-300 px-1.5 py-0.5 rounded">
                            ADA Accessible
                          </span>
                        )}
                        {branch.has_makerspace && (
                          <span className="bg-earth-100 dark:bg-earth-800 text-earth-700 dark:text-earth-300 px-1.5 py-0.5 rounded">
                            Makerspace
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Upcoming events placeholder */}
        {selectedBranchId && (
          <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-brand-accent" aria-hidden="true" />
              <h3 className="font-serif font-semibold text-sm text-brand-dark dark:text-brand-cream">
                Upcoming at this branch
              </h3>
            </div>
            <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
              Check out events and programs at your branch after setup!
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={() => navigate('/onboarding/preferences')}
            className="flex items-center gap-1 text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-accent transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSkip}
              className="text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-accent transition-colors underline"
            >
              Skip to homepage
            </button>
            <button
              onClick={handleContinue}
              disabled={!selectedBranchId || saving}
              className="flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-5 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark"
            >
              {saving ? 'Saving...' : 'Continue'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2" aria-label="Step 3 of 5">
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-brand-accent" />
          <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
          <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
        </div>
      </div>
    </div>
  )
}