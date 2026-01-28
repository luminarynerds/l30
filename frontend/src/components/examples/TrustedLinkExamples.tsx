/**
 * TrustedLink Component Usage Examples
 *
 * Complete, copy-paste ready examples for integrating TrustedLink
 * into your resource pages and components.
 */

import React from 'react'
import TrustedLink from '../TrustedLink'
import {
  Shield,
  Award,
  FileText,
  BookOpen,
  Zap,
  Globe,
  Lock,
  Home,
  Building2,
  Heart,
  Search,
} from 'lucide-react'
import type { TrustBadgeColor } from '../TrustedLink'

// ============================================================================
// Example 1: Privacy & Security Resources
// ============================================================================

export function PrivacySecurityResources() {
  const resources = [
    {
      href: 'https://support.google.com/websearch/troubleshooter/9685456',
      title: 'Google Search Result Removal Request',
      domain: 'support.google.com',
      description:
        'Request removal of personal information like phone numbers and addresses from Google Search results.',
      badge: 'Official Google Tool',
      badgeColor: 'blue' as const,
      icon: Shield,
      isVerified: true,
    },
    {
      href: 'https://www.canada.ca/en/services/benefits/contact.html',
      title: 'Service Canada - Personal Information Protection',
      domain: 'canada.ca',
      description:
        'Official Canadian government resource for understanding your privacy rights and personal data protection.',
      badge: 'Government Service',
      badgeColor: 'green' as const,
      icon: Award,
      isVerified: true,
    },
    {
      href: 'https://www.consumer.ftc.gov/articles/0040-internet-security',
      title: 'FTC Guide to Internet Security',
      domain: 'consumer.ftc.gov',
      description:
        'Comprehensive guide from the U.S. Federal Trade Commission on keeping your internet activities secure.',
      badge: 'Official US Government',
      badgeColor: 'green' as const,
      icon: Lock,
    },
  ]

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Privacy & Security Resources
        </h2>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Learn how to protect your personal information online
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource, index) => (
          <TrustedLink key={index} {...resource} />
        ))}
      </div>
    </section>
  )
}

// ============================================================================
// Example 2: Job Search & Employment Resources
// ============================================================================

export function JobSearchResources() {
  const resources = [
    {
      href: 'https://www.indeed.com/resumes',
      title: 'Indeed Resume Maker',
      domain: 'indeed.com',
      description:
        'Free resume builder with ATS-optimized templates and instant downloads.',
      badge: 'Free Tool',
      badgeColor: 'orange' as const,
      icon: FileText,
    },
    {
      href: 'https://www.canada.ca/en/services/jobs/opportunities.html',
      title: 'Government of Canada Jobs Portal',
      domain: 'canada.ca',
      description:
        'Official Canadian government job board with public sector employment opportunities.',
      badge: 'Official Government',
      badgeColor: 'green' as const,
      icon: Building2,
      isVerified: true,
    },
    {
      href: 'https://www.linkedin.com/jobs',
      title: 'LinkedIn Job Search',
      domain: 'linkedin.com',
      description:
        'Professional networking platform with comprehensive job listings and career resources.',
      badge: 'Library Verified',
      badgeColor: 'orange' as const,
      icon: Zap,
    },
  ]

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Job Search & Employment
        </h2>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Find jobs, build your resume, and advance your career
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource, index) => (
          <TrustedLink key={index} {...resource} />
        ))}
      </div>
    </section>
  )
}

// ============================================================================
// Example 3: Learning & Education Resources
// ============================================================================

