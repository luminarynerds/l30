/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../../contexts/AuthContext"
import {
  listComicSeries,
  ComicSeries,
} from "../../api/comic-cataloging-api"
import { AdminShell } from "../../components/shells/AdminShell"
import {
  BookOpen, BarChart3, Book, Layers, Users, ArrowRight,
} from "lucide-react"
import { Loader2 } from "lucide-react"
import { SeriesTab } from "./SeriesTab"
import { IssuesTab } from "./IssuesTab"
import { StoryArcsTab } from "./StoryArcsTab"
import { ReadingOrderTab } from "./ReadingOrderTab"
import { CreatorsTab } from "./CreatorsTab"
import type { ActiveTab } from "./types"

export default function StaffComicCatalogingPage(): React.ReactElement {
  const { user, isLoading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<ActiveTab>("series")
  const [series, setSeries] = useState<ComicSeries[]>([])
  const [isLoadingSeries, setIsLoadingSeries] = useState(false)

  const loadSeries = useCallback(async () => {
    setIsLoadingSeries(true)
    try {
      const data = await listComicSeries(undefined, 0, 100)
      setSeries(data)
    } catch {
      // silent fallback
    }
    setIsLoadingSeries(false)
  }, [])

  useEffect(() => {
    if (!authLoading && user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch result, not derived state
      loadSeries()
    }
  }, [authLoading, user, loadSeries])

  if (authLoading) {
    return (
      <AdminShell title="Comic &amp; Graphic Novel Cataloging">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin" />
      </AdminShell>
    )
  }

  const tabs: { key: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { key: "series", label: "Series", icon: <Book className="w-4 h-4" /> },
    { key: "issues", label: "Issues", icon: <BookOpen className="w-4 h-4" /> },
    { key: "story-arcs", label: "Story Arcs", icon: <Layers className="w-4 h-4" /> },
    { key: "reading-order", label: "Reading Order", icon: <ArrowRight className="w-4 h-4" /> },
    { key: "creators", label: "Creators", icon: <Users className="w-4 h-4" /> },
  ]

  return (
    <AdminShell title="Comic & Graphic Novel Cataloging" subtitle="Manage comic series, issue tracking with variant covers, creator roles, story arc grouping, and reading order for crossover events.">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              <BarChart3 className="w-6 h-6 text-lsc-rose" />
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-1 mb-6 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? "bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === "series" && (
            <SeriesTab series={series} isLoading={isLoadingSeries} onRefresh={loadSeries} />
          )}
          {activeTab === "issues" && (
            <IssuesTab series={series} />
          )}
          {activeTab === "story-arcs" && (
            <StoryArcsTab series={series} />
          )}
          {activeTab === "reading-order" && (
            <ReadingOrderTab />
          )}
          {activeTab === "creators" && (
            <CreatorsTab series={series} />
          )}
        </div>
    </AdminShell>
  )
}
