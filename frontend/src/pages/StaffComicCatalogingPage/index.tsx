import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { StaffLayout } from "../../components/staff/StaffLayout"
import {
  listComicSeries,
  ComicSeries,
} from "../../api/comic-cataloging-api"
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
      loadSeries()
    }
  }, [authLoading, user, loadSeries])

  if (authLoading) {
    return (
      <StaffLayout title="Comic &amp; Graphic Novel Cataloging">
        <Loader2 className="w-6 h-6 animate-spin" />
      </StaffLayout>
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
    <StaffLayout title="Comic & Graphic Novel Cataloging">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              <BarChart3 className="w-6 h-6 text-indigo-600" />
              <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50">Comic &amp; Graphic Novel Cataloging</h1>
            </div>
            <p className="text-earth-600 dark:text-earth-300 mt-1">
              Manage comic series, issue tracking with variant covers, creator roles, story arc grouping,
              and reading order for crossover events.
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-white dark:bg-earth-800 rounded-lg shadow-sm p-1 mb-6 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
                    : "text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700"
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
    </StaffLayout>
  )
}
