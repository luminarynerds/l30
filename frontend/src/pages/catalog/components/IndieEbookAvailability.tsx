/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from "react-router-dom"
import { BookOpen } from "lucide-react"
import { t } from "@/i18n"
import type { CatalogItem } from "@/api"
import { useIndieEbookMatch } from "../hooks/useIndieEbookMatch"
import { catalogItemLink } from "../utils/catalogHelpers"

/**
 * Compact "this work exists as a borrowable indie ebook" affordance shown
 * near the hold CTA when the physical copy is checked out / on hold. The
 * hook gates the lookup (unavailable physical item + author present); with
 * noFOMO the copy drops the "now" urgency framing.
 */
export function IndieEbookAvailability({
  item,
  noFOMO,
}: {
  item: CatalogItem
  noFOMO: boolean
}): React.ReactElement | null {
  const { match } = useIndieEbookMatch(item)

  if (!match) return null

  return (
    <p className="text-xs mt-1">
      <Link
        to={catalogItemLink(match.ebookId, match.title, "indie")}
        className="inline-flex items-center gap-1 text-status-success-700 dark:text-status-success-400 hover:underline font-medium"
      >
        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
        {noFOMO
          ? t("catalog.alsoAvailableAsEbook")
          : t("catalog.availableNowAsEbook")}
      </Link>
    </p>
  )
}
