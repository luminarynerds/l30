/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from "react-router-dom"
import { useOrganizationFeatures } from "@/contexts/OrganizationFeaturesContext"
import {
  Bot,
  MessageCircle,
  Monitor,
  Scale,
  Phone,
  Users,
  HelpCircle,
} from "lucide-react"
import StandardPageLayout from "@/components/StandardPageLayout"
import { usePageTitle } from "@/hooks/usePageTitle"
import SeasonalFAQBanner from "@/components/SeasonalFAQBanner"

interface HelpCard {
  title: string
  description: string
  to: string
  icon: React.ElementType
  featureFlag?: string
}

const helpCards: HelpCard[] = [
  {
    title: "Ask a Librarian",
    description: "Chat, email, or visit for research help and reading recommendations",
    to: "/ask-librarian",
    icon: MessageCircle,
  },
  {
    title: "FAQ Chat",
    description: "Get quick answers to common questions about hours, cards, and services",
    to: "/help/chat",
    icon: Bot,
    featureFlag: "faq_chatbot_enabled",
  },
  {
    title: "Tech Support",
    description: "Help with computers, printing, Wi-Fi, and digital resources",
    to: "/tech",
    icon: Monitor,
  },
  {
    title: "Legal Help",
    description: "Free legal resources, forms, and aid connections",
    to: "/legal",
    icon: Scale,
  },
  {
    title: "Contact Us",
    description: "Phone, email, and location information",
    to: "/contact",
    icon: Phone,
  },
  {
    title: "Community Resources",
    description: "Local services, support programs, and community connections",
    to: "/help-guide",
    icon: Users,
  },
]

export default function GetHelpPage(): React.ReactElement {
  const { isFeatureEnabled } = useOrganizationFeatures()
  const visibleCards = helpCards.filter(c => !c.featureFlag || isFeatureEnabled(c.featureFlag as any))
  usePageTitle("Get Help")

  return (
    <StandardPageLayout
      title="Get Help"
      subtitle="Find the right support for your needs"
      icon={HelpCircle}
    >
      <SeasonalFAQBanner />
      <section aria-labelledby="help-cards-heading">
        <h2 id="help-cards-heading" className="sr-only">
          Support options
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCards.map(({ title, description, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col gap-4 p-6 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-orange/40 dark:hover:border-lsc-orange/40 hover:shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
            >
              <div className="w-12 h-12 rounded-xl bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center flex-shrink-0">
                <Icon
                  className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h3 className="font-serif text-lg font-semibold text-earth-700 dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">
                  {title}
                </h3>
                <p className="mt-1 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed">
                  {description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </StandardPageLayout>
  )
}
