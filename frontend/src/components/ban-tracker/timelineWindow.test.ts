// SPDX-FileCopyrightText: 2026 Luminary Nerds
// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest'
import type { TimelineBucket } from '@/hooks/useBanTrackerTimeline'
import { windowTimelineBuckets } from './timelineWindow'

const bucket = (month: string, banned = 0): TimelineBucket => ({
  month,
  banned,
  restricted: 0,
  challenged: 0,
  pending: 0,
})

/** Months 2017-01 .. 2017-01+n, mirroring the API's zero-filled series. */
const series = (n: number): TimelineBucket[] =>
  Array.from({ length: n }, (_, i) =>
    bucket(`${2017 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`),
  )

describe('windowTimelineBuckets', () => {
  it('keeps only the last N months ending at the newest month with data', () => {
    const buckets = series(82)
    buckets[80] = bucket(buckets[80]!.month, 3229)

    const out = windowTimelineBuckets(buckets, 24)

    expect(out).toHaveLength(24)
    expect(out[out.length - 1]!.month).toBe(buckets[80]!.month)
  })

  it('drops the empty months that trail the last report', () => {
    const buckets = series(40)
    buckets[20] = bucket(buckets[20]!.month, 5)

    const out = windowTimelineBuckets(buckets, 24)

    // 19 empty months after index 20 must not pad the right edge.
    expect(out[out.length - 1]!.month).toBe(buckets[20]!.month)
  })

  it('anchors to the data, not to today, so the chart cannot go empty', () => {
    // The whole point: reporting stopped years ago and the chart still shows it.
    const buckets = series(82)
    buckets[11] = bucket(buckets[11]!.month, 42)

    const out = windowTimelineBuckets(buckets, 24)

    expect(out.some((b) => b.banned === 42)).toBe(true)
  })

  it('returns everything when there are fewer months than the window', () => {
    const buckets = series(5)
    buckets[4] = bucket(buckets[4]!.month, 1)

    expect(windowTimelineBuckets(buckets, 24)).toHaveLength(5)
  })

  it('passes the input through untouched when no month has data', () => {
    const buckets = series(30)

    expect(windowTimelineBuckets(buckets, 24)).toHaveLength(30)
  })

  it('handles an empty series', () => {
    expect(windowTimelineBuckets([], 24)).toEqual([])
  })

  it('counts a month with only restricted or challenged reports as data', () => {
    const buckets = series(30)
    buckets[10] = { ...bucket(buckets[10]!.month), challenged: 2 }

    const out = windowTimelineBuckets(buckets, 24)

    expect(out[out.length - 1]!.month).toBe(buckets[10]!.month)
  })
})
