/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: System Status & Technical
 */
import { Activity } from 'lucide-react'
import type { FAQCategory } from './types'
import type { Branding } from '@/contexts/BrandingContext'

export function getSystemStatusCategory(branding: Branding): FAQCategory {
  return {
  id: 'system-status',
  title: 'System Status & Technical',
  icon: <Activity className="w-5 h-5" aria-hidden="true" />,
  description: 'Check if services are working and understand how our APIs work',
  items: [
    {
      question: 'Is the system down? How do I check?',
      quickAnswer: 'Visit our System Status page to see if everything is working or if something is broken.',
      answer: (
        <div className="space-y-3">
          <p>Check <a href="/status" className="text-lsc-rose hover:underline font-medium">System Status</a> anytime to see if the library system is up and running.</p>
          <p className="mt-3">You'll see:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>Overall status:</strong> Is everything working?</li>
            <li><strong>Database status:</strong> Can we reach our database?</li>
            <li><strong>Each API:</strong> Which specific services are online/offline</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>No login needed.</strong> Anyone can view the status page anytime.
          </p>
        </div>
      ),
    },
    {
      question: 'What does "System Status" mean?',
      quickAnswer: 'It shows real-time health of all our services - whether things are working or broken.',
      answer: (
        <div className="space-y-3">
          <p>Our System Status page tells you the instant health of the library system without needing technical knowledge.</p>
          <p className="font-medium mt-4">What you see:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>"Operational":</strong> Everything is working normally</li>
            <li><strong>"Degraded":</strong> Some services aren't working</li>
            <li><strong>Database status:</strong> Shows if we can reach our data storage</li>
            <li><strong>Each API:</strong> Catalog, checkout, user accounts, etc. - shows which ones are up or down</li>
          </ul>
          <p className="mt-4">This is the same thing major companies (GitHub, Stripe, AWS) use to show their customers if they're up or down.</p>
        </div>
      ),
    },
    {
      question: 'Something seems broken. Where do I report it?',
      quickAnswer: 'Check System Status first. If it shows something is down, we already know. Otherwise, contact us.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Step 1: Check System Status</p>
          <p>Visit <a href="/status" className="text-lsc-rose hover:underline">System Status</a> first. If a service shows "offline," we're already working on it.</p>
          <p className="font-medium mt-4">Step 2: If everything shows "operational" but something still seems broken</p>
          <p>Contact us directly:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Call: <a href="tel:5555550130" className="text-lsc-rose hover:underline">(555) 555-0130</a></li>
            <li>Email: <a href={`mailto:${branding.contact_email}`} className="text-lsc-rose hover:underline">{branding.contact_email}</a></li>
            <li>Ask staff at the library</li>
          </ul>
          <p className="mt-4 p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200 text-sm">
            <strong>Describe what happened</strong> and what you were trying to do. That helps us fix it faster.
          </p>
        </div>
      ),
    },
  ],
}
}
