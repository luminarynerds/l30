/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileText, Scale, Shield, Users } from 'lucide-react'
import {
  getLegalCollections,
  getLegalForms,
  getLegalGuides,
  getLegalProviders,
  getLegalTopics,
  getUpcomingLegalClinics,
} from '@/api/legal-api'
import Breadcrumb from '../components/legal/Breadcrumb'
import FeaturedCollections from '../components/legal/FeaturedCollections'
import QuickAccessProviders from '../components/legal/QuickAccessProviders'
import ClinicsTab from '../components/legal/tabs/ClinicsTab'
import FormsTab from '../components/legal/tabs/FormsTab'
import PrivacyTab from '../components/legal/tabs/PrivacyTab'
import ResourcesTab from '../components/legal/tabs/ResourcesTab'
import { useTranslation } from '@/i18n'
import LegalTriageWizard, { RestartTriageLink } from '../components/legal/LegalTriageWizard'

type TabId = 'resources' | 'clinics' | 'forms' | 'privacy'

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'resources', label: 'Legal Resources', icon: <Scale aria-hidden="true" className="w-4 h-4" /> },
  { id: 'clinics', label: 'Free Legal Clinics', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
  { id: 'forms', label: 'Common Forms', icon: <FileText aria-hidden="true" className="w-4 h-4" /> },
  { id: 'privacy', label: 'Online Privacy & Removal', icon: <Shield aria-hidden="true" className="w-4 h-4" /> },
]

export default function LegalResourcesPage(): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabId>('resources')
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
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Scale aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Legal Resource Center
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Free legal information, forms, and connections to legal aid services
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div
          role="note"
          aria-label={t('aria.legalResources.legalDisclaimer')}
          className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 rounded-xl p-4"
        >
          <p className="text-sm text-lsc-dark dark:text-lsc-orange-light/50">
            <strong>Disclaimer:</strong> The information provided here is for general educational purposes only and does not constitute legal advice.
            For specific legal matters, please consult with a qualified attorney or legal aid service.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-4">
        <Breadcrumb items={[{ label: 'Legal Resources', isCurrentPage: true }]} />
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <LegalTriageWizard
          key={triageKey}
          topics={topics}
          providers={providers}
          onSelectTopic={setActiveCategory}
          onSelectTab={(tab) => setActiveTab(tab as TabId)}
        />
        <QuickAccessProviders providers={providers} />
        <div className="mb-6">
          <RestartTriageLink onRestart={() => setTriageKey((k) => k + 1)} />
        </div>
        <FeaturedCollections collections={collections} isLoading={collectionsLoading} />

        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
          <div
            role="tablist"
            aria-label={t('aria.legalResources.legalResourceSections')}
            className="flex gap-2 sm:gap-3 md:gap-6 overflow-x-auto scrollbar-hide"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                id={`tab-${tab.id}`}
                aria-controls={`tabpanel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 pb-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm md:text-base ${
                  activeTab === tab.id
                    ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-earth-50'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'resources' && (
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
        )}

        {activeTab === 'clinics' && <ClinicsTab clinics={clinics} isLoading={clinicsLoading} />}

        {activeTab === 'forms' && (
          <FormsTab
            forms={forms}
            isLoading={formsLoading}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}

        {activeTab === 'privacy' && <PrivacyTab />}
      </div>
    </div>
  )
}
