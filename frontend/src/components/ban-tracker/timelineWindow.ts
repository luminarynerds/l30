// SPDX-FileCopyrightText: 2026 Luminary Nerds
// SPDX-License-Identifier: AGPL-3.0-or-later
import type { TimelineBucket } from '@/hooks/useBanTrackerTimeline'

/** How many months of the timeline the ban tracker chart shows. */
export const TIMELINE_WINDOW_MONTHS = 24

const bucketTotal = (b: TimelineBucket): number =>
  b.banned + b.restricted + b.challenged + b.pending

/**
 * Trim the timeline to the last N months that actually carry reports.
 *
 * The API returns every month between the earliest report and the latest, and
 * a few seed reports date to 2017. Left alone that stretches the axis across
 * seven years to display one school year of real reporting, squeezing the
 * shape into a sliver at the right edge.
 *
 * The window is anchored to the last month that HAS data, never to today. A
 * window measured from the current date would slide past the data and empty
 * the chart if reporting ever stopped, which is precisely when someone would
 * be looking at it.
 */
export function windowTimelineBuckets(
  buckets: TimelineBucket[],
  months: number = TIMELINE_WINDOW_MONTHS,
): TimelineBucket[] {
  if (months <= 0) return []

  let lastWithData = -1
  buckets.forEach((bucket, index) => {
    if (bucketTotal(bucket) > 0) lastWithData = index
  })

  // No data anywhere: hand back what we were given rather than an empty chart,
  // so the caller's own empty-state logic decides what to show.
  if (lastWithData < 0) return buckets

  const end = lastWithData + 1
  return buckets.slice(Math.max(0, end - months), end)
}
