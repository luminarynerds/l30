/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: AI Tools & Assistants
 */
import { Link } from 'react-router-dom'
import { Bot } from 'lucide-react'
import type { FAQCategory } from './types'

export const aiToolsCategory: FAQCategory = {
  id: 'ai-tools',
  title: 'AI Tools & Assistants',
  icon: <Bot className="w-5 h-5" aria-hidden="true" />,
  description: 'Ernie, book recommendations, and AI-powered library help',
  featureFlag: 'ai_tools_enabled',
  items: [
    {
      question: 'Who is Ernie?',
      quickAnswer: 'Our friendly AI library assistant who can help with questions!',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
            <strong>Ernie</strong> is our AI-powered library mascot and assistant!
          </p>
          <p className="font-medium mt-4">Ernie can help you:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Find books and materials</li>
            <li>Answer questions about library services</li>
            <li>Get reading recommendations</li>
            <li>Learn about programs and events</li>
          </ul>
          <p className="mt-4 text-sm">
            Chat with Ernie on our website or ask staff about our AI tools!
          </p>
        </div>
      ),
    },
    {
      question: 'What AI tools does the library offer?',
      quickAnswer: 'Reader Advisory, Writing Assistant, and more AI-powered help.',
      answer: (
        <div className="space-y-3">
          <p>We offer several free AI tools to help you:</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Ernie</strong> - General library assistant
            </div>
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Reader Advisory</strong> - Get personalized book recommendations
            </div>
            <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Writing Assistant</strong> - Help with writing projects
            </div>
          </div>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Note:</strong> AI tools are free with your library card. Your conversations are private and not stored.
          </p>
        </div>
      ),
    },
    {
      question: 'How do I get book recommendations?',
      quickAnswer: 'Use our Reader Advisory AI or ask a librarian!',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Ways to get recommendations:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Reader Advisory AI</strong> - Tell it what you like and get personalized suggestions</li>
            <li><strong>Ask a Librarian</strong> - Our staff love recommending books!</li>
            <li><strong>Read-Alikes</strong> - Find similar books in our catalog</li>
            <li><strong>Staff Picks</strong> - Browse curated recommendations</li>
          </ul>
          <p className="mt-4 text-sm">
            Visit our <Link to="/help" className="text-lsc-rose hover:underline">Knowledge Base</Link> for Read-Alikes and more.
          </p>
        </div>
      ),
    },
    {
      question: 'Is my AI chat history private?',
      quickAnswer: 'Yes! Conversations are not stored after your session.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>Your privacy is protected.</strong> AI conversations are not stored or used for training.
          </p>
          <p className="font-medium mt-4">What we protect:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Conversations are deleted after your session</li>
            <li>We don't track what you ask</li>
            <li>Your reading preferences stay private</li>
          </ul>
        </div>
      ),
    },
  ],
}
