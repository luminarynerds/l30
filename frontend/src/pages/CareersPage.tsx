/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react";
import {
  Briefcase,
  Sparkles,
  BookOpen,
  Users,
  Heart,
  ArrowRight,
  CheckCircle2,
  Mail,
  Building2,
  GraduationCap,
  Library,
  Lightbulb,
  BarChart3,
  Globe,
} from 'lucide-react';
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { useBranding } from '@/contexts/BrandingContext'

const benefits = [
  'Comprehensive health, dental, and vision insurance',
  'Generous paid time off and sick leave',
  'State pension/retirement plan participation',
  'Professional development budget — conferences, certifications, courses (you choose)',
  'Tuition reimbursement for library science, IT, social work, or related degrees',
  'Flexible and hybrid scheduling where role allows',
  'Free library card with extended borrowing privileges',
  'Full access to Makerspace equipment and creative tools',
  'Dedicated learning time — 4 hours/month for professional growth on the clock',
  'Staff book club, wellness programs, and quiet reading time (really!)',
];

const futureRoles = [
  'Digital Services Librarian',
  'Youth Services Librarian',
  'Community Engagement Librarian',
  'Makerspace & Programs Librarian',
  'Bilingual Reference Librarian',
];

const values = [
  {
    icon: Heart,
    title: 'Community First',
    description: 'A library card should be the great equalizer. Every service we build — from AI search to legal aid to home delivery — exists to serve people who need it most.',
  },
  {
    icon: BookOpen,
    title: 'Radical Learning',
    description: 'We don\'t just help patrons learn — we learn constantly ourselves. Our staff are expected to grow, experiment, and stay curious about new tools and community needs.',
  },
  {
    icon: Users,
    title: 'Dignity & Privacy',
    description: 'What a patron reads, researches, or asks for help with is their business. We guard intellectual freedom and data privacy as core professional values.',
  },
  {
    icon: Sparkles,
    title: 'Technology as Care',
    description: 'We don\'t adopt technology to be impressive. We adopt it because it helps a homebound patron get books, a family find legal resources, or a kid discover a love of making.',
  },
];

