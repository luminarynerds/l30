/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Account Features
 */
import { Link } from 'react-router-dom'
import { BookMarked } from 'lucide-react'
import type { FAQCategory } from './types'

export const accountFeaturesCategory: FAQCategory = {
  id: 'account-features',
  title: 'Account Features',
  icon: <BookMarked className="w-5 h-5" aria-hidden="true" />,
  description: 'Favorites, reading lists, author following, and notifications',
  items: [
    {
      question: 'How do I save favorites?',
      quickAnswer: 'Click the heart icon on any item to save it to your favorites.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">To save a favorite:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Find an item in the catalog</li>
            <li>Click the <strong>heart icon</strong></li>
            <li>It's saved to your favorites!</li>
          </ol>
          <p className="mt-4 text-sm">
            View all your favorites in your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link> dashboard.
          </p>
        </div>
      ),
    },
    {
      question: 'Can I create reading lists?',
      quickAnswer: 'Yes! Create custom lists to organize books you want to read.',
      answer: (
        <div className="space-y-3">
          <p><strong>Reading lists</strong> help you organize books you want to read.</p>
          <p className="font-medium mt-4">What you can do:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Create multiple lists</strong> - "Summer Reads," "Book Club," etc.</li>
            <li><strong>Add items</strong> from the catalog</li>
            <li><strong>Share lists</strong> with friends (optional)</li>
            <li><strong>Track progress</strong> on what you've read</li>
          </ul>
          <p className="mt-4 text-sm">
            Manage your lists in your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link>.
          </p>
        </div>
      ),
    },
    {
      question: 'What is Author Following?',
      quickAnswer: 'Get notified when your favorite authors release new books!',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
            <strong>Author Following</strong> lets you track your favorite authors and get notified about new releases!
          </p>
          <p className="font-medium mt-4">How it works:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Find an author in the catalog</li>
            <li>Click <strong>"Follow"</strong></li>
            <li>Get notified when they release new books</li>
          </ol>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Release Radar:</strong> Check your Release Radar to see upcoming books from authors you follow!
          </p>
        </div>
      ),
    },
    {
      question: 'How do I manage my notification preferences?',
      quickAnswer: 'Go to Account Settings to customize what notifications you receive.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">Notifications you can customize:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Due date reminders</strong> - choose how many days before</li>
            <li><strong>Hold ready</strong> - when your hold is available</li>
            <li><strong>Hold expiring</strong> - reminder to pick up holds</li>
            <li><strong>Overdue notices</strong></li>
            <li><strong>Fine notices</strong></li>
            <li><strong>New releases</strong> from followed authors</li>
          </ul>
          <p className="font-medium mt-4">To update:</p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Go to your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link></li>
            <li>Click <strong>Settings</strong></li>
            <li>Select <strong>Notification Preferences</strong></li>
          </ol>
        </div>
      ),
    },
    {
      question: 'Can I set accessibility preferences for my account?',
      quickAnswer: 'Yes! Set preferences for large print, audio, or braille formats in your account settings.',
      answer: (
        <div className="space-y-3">
          <p><strong>Yes!</strong> You can set format preferences so we know how to best serve you.</p>
          <p className="font-medium mt-4">Available preferences:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Large print</strong> - prefer large print materials</li>
            <li><strong>Audio format</strong> - prefer audiobooks and audio materials</li>
            <li><strong>Braille</strong> - prefer braille materials</li>
            <li><strong>Mobility assistance</strong> - request help retrieving items</li>
          </ul>
          <p className="mt-4 text-sm">
            Update these anytime in your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link> settings under the Settings tab.
          </p>
        </div>
      ),
    },
    {
      question: 'Can I export or delete my data?',
      quickAnswer: 'Yes! You can export all your data or request account deletion.',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>You control your data.</strong> We support your right to data portability and deletion.
          </p>
          <p className="font-medium mt-4">Data export:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Download all your personal data</li>
            <li>Includes reading history, holds, preferences</li>
            <li>Available in your Account Settings</li>
          </ul>
          <p className="font-medium mt-4">Account deletion:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Request full account deletion</li>
            <li>All personal data is removed</li>
            <li>Process takes up to 30 days</li>
          </ul>
          <p className="mt-4 text-sm">
            Contact us at <a href="tel:5555550130" className="text-lsc-rose hover:underline">(555) 555-0130</a> or visit Account Settings.
          </p>
        </div>
      ),
    },
  ],
}
