/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Scale } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import {
  getLegalCollections,
  getLegalForms,
  getLegalGuides,
  getLegalProviders,
  getLegalTopics,
  getUpcomingLegalClinics,
} from '@/api/legal-api'
import FeaturedCollections from '../components/legal/FeaturedCollections'
import QuickAccessProviders from '../components/legal/QuickAccessProviders'
import ClinicsTab from '../components/legal/tabs/ClinicsTab'
import FormsTab from '../components/legal/tabs/FormsTab'
import PrivacyTab from '../components/legal/tabs/PrivacyTab'
import ResourcesTab from '../components/legal/tabs/ResourcesTab'
import { useTranslation } from '@/i18n'
import LegalTriageWizard, { RestartTriageLink } from '../components/legal/LegalTriageWizard'

/**
 * Section ids — used as both the React landmark id and the wizard's
 * jump target. Keep these in sync with the wizard's onJumpToSection
 * callsite (LegalTriageWizard handlers pass these strings).
 */
type SectionId = 'resources' | 'clinics' | 'forms' | 'privacy'

export default function LegalResourcesPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [guidesLimit, setGuidesLimit] = useState(6)
  const [activeCategory, setActiveCategory] = useState<number | null>(null)
  const [triageKey, setTriageKey] = useState(0)

  const { data: topicsData, isLoading: topicsLoading } = useQuery({
    queryKey: ['legal-topics'],
    queryFn: () => getLegalTopics({ is_active: true, limit: 50 }),
  })

  const { data: guidesData, isLoading: guidesLoading } = useQuery({
    queryKey: ['legal-guides', activeCategory],
    queryFn: () => getLegalGuides({
      ...(activeCategory ? { topic_id: activeCategory } : {}),
      limit: 20,
    }),
  })

  const { data: formsData, isLoading: formsLoading } = useQuery({
    queryKey: ['legal-forms', searchQuery],
    queryFn: () => getLegalForms({
      ...(searchQuery ? { query: searchQuery } : {}),
      limit: 50,
    }),
  })

  const { data: clinicsData, isLoading: clinicsLoading } = useQuery({
    queryKey: ['legal-clinics-upcoming'],
    queryFn: () => getUpcomingLegalClinics({ days: 60, limit: 10 }),
  })

  const { data: providersData } = useQuery({
    queryKey: ['legal-providers'],
    queryFn: () => getLegalProviders({ is_active: true, limit: 20 }),
  })

  const { data: collectionsData, isLoading: collectionsLoading } = useQuery({
    queryKey: ['legal-collections-featured'],
    queryFn: () => getLegalCollections({ is_featured: true, limit: 10 }),
  })

  const topics = topicsData?.topics || []
  const guides = guidesData?.guides || []
  const forms = formsData?.forms || []
  const clinics = clinicsData || []
  const providers = providersData?.providers || []
  const collections = collectionsData?.collections || []

  return (
    <StandardPageLayout
      title={t('legalResources.pageTitle', 'Legal Help')}
      subtitle={t(
        'legalResources.pageSubtitle',
        'Free legal information, forms, and connections to legal aid — start with the questions below.',
      )}
      icon={Scale}
    >
      {/* Legal disclaimer banner — kept above the wizard so patrons see it
          before engaging with any legal content. */}
      <div
        role="note"
        aria-label={t('aria.legalResources.legalDisclaimer')}
        className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 rounded-xl p-4 mb-6"
      >
        <p className="text-sm text-lsc-dark dark:text-lsc-rose-light/50">
          <strong>Disclaimer:</strong> The information provided here is for general educational purposes only and does not constitute legal advice.
          For specific legal matters, please consult with a qualified attorney or legal aid service.
        </p>
      </div>

      <LegalTriageWizard
        key={triageKey}
        topics={topics}
        providers={providers}
        onSelectTopic={setActiveCategory}
        onSelectTab={(_section) => {
          // Wizard jump semantics added in a follow-up commit.
          // No-op for now; section is rendered below regardless.
        }}
      />
      <QuickAccessProviders providers={providers} />
      <div className="mb-6">
        <RestartTriageLink onRestart={() => setTriageKey((k) => k + 1)} />
      </div>
      <FeaturedCollections collections={collections} isLoading={collectionsLoading} />

      {/* I1 — Always-visible stacked sections (no tabs). Ordering: Resources
          first because that's where the wizard most often routes patrons. */}
      <section
        aria-labelledby="legal-resources-heading"
        className="mb-10 pt-2"
        data-section-id={'resources' satisfies SectionId}
      >
        <h2
          id="legal-resources-heading"
          tabIndex={-1}
          className="font-serif text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-4"
        >
          Legal Resources
        </h2>
        <ResourcesTab
          topics={topics}
          topicsLoading={topicsLoading}
          guides={guides}
          guidesLoading={guidesLoading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeCategory={activeCategory}
          onActiveCategoryChange={setActiveCategory}
          guidesLimit={guidesLimit}
          onShowMore={() => setGuidesLimit((prev) => prev + 6)}
        />
      </section>

      <section
        aria-labelledby="legal-clinics-heading"
        className="mb-10 pt-2"
        data-section-id={'clinics' satisfies SectionId}
      >
        <h2
          id="legal-clinics-heading"
          tabIndex={-1}
          className="font-serif text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-4"
        >
          Free Legal Clinics
        </h2>
        <ClinicsTab clinics={clinics} isLoading={clinicsLoading} />
      </section>

      <section
        aria-labelledby="legal-forms-heading"
        className="mb-10 pt-2"
        data-section-id={'forms' satisfies SectionId}
      >
        <h2
          id="legal-forms-heading"
          tabIndex={-1}
          className="font-serif text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-4"
        >
          Common Forms
        </h2>
        <FormsTab
          forms={forms}
          isLoading={formsLoading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </section>

      <section
        aria-labelledby="legal-privacy-heading"
        className="mb-10 pt-2"
        data-section-id={'privacy' satisfies SectionId}
      >
        <h2
          id="legal-privacy-heading"
          tabIndex={-1}
          className="font-serif text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-4"
        >
          Online Privacy & Removal
        </h2>
        <PrivacyTab />
      </section>
    </StandardPageLayout>
  )
}
