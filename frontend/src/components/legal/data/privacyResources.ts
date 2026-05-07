/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export interface RemovalResource {
  name: string
  description: string
  url: string
  type: 'official' | 'guide' | 'tool'
}

export interface RemovalStep {
  step: number
  title: string
  description: string
}

export const GOOGLE_REMOVAL_RESOURCES: RemovalResource[] = [
  {
    name: 'Google Search Content Removal',
    description: 'Request removal of personal info like phone numbers, email addresses, or physical addresses from Google Search results.',
    url: 'https://support.google.com/websearch/troubleshooter/9685456',
    type: 'official',
  },
  {
    name: 'Google Results About You',
    description: 'Use the "Results about you" tool to find and request removal of results containing your personal contact info.',
    url: 'https://myactivity.google.com/results-about-you',
    type: 'official',
  },
  {
    name: 'Outdated Content Removal',
    description: 'Request removal of outdated cached pages that no longer exist on the original website.',
    url: 'https://search.google.com/search-console/remove-outdated-content',
    type: 'official',
  },
  {
    name: 'Legal Removal Requests',
    description: 'Submit legal requests for removal of content that violates laws (defamation, copyright, court orders).',
    url: 'https://support.google.com/legal/troubleshooter/1114905',
    type: 'official',
  },
]

export const OTHER_REMOVAL_RESOURCES: RemovalResource[] = [
  {
    name: 'FTC Identity Theft Recovery',
    description: 'Official federal resource for identity theft victims with step-by-step recovery plans.',
    url: 'https://www.identitytheft.gov/',
    type: 'official',
  },
  {
    name: 'Have I Been Pwned',
    description: 'Check if your email or phone has been exposed in a data breach. Free monitoring available.',
    url: 'https://haveibeenpwned.com/',
    type: 'tool',
  },
  {
    name: 'Privacy Rights Clearinghouse',
    description: 'Comprehensive guides on privacy rights, data broker opt-outs, and consumer privacy protection.',
    url: 'https://privacyrights.org/',
    type: 'official',
  },
  {
    name: 'EFF Surveillance Self-Defense',
    description: 'Tips, tools, and how-tos for safer online communications from the Electronic Frontier Foundation.',
    url: 'https://ssd.eff.org/',
    type: 'tool',
  },
]

export const DATA_BROKER_OPT_OUTS: RemovalResource[] = [
  {
    name: 'Spokeo',
    description: 'People search engine opt-out',
    url: 'https://www.spokeo.com/optout',
    type: 'tool',
  },
  {
    name: 'WhitePages',
    description: 'Directory listing removal',
    url: 'https://www.whitepages.com/suppression-requests',
    type: 'tool',
  },
  {
    name: 'BeenVerified',
    description: 'Background check opt-out',
    url: 'https://www.beenverified.com/faq/opt-out/',
    type: 'tool',
  },
  {
    name: 'Intelius',
    description: 'People search removal',
    url: 'https://www.intelius.com/opt-out',
    type: 'tool',
  },
]

export const REMOVAL_STEPS: RemovalStep[] = [
  {
    step: 1,
    title: 'Search for Yourself',
    description: 'Google your full name, phone number, address, and email to see what information is publicly available.',
  },
  {
    step: 2,
    title: 'Document What You Find',
    description: 'Save URLs and screenshots of pages containing your personal information for your removal requests.',
  },
  {
    step: 3,
    title: 'Submit Removal Requests',
    description: "Use Google's official tools above to request removal of results containing your personal information.",
  },
  {
    step: 4,
    title: 'Contact Original Sites',
    description: 'Reach out to website owners directly to request content removal at the source.',
  },
  {
    step: 5,
    title: 'Opt Out of Data Brokers',
    description: 'Use the opt-out links below to remove your info from people-search websites.',
  },
  {
    step: 6,
    title: 'Monitor Regularly',
    description: 'Set up Google Alerts for your name and check periodically. Data brokers may re-add your info over time.',
  },
]
