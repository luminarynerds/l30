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
    <div className="flex items-center justify-between gap-4 px-4 py-3 bg-brand-cream/60 dark:bg-earth-800/80 rounded-xl border border-brand-border dark:border-earth-700">
      {/* Previous stage link */}
      <div className="flex-shrink-0">
        {prevStage && prevPath ? (
          <button
            onClick={() => navigate(prevPath)}
            className="flex items-center gap-1 text-xs text-brand-dark/50 dark:text-brand-cream/50 hover:text-brand-dark/70 dark:hover:text-brand-cream/70 transition-colors"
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
        <p className="text-xs text-brand-dark/50 dark:text-brand-cream/60">
          {currentStage}
        </p>
        <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 truncate">
          {hint}
        </p>
      </div>

      {/* Next step CTA */}
      <button
        onClick={() => navigate(nextPath)}
        className="flex items-center gap-2 px-4 py-2 bg-brand-accent/10 dark:bg-brand-accent/15 text-brand-accent dark:text-brand-accent-light rounded-lg hover:bg-brand-accent/20 dark:hover:bg-brand-accent/25 transition-colors flex-shrink-0"
      >
        <span className="text-sm font-medium">{nextStage}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  )
}
