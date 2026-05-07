/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { PersonStanding, Eye, Ear, Hand, Monitor, MessageCircle, Phone, Mail } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { useBranding } from '@/contexts/BrandingContext'

export default function AccessibilityPage(): JSX.Element {
  const branding = useBranding()
  const { t } = useTranslation()
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-lsc-orange to-lsc-orange rounded-xl p-8 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-lsc-white dark:bg-earth-800/10 rounded-xl flex items-center justify-center">
            <PersonStanding aria-hidden="true" className="w-8 h-8" color="#7C6545" />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold">Accessibility</h1>
            <p className="text-white/80">{t('accessibility.ourCommitmentToInclusiveAccess')}</p>
          </div>
        </div>
        <p className="text-lg text-sage-100 max-w-3xl">
          {branding.library_name} is committed to ensuring that our services, facilities, and digital resources are accessible to all members of our community.
        </p>
      </div>

      {/* Statement */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Accessibility Statement
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          We strive to comply with the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA and applicable accessibility standards. We are continuously working to improve the accessibility of our website and services.
        </p>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Our goal is to provide an equitable experience for all patrons, regardless of ability.
        </p>
      </section>

      {/* Services Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Visual Accessibility */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Eye aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Visual Accessibility
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Large print books and materials
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Screen magnification software on public computers
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              JAWS and NVDA screen readers available
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              High contrast website option
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Braille materials and BARD access (BARD is a free audiobook library from the Library of Congress for people with reading disabilities)
            </li>
          </ul>
        </div>

        {/* Hearing Accessibility */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Ear aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Hearing Accessibility
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Hearing loop system at service desks
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Video relay service (VRS) available
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Captioned videos and programs
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              ASL interpretation upon request for events
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Visual alerts and notifications
            </li>
          </ul>
        </div>

        {/* Physical Accessibility */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Hand aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Physical Accessibility
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Wheelchair accessible entrance and aisles
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Accessible parking spaces near entrance
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Elevator access to all floors
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Adjustable height computer workstations
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Home delivery service for patrons who cannot visit
            </li>
          </ul>
        </div>

        {/* Digital Accessibility */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Monitor aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Digital Accessibility
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              WCAG 2.1 Level AA compliant website
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Keyboard navigation support
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Screen reader compatible catalog
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Text resizing without loss of functionality
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Alternative text for images
            </li>
          </ul>
        </div>
      </div>

      {/* Assistive Technology */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Assistive Technology Available
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 text-center">
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">Screen Readers</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">JAWS, NVDA</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 text-center">
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">Magnification</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">ZoomText, Built-in</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 text-center">
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">Voice Control</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Dragon, Voice Access</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 text-center">
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">Alternative Input</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('accessibility.switchAccessEyeTracking')}</p>
          </div>
        </div>
      </section>

      {/* Feedback Section */}
      <section className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800 rounded-xl flex items-center justify-center">
            <MessageCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Accessibility Feedback
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          We want to hear from you about accessibility. Please tell us if you encounter barriers such as: website difficult to read, confusing instructions, missing video captions, buttons too small to click, or staff not understanding your accessibility needs. Contact us:
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream/80">
            <Phone aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
            <span>{branding.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream/80">
            <Mail aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
            <span>{branding.contact_email}</span>
          </div>
        </div>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-4">
          We respond to accessibility feedback within 2 business days (Monday through Friday). If we cannot fix the issue immediately, we will explain what we are doing and when you can expect a solution.
        </p>
      </section>
    </div>
  )
}
