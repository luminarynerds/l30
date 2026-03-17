import { Link } from 'react-router-dom'
import {
  FileText,
  CreditCard,
  BookOpen,
  Monitor,
  Users,
  UserX,
  Scale,
  AlertTriangle,
  Shield,
  RefreshCw,
  HelpCircle,
  Phone,
  Mail,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

export default function TermsOfServicePage(): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-accent to-brand-accent rounded-xl p-8 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-white dark:bg-earth-800/10 rounded-xl flex items-center justify-center">
            <FileText aria-hidden="true" className="w-8 h-8" color="#7C6545" />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold">Terms of Service</h1>
            <p className="text-brand-border">{t('termsOfService.lastUpdatedMarchEst')}</p>
          </div>
        </div>
        <p className="text-lg text-sage-100 max-w-3xl">
          Welcome to {libraryConfig.city}, Somewhere North. By using our services, facilities, and resources, you agree to these terms and conditions.
        </p>
      </div>

      {/* Introduction */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-4">
          Agreement to Terms
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          These Terms of Service govern your use of the {libraryConfig.city} Regional Library's physical locations, website, digital resources, and all related services. By obtaining a library card, accessing our website, or using any of our services, you acknowledge that you have read, understood, and agree to be bound by these terms.
        </p>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          If you do not agree with any part of these terms, please contact us to discuss your concerns or refrain from using our services.
        </p>
      </section>

      {/* Main Content Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Library Card Usage */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <CreditCard aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Library Card Usage
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Library cards are free for residents of the {libraryConfig.city} service area
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Your library card is for your personal use only and may not be shared with others
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              You are responsible for all materials checked out using your card
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Report lost or stolen cards immediately to prevent unauthorized use
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Keep your contact information current to receive important notifications
            </li>
          </ul>
        </div>

        {/* Borrowing Policies */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Borrowing Policies and Fines
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Standard loan period is 21 days for books and 7 days for high-demand items
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Items may be renewed up to 3 times if no holds are pending
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Overdue fines are $0.25 per day with a maximum of $5.00 per item
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              You are responsible for replacement costs for lost or damaged materials
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Accounts with fines over $10.00 will have borrowing privileges suspended
            </li>
          </ul>
        </div>

        {/* Computer and Internet Usage */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <Monitor aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Computer and Internet Usage
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Public computers are available on a first-come, first-served basis with a valid library card
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Session time limits apply during busy periods (typically 60 minutes)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Internet access is filtered in accordance with the Children's Internet Protection Act (CIPA)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Illegal activities, harassment, or accessing inappropriate content is prohibited
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              The library is not responsible for damage to personal devices connected to our network
            </li>
          </ul>
        </div>

        {/* User Conduct */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <Users aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              User Conduct Expectations
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Treat all staff, volunteers, and fellow patrons with respect and courtesy
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Maintain a quiet and respectful atmosphere in designated quiet areas
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Children under 10 must be accompanied by a responsible adult or guardian
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Handle library materials and property with care
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Food and covered beverages are permitted; please clean up after yourself
            </li>
          </ul>
        </div>
      </div>

      {/* Account Termination */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
            <UserX aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Account Termination
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          The library reserves the right to suspend or terminate library privileges for the following reasons:
        </p>
        <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Repeated violation of library policies or these Terms of Service
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Harassment, threats, or disruptive behavior toward staff or other patrons
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Theft, vandalism, or intentional damage to library property
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Failure to pay outstanding fines or fees exceeding $25.00 for more than 90 days
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Fraudulent use of library cards or services
          </li>
        </ul>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          Patrons may appeal suspension decisions by submitting a written request to the Library Director within 30 days.
        </p>
      </section>

      {/* Intellectual Property */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
            <Scale aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Intellectual Property
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          The library's website content, logos, and original materials are protected by copyright and trademark laws. You may:
        </p>
        <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Use materials for personal, non-commercial purposes
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Share links to our website and resources
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Print or download materials for educational use with proper attribution
          </li>
        </ul>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          You may not reproduce, distribute, or create derivative works from our content without written permission. Digital resources accessed through the library are subject to their respective licensing agreements.
        </p>
      </section>

      {/* Limitation of Liability */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Limitation of Liability
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          {libraryConfig.city} Regional Library provides services and resources in good faith but cannot guarantee:
        </p>
        <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Uninterrupted access to digital resources or website availability
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            The accuracy, completeness, or currency of information in our collection
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Security of personal property left unattended on library premises
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Content accessed through external links or third-party databases
          </li>
        </ul>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          The library shall not be liable for any indirect, incidental, or consequential damages arising from your use of our services. Our total liability is limited to the amount of any fees you have paid to the library.
        </p>
      </section>

      {/* Privacy Reference */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
            <Shield aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Privacy
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          Your privacy is important to us. We collect and use your personal information in accordance with our Privacy Policy, which explains how we protect your data, what information we collect, and how we use it.
        </p>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          Please review our{' '}
          <Link
            to="/privacy"
            className="text-brand-accent dark:text-brand-accent-light underline decoration-2 underline-offset-2 hover:decoration-brand-accent/50"
          >
            Privacy Policy
          </Link>{' '}
          for complete details about our data practices. By using our services, you consent to the collection and use of information as described in the Privacy Policy.
        </p>
      </section>

      {/* Changes to Terms */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
            <RefreshCw aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Changes to Terms
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          We may update these Terms of Service from time to time to reflect changes in our practices, technology, legal requirements, or other factors. When we make changes:
        </p>
        <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-4">
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            We will update the "Last updated" date at the top of this page
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Significant changes will be announced on our website and at library locations
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
            Your continued use of library services constitutes acceptance of the updated terms
          </li>
        </ul>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          We encourage you to review these terms periodically. If you have concerns about any changes, please contact us before continuing to use our services.
        </p>
      </section>

      {/* Contact Section */}
      <section className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-earth-800 rounded-xl flex items-center justify-center">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Questions About These Terms?
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          If you have questions about these Terms of Service or need clarification on any policies, please contact us:
        </p>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex items-center gap-2 text-brand-dark dark:text-brand-cream/80">
            <Mail aria-hidden="true" className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
            <span>{libraryConfig.email}</span>
          </div>
          <div className="flex items-center gap-2 text-brand-dark dark:text-brand-cream/80">
            <Phone aria-hidden="true" className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
            <span>(555) 123-4567</span>
          </div>
        </div>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
          {libraryConfig.city} Regional Library<br />
          123 Main Street, {libraryConfig.city}, SN 12345
        </p>
      </section>
    </div>
  )
}
