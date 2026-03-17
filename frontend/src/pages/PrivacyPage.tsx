import { Shield, Lock, Eye, FileText, UserCheck, Database, Bell, HelpCircle, Cookie, BarChart3 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

export default function PrivacyPage(): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-accent to-brand-accent rounded-xl p-8 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-white dark:bg-earth-800/10 rounded-xl flex items-center justify-center">
            <Shield aria-hidden="true" className="w-8 h-8" color="#7C6545" />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold">Privacy Policy</h1>
            <p className="text-brand-border">{t('privacy.lastUpdatedMarchEst')}</p>
          </div>
        </div>
        <p className="text-lg text-sage-100 max-w-3xl">
          {libraryConfig.city}, Somewhere North is committed to protecting your privacy and ensuring the confidentiality of your personal information.
        </p>
      </div>

      {/* Introduction */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-4">
          Our Commitment to Privacy
        </h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          We believe that privacy is a fundamental right. This policy explains how we collect, use, and protect your personal information when you use our library services, website, and digital resources.
        </p>
      </section>

      {/* Main Content Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Information We Collect */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <Database aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Information We Collect
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Name, address, and contact information for library card registration
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Borrowing history (retained only while items are checked out)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Event registrations and program participation
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Computer and Wi-Fi usage statistics (anonymized means we track how often and when people use these services, but we do not track who uses them or what websites are visited)
            </li>
          </ul>
        </div>

        {/* How We Use Information */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <FileText aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              How We Use Your Information
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              To provide library services and manage your account
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              To send notifications about holds, due dates, and events
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              To improve our services and programs
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              To comply with legal requirements
            </li>
          </ul>
        </div>

        {/* Data Protection */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <Lock aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Data Protection
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Encrypted data transmission and storage (your information is scrambled when sent to our servers and locked in secure storage, so others cannot read it)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Regular security audits and updates
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Staff training on privacy and confidentiality
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Limited access to personal information (only a small number of authorized staff members can view your personal details, and only when needed to help you)
            </li>
          </ul>
        </div>

        {/* Your Rights */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <UserCheck aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Your Rights
            </h3>
          </div>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Access your personal information upon request
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Request corrections to inaccurate data
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Opt out of non-essential communications
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              Request deletion of your account
            </li>
          </ul>
        </div>
      </div>

      {/* Third-Party Services */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
            <Eye aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Third-Party Services
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          Some of our digital resources are provided by third-party vendors. When you use these services, their privacy policies may also apply. We carefully vet our vendors to ensure they meet our privacy standards.
        </p>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          Our website may contain links to external sites. We are not responsible for the privacy practices of these sites and encourage you to review their policies.
        </p>
      </section>

      {/* Cookies & Analytics */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <Cookie aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Cookies
            </h3>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-3">
            We use only essential cookies required for the site to function. We do not use advertising, tracking, or third-party cookies.
          </p>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              <strong className="text-brand-dark dark:text-brand-cream">Authentication cookie</strong> — keeps you logged in between visits. This is a secure, encrypted cookie that cannot be read by other websites. It is deleted when you log out.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              <strong className="text-brand-dark dark:text-brand-cream">Local preferences</strong> — your accessibility settings, theme choice, and reading preferences are stored in your browser (not on our servers) and never shared.
            </li>
          </ul>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mt-3">
            No consent banner is needed because we only use strictly necessary cookies.
          </p>
        </div>

        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
              <BarChart3 aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
              Analytics
            </h3>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-3">
            We use Umami, a privacy-respecting analytics tool, to understand how people use our website. This helps us improve our services.
          </p>
          <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              No cookies are set by our analytics
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              No personal information is collected
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              We cannot identify individual visitors
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              All data is self-hosted on our own servers — never shared with third parties
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-accent dark:text-brand-accent-light mt-1">•</span>
              We only see aggregate information like which pages are most visited and what devices people use
            </li>
          </ul>
        </div>
      </div>

      {/* Contact Section */}
      <section className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-cream dark:bg-earth-800 rounded-xl flex items-center justify-center">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Questions or Concerns?
          </h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          If you have questions about this privacy policy or how we handle your information, please contact us:
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2 text-brand-dark dark:text-brand-cream/80">
            <Bell aria-hidden="true" className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
            <span>privacy@{libraryConfig.domain}</span>
          </div>
          <div className="flex items-center gap-2 text-brand-dark dark:text-brand-cream/80">
            <span>{libraryConfig.phone}</span>
          </div>
        </div>
      </section>
    </div>
  )
}
