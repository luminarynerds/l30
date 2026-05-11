/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useNavigate } from "react-router-dom"
import {
  ListChecks,
  ShoppingCart,
  BookPlus,
  ArrowRightLeft,
  Package,
  Leaf,
  ChevronRight,
} from "lucide-react"

/**
 * Visual pipeline showing the complete lifecycle of a library item.
 * Each stage is clickable and navigates to the relevant workflow page.
 * Designed to help librarians intuitively understand how items flow
 * through the system — from Selection all the way through Weeding.
 */

interface PipelineStage {
  id: string
  label: string
  description: string
  icon: React.ElementType
  path: string
  color: string
  bgColor: string
  borderColor: string
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: "selection",
    label: "Selection",
    description: 'Choose materials for the collection',
    icon: ListChecks,
    path: "/staff/acquisition",
    color: "text-teal-700 dark:text-teal-400",
    bgColor: "bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40",
    borderColor: "border-teal-200 dark:border-teal-800",
  },
  {
    id: "acquisition",
    label: "Acquisition",
    description: 'Order and receive materials',
    icon: ShoppingCart,
    path: "/staff/acquisition",
    color: "text-lsc-rose dark:text-lsc-rose-light",
    bgColor: "bg-earth-50 dark:bg-earth-800/20 hover:bg-earth-100 dark:hover:bg-earth-800/40",
    borderColor: "border-lsc-border dark:border-earth-700",
  },
  {
    id: "cataloging",
    label: "Cataloging",
    description: 'Describe and classify items',
    icon: BookPlus,
    path: "/staff/cataloging",
    color: "text-category-700 dark:text-category-400",
    bgColor: "bg-category-50 dark:bg-category-900/20 hover:bg-category-100 dark:hover:bg-category-900/40",
    borderColor: "border-category-200 dark:border-category-800",
  },
  {
    id: "circulation",
    label: "Circulation",
    description: 'Check out, return, and manage holds',
    icon: ArrowRightLeft,
    path: "/staff/circulation",
    color: "text-status-success-700 dark:text-status-success-400",
    bgColor: "bg-status-success-50 dark:bg-status-success-900/20 hover:bg-status-success-100 dark:hover:bg-status-success-900/40",
    borderColor: "border-status-success-200 dark:border-status-success-800",
  },
  {
    id: "inventory",
    label: "Inventory",
    description: 'Track, audit, and manage copies',
    icon: Package,
    path: "/staff/inventory",
    color: "text-lsc-rose dark:text-lsc-rose-light",
    bgColor: "bg-lsc-rose/10 dark:bg-lsc-rose/20 hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/30",
    borderColor: "border-lsc-rose/30 dark:border-lsc-rose/30",
  },
  {
    id: "weeding",
    label: "Weeding",
    description: 'Review and deselect materials',
    icon: Leaf,
    path: "/staff/weeding",
    color: "text-status-danger-700 dark:text-status-danger-400",
    bgColor: "bg-status-danger-50 dark:bg-status-danger-900/20 hover:bg-status-danger-100 dark:hover:bg-status-danger-900/40",
    borderColor: "border-status-danger-200 dark:border-status-danger-800",
  },
]

export default function ItemLifecyclePipeline() {
  const navigate = useNavigate()

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-sm p-6">
      <div className="mb-4">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Item Lifecycle
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Follow an item's journey through the library — click any stage to go there
        </p>
      </div>

      {/* Desktop: horizontal pipeline */}
      <div className="hidden md:flex items-stretch gap-1">
        {PIPELINE_STAGES.map((stage, idx) => {
          const Icon = stage.icon
          return (
            <div key={stage.id} className="flex items-center flex-1 min-w-0">
              <button
                onClick={() => navigate(stage.path)}
                className={`flex-1 flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${stage.bgColor} ${stage.borderColor} group cursor-pointer`}
              >
                <div className={`p-2 rounded-lg ${stage.bgColor}`}>
                  <Icon className={`w-6 h-6 ${stage.color}`} />
                </div>
                <span className={`text-sm font-semibold ${stage.color}`}>
                  {stage.label}
                </span>
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 text-center leading-tight">
                  {stage.description}
                </span>
              </button>
              {idx < PIPELINE_STAGES.length - 1 && (
                <ChevronRight className="w-5 h-5 text-lsc-dark/20 dark:text-lsc-cream/60 flex-shrink-0 mx-0.5" />
              )}
            </div>
          )
        })}
      </div>

      {/* Mobile: vertical pipeline */}
      <div className="md:hidden space-y-2">
        {PIPELINE_STAGES.map((stage, idx) => {
          const Icon = stage.icon
          return (
            <div key={stage.id}>
              <button
                onClick={() => navigate(stage.path)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${stage.bgColor} ${stage.borderColor}`}
              >
                <div className={`p-2 rounded-lg ${stage.bgColor} flex-shrink-0`}>
                  <Icon className={`w-5 h-5 ${stage.color}`} />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <span className={`text-sm font-semibold ${stage.color}`}>
                    {stage.label}
                  </span>
                  <span className="block text-xs text-lsc-dark/70 dark:text-lsc-cream/60 truncate" title={stage.description}>
                    {stage.description}
                  </span>
                </div>
                <ChevronRight className={`w-4 h-4 ${stage.color} flex-shrink-0 opacity-50`} />
              </button>
              {idx < PIPELINE_STAGES.length - 1 && (
                <div className="flex justify-center py-1">
                  <div className="w-0.5 h-3 bg-lsc-dark/10 dark:bg-lsc-cream/20 rounded-full" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
