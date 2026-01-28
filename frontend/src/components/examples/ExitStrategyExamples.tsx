/**
 * ExitStrategySection Component Usage Examples
 *
 * Complete, copy-paste ready examples for integrating ExitStrategySection
 * into your resource and trial pages.
 */

import React from 'react'
import ExitStrategySection from '../ExitStrategySection'

// ============================================================================
// Example 1: Grammarly Free Trial
// ============================================================================

export function GrammarlyTrialExit() {
  const handleGrammarlyStop = () => {
    console.log('User acknowledged Grammarly exit strategy')
  }

  return (
    <ExitStrategySection
      service="Grammarly Free Trial"
      cancelSteps={[
        'Visit grammarly.com and sign in to your account',
        'Click your profile icon in the top-right corner',
        'Select "Account Settings" from the dropdown menu',
        'Navigate to the "Subscription" tab',
        'Click "Cancel subscription" button',
        'Confirm cancellation in the popup dialog',
      ]}
      timeline="After you cancel, you'll maintain free access until your trial period ends. No charges will occur after the trial end date. You can reactivate at any time."
      alternativePromo={{
        title: 'Learn to Build AI Writing Tools',
        description:
          'Attend our workshop: Create Custom ChatGPT Assistants for Writing Improvement.',
        link: '/events/ai-tools-workshop',
      }}
      onStopAccess={handleGrammarlyStop}
    />
  )
}

// ============================================================================
// Example 2: Audible Free Trial
// ============================================================================

export function AudibleTrialExit() {
  return (
    <ExitStrategySection
      service="Audible Free Trial"
      cancelSteps={[
        'Sign in to your Amazon account',
        'Go to your Audible library at audible.com',
        'Click "Account Details" from the menu',
        'Select "Membership & Subscriptions"',
        'Click "Manage Your Membership"',
        'Select "Cancel membership"',
        'Choose a reason and click "Continue"',
        'Confirm your cancellation',
      ]}
      timeline="Your free trial credits remain available through the end of your trial period. After cancellation, you cannot use the Audible service, but you can restart your membership anytime."
      alternativePromo={{
        title: 'Explore Library Audiobooks',
        description:
          'Use the OverDrive app to borrow audiobooks for free from the library.',
        link: '/digital-resources/audiobooks',
      }}
      actionButtonText="Got It"
    />
  )
}

// ============================================================================
// Example 3: Skillshare Premium
// ============================================================================

export function SkillshareExit() {
  return (
    <ExitStrategySection
      service="Skillshare Premium"
      cancelSteps={[
        'Log into your Skillshare account',
        'Click your name or profile picture in the top-right',
        'Select "Settings"',
        'Click on the "Premium" tab',
        'Under "Membership," click "Cancel Premium"',
        'Select your reason and confirm cancellation',
      ]}
      timeline="You'll keep your Premium access through the end of your current billing period. After that, your account reverts to free access. You can rejoin Premium anytime."
      alternativePromo={{
        title: 'Free Community Learning Classes',
        description:
          'Join our library-hosted virtual classes on creative skills.',
        link: '/classes/creative-skills',
      }}
      defaultExpanded={false}
    />
  )
}

// ============================================================================
// Example 4: Headspace Meditation App
// ============================================================================

export function HeadspaceExit() {
  return (
    <ExitStrategySection
      service="Headspace Premium Subscription"
      cancelSteps={[
        'Open the Headspace app or website',
        'Tap your profile icon (bottom right on app, top right on web)',
        'Go to "Settings" or "Account Settings"',
        'Select "Membership"',
        'Tap "Manage Subscription"',
        'Choose "Cancel Subscription"',
        'Confirm your cancellation choice',
      ]}
      timeline="Your premium content access ends at the end of your current billing cycle. Your meditation progress and saved sessions are preserved even after cancellation."
      actionButtonText="I Understand"
    />
  )
}

// ============================================================================
// Example 5: Multiple Trials Overview
// ============================================================================

