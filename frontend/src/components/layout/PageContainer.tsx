/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * PageContainer
 *
 * Width + horizontal gutters for a page's content column, pulled from the
 * canonical PAGE_WIDTH tiers. Vertical spacing is owned by the app shell
 * (Layout's main rail), so this adds none.
 *
 * Use this (or StandardPageLayout) instead of hardcoding
 * `max-w-* mx-auto px-4` on a page root.
 *
 * @example
 * <PageContainer>            // width="content" (1296px)
 * <PageContainer width="read">  // prose column
 */
import { type ReactNode } from 'react'

import { clsx } from '@/utils/helpers'
import { PAGE_WIDTH, type PageWidth } from './page-width'

interface PageContainerProps {
  /** Content-width tier (default: 'content') */
  width?: PageWidth
  /** Extra classes merged after the width + gutters */
  className?: string
  children: ReactNode
}

export default function PageContainer({
  width = 'content',
  className,
  children,
}: PageContainerProps): React.ReactElement {
  return (
    <div className={clsx(PAGE_WIDTH[width], 'mx-auto px-4 sm:px-6 lg:px-8', className)}>
      {children}
    </div>
  )
}
