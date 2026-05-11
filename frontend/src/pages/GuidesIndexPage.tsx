/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import {
  Printer,
  Mail,
  Wifi,
  KeyRound,
  Smartphone,
  CreditCard,
  ShieldAlert,
  FileCheck,
  BookOpen,
  BookMarked,
  ArrowRight,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'

interface Guide {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  color: string
}

const guides: Guide[] = [
  {
    title: 'Get Your Library Card',
    description: 'Apply online or in person — it\'s free and gives you access to everything the library offers.',
    href: '/guides/library-card',
    icon: <CreditCard className="w-6 h-6" />,
    color: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-400',
  },
  {
    title: 'Placing a Hold',
    description: 'Learn how to reserve books and other items for pickup at your preferred branch.',
    href: '/guides/placing-holds',
    icon: <BookMarked className="w-6 h-6" />,
    color: 'bg-sage-100 dark:bg-sage-900/30 text-sage-700 dark:text-sage-400',
  },
  {
    title: 'Wireless Printing',
    description: 'Connect your phone, tablet, or laptop to the library printers and print wirelessly.',
    href: '/guides/wireless-printing',
    icon: <Printer className="w-6 h-6" />,
    color: 'bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light',
  },
  {
    title: 'Check Print Jobs',
    description: 'See if your print job is queued, printing, or ready to pick up.',
    href: '/guides/check-print-jobs',
    icon: <FileCheck className="w-6 h-6" />,
    color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400',
  },
  {
    title: 'Set Up an Email Account',
    description: 'Step-by-step instructions for creating a free Gmail, Outlook, or Yahoo email account.',
    href: '/guides/email-account',
    icon: <Mail className="w-6 h-6" />,
    color: 'bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-400',
  },
  {
    title: 'Email on Your Phone',
    description: 'Get your email working on your iPhone or Android phone so you never miss a message.',
    href: '/guides/email-on-phone',
    icon: <Smartphone className="w-6 h-6" />,
    color: 'bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light',
  },
  {
    title: 'WiFi Troubleshooting',
    description: 'Can\'t connect to WiFi? This guide walks you through common fixes step by step.',
    href: '/guides/wifi-troubleshooting',
    icon: <Wifi className="w-6 h-6" />,
    color: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-400',
  },
  {
    title: 'Reset Your Password',
    description: 'Forgot your password? Learn how to reset it for email, library accounts, and more.',
    href: '/guides/password-reset',
    icon: <KeyRound className="w-6 h-6" />,
    color: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-400',
  },
  {
    title: 'Recognizing Scams',
    description: 'Learn to spot phishing emails, fake websites, and phone scams before they trick you.',
    href: '/guides/scam-recognition',
    icon: <ShieldAlert className="w-6 h-6" />,
    color: 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-400',
  },
]

export default function GuidesIndexPage(): React.ReactElement {
  const { t } = useTranslation()
  return (
    <StandardPageLayout
      title="Step-by-Step Guides"
      subtitle="Easy-to-follow guides created by our library staff. Each one walks you through a task with clear steps, helpful tips, and troubleshooting advice."
    >
      <div className="max-w-4xl mx-auto">
        <div className="bg-lsc-cream dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 mb-8 flex items-start gap-4">
          <BookOpen className="w-6 h-6 text-lsc-rose flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">{t('guidesIndex.noTechExperienceNeeded')}</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              These guides are written in plain language with screenshots and checkpoints so you can go at your own pace. Ask any staff member if you need extra help.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {guides.map((guide) => (
            <Link
              key={guide.href}
              to={guide.href}
              className="group block bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-lsc-rose dark:hover:border-lsc-rose transition-all hover:shadow-md"
            >
              <div className="flex items-start gap-4">
                <div className={`flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center ${guide.color}`}>
                  {guide.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">
                    {guide.title}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2" title={guide.description}>
                    {guide.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
            Need help with something not listed here?{' '}
            <Link to="/tech" className="text-lsc-rose hover:underline font-medium">
              Visit our Tech Support page
            </Link>{' '}
            or ask at any service desk.
          </p>
        </div>
      </div>
    </StandardPageLayout>
  )
}
