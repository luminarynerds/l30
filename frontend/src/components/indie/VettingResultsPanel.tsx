/**
 * Full vetting results display for staff review.
 * Shows traffic light summary + 4 expandable track panels.
 * Spec Section 5.1.
 */
import {
  Shield,
  ExternalLink,
  Copy,
  AlertCircle,
} from 'lucide-react'
import { TrafficLightBadge } from './TrafficLightBadge'
import { TrackPanel } from './TrackPanel'
import type { VettingResults } from '@/api/indie-api'

interface VettingResultsPanelProps {
  results: VettingResults | null | undefined
}

export function VettingResultsPanel({ results }: VettingResultsPanelProps) {
  if (!results) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
          No automated review data available
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Traffic Light Summary */}
      <div className="flex items-center gap-3">
        <Shield className="w-4 h-4 text-lsc-orange" />
        <span className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">
          Automated Review
        </span>
        <TrafficLightBadge light={results.traffic_light} size="md" />
      </div>

      {/* AI Unavailable Warning */}
      {results.ai_unavailable && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            AI review was unavailable for this submission. Plagiarism and accessibility checks ran normally,
            but content quality and cover art AI analysis could not be completed.
          </p>
        </div>
      )}

      {/* Dedup Warning */}
      {results.dedup?.flagged && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
          <Copy className="w-4 h-4 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-orange-700 dark:text-orange-300">
            Potential duplicate detected — content is similar to ebook #{results.dedup.similar_ebook_id}.
          </p>
        </div>
      )}

      {/* Track Panels */}
      <div className="space-y-2">
        {results.plagiarism && (
          <TrackPanel
            title="Plagiarism Check"
            status={results.plagiarism.status}
            score={results.plagiarism.score}
            {...(results.plagiarism.score != null && { scoreLabel: `${results.plagiarism.score}% match` })}
          >
            <PlagiarismDetails data={results.plagiarism} />
          </TrackPanel>
        )}

        {results.cover_art && (
          <TrackPanel
            title="Cover Art Verification"
            status={results.cover_art.status}
          >
            <CoverArtDetails data={results.cover_art} />
          </TrackPanel>
        )}

        {results.content && (
          <TrackPanel
            title="Content Review"
            status={results.content.status}
            score={results.content.score}
          >
            <ContentDetails data={results.content} />
          </TrackPanel>
        )}

        {results.accessibility && (
          <TrackPanel
            title="Accessibility"
            status={results.accessibility.status}
            score={results.accessibility.score}
          >
            <AccessibilityDetails data={results.accessibility} />
          </TrackPanel>
        )}
      </div>
    </div>
  )
}

/* ---------- Track Detail Sub-components ---------- */

function PlagiarismDetails({ data }: { data: NonNullable<VettingResults['plagiarism']> }) {
  const sources = data.details?.matched_sources || []
  if (data.status === 'skipped') {
    return <p className="text-lsc-dark/60 dark:text-lsc-cream/60">{data.error || 'Check was skipped'}</p>
  }
  return (
    <>
      {sources.length === 0 ? (
        <p className="text-green-600 dark:text-green-400">No matching sources found</p>
      ) : (
        <div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Matched sources:</p>
          <ul className="space-y-1">
            {sources.slice(0, 5).map((s, i) => (
              <li key={i} className="flex items-center gap-2 text-xs">
                <ExternalLink className="w-3 h-3 text-lsc-dark/40 dark:text-lsc-cream/50" />
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lsc-orange hover:underline truncate max-w-xs"
                >
                  {s.url}
                </a>
                <span className="text-lsc-dark/50 dark:text-lsc-cream/50">
                  ({s.matched_words} words)
                </span>
              </li>
            ))}
          </ul>
          {sources.length > 5 && (
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
              + {sources.length - 5} more sources
            </p>
          )}
        </div>
      )}
    </>
  )
}

function CoverArtDetails({ data }: { data: NonNullable<VettingResults['cover_art']> }) {
  const details = data.details
  if (data.status === 'skipped') {
    return <p className="text-lsc-dark/60 dark:text-lsc-cream/60">{data.error || 'Check was skipped'}</p>
  }
  return (
    <div className="space-y-2">
      {details?.tineye_skipped && (
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
          TinEye reverse search skipped (not configured)
        </p>
      )}
      {details?.tineye_matches && details.tineye_matches.length > 0 && (
        <div>
          <p className="text-amber-600 dark:text-amber-400 mb-1">
            TinEye found {details.tineye_matches.length} matching image(s):
          </p>
          <ul className="space-y-1">
            {details.tineye_matches.slice(0, 3).map((m, i) => (
              <li key={i} className="text-xs flex items-center gap-2">
                <ExternalLink className="w-3 h-3" />
                <span className="truncate max-w-xs" title={m.domain || m.url}>{m.domain || m.url}</span>
                <span className="text-lsc-dark/50 dark:text-lsc-cream/50">
                  (score: {m.score})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {details?.tineye_matches?.length === 0 && !details?.tineye_skipped && (
        <p className="text-green-600 dark:text-green-400">No matching images found</p>
      )}
      <div className="flex gap-4 text-xs">
        <span>
          Proof required: {details?.proof_required ? 'Yes' : 'No'}
        </span>
        <span className={details?.proof_required && !details?.proof_uploaded ? 'text-amber-600 dark:text-amber-400' : ''}>
          Proof uploaded: {details?.proof_uploaded ? 'Yes' : 'No'}
        </span>
      </div>
    </div>
  )
}

function ContentDetails({ data }: { data: NonNullable<VettingResults['content']> }) {
  const d = data.details
  if (data.status === 'skipped' || data.status === 'error') {
    return <p className="text-lsc-dark/60 dark:text-lsc-cream/60">{data.error || 'Check was skipped'}</p>
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Quality</span>
          <p className="font-medium">{d?.quality_score ?? '—'}%</p>
        </div>
        <div>
          <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Coherence</span>
          <p className="font-medium">{d?.coherence_score ?? '—'}%</p>
        </div>
        <div>
          <span className="text-lsc-dark/60 dark:text-lsc-cream/60">AI-Generated</span>
          <p className="font-medium">{d?.ai_generated_likelihood ?? '—'}%</p>
        </div>
      </div>
      {d?.summary && (
        <p className="text-lsc-dark/80 dark:text-lsc-cream/80">{d.summary}</p>
      )}
      {d?.content_issues && d.content_issues.length > 0 && (
        <div>
          <p className="text-amber-600 dark:text-amber-400 mb-1">Issues:</p>
          <ul className="list-disc list-inside">
            {d.content_issues.map((issue, i) => (
              <li key={i} className="text-amber-600 dark:text-amber-400">{issue}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function AccessibilityDetails({ data }: { data: NonNullable<VettingResults['accessibility']> }) {
  const issues = data.details?.issues || []
  if (data.status === 'skipped') {
    return <p className="text-lsc-dark/60 dark:text-lsc-cream/60">{data.error || 'EPUB only'}</p>
  }
  return (
    <div className="space-y-1">
      {issues.length === 0 ? (
        <p className="text-green-600 dark:text-green-400">No accessibility issues found</p>
      ) : (
        <ul className="space-y-1">
          {issues.map((issue, i) => (
            <li key={i} className="flex items-start gap-2 text-xs">
              <span className={
                issue.severity === 'major'
                  ? 'text-red-500 dark:text-red-400'
                  : 'text-amber-500 dark:text-amber-400'
              }>
                {issue.severity === 'major' ? '!' : '~'}
              </span>
              <span className="text-lsc-dark/80 dark:text-lsc-cream/80">{issue.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
