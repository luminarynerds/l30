/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Shield, Lock, Eye, FileText, UserCheck, Database, Bell, HelpCircle, Cookie, BarChart3 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { useBranding } from '@/contexts/BrandingContext'

export default function PrivacyPage(): React.ReactElement {
  const branding = useBranding()
  const { t } = useTranslation()
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-lsc-orange to-lsc-orange rounded-xl p-8 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-lsc-white dark:bg-earth-800/10 rounded-xl flex items-center justify-center">
            <Shield aria-hidden="true" className="w-8 h-8" color="#7C6545" />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold">Privacy Policy</h1>
            <p className="text-lsc-border">Last updated May 10, 2026</p>
          </div>
        </div>
        <p className="text-lg text-sage-100 max-w-3xl">
          {branding.library_name} is committed to protecting your privacy and ensuring the confidentiality of your personal information.
        </p>
      </div>

      {/* Introduction */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Our Commitment to Privacy
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          We believe that privacy is a fundamental right. This policy explains how we collect, use, and protect your personal information when you use our library services, website, and digital resources.
        </p>
      </section>

      {/* Main Content Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Information We Collect */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Database aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Information We Collect
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Name, address, and contact information for library card registration
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Borrowing history (you control this — opt in to keep your reading history, or leave it off and records are cleared after items are returned)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Event registrations and program participation
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Computer and Wi-Fi usage statistics (anonymized means we track how often and when people use these services, but we do not track who uses them or what websites are visited)
            </li>
          </ul>
        </div>

        {/* How We Use Information */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <FileText aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              How We Use Your Information
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              To provide library services and manage your account
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              To send notifications about holds, due dates, and events
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              To improve our services and programs
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              To comply with legal requirements
            </li>
          </ul>
        </div>

        {/* Data Protection */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Lock aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Data Protection
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Encrypted data transmission and storage (your information is scrambled when sent to our servers and locked in secure storage, so others cannot read it)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Regular security audits and updates
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Staff training on privacy and confidentiality
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Limited access to personal information (only a small number of authorized staff members can view your personal details, and only when needed to help you)
            </li>
          </ul>
        </div>

        {/* Your Rights */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <UserCheck aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Your Rights
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Access your personal information upon request
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Request corrections to inaccurate data
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Opt out of non-essential communications
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Request deletion of your account
            </li>
          </ul>
        </div>
      </div>

      {/* Children's Privacy (COPPA) */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <UserCheck aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Children&apos;s Privacy
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
          We take extra care with information about children under 13, in accordance with the Children&apos;s Online Privacy Protection Act (COPPA).
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            A parent or guardian must provide consent before a child under 13 can create an account
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Parents can review, update, or request deletion of their child&apos;s information at any time
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We collect only the minimum information needed to provide library services to children
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Children&apos;s browsing and reading history is never shared or used for recommendations without parental consent
          </li>
        </ul>
      </section>

      {/* Third-Party Services */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <Eye aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Third-Party Services
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Some of our digital resources are provided by third-party vendors. When you use these services, their privacy policies may also apply. We carefully vet our vendors to ensure they meet our privacy standards.
        </p>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Our website may contain links to external sites. We are not responsible for the privacy practices of these sites and encourage you to review their policies.
        </p>
      </section>

      {/* Law Enforcement & Government Requests */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <Shield aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Law Enforcement &amp; Government Requests
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
          We follow the American Library Association&apos;s guidelines on patron confidentiality. Your reading records and library usage are private.
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We do not voluntarily share patron records with law enforcement or government agencies
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We require a valid court order, subpoena, or warrant before releasing any patron information
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            All law enforcement requests are reviewed by library administration and logged
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We will notify affected patrons of requests for their records unless legally prohibited from doing so
          </li>
        </ul>
      </section>

      {/* Cookies & Analytics */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Cookie aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Cookies
            </h3>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3">
            We use only essential cookies required for the site to function. We do not use advertising, tracking, or third-party cookies.
          </p>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              <strong className="text-lsc-dark dark:text-lsc-cream">Authentication cookie</strong> — keeps you logged in between visits. This is a secure, encrypted cookie that cannot be read by other websites. It is deleted when you log out.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              <strong className="text-lsc-dark dark:text-lsc-cream">Local preferences</strong> — your accessibility settings, theme choice, and reading preferences are stored in your browser (not on our servers) and never shared.
            </li>
          </ul>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-3">
            No consent banner is needed because we only use strictly necessary cookies.
          </p>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <BarChart3 aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Analytics
            </h3>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3">
            We use Umami, a privacy-respecting analytics tool, to understand how people use our website. This helps us improve our services.
          </p>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              No cookies are set by our analytics
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              No personal information is collected
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              We cannot identify individual visitors
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              All data is self-hosted on our own servers — never shared with third parties
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              We only see aggregate information like which pages are most visited and what devices people use
            </li>
          </ul>
        </div>
      </div>

      {/* Contact Section */}
      <section className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800 rounded-xl flex items-center justify-center">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Questions or Concerns?
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          If you have questions about this privacy policy or how we handle your information, please contact us:
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream/80">
            <Bell aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
            <span>{branding.privacy_email}</span>
          </div>
        </div>
      </section>
    </div>
  )
}