export function TrialServicesOverview() {
  const trials = [
    {
      service: 'Skillshare Premium',
      steps: [
        'Log into skillshare.com',
        'Click your profile in top-right',
        'Select "Settings" > "Premium"',
        'Click "Cancel Premium"',
      ],
      timeline:
        'Premium access continues through end of billing cycle. Access free content after.',
      promoTitle: 'Free Creative Classes',
      promoDesc: 'Join library-hosted creative skills workshops.',
      promoLink: '/classes/creative',
    },
    {
      service: 'Audible Free Trial',
      steps: [
        'Sign in to Amazon/Audible',
        'Go to Account Details',
        'Select Membership & Subscriptions',
        'Click Cancel Membership',
        'Confirm cancellation',
      ],
      timeline:
        'Free trial credits remain available through end of trial period.',
      promoTitle: 'Library Audiobooks',
      promoDesc: 'Borrow audiobooks free through OverDrive app.',
      promoLink: '/digital-resources/audiobooks',
    },
    {
      service: 'LinkedIn Premium',
      steps: [
        'Sign in to linkedin.com',
        'Click your profile photo',
        'Select "Settings & Privacy"',
        'Click "Premium and subscriptions"',
        'Click "Manage" next to Premium',
        'Choose "Cancel subscription"',
      ],
      timeline:
        'Premium features become unavailable immediately after cancellation.',
      promoTitle: 'Professional Development Resources',
      promoDesc: 'Access our suite of free professional development tools.',
      promoLink: '/learning/professional-development',
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          How to Cancel Your Free Trials
        </h2>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          No pressure! Here's step-by-step information for each service we recommend.
        </p>
      </div>

      <div className="space-y-6">
        {trials.map((trial) => (
          <ExitStrategySection
            key={trial.service}
            service={trial.service}
            cancelSteps={trial.steps}
            timeline={trial.timeline}
            alternativePromo={{
              title: trial.promoTitle,
              description: trial.promoDesc,
              link: trial.promoLink,
            }}
          />
        ))}
      </div>

      <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 border-2 border-lsc-border dark:border-earth-700">
        <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Need Help?
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          If you have questions about canceling any service, the library is here to help.
        </p>
        <a
          href="mailto:support@littleschitt.com"
          className="text-lsc-orange hover:underline font-bold"
        >
          Contact Library Support
        </a>
      </div>
    </div>
  )
}

// ============================================================================
// Example 6: Single Service Detail Page
// ============================================================================

export function ServiceDetailWithExit() {
  return (
    <article className="max-w-2xl mx-auto space-y-8">
      {/* Service Header */}
      <div>
        <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Grammarly Writing Assistant
        </h1>
        <p className="text-xl text-lsc-dark/70 dark:text-lsc-cream/70">
          AI-powered writing tool for clear, engaging communication
        </p>
      </div>

      {/* Service Info */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 border-2 border-lsc-border dark:border-earth-700">
          <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            About This Service
          </h3>
          <ul className="text-sm space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70">
            <li>Checks grammar, spelling, and punctuation</li>
            <li>Suggests improvements to clarity and tone</li>
            <li>Works in email, social media, documents</li>
            <li>Free plan available with premium features</li>
          </ul>
        </div>

        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 border-2 border-lsc-border dark:border-earth-700">
          <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            Free Trial Details
          </h3>
          <ul className="text-sm space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70">
            <li>14-day free trial of premium features</li>
            <li>No credit card required to start</li>
            <li>Free basic version available anytime</li>
            <li>Cancel anytime during trial period</li>
          </ul>
        </div>
      </div>

      {/* Exit Strategy */}
      <div>
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          How to Cancel Your Free Trial
        </h2>
        <ExitStrategySection
          service="Grammarly Free Trial"
          cancelSteps={[
            'Visit grammarly.com and sign in',
            'Click your profile icon (top-right)',
            'Select "Account Settings"',
            'Go to "Subscription" tab',
            'Click "Cancel subscription"',
          ]}
          timeline="Your free trial continues through its end date. No charges after cancellation."
          defaultExpanded
        />
      </div>

      {/* Call to Action */}
      <div className="bg-lsc-orange/10 dark:bg-lsc-orange-light/20 rounded-2xl p-6 border-2 border-lsc-orange dark:border-lsc-orange-light">
        <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Ready to try Grammarly?
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Click the button below to start your free 14-day trial through our library partnership.
        </p>
        <a
          href="https://grammarly.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-lsc-orange hover:bg-lsc-orange/90 text-white font-bold py-3 px-6 rounded-xl transition-colors"
        >
          Start Free Trial
        </a>
      </div>
    </article>
  )
}

// ============================================================================
// Example 7: Resource Card with Embedded Exit Strategy
// ============================================================================

export function TrialResourceCard() {
  const [showExit, setShowExit] = React.useState(false)

  return (
    <div className="bg-white dark:bg-earth-800 rounded-2xl border-2 border-lsc-border dark:border-earth-700 overflow-hidden">
      {/* Service Header */}
      <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-orange/5 dark:from-lsc-orange-light/10 dark:to-lsc-orange-light/5 p-6">
        <h3 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Skillshare Classes
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Thousands of creative classes from design to cooking
        </p>
        <span className="inline-block bg-lsc-orange text-white font-bold px-3 py-1 rounded-lg text-sm">
          Free Trial Available
        </span>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        <div>
          <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            What You Get
          </h4>
          <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
            <li>Unlimited classes in design, business, tech, lifestyle</li>
            <li>Learn from industry experts and creators</li>
            <li>Work on real projects with feedback</li>
            <li>Download resources and create offline</li>
          </ul>
        </div>

        <button
          onClick={() => setShowExit(!showExit)}
          className="text-sm font-bold text-lsc-orange hover:underline"
        >
          {showExit ? 'Hide' : 'Show'} cancellation info
        </button>

        {showExit && (
          <ExitStrategySection
            service="Skillshare Premium"
            cancelSteps={[
              'Log into skillshare.com',
              'Click your profile picture',
              'Select "Settings"',
              'Click "Premium" tab',
              'Click "Cancel Premium"',
            ]}
            timeline="Premium continues through end of billing period."
            defaultExpanded
          />
        )}

        {/* CTA */}
        <div className="pt-4 border-t border-lsc-border dark:border-earth-700">
          <a
            href="https://skillshare.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-full text-center bg-lsc-orange hover:bg-lsc-orange/90 text-white font-bold py-3 px-6 rounded-xl transition-colors"
          >
            Try Skillshare Free
          </a>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Example 8: Collapsible Trial Instructions
// ============================================================================

export function CollapsibleTrialsList() {
  const [expandedIndex, setExpandedIndex] = React.useState<number | null>(null)

  const services = [
    {
      name: 'Audible',
      steps: ['Sign in', 'Go to Account', 'Manage Membership', 'Cancel'],
      timeline: 'Access continues through trial end date',
    },
    {
      name: 'LinkedIn Learning',
      steps: ['Visit linkedin.com', 'Go to Premium', 'Manage subscription', 'Cancel'],
      timeline: 'Premium features removed immediately',
    },
    {
      name: 'MasterClass',
      steps: ['Open settings', 'Select Billing', 'Cancel subscription'],
      timeline: 'Access continues through current month',
    },
  ]

  return (
    <div className="space-y-2">
      {services.map((service, index) => (
        <ExitStrategySection
          key={index}
          service={service.name}
          cancelSteps={service.steps}
          timeline={service.timeline}
        />
      ))}
    </div>
  )
}

// ============================================================================
// Example 9: In-Modal Exit Information
// ============================================================================

export function TrialSignupModal() {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-2xl p-6 max-w-md mx-auto space-y-6 border-2 border-lsc-border dark:border-earth-700">
      <div>
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Ready to Start?
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Sign up for a free 14-day trial of Grammarly Premium
        </p>
      </div>

      {/* Signup Form */}
      <div className="space-y-3">
        <input
          type="email"
          placeholder="Your email"
          className="w-full px-4 py-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:border-lsc-orange"
        />
        <input
          type="password"
          placeholder="Create a password"
          className="w-full px-4 py-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:border-lsc-orange"
        />
        <button className="w-full bg-lsc-orange hover:bg-lsc-orange/90 text-white font-bold py-3 rounded-lg transition-colors">
          Start Free Trial
        </button>
      </div>

      {/* Exit Info Section */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 border-2 border-lsc-border dark:border-earth-700">
        <h4 className="font-bold text-sm text-lsc-dark dark:text-lsc-cream mb-2">
          No commitment needed
        </h4>
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          Your trial is completely free. You can cancel anytime before your 14 days end. No credit card charges if you cancel during the trial period.
        </p>
      </div>

      {/* Link to detailed exit info */}
      <a
        href="/resources/exit-strategy"
        className="text-center text-sm font-bold text-lsc-orange hover:underline block"
      >
        How to cancel your trial
      </a>
    </div>
  )
}

// ============================================================================
// Example 10: Comprehensive Trial Page
// ============================================================================

export function TrialsPageTemplate() {
  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold text-lsc-dark dark:text-lsc-cream">
          Library Free Trials
        </h1>
        <p className="text-xl text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl mx-auto">
          Access premium digital resources through library partnerships. No obligation, cancel anytime.
        </p>
      </section>

      {/* Featured Trials */}
      <section className="space-y-6">
        <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
          Featured Free Trials
        </h2>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div className="bg-white dark:bg-earth-800 rounded-2xl p-6 border-2 border-lsc-border dark:border-earth-700">
              <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Skillshare Premium
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Unlimited online classes in creative skills
              </p>
              <a
                href="https://skillshare.com"
                className="text-lsc-orange font-bold hover:underline"
              >
                Start Free Trial
              </a>
            </div>
            <ExitStrategySection
              service="Skillshare"
              cancelSteps={['Log in', 'Settings', 'Cancel Premium']}
              timeline="Access continues through billing cycle"
            />
          </div>

          <div className="space-y-4">
            <div className="bg-white dark:bg-earth-800 rounded-2xl p-6 border-2 border-lsc-border dark:border-earth-700">
              <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Audible
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Millions of audiobooks and podcasts
              </p>
              <a
                href="https://audible.com"
                className="text-lsc-orange font-bold hover:underline"
              >
                Start Free Trial
              </a>
            </div>
            <ExitStrategySection
              service="Audible"
              cancelSteps={['Sign in', 'Account Details', 'Cancel Membership']}
              timeline="Access continues through trial end"
            />
          </div>
        </div>
      </section>
    </div>
  )
}