export default function CareersPage(): React.ReactElement {
    const branding = useBranding()
  const { t } = useTranslation()
  const [notifyEmail, setNotifyEmail] = useState("")
  const [notifySubmitted, setNotifySubmitted] = useState(() => {
    return localStorage.getItem("l30-career-notify-email") !== null
  })

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (notifyEmail) {
      localStorage.setItem("l30-career-notify-email", notifyEmail)
      setNotifySubmitted(true)
    }
  }

  return (
    <StandardPageLayout
      title="Careers"
      subtitle={t('careers.helpUsBuildTheLibrary')}
      icon={Briefcase}
    >

      {/* Why Work Here */}
      <section className="py-12 bg-lsc-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream/50 dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Library className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  Why Work at {branding.library_name}?
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-4">
                    We're not your grandmother's library — though your grandmother would love it here, and she might be using our genealogy DNA tools to find a cousin she didn't know about.
                  </p>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-4">
                    This is a next-generation library platform that powers everything from AI-assisted research and semantic search to legal aid resources, indie author publishing, Makerspace workshops, and home delivery for homebound patrons. Our team runs all of it — librarians, technologists, community navigators, makers, and privacy specialists.
                  </p>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed">
                    We're hiring people who believe a library card is the most powerful tool in a community. People who can teach a teenager to evaluate AI outputs, help a retiree self-publish a memoir, guide a family through bankruptcy resources with dignity, and keep patron data safe while doing it all. If that sounds like you, keep reading.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Thinking About Becoming A Librarian */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            Thinking About Becoming A Librarian?
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center mb-10 max-w-2xl mx-auto">
            The 2030 librarian is part educator, part technologist, part community advocate. Here's what the pathway looks like.
          </p>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {/* Education */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <GraduationCap className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Education</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                An MLS/MLIS opens doors, but we value demonstrated skill and diverse backgrounds. Library science, social work, IT, education, and community health all prepare you for this work.
              </p>
              <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.typicallyYearsOfFullTime')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.someProgramsOfferOnlineOptions')}</span>
                </li>
              </ul>
            </div>

            {/* Career Paths */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Career Paths</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Modern library roles span community services, technology, data privacy, creative programming, and specialized reference — far beyond the traditional desk.
              </p>
              <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.publicAcademicOrSpecialLibraries')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.digitalServicesAndTechnologyRoles')}</span>
                </li>
              </ul>
            </div>

            {/* Professional Growth */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <Lightbulb className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Professional Growth</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                The field is evolving fast. We invest in continuous learning — certifications, conferences, and dedicated on-the-clock growth time for every staff member.
              </p>
              <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Specialized certifications available</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.leadershipAndManagementOpportunities')}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Resources */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <div className="flex items-start gap-4">
              <Globe className="w-6 h-6 text-lsc-rose flex-shrink-0" />
              <div>
                <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">Learn More</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                  Want to explore library science further? Here are some resources to get started:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <ArrowRight className="w-4 h-4 text-lsc-rose flex-shrink-0 mt-0.5" />
                    <span>{t('careers.americanLibraryAssociationAla')} <a href="https://www.ala.org" target="_blank" rel="noopener noreferrer" className="text-lsc-rose hover:underline">www.ala.org</a></span>
                  </li>
                  <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <ArrowRight className="w-4 h-4 text-lsc-rose flex-shrink-0 mt-0.5" />
                    <span>{t('careers.alaAccreditedProgramsSearchFor')}</span>
                  </li>
                  <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <ArrowRight className="w-4 h-4 text-lsc-rose flex-shrink-0 mt-0.5" />
                    <span>{t('careers.libraryJobBoardsExploreOpportunities')}</span>
                  </li>
                  <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <ArrowRight className="w-4 h-4 text-lsc-rose flex-shrink-0 mt-0.5" />
                    <span>{t('careers.informationalInterviewsConnectWithLibrarians')}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            What We Value
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center mb-10 max-w-2xl mx-auto">
            Our team is united by these core principles that guide everything we do.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value) => (
              <div
                key={value.title}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 text-center border border-lsc-border dark:border-earth-700"
              >
                <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-6 h-6 text-sage-600 dark:text-sage-400" />
                </div>
                <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{value.title}</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Current Openings */}
      <section className="py-16 bg-lsc-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  Current Openings
                </h2>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-4">
                  We're not actively hiring right now. But we're a growing library, and we'd love to meet people who care about this work before a role opens up.
                </p>
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80 font-medium mb-3">
                  Stay tuned for future openings such as:
                </p>
                <ul className="space-y-2 mb-6">
                  {futureRoles.map((role) => (
                    <li key={role} className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span>{role}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href={`mailto:${branding.contact_email}?subject=Future Openings`}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium rounded-xl transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  Introduce Yourself
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Email Notification Signup */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-full flex items-center justify-center">
                <Mail className="w-6 h-6 text-lsc-rose" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                  Get notified when positions open
                </h2>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
                  Leave your email and we will reach out when we have openings that match your interests.
                </p>
                {notifySubmitted ? (
                  <div className="flex items-center gap-3 bg-sage-50 dark:bg-sage-900/30 rounded-lg p-4 motion-safe:animate-fade-in">
                    <CheckCircle2 className="w-5 h-5 text-sage-600 dark:text-sage-400 flex-shrink-0" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                      We will be in touch. Thank you for your interest.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="email"
                      required
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      placeholder="your@email.com"
                      aria-label="Email address for job notifications"
                      className="flex-1 px-4 py-3 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-earth-400 dark:placeholder:text-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-rose/50 motion-safe:transition-shadow"
                    />
                    <button
                      type="submit"
                      className="px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium rounded-lg motion-safe:transition-colors"
                    >
                      Notify Me
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-12 bg-sage-100 dark:bg-sage-900">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-8">
            Benefits & Perks
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-lsc-white dark:bg-earth-700 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                </div>
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to Apply */}
      <section className="py-16 bg-lsc-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-lsc-rose rounded-full flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  How to Apply
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-4">
                    Ready to join our team? Here's what we need from you:
                  </p>
                  <ul className="space-y-2 mb-6">
                    <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Resume/CV</strong> highlighting relevant experience</span>
                    </li>
                    <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Cover letter</strong> telling us why you're excited about this role</span>
                    </li>
                    <li className="flex items-start gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Three professional references</strong> (we promise to be gentle)</span>
                    </li>
                  </ul>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 leading-relaxed mb-6">
                    Email your application materials to <a href={`mailto:${branding.contact_email}`} className="text-lsc-rose hover:underline">{branding.contact_email}</a> with the job title in the subject line. We review applications on a rolling basis and will contact qualified candidates for interviews.
                  </p>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                    {branding.library_name} is an equal opportunity employer. We celebrate diversity and are committed to creating an inclusive environment for all employees.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Questions About Working Here?
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-8">
            We're happy to chat about our open positions, work culture, or anything else you'd like to know. Reach out anytime!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <a
              href={`mailto:${branding.contact_email}`}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium rounded-xl transition-colors"
            >
              <Mail className="w-4 h-4" />
              {branding.contact_email}
            </a>
            <a
              href="/about"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-white dark:bg-earth-700 hover:bg-sage-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-700 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              Learn About Us
            </a>
          </div>
        </div>
      </section>

    </StandardPageLayout>
  );
}