export function LearningResources() {
  const resources = [
    {
      href: 'https://www.skillshare.com',
      title: 'Skillshare Online Classes',
      domain: 'skillshare.com',
      description:
        'Thousands of classes in creative skills from design to coding with free trial access.',
      badge: 'Free Trial',
      badgeColor: 'orange' as const,
      icon: BookOpen,
    },
    {
      href: 'https://www.coursera.org',
      title: 'Coursera - University-Level Courses',
      domain: 'coursera.org',
      description:
        'Learn from top universities and companies with professional certificates available.',
      badge: 'Free & Paid',
      badgeColor: 'purple' as const,
      icon: Award,
      isVerified: true,
    },
    {
      href: 'https://www.khanacademy.org',
      title: 'Khan Academy - Free Learning',
      domain: 'khanacademy.org',
      description:
        'Completely free educational resource covering math, science, history, and more.',
      badge: 'Completely Free',
      badgeColor: 'green' as const,
      icon: BookOpen,
      isVerified: true,
    },
  ]

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Learning & Education
        </h2>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Expand your skills with these curated learning platforms
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource, index) => (
          <TrustedLink key={index} {...resource} />
        ))}
      </div>
    </section>
  )
}

// ============================================================================
// Example 4: Health & Wellness Resources
// ============================================================================

export function HealthWellnessResources() {
  const resources = [
    {
      href: 'https://www.healthline.com',
      title: 'Healthline - Health Information',
      domain: 'healthline.com',
      description:
        'Evidence-based health information and expert medical resources from verified doctors.',
      badge: 'Medical Reviewed',
      badgeColor: 'blue' as const,
      icon: Heart,
      isVerified: true,
    },
    {
      href: 'https://www.canada.ca/en/services/health.html',
      title: 'Government of Canada Health Services',
      domain: 'canada.ca',
      description:
        'Official Canadian government resource for health information and service availability.',
      badge: 'Official Government',
      badgeColor: 'green' as const,
      icon: Award,
      isVerified: true,
    },
    {
      href: 'https://www.headspace.com',
      title: 'Headspace - Meditation & Mindfulness',
      domain: 'headspace.com',
      description:
        'Meditation and mindfulness app with free guided sessions and sleep content.',
      badge: 'Free Tier Available',
      badgeColor: 'orange' as const,
      icon: Heart,
    },
  ]

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Health & Wellness
        </h2>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Take care of your physical and mental health
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource, index) => (
          <TrustedLink key={index} {...resource} />
        ))}
      </div>
    </section>
  )
}

// ============================================================================
// Example 5: Digital Tools & Productivity
// ============================================================================

export function ProductivityTools() {
  const resources = [
    {
      href: 'https://www.grammarly.com',
      title: 'Grammarly Writing Assistant',
      domain: 'grammarly.com',
      description:
        'AI-powered writing tool helping improve clarity, engagement, and correctness of your writing.',
      badge: 'Free Trial Available',
      badgeColor: 'orange' as const,
      icon: Zap,
    },
    {
      href: 'https://www.notion.so',
      title: 'Notion - All-in-One Workspace',
      domain: 'notion.so',
      description:
        'Versatile workspace for notes, databases, wikis, and project management in one place.',
      badge: 'Free Plan',
      badgeColor: 'orange' as const,
      icon: Search,
    },
    {
      href: 'https://www.canva.com',
      title: 'Canva - Design & Graphics',
      domain: 'canva.com',
      description:
        'Intuitive design tool with templates for creating graphics, presentations, and social media content.',
      badge: 'Free & Premium',
      badgeColor: 'orange' as const,
      icon: Award,
    },
  ]

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Digital Tools & Productivity
        </h2>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Boost your productivity with these essential tools
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource, index) => (
          <TrustedLink key={index} {...resource} />
        ))}
      </div>
    </section>
  )
}

// ============================================================================
// Example 6: Individual Resource Card
// ============================================================================

export function IndividualResourceCard() {
  return (
    <div className="max-w-md mx-auto">
      <TrustedLink
        href="https://www.duolingo.com"
        title="Duolingo - Learn Languages"
        domain="duolingo.com"
        description="Learn new languages with bite-sized lessons that are fun and engaging."
        badge="Free App"
        badgeColor="orange"
        icon={BookOpen}
        isVerified
      />
    </div>
  )
}

// ============================================================================
// Example 7: Resource Grid with Custom Layout
// ============================================================================

