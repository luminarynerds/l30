/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Category: Reading Programs & Rewards
 */
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import type { FAQCategory } from './types'

export const readingProgramsCategory: FAQCategory = {
  id: 'reading-programs',
  title: 'Reading Programs & Rewards',
  icon: <Trophy className="w-5 h-5" aria-hidden="true" />,
  description: 'Reading challenges, badges, and the Read to Reduce program',
  featureFlag: 'reading_programs_enabled',
  items: [
    {
      question: 'What is the Read to Reduce program?',
      quickAnswer: 'Kids can reduce overdue fines by logging reading minutes!',
      answer: (
        <div className="space-y-3">
          <p className="p-3 bg-status-success-100 dark:bg-status-success-900/30 rounded-lg text-status-success-800 dark:text-status-success-200">
            <strong>Read to Reduce</strong> is our program that lets children reduce overdue fines by logging their reading time!
          </p>
          <p className="font-medium mt-4">How it works:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Log reading minutes</strong> in your account or the app</li>
            <li><strong>Earn credits</strong> that reduce any overdue fines</li>
            <li><strong>No limit</strong> on how much you can read!</li>
          </ul>
          <p className="font-medium mt-4">Who can participate:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Children and teens with library cards</li>
            <li>Available year-round</li>
          </ul>
          <p className="mt-4 text-sm">
            Visit your <Link to="/account" className="text-lsc-rose hover:underline">Account page</Link> to start logging reading time.
          </p>
        </div>
      ),
    },
    {
      question: 'How do I log my reading time?',
      quickAnswer: 'Use the Reading Log in your account or the mobile app.',
      answer: (
        <div className="space-y-3">
          <p className="font-medium">3 ways to log reading:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Log in to your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link> and go to Reading Log</li>
            <li>Use our mobile app</li>
            <li>Ask staff at the circulation desk</li>
          </ol>
          <p className="font-medium mt-4">What to log:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Number of minutes read</li>
            <li>What you read (book title, optional)</li>
            <li>Date of reading session</li>
          </ul>
          <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
            <strong>Tip:</strong> Log your reading regularly to build up your streak!
          </p>
        </div>
      ),
    },
    {
      question: 'What are reading badges?',
      quickAnswer: 'Digital achievements you earn for reading milestones!',
      answer: (
        <div className="space-y-3">
          <p><strong>Reading badges</strong> are fun achievements you can earn by reaching reading goals!</p>
          <p className="font-medium mt-4">Examples of badges:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Bookworm</strong> - Read for 100 minutes
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Dragon Slayer</strong> - Finish 5 books
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Reading Champion</strong> - 30-day streak
            </div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Genre Explorer</strong> - Read from 5 genres
            </div>
          </div>
          <p className="text-sm mt-3">View your badges in your <Link to="/account" className="text-lsc-rose hover:underline">Account</Link> dashboard.</p>
        </div>
      ),
    },
    {
      question: 'What are reading streaks?',
      quickAnswer: 'Track how many days in a row you read!',
      answer: (
        <div className="space-y-3">
          <p><strong>Reading streaks</strong> track consecutive days of reading.</p>
          <p className="font-medium mt-4">Streak milestones:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>3-day streak</strong> - Getting started!</li>
            <li><strong>7-day streak</strong> - One week strong!</li>
            <li><strong>30-day streak</strong> - Reading Champion badge</li>
          </ul>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Keep your streak alive!</strong> Log at least a few minutes of reading each day to maintain your streak.
          </p>
        </div>
      ),
    },
    {
      question: 'What is Summer Reading?',
      quickAnswer: 'Annual reading challenge with prizes for all ages!',
      answer: (
        <div className="space-y-3">
          <p><strong>Summer Reading</strong> is our annual reading challenge running June through August.</p>
          <p className="font-medium mt-4">What you get:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Free registration</strong> - sign up online or in person</li>
            <li><strong>Reading goals</strong> - track your progress</li>
            <li><strong>Prizes</strong> - earn rewards for reaching milestones</li>
            <li><strong>Special events</strong> - programs just for participants</li>
          </ul>
          <p className="font-medium mt-4">Programs for:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Kids (ages 0-12)</li>
            <li>Teens (ages 13-17)</li>
            <li>Adults</li>
          </ul>
          <p className="text-sm mt-3">Check our <Link to="/events" className="text-lsc-rose hover:underline">Events page</Link> for registration dates.</p>
        </div>
      ),
    },
    {
      question: 'What counts toward my reading log?',
      quickAnswer: 'Everything — physical books, eBooks, audiobooks, magazines, and more!',
      answer: (
        <div className="space-y-3">
          <p><strong>All types of reading count!</strong> We want to encourage reading in whatever form works for you.</p>
          <div className="grid gap-2 text-sm mt-2">
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Physical books</strong></div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>eBooks</strong> – Palace Project, Indie Catalog, Project Gutenberg</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Audiobooks</strong> – log your listening time</div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Magazines and newspapers</strong></div>
            <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Books from home</strong> or any source</div>
          </div>
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-lsc-rose-light/80 text-sm">
            <strong>Honor system:</strong> We trust you to log your reading honestly. Even a few minutes a day adds up!
          </p>
        </div>
      ),
    },
    {
      question: 'What are Family Reading Challenges?',
      quickAnswer: 'School-partnered challenges for families with kids 3–18. Read together and earn prizes!',
      answer: (
        <div className="space-y-3">
          <p><strong>Family Reading Challenges</strong> are reading programs run in partnership with local schools for families with children ages 3–18.</p>
          <p className="font-medium mt-4">How it works:</p>
          <ol className="list-decimal list-inside space-y-2 ml-2">
            <li>Select your child's school on the Programs page</li>
            <li>Register with your family name and your child's age</li>
            <li>Read together and log reading minutes and books</li>
            <li>Track your family's progress toward the goal</li>
            <li>Earn prizes when you hit milestones!</li>
          </ol>
          <p className="font-medium mt-4">What's tracked:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Total reading minutes toward the family goal</li>
            <li>Number of books completed</li>
            <li>Overall progress percentage</li>
          </ul>
          <p className="text-sm mt-3">Check the <Link to="/programs" className="text-lsc-rose hover:underline">Programs page</Link> for active challenges and school partnerships.</p>
        </div>
      ),
    },
  ],
}
