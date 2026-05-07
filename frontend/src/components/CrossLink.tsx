/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * CrossLink Component
 *
 * A subtle callout box for cross-referencing content that lives on another page.
 * Used to replace duplicate content with a pointer to the canonical source.
 *
 * Design: minimal visual weight -- left-border accent, muted background,
 * single line of text with an inline link. Not a full card.
 *
 * @example
 * <CrossLink
 *   text="Looking for personal finance help?"
 *   linkText="Visit Community Resources"
 *   href="/community-resources"
 * />
 */

import { Link } from 'react-router-dom'

interface CrossLinkProps {
  /** Descriptive text before the link */
  text: string
  /** Link label text */
  linkText: string
  /** Route path to link to */
  href: string
}

export default function CrossLink({ text, linkText, href }: CrossLinkProps): React.ReactElement {
  return (
    <div className="bg-earth-50 dark:bg-earth-800 border-l-2 border-lsc-orange p-4 rounded-r-lg mt-6">
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        {text}{' '}
        <Link
          to={href}
          className="font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
        >
          {linkText}
        </Link>
      </p>
    </div>
  )
}
