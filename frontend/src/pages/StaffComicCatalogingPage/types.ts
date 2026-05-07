/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  ComicSeries,
} from "../../api/comic-cataloging-api"

export type ActiveTab = "series" | "issues" | "story-arcs" | "reading-order" | "creators"

export interface SeriesTabProps {
  series: ComicSeries[]
  isLoading: boolean
  onRefresh: () => void
}

export interface IssuesTabProps {
  series: ComicSeries[]
}

export interface StoryArcsTabProps {
  series: ComicSeries[]
}

export interface CreatorsTabProps {
  series: ComicSeries[]
}
