import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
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
    color: "text-brand-accent dark:text-brand-accent-light",
    bgColor: "bg-earth-50 dark:bg-earth-800/20 hover:bg-earth-100 dark:hover:bg-earth-800/40",
    borderColor: "border-earth-200 dark:border-earth-700",
  },
  {
    id: "cataloging",
    label: "Cataloging",
    description: 'Describe and classify items',
    icon: BookPlus,
    path: "/staff/cataloging",
    color: "text-purple-700 dark:text-purple-400",
    bgColor: "bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/40",
    borderColor: "border-purple-200 dark:border-purple-800",
  },
  {
    id: "circulation",
    label: "Circulation",
    description: 'Check out, return, and manage holds',
    icon: ArrowRightLeft,
    path: "/staff/circulation",
    color: "text-green-700 dark:text-green-400",
    bgColor: "bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/40",
    borderColor: "border-green-200 dark:border-green-800",
  },
  {
    id: "inventory",
    label: "Inventory",
    description: 'Track, audit, and manage copies',
    icon: Package,
    path: "/staff/inventory",
    color: "text-indigo-700 dark:text-indigo-400",
    bgColor: "bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40",
    borderColor: "border-indigo-200 dark:border-indigo-800",
  },
  {
    id: "weeding",
    label: "Weeding",
    description: 'Review and deselect materials',
    icon: Leaf,
    path: "/staff/weeding",
    color: "text-red-700 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40",
    borderColor: "border-red-200 dark:border-red-800",
  },
]

export default function ItemLifecyclePipeline() {
  const navigate = useNavigate()

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-soft-sm p-6">
      <div className="mb-4">
        <h2 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream">
          Item Lifecycle
        </h2>
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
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
                <span className="text-xs text-brand-dark/50 dark:text-brand-cream/60 text-center leading-tight">
                  {stage.description}
                </span>
              </button>
              {idx < PIPELINE_STAGES.length - 1 && (
                <ChevronRight className="w-5 h-5 text-brand-dark/20 dark:text-brand-cream/30 flex-shrink-0 mx-0.5" />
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
                  <span className="block text-xs text-brand-dark/50 dark:text-brand-cream/60 truncate">
                    {stage.description}
                  </span>
                </div>
                <ChevronRight className={`w-4 h-4 ${stage.color} flex-shrink-0 opacity-50`} />
              </button>
              {idx < PIPELINE_STAGES.length - 1 && (
                <div className="flex justify-center py-1">
                  <div className="w-0.5 h-3 bg-brand-dark/10 dark:bg-brand-cream/20 rounded-full" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