export function ResourceGridLayout() {
  const allResources = [
    {
      href: 'https://www.wikipedia.org',
      title: 'Wikipedia - Free Encyclopedia',
      domain: 'wikipedia.org',
      description: 'Comprehensive, freely available encyclopedia written by volunteers worldwide.',
      badge: 'Free Resource',
      badgeColor: 'green' as const,
      icon: Globe,
      isVerified: true,
    },
    {
      href: 'https://www.youtube.com/creator_studio',
      title: 'YouTube Creator Tools',
      domain: 'youtube.com',
      description: 'Free tools and resources for creating and uploading video content.',
      badge: 'Official Tool',
      badgeColor: 'blue' as const,
      icon: Zap,
    },
    {
      href: 'https://www.audible.com',
      title: 'Audible Audiobooks',
      domain: 'audible.com',
      description: 'Large collection of audiobooks with subscription or per-purchase options.',
      badge: 'Free Trial',
      badgeColor: 'orange' as const,
      icon: BookOpen,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Library Digital Resources
        </h1>
        <p className="text-xl text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl">
          Browse our carefully curated collection of trusted digital tools and resources available to all library members.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allResources.map((resource, index) => (
          <TrustedLink key={index} {...resource} />
        ))}
      </div>

      <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 border-2 border-lsc-border dark:border-earth-700">
        <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Questions about these resources?
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Contact the library at{' '}
          <a
            href="mailto:resources@littleschitt.com"
            className="font-bold text-lsc-orange hover:underline"
          >
            resources@littleschitt.com
          </a>
        </p>
      </div>
    </div>
  )
}

// ============================================================================
// Example 8: Dynamic Resource List
// ============================================================================

interface ResourceItem {
  id: string
  href: string
  title: string
  domain: string
  description: string
  badge?: string
  badgeColor?: TrustBadgeColor
  icon?: React.ComponentType<{ className?: string }>
  isVerified?: boolean
  category: 'learning' | 'tools' | 'government' | 'health'
}

export function DynamicResourceList({
  resources,
  category,
}: {
  resources: ResourceItem[]
  category?: ResourceItem['category']
}) {
  const filtered = category
    ? resources.filter((r) => r.category === category)
    : resources

  return (
    <div className="space-y-4">
      {filtered.length === 0 ? (
        <div className="text-center py-8 text-lsc-dark/60 dark:text-lsc-cream/60">
          No resources found in this category.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((resource) => (
            <TrustedLink
              key={resource.id}
              href={resource.href}
              title={resource.title}
              domain={resource.domain}
              description={resource.description}
              badge={resource.badge}
              badgeColor={resource.badgeColor}
              icon={resource.icon}
              isVerified={resource.isVerified}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Example 9: Searchable Resources
// ============================================================================

export function SearchableResources() {
  const [searchTerm, setSearchTerm] = React.useState('')

  const allResources = [
    {
      href: 'https://www.grammarly.com',
      title: 'Grammarly Writing Assistant',
      domain: 'grammarly.com',
      description: 'AI-powered writing tool for better communication.',
      keywords: ['writing', 'tools', 'ai'],
      badge: 'Free Trial',
      badgeColor: 'orange' as const,
      icon: Zap,
    },
    {
      href: 'https://www.skillshare.com',
      title: 'Skillshare Learning',
      domain: 'skillshare.com',
      description: 'Online classes and skill development.',
      keywords: ['learning', 'education', 'classes'],
      badge: 'Free Trial',
      badgeColor: 'orange' as const,
      icon: BookOpen,
    },
  ]

  const filtered = allResources.filter(
    (r) =>
      r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.keywords.some((k) => k.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      <div>
        <input
          type="text"
          placeholder="Search resources..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border-2 border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:border-lsc-orange"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((resource, index) => (
          <TrustedLink
            key={index}
            href={resource.href}
            title={resource.title}
            domain={resource.domain}
            description={resource.description}
            badge={resource.badge}
            badgeColor={resource.badgeColor}
            icon={resource.icon}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-8 text-lsc-dark/60 dark:text-lsc-cream/60">
          No resources match your search. Try different keywords.
        </div>
      )}
    </div>
  )
}
