/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import {
  FileText,
  CreditCard,
  BookOpen,
  BookHeadphones,
  Monitor,
  Users,
  UserX,
  Scale,
  AlertTriangle,
  Shield,
  RefreshCw,
  HelpCircle,
  Mail,
  Flag,
  Trash2,
  PenTool,
} from 'lucide-react'
import { useBranding } from '@/contexts/BrandingContext'

export default function TermsOfServicePage(): React.ReactElement {
  const branding = useBranding()
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-lsc-orange to-lsc-orange rounded-xl p-8 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-lsc-white dark:bg-earth-800/10 rounded-xl flex items-center justify-center">
            <FileText aria-hidden="true" className="w-8 h-8" color="#7C6545" />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold">Terms of Service</h1>
            <p className="text-lsc-border">Last updated: March 17, 2026</p>
          </div>
        </div>
        <p className="text-lg text-sage-100 max-w-3xl">
          Welcome to {branding.library_name}. By using our services, facilities, and resources, you agree to these terms and conditions.
        </p>
      </div>

      {/* Introduction */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Agreement to Terms
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          These Terms of Service govern your use of the {branding.library_name}&apos;s website, digital resources, and all related services. By obtaining a library card, accessing our website, or using any of our services, you acknowledge that you have read, understood, and agree to be bound by these terms.
        </p>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          If you do not agree with any part of these terms, please contact us to discuss your concerns or refrain from using our services.
        </p>
      </section>

      {/* Main Content Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Library Card Usage */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <CreditCard aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Library Card Usage
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Library cards are free and open to all community members
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Your library card is for your personal use only and may not be shared with others
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              You are responsible for all materials checked out using your card
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Report lost or stolen cards immediately to prevent unauthorized use
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Keep your contact information current to receive important notifications
            </li>
          </ul>
        </div>

        {/* Borrowing Policies */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Borrowing Policies
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Standard loan period is 21 days for books and 7 days for high-demand items
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Items may be renewed up to 3 times if no holds are pending
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Overdue fines are $0.25 per day with a maximum of $5.00 per item
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              You are responsible for replacement costs for lost or damaged materials
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Accounts with fines over $10.00 will have borrowing privileges suspended until resolved
            </li>
          </ul>
        </div>

        {/* Digital Resources and eBooks */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <BookHeadphones aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Digital Resources and eBooks
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              eBooks and audiobooks are available for borrowing with a valid library card
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Digital loans have set borrowing periods; items are automatically returned when the loan expires
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Downloaded files are for personal use only and may not be redistributed or shared
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Open access titles from Standard Ebooks and similar sources are governed by their respective open licenses
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Circumventing digital rights management (DRM) or copy protections is prohibited
            </li>
          </ul>
        </div>

        {/* Computer and Internet Usage */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Monitor aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Computer and Internet Usage
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Public computers are available on a first-come, first-served basis with a valid library card
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Session time limits apply during busy periods (typically 60 minutes)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Internet access is filtered in accordance with the Children&apos;s Internet Protection Act (CIPA)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Illegal activities, harassment, or accessing inappropriate content is prohibited
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              The library is not responsible for damage to personal devices connected to our network
            </li>
          </ul>
        </div>

        {/* User Conduct */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <Users aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              User Conduct Expectations
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Treat all staff, volunteers, and fellow patrons with respect and courtesy
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Maintain a quiet and respectful atmosphere in designated quiet areas
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Children under 10 must be accompanied by a responsible adult or guardian
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Handle library materials and property with care
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Food and covered beverages are permitted; please clean up after yourself
            </li>
          </ul>
        </div>

        {/* Indie Author Content */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
              <PenTool aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Indie Author Platform
            </h3>
          </div>
          <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Authors retain full copyright of all submitted works
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              By submitting content, authors grant the library a non-exclusive license to distribute it through our lending platform
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              All submissions must be original work; plagiarized or infringing content will be removed
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Content must comply with our content rating and community guidelines
            </li>
            <li className="flex items-start gap-2">
              <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
              Authors may request removal of their works at any time by contacting library staff
            </li>
          </ul>
        </div>
      </div>

      {/* Account Termination */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <UserX aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Account Termination
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          The library reserves the right to suspend or terminate library privileges for the following reasons:
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Repeated violation of library policies or these Terms of Service
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Harassment, threats, or disruptive behavior toward staff or other patrons
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Theft, vandalism, or intentional damage to library property
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Failure to pay outstanding fines or fees exceeding $25.00 for more than 90 days
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Fraudulent use of library cards or services
          </li>
        </ul>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Patrons may appeal suspension decisions by submitting a written request to the Library Director within 30 days.
        </p>
      </section>

      {/* DMCA and Copyright */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <Flag aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            DMCA and Copyright Notices
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          {branding.library_name} respects the intellectual property rights of others. If you believe that content hosted on our platform infringes your copyright, you may submit a notice under the Digital Millennium Copyright Act (DMCA).
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            DMCA takedown requests can be submitted through our{' '}
            <Link
              to="/indie/dmca"
              className="text-lsc-orange dark:text-lsc-orange-light underline decoration-2 underline-offset-2 hover:decoration-lsc-orange/50"
            >
              DMCA Notice form
            </Link>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Our designated DMCA agent can be reached at {branding.contact_email}
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We will respond to valid notices promptly and remove infringing content as required by law
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Repeat infringers will have their accounts terminated
          </li>
        </ul>
      </section>

      {/* Intellectual Property */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <Scale aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Intellectual Property
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          The library&apos;s website content, logos, and original materials are protected by copyright and trademark laws. You may:
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Use materials for personal, non-commercial purposes
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Share links to our website and resources
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Print or download materials for educational use with proper attribution
          </li>
        </ul>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          You may not reproduce, distribute, or create derivative works from our content without written permission. Digital resources accessed through the library are subject to their respective licensing agreements.
        </p>
      </section>

      {/* Limitation of Liability */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Limitation of Liability
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          {branding.library_name} provides services and resources in good faith but cannot guarantee:
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Uninterrupted access to digital resources or website availability
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            The accuracy, completeness, or currency of information in our collection
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Security of personal property left unattended on library premises
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Content accessed through external links or third-party databases
          </li>
        </ul>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          The library shall not be liable for any indirect, incidental, or consequential damages arising from your use of our services. Our total liability is limited to the amount of any fees you have paid to the library.
        </p>
      </section>

      {/* Privacy and Data */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <Shield aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Privacy and Your Data
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Your privacy is important to us. We collect and use your personal information in accordance with our{' '}
          <Link
            to="/privacy"
            className="text-lsc-orange dark:text-lsc-orange-light underline decoration-2 underline-offset-2 hover:decoration-lsc-orange/50"
          >
            Privacy Policy
          </Link>
          , which explains how we protect your data, what information we collect, and how we use it.
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Personal information is encrypted at rest and protected by industry-standard security measures
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Borrowing history and reading activity are private and will not be disclosed except as required by law
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We do not sell or share your data with third parties for marketing purposes
          </li>
        </ul>
      </section>

      {/* Data Retention and Deletion */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <Trash2 aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Data Retention and Account Deletion
          </h3>
        </div>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            You may request a full export of your personal data at any time through your account settings
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            You may request deletion of your account and associated personal data by contacting library staff
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Account deletion is permanent and cannot be reversed; outstanding fines must be resolved first
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Certain records may be retained as required by law or for legitimate library operational needs
          </li>
        </ul>
      </section>

      {/* Changes to Terms */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center">
            <RefreshCw aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Changes to Terms
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          We may update these Terms of Service from time to time to reflect changes in our practices, technology, legal requirements, or other factors. When we make changes:
        </p>
        <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            We will update the &quot;Last updated&quot; date at the top of this page
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Significant changes will be announced on our website and at library locations
          </li>
          <li className="flex items-start gap-2">
            <span className="text-lsc-orange dark:text-lsc-orange-light mt-1">•</span>
            Your continued use of library services constitutes acceptance of the updated terms
          </li>
        </ul>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          We encourage you to review these terms periodically. If you have concerns about any changes, please contact us before continuing to use our services.
        </p>
      </section>

      {/* Contact Section */}
      <section className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800 rounded-xl flex items-center justify-center">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Questions About These Terms?
          </h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          If you have questions about these Terms of Service or need clarification on any policies, please contact us:
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream/80">
            <Mail aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
            <span>{branding.contact_email}</span>
          </div>
        </div>
      </section>
    </div>
  )
}
