/**
 * GuidanceComponentsExample
 * Complete example demonstrating how to use StepByStepGuide, WorkflowCard, and ContextualHelp together
 * This example shows a real-world scenario: removing personal information from Google
 */

import React, { useState } from 'react'
import { WorkflowCard, ContextualHelp } from './GuidanceComponents'
import type { Step } from './GuidanceComponents'
import { useTranslation } from '@/i18n'

/**
 * Example: Google Data Removal Workflow
 * This demonstrates all three components working together for a coherent user experience
 */
export function GuidanceComponentsExample(): React.ReactElement {
  const { t } = useTranslation()
  const [completedSteps, setCompletedSteps] = useState<string[]>([])
  const [workflowExpanded, setWorkflowExpanded] = useState(false)

  // Step definitions for the Google removal workflow
  const googleRemovalSteps: Step[] = [
    {
      id: 'step-1-google-account',
      actionTitle: 'Visit Google Account Settings',
      instruction:
        'Go to your Google Account at https://myaccount.google.com. You\'ll see your account name and photo at the top right. This is where you can manage all your personal information stored by Google.',
      expectedResult:
        'You\'ll see your Google Account dashboard with options to manage your personal info.',
      actionUrl: 'https://myaccount.google.com',
      actionLabel: 'Go to Google Account',
    },
    {
      id: 'step-2-personal-info',
      actionTitle: 'Click "Personal info" in the left menu',
      instruction:
        'In the left sidebar, you\'ll see a navigation menu. Click on "Personal info" to view all the information Google has collected about you, including your phone number, address, and other contact details.',
      expectedResult:
        'The Personal Info page will show all your stored information organized by category.',
      actionUrl: 'https://myaccount.google.com/personal-info',
      actionLabel: 'Go to Personal Info',
    },
    {
      id: 'step-3-phone-number',
      actionTitle: 'Remove Your Phone Number',
      instruction:
        'Look for the "Phone number" section. Click on it to expand. You\'ll see your stored phone number with an edit icon next to it. Click the delete or remove option to take it off Google\'s records.',
      expectedResult:
        'Google will ask you to confirm the removal. Your phone number will no longer be publicly visible in Google Search results.',
      actionUrl:
        'https://myaccount.google.com/personal-info',
      actionLabel: 'Edit Phone Number',
    },
    {
      id: 'step-4-address',
      actionTitle: 'Remove Your Address',
      instruction:
        'Scroll to find the "Address" or "Home address" section. Similar to the phone number, click edit and choose to remove this information. Some users may have multiple addresses stored.',
      expectedResult:
        'Your address will be removed from Google\'s public records and search results.',
      actionUrl:
        'https://myaccount.google.com/personal-info',
      actionLabel: 'Edit Address',
    },
    {
      id: 'step-5-verify-removal',
      actionTitle: 'Verify Information Was Removed',
      instruction:
        'Go to Google Search at google.com and search for your name or phone number. You may need to wait a few hours or days for Google to remove your information from their search results, as it takes time to update their index.',
      expectedResult:
        'Your personal information should no longer appear in public Google Search results. Some cached pages may still show old information temporarily.',
      actionUrl: 'https://www.google.com',
      actionLabel: 'Search Google',
    },
  ]

  // Step definitions for alternative search removal workflow
  const bingRemovalSteps: Step[] = [
    {
      id: 'step-bing-1',
      actionTitle: 'Visit Bing Search Settings',
      instruction:
        'Go to https://www.bing.com. Click the settings icon (gear icon) in the top right corner of the page.',
      expectedResult:
        'A dropdown menu will appear with several options including "Search history" and "Settings".',
      actionUrl: 'https://www.bing.com/account/general',
      actionLabel: 'Bing Settings',
    },
    {
      id: 'step-bing-2',
      actionTitle: 'Clear Your Search History',
      instruction:
        'Click on "Search history" and then select "Clear all" to remove your search history from Bing\'s servers. This prevents Bing from showing personalized results based on your past searches.',
      expectedResult:
        'Your search history will be permanently deleted from Bing, and your search results will no longer be personalized.',
      actionUrl: 'https://www.bing.com/account/search-history',
      actionLabel: 'Manage Search History',
    },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page title and introduction */}
      <section>
        <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
          Remove Your Data from Search Engines
        </h1>
        <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80">
          This guide walks you through removing your personal information like your phone number
          and address from major search engines. Follow each workflow step-by-step.
        </p>
      </section>

      {/* Contextual help about why this matters */}
      <ContextualHelp
        type="info"
        title={t('components.guidanceComponentsExample.whyRemoveYourPersonalData')}
        message="Your personal information visible in search results can make you vulnerable to unwanted contact, spam, and identity theft. Removing it helps protect your privacy."
        isDismissible={true}
        ariaLive="polite"
      />

      {/* Main workflow - Google Removal */}
      <section>
        <WorkflowCard
          id="google-removal-workflow"
          title={t('components.guidanceComponentsExample.removeYourDataFromGoogle')}
          description="Delete your phone number, address, and other personal information from Google Search results. This is the most important search engine to clean up."
          priority="essential"
          estimatedTime="15-20 minutes"
          steps={googleRemovalSteps}
          markedComplete={completedSteps}
          onMarkComplete={(stepId) => {
            setCompletedSteps([...completedSteps, stepId])
          }}
          isExpanded={workflowExpanded}
          onExpandedChange={setWorkflowExpanded}
        />

        {/* Help for users stuck on Google removal */}
        {workflowExpanded && (
          <div className="mt-4">
            <ContextualHelp
              type="stuck"
              title={t('components.guidanceComponentsExample.needHelpWithGoogleRemoval')}
              message="Google's interface changes frequently. If you can't find the Personal Info section, try searching for 'remove my phone number from Google' in your browser."
              actionLabel="Chat with a Librarian"
              onAction={() => window.location.href = '/contact?context=google-removal'}
              isDismissible={true}
            />
          </div>
        )}
      </section>

      {/* Secondary workflow - Bing Removal */}
      <section>
        <WorkflowCard
          id="bing-removal-workflow"
          title={t('components.guidanceComponentsExample.removeYourDataFromBing')}
          description="Clear your search history and personal information from Microsoft Bing. This helps reduce targeted advertisements and protects your browsing privacy."
          priority="recommended"
          estimatedTime="10 minutes"
          steps={bingRemovalSteps}
          markedComplete={completedSteps}
          onMarkComplete={(stepId) => {
            setCompletedSteps([...completedSteps, stepId])
          }}
        />
      </section>

      {/* Tips section with contextual help */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          Pro Tips
        </h2>

        <ContextualHelp
          type="tip"
          title={t('components.guidanceComponentsExample.setUpAGoogleAlert')}
          message="After removing your information, create a Google Alert for your name. This will notify you if your personal information appears again in search results, helping you stay on top of your digital privacy."
          actionLabel="Learn More"
          onAction={() => window.location.href = 'https://www.google.com/alerts'}
          isDismissible={false}
        />

        <ContextualHelp
          type="tip"
          title={t('components.guidanceComponentsExample.checkWithOtherSearchEngines')}
          message="Also consider DuckDuckGo, Yahoo, and other smaller search engines. They often pick up data from larger engines, so you may need to request removal from them as well."
          isDismissible={false}
        />

        <ContextualHelp
          type="success"
          title="You're Taking Control!"
          message="By removing your personal information from search results, you're taking an important step toward protecting your privacy online. Great work!"
          isDismissible={true}
        />
      </section>

      {/* Resources section */}
      <section className="bg-brand-cream dark:bg-brand-surface/30 rounded-lg p-6 border border-brand-border dark:border-brand-surface">
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-4">
          Additional Resources
        </h2>
        <ul className="space-y-2 text-sm">
          <li>
            <a
              href="https://privacyinternational.org"
              className="text-brand-accent hover:text-brand-accent/90 dark:text-brand-accent-light dark:hover:text-brand-accent font-medium"
              target="_blank"
              rel="noopener noreferrer"
            >
              Privacy International - Global privacy resources
            </a>
          </li>
          <li>
            <a
              href="https://www.eff.org/deeplinks"
              className="text-brand-accent hover:text-brand-accent/90 dark:text-brand-accent-light dark:hover:text-brand-accent font-medium"
              target="_blank"
              rel="noopener noreferrer"
            >
              Electronic Frontier Foundation - Privacy guides
            </a>
          </li>
          <li>
            <a
              href="/contact"
              className="text-brand-accent hover:text-brand-accent/90 dark:text-brand-accent-light dark:hover:text-brand-accent font-medium"
            >
              Contact our digital literacy team for personalized help
            </a>
          </li>
        </ul>
      </section>
    </div>
  )
}

export default GuidanceComponentsExample
