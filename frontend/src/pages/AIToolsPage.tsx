/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Cpu } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { aiTools } from './ai-tools/data/ai-tools-data'
import { useExpandedSet } from './ai-tools/useExpandedSet'
import TableOfContents, { type TocEntry } from './ai-tools/components/TableOfContents'
import SensoryQuietEntry from './ai-tools/sections/SensoryQuietEntry'
import TrustStatsRibbon from './ai-tools/sections/TrustStatsRibbon'
import PlainLanguageSummary from './ai-tools/sections/PlainLanguageSummary'
import TryOneNowStrip from './ai-tools/sections/TryOneNowStrip'
import AIPromiseSection from './ai-tools/sections/AIPromiseSection'
import DataFlowMatrix from './ai-tools/sections/DataFlowMatrix'
import BoardPolicyQuote from './ai-tools/sections/BoardPolicyQuote'
import AllToolsSection from './ai-tools/sections/AllToolsSection'
import PreferHumanSection from './ai-tools/sections/PreferHumanSection'
import FAQSection from './ai-tools/sections/FAQSection'
import CrossLinks from './ai-tools/sections/CrossLinks'
import WhySmallLibrarySection from './ai-tools/sections/WhySmallLibrarySection'
import MetricsSection from './ai-tools/sections/MetricsSection'
import TestimonialsSection from './ai-tools/sections/TestimonialsSection'
import RubricSection from './ai-tools/sections/RubricSection'
import StaffImpactSection from './ai-tools/sections/StaffImpactSection'
import SafetyTransparencySection from './ai-tools/sections/SafetyTransparencySection'
import HardwareSection from './ai-tools/sections/HardwareSection'
import SystemPromptsSection from './ai-tools/sections/SystemPromptsSection'
import LocalKnowledgeSection from './ai-tools/sections/LocalKnowledgeSection'
import LegalNoteSection from './ai-tools/sections/LegalNoteSection'
import ReadyToTrySection from './ai-tools/sections/ReadyToTrySection'
import WrongnessLogSection from './ai-tools/sections/WrongnessLogSection'

export default function AIToolsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { expanded, toggle } = useExpandedSet('ai-tools:expanded')

  const tocEntries: TocEntry[] = [
    { id: 'promise', label: t('aITools.tocPromise', 'Our promise') },
    { id: 'data-flow', label: t('aITools.tocDataFlow', 'Per-tool data flow') },
    { id: 'tools', label: t('aITools.tocTools', 'All tools') },
    { id: 'faq', label: t('aITools.tocFaq', 'FAQ') },
    { id: 'why', label: t('aITools.tocWhy', 'Why we did it') },
    { id: 'metrics', label: t('aITools.tocMetrics', 'Impact metrics') },
    { id: 'rubric', label: t('aITools.tocRubric', 'Eight-criteria rubric') },
    { id: 'safety', label: t('aITools.tocSafety', 'Safety & transparency') },
    { id: 'hardware', label: t('aITools.tocHardware', 'The hardware') },
    { id: 'system-prompts', label: t('aITools.tocSystemPrompts', 'How we steer it') },
    { id: 'wrongness', label: t('aITools.tocWrongness', 'When we were wrong') },
  ]

  return (
    <StandardPageLayout
      title={t('aITools.aiAtTheLibrary', 'AI at the Library')}
      subtitle={t(
        'aITools.heroSubtitle',
        'Runs on a server in our back room. Nothing leaves the building. Built by Stevie, our systems librarian, so Marlene can spend her thirty years of reader\'s advisory on the patrons who need it.',
      )}
      icon={Cpu}
    >
      {/* Sensory Quiet Mode entry — first interactive element on the page,
          immediately after the global skip-to-main-content link. */}
      <SensoryQuietEntry />

      {/* Trust stats ribbon — promoted summary of MetricsSection headline numbers. */}
      <TrustStatsRibbon />

      {/* Plain-language orientation block. */}
      <PlainLanguageSummary />

      {/* Two patron-ready, from-home tools, given prominent launch cards. */}
      <TryOneNowStrip />

      <div className="lg:grid lg:grid-cols-[1fr_14rem] lg:gap-10">
        <div className="space-y-8 lg:order-1 min-w-0">
          {/* Track 1: Use It */}
          <AIPromiseSection />
          <DataFlowMatrix />
          <BoardPolicyQuote />
          <AllToolsSection tools={aiTools} expanded={expanded} onToggle={toggle} />
          <PreferHumanSection />
          <FAQSection />
          <CrossLinks />

          {/* Divider between tracks */}
          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-lsc-border dark:border-earth-700" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-lsc-cream dark:bg-earth-900 px-4 text-sm font-serif font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                {t('aITools.deepDiveDivider', 'Want to know how it works?')}
              </span>
            </div>
          </div>

          {/* Track 2: Understand It */}
          <WhySmallLibrarySection />
          <MetricsSection />
          <TestimonialsSection />
          <RubricSection />
          <StaffImpactSection />
          <SafetyTransparencySection />
          <HardwareSection />
          <SystemPromptsSection />
          <LocalKnowledgeSection />
          <WrongnessLogSection />
          <LegalNoteSection />
          <ReadyToTrySection />
        </div>

        <aside className="lg:order-2">
          <TableOfContents entries={tocEntries} />
        </aside>
      </div>
    </StandardPageLayout>
  )
}
