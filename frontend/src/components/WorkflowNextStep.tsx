import { useNavigate } from "react-router-dom"
import { ArrowRight, ChevronRight } from "lucide-react"

/**
 * A reusable "next step" hint banner that appears at the top or bottom
 * of workflow pages to guide librarians to the logical next stage.
 *
 * Example: On the Acquisition page after receiving items, show
 * "Items received! Ready to catalog them?" → Cataloging
 */

interface WorkflowNextStepProps {
  /** Label for the current stage (e.g., "Acquisition") */
  currentStage: string
  /** Label for the next stage (e.g., "Cataloging") */
  nextStage: string
  /** Description of what happens next */
  hint: string
  /** Route to navigate to */
  nextPath: string
  /** Optional: label for the previous stage */
  prevStage?: string
  /** Optional: route to go back */
  prevPath?: string
}

export default function WorkflowNextStep({
  currentStage,
  nextStage,
  hint,
  nextPath,
  prevStage,
  prevPath,
}: WorkflowNextStepProps) {
  const navigate = useNavigate()

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 bg-lsc-cream/60 dark:bg-earth-800/80 rounded-xl border border-lsc-border dark:border-earth-700">
      {/* Previous stage link */}
      <div className="flex-shrink-0">
        {prevStage && prevPath ? (
          <button
            onClick={() => navigate(prevPath)}
            className="flex items-center gap-1 text-xs text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70 transition-colors"
          >
            <ChevronRight className="w-3 h-3 rotate-180" />
            {prevStage}
          </button>
        ) : (
          <div />
        )}
      </div>

      {/* Current context & hint */}
      <div className="flex-1 text-center min-w-0">
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60">
          {currentStage}
        </p>
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 truncate" title={hint}>
          {hint}
        </p>
      </div>

      {/* Next step CTA */}
      <button
        onClick={() => navigate(nextPath)}
        className="flex items-center gap-2 px-4 py-2 bg-lsc-orange/10 dark:bg-lsc-orange/15 text-lsc-orange dark:text-lsc-orange-light rounded-lg hover:bg-lsc-orange/20 dark:hover:bg-lsc-orange/25 transition-colors flex-shrink-0"
      >
        <span className="text-sm font-medium">{nextStage}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  )
}
