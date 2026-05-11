/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import {
  Sparkles,
  Copy,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle,
  ChevronDown,
  BookOpen,
  Calendar,
  Sliders,
  RefreshCw,
  Plus,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import {
  generateContent,
  saveContent,
  getPrograms,
  getEvents,
  checkAIStatus,
  CONTENT_TYPE_OPTIONS,
  type ContentType,
  type GenerateContentResponse,
  type ProgramSummary,
  type EventSummary,
} from '@/api/marketing-hub-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'

interface AIContentGeneratorProps {
  onContentGenerated?: (text: string, contentType: string) => void
}

interface PromptTemplate {
  id: string
  label: string
  prompt: string
  contentType: ContentType
}

interface TonePreset {
  value: string
  label: string
}

const TONE_PRESETS: ReadonlyArray<TonePreset> = [
  { value: '', label: 'Default' },
  { value: 'playful', label: 'Playful' },
  { value: 'professional', label: 'Professional' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'warm', label: 'Warm' },
  { value: 'enthusiastic', label: 'Enthusiastic' },
  { value: 'informative', label: 'Informative' },
]

const BUILT_IN_TEMPLATES: ReadonlyArray<PromptTemplate> = [
  // social_post
  {
    id: 'builtin:social_post:event-reminder',
    label: 'Quick event reminder',
    prompt:
      'Write a friendly reminder post for an upcoming library event. Include the date, time, location, and a clear call to action.',
    contentType: 'social_post',
  },
  {
    id: 'builtin:social_post:new-arrival',
    label: 'New arrival announcement',
    prompt:
      'Write a short, upbeat post announcing a new arrival at the library. Highlight what makes it interesting and invite people to come check it out.',
    contentType: 'social_post',
  },
  {
    id: 'builtin:social_post:story-time',
    label: 'Story time invite',
    prompt:
      'Write a warm invitation to weekly story time for kids and caregivers. Mention the day, time, and that all are welcome.',
    contentType: 'social_post',
  },
  {
    id: 'builtin:social_post:hours-change',
    label: 'Library hours change',
    prompt:
      'Write a clear, factual post letting patrons know the library hours are changing. Include the new hours and the date the change takes effect.',
    contentType: 'social_post',
  },
  // newsletter
  {
    id: 'builtin:newsletter:monthly-intro',
    label: 'Monthly intro',
    prompt:
      'Write a warm monthly newsletter introduction from the library. Set the tone for the month, mention one or two highlights, and invite readers to keep reading.',
    contentType: 'newsletter',
  },
  {
    id: 'builtin:newsletter:featured-collection',
    label: 'Featured collection',
    prompt:
      'Write a newsletter section featuring a library collection. Describe what is in it, who it is for, and how to find it.',
    contentType: 'newsletter',
  },
  {
    id: 'builtin:newsletter:staff-pick',
    label: 'Staff pick',
    prompt:
      'Write a short staff pick section for the newsletter. Introduce the staff member, the title they picked, and one reason they love it.',
    contentType: 'newsletter',
  },
  {
    id: 'builtin:newsletter:events-roundup',
    label: 'Upcoming events roundup',
    prompt:
      'Write a roundup of upcoming library events for the newsletter. Use a short intro, then a clear list with date, time, and a one-line description for each.',
    contentType: 'newsletter',
  },
  // flyer
  {
    id: 'builtin:flyer:event-flyer',
    label: 'Event flyer',
    prompt:
      'Write flyer copy for a library event. Include a strong headline, the date, time, location, who it is for, and how to sign up.',
    contentType: 'flyer',
  },
  {
    id: 'builtin:flyer:program-signup',
    label: 'Program signup',
    prompt:
      'Write flyer copy inviting patrons to sign up for a library program. Explain the program briefly, who can join, and how to register.',
    contentType: 'flyer',
  },
  {
    id: 'builtin:flyer:hours-posted',
    label: 'Hours posted notice',
    prompt:
      'Write a clear, scannable flyer notice posting the library hours. Keep it factual and easy to read at a glance.',
    contentType: 'flyer',
  },
  // program_promo
  {
    id: 'builtin:program_promo:kickoff',
    label: 'Reading challenge kickoff',
    prompt:
      'Write a kickoff announcement for a reading challenge. Build excitement, explain how it works, list the dates, and invite patrons to join.',
    contentType: 'program_promo',
  },
  {
    id: 'builtin:program_promo:mid-program',
    label: 'Mid-program update',
    prompt:
      'Write a mid-program update for a reading challenge. Celebrate progress so far, remind patrons how much time is left, and encourage them to keep going.',
    contentType: 'program_promo',
  },
  {
    id: 'builtin:program_promo:final-push',
    label: 'Final week push',
    prompt:
      'Write a final week push for a reading challenge. Create gentle urgency, remind patrons of the deadline, and encourage them to log their last reads.',
    contentType: 'program_promo',
  },
  // event_promo
  {
    id: 'builtin:event_promo:author-visit',
    label: 'Author visit',
    prompt:
      'Write promotional copy for an author visit at the library. Introduce the author, mention their work, and include the date, time, and how to attend.',
    contentType: 'event_promo',
  },
  {
    id: 'builtin:event_promo:workshop-signup',
    label: 'Workshop signup',
    prompt:
      'Write promotional copy for a library workshop. Describe what attendees will learn, who it is for, and how to sign up.',
    contentType: 'event_promo',
  },
  {
    id: 'builtin:event_promo:family-event',
    label: 'Family event',
    prompt:
      'Write promotional copy for a family-friendly library event. Make it warm and welcoming, list the activities, and include date, time, and any age guidance.',
    contentType: 'event_promo',
  },
  {
    id: 'builtin:event_promo:teen-night',
    label: 'Teen night',
    prompt:
      'Write promotional copy for a teen night event at the library. Use a fun, inviting voice, mention what teens will do, and include the date and time.',
    contentType: 'event_promo',
  },
]

const CUSTOM_TEMPLATES_STORAGE_KEY = 'marketing-hub:custom-templates:v1'

function loadCustomTemplates(): PromptTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is PromptTemplate => {
      if (!item || typeof item !== 'object') return false
      const t = item as Record<string, unknown>
      return (
        typeof t.id === 'string' &&
        typeof t.label === 'string' &&
        typeof t.prompt === 'string' &&
        typeof t.contentType === 'string'
      )
    })
  } catch {
    return []
  }
}

function persistCustomTemplates(templates: PromptTemplate[]): void {
  try {
    localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(templates))
  } catch {
    // localStorage may throw (Safari private mode, quota); fail silently
  }
}

export default function AIContentGenerator({ onContentGenerated }: AIContentGeneratorProps) {
  const { t } = useTranslation()
  const { token } = useAuth()

  // Form state
  const [contentType, setContentType] = useState<ContentType>('social_post')
  const [instructions, setInstructions] = useState('')
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>()
  const [selectedEventId, setSelectedEventId] = useState<number | undefined>()
  const [tone, setTone] = useState('')
  const [temperature, setTemperature] = useState(0.7)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Templates state
  const [customTemplates, setCustomTemplates] = useState<PromptTemplate[]>(() => loadCustomTemplates())
  const [showSaveTemplate, setShowSaveTemplate] = useState(false)
  const [newTemplateLabel, setNewTemplateLabel] = useState('')

  // Result state
  const [result, setResult] = useState<GenerateContentResponse | null>(null)
  const [copied, setCopied] = useState(false)

  const instructionsRef = useRef<HTMLTextAreaElement | null>(null)
  const newTemplateLabelRef = useRef<HTMLInputElement | null>(null)

  // Persist custom templates whenever they change
  useEffect(() => {
    persistCustomTemplates(customTemplates)
  }, [customTemplates])

  // Focus the new-template label input when revealed
  useEffect(() => {
    if (showSaveTemplate) {
      newTemplateLabelRef.current?.focus()
    }
  }, [showSaveTemplate])

  // Data queries
  const { data: aiStatus } = useQuery({
    queryKey: ['marketing-hub-ai-status'],
    queryFn: () => checkAIStatus(token!),
    staleTime: 30000,
    enabled: !!token,
  })

  const { data: programs = [] } = useQuery({
    queryKey: ['marketing-hub-programs'],
    queryFn: () => getPrograms(token!),
    staleTime: 60000,
    enabled: !!token,
  })

  const { data: events = [] } = useQuery({
    queryKey: ['marketing-hub-events'],
    queryFn: () => getEvents(token!),
    staleTime: 60000,
    enabled: !!token,
  })

  // Generate mutation
  const generateMutation = useMutation({
    mutationFn: () =>
      generateContent(token!, clean({
        content_type: contentType,
        instructions,
        program_id: selectedProgramId,
        event_id: selectedEventId,
        tone: tone || undefined,
        temperature,
      })),
    onSuccess: (data) => {
      setResult(data)
      if (data.success && data.generated_text) {
        onContentGenerated?.(data.generated_text, contentType)
      }
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: () =>
      saveContent(token!, clean({
        content_type: contentType,
        generated_text: result?.generated_text ?? '',
        user_prompt: instructions,
        model_used: result?.model_used ?? undefined,
        temperature,
        generation_time_ms: result?.generation_time_ms ?? undefined,
        program_id: selectedProgramId,
        event_id: selectedEventId,
        context_data: result?.context_data ?? undefined,
      })),
    onSuccess: () => {
      toast.success(t('components.marketing.aIContentGenerator.contentSavedToHistory'))
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!instructions.trim()) return
    setCopied(false)
    generateMutation.mutate()
  }

  const handleCopy = async () => {
    if (result?.generated_text) {
      try {
        await navigator.clipboard.writeText(result.generated_text)
        setCopied(true)
        toast.success(t('toast.copiedToClipboard'))
        setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
      } catch {
        toast.error(t('components.marketing.aIContentGenerator.failedToCopyToClipboard'))
      }
    }
  }

  const handleRegenerate = () => {
    setCopied(false)
    generateMutation.mutate()
  }

  const handleApplyTemplate = (template: PromptTemplate) => {
    setInstructions(template.prompt)
    // Move focus back to the textarea so the user can edit immediately
    setTimeout(() => {
      const el = instructionsRef.current
      if (el) {
        el.focus()
        const len = el.value.length
        try {
          el.setSelectionRange(len, len)
        } catch {
          // setSelectionRange may throw on certain input types; ignore
        }
      }
    }, 0)
  }

  const handleSaveTemplate = () => {
    const label = newTemplateLabel.trim()
    const prompt = instructions.trim()
    if (!label || !prompt) return
    const template: PromptTemplate = {
      id: `custom:${contentType}:${Date.now()}`,
      label,
      prompt,
      contentType,
    }
    setCustomTemplates((prev) => [...prev, template])
    setNewTemplateLabel('')
    setShowSaveTemplate(false)
    toast.success(`Saved template "${label}"`)
  }

  const handleDeleteTemplate = (template: PromptTemplate) => {
    if (!window.confirm(`Delete template "${template.label}"?`)) return
    setCustomTemplates((prev) => prev.filter((tpl) => tpl.id !== template.id))
    toast.success(`Deleted template "${template.label}"`)
  }

  const builtInForType = useMemo(
    () => BUILT_IN_TEMPLATES.filter((tpl) => tpl.contentType === contentType),
    [contentType],
  )
  const customForType = useMemo(
    () => customTemplates.filter((tpl) => tpl.contentType === contentType),
    [customTemplates, contentType],
  )

  const selectedContentOption = CONTENT_TYPE_OPTIONS.find((o) => o.value === contentType)
  const trimmedInstructions = instructions.trim()
  const canSaveAsTemplate = trimmedInstructions.length > 0

  const chipUnselected =
    'bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-700'
  const chipSelected = 'bg-lsc-rose text-white border border-lsc-rose'

  return (
    <div className="space-y-6">
      {/* AI Status Banner */}
      {aiStatus && !aiStatus.available && (
        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-status-warning-600 dark:text-status-warning-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium text-status-warning-800 dark:text-status-warning-200">AI Service Unavailable</p>
            <p className="text-sm text-status-warning-700 dark:text-status-warning-300 mt-1">
              The AI service is not currently running. Content generation requires Ollama to be active.
            </p>
          </div>
        </div>
      )}

      {/* Generator Form */}
      <form onSubmit={handleGenerate} className="space-y-5">
        {/* Content Type Selector */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Content Type
          </label>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {CONTENT_TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setContentType(option.value)}
                className={`px-3 py-2 rounded-xl text-sm font-medium motion-safe:transition-colors text-center focus:outline-none focus:ring-2 focus:ring-lsc-rose ${
                  contentType === option.value ? chipSelected : chipUnselected
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          {selectedContentOption && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              {selectedContentOption.description}
            </p>
          )}
        </div>

        {/* Context Pickers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Program Picker */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              <BookOpen className="w-4 h-4 inline mr-1" aria-hidden="true" />
              Reading Program (optional)
            </label>
            <select
              value={selectedProgramId ?? ''}
              onChange={(e) => setSelectedProgramId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            >
              <option value="">{t('components.marketing.aIContentGenerator.noneNoProgramContext')}</option>
              {programs.map((p: ProgramSummary) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.program_type})
                </option>
              ))}
            </select>
          </div>

          {/* Event Picker */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              <Calendar className="w-4 h-4 inline mr-1" aria-hidden="true" />
              Event (optional)
            </label>
            <select
              value={selectedEventId ?? ''}
              onChange={(e) => setSelectedEventId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            >
              <option value="">{t('components.marketing.aIContentGenerator.noneNoEventContext')}</option>
              {events.map((e: EventSummary) => (
                <option key={e.id} value={e.id}>
                  {e.name}{e.start_time ? ` - ${new Date(e.start_time).toLocaleDateString()}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Instructions */}
        <div>
          <label htmlFor="ai-instructions" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Instructions *
          </label>
          <textarea
            id="ai-instructions"
            ref={instructionsRef}
            required
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={getPlaceholder(contentType)}
            className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent resize-none placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40"
          />
        </div>

        {/* Templates */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span
              id="templates-label"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream"
            >
              Templates
            </span>
            <button
              type="button"
              onClick={() => setShowSaveTemplate((prev) => !prev)}
              disabled={!canSaveAsTemplate}
              aria-disabled={!canSaveAsTemplate}
              title={
                canSaveAsTemplate
                  ? 'Save the current Instructions as a reusable template'
                  : 'Type some instructions first to save them as a template'
              }
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-lsc-rose motion-safe:transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Save current prompt as template…
            </button>
          </div>

          <div
            aria-labelledby="templates-label"
            className="flex flex-wrap gap-2"
          >
            {builtInForType.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyTemplate(tpl)}
                aria-label={`Use template: ${tpl.label}`}
                title={tpl.prompt}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose ${chipUnselected}`}
              >
                {tpl.label}
              </button>
            ))}

            {customForType.map((tpl) => (
              <span
                key={tpl.id}
                className={`inline-flex items-stretch rounded-lg overflow-hidden border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800`}
              >
                <button
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  aria-label={`Use template: ${tpl.label}`}
                  title={tpl.prompt}
                  className="px-3 py-1.5 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 focus:outline-none focus:ring-2 focus:ring-lsc-rose motion-safe:transition-colors"
                >
                  {tpl.label}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(tpl)}
                  aria-label={`Delete template ${tpl.label}`}
                  title={`Delete template ${tpl.label}`}
                  className="px-2 text-lsc-dark/50 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 focus:outline-none focus:ring-2 focus:ring-lsc-rose motion-safe:transition-colors"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}

            {builtInForType.length === 0 && customForType.length === 0 && (
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                No templates yet for this content type.
              </p>
            )}
          </div>

          {showSaveTemplate && (
            <div className="mt-3 flex flex-col sm:flex-row gap-2 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl p-3 border border-lsc-border dark:border-earth-700">
              <label htmlFor="new-template-label" className="sr-only">
                New template label
              </label>
              <input
                id="new-template-label"
                ref={newTemplateLabelRef}
                type="text"
                value={newTemplateLabel}
                onChange={(e) => setNewTemplateLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSaveTemplate()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    setShowSaveTemplate(false)
                    setNewTemplateLabel('')
                  }
                }}
                placeholder="Template label (e.g., Saturday teen night)"
                className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveTemplate}
                  disabled={!newTemplateLabel.trim() || !canSaveAsTemplate}
                  className="px-3 py-2 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/40 text-white rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-lsc-rose motion-safe:transition-colors"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSaveTemplate(false)
                    setNewTemplateLabel('')
                  }}
                  className="px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-lsc-rose motion-safe:transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tone presets */}
        <div>
          <span
            id="tone-label"
            className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
          >
            Tone
          </span>
          <div role="radiogroup" aria-label="Tone" aria-labelledby="tone-label" className="flex flex-wrap gap-2">
            {TONE_PRESETS.map((preset) => {
              const isSelected = tone === preset.value
              return (
                <button
                  key={preset.value || 'default'}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setTone(preset.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose ${
                    isSelected ? chipSelected : chipUnselected
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Advanced Options Toggle */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          aria-expanded={showAdvanced}
          aria-controls="advanced-options"
          className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded-lg"
        >
          <Sliders className="w-4 h-4" aria-hidden="true" />
          Advanced Options
          <ChevronDown
            className={`w-4 h-4 motion-safe:transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {showAdvanced && (
          <div
            id="advanced-options"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
          >
            <div>
              <label htmlFor="creativity-slider" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Creativity: {temperature.toFixed(1)}
              </label>
              <input
                id="creativity-slider"
                type="range"
                min="0"
                max="1.5"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-lsc-rose focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded-lg"
              />
              <div className="flex justify-between text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                <span>Precise</span>
                <span>Creative</span>
              </div>
            </div>
          </div>
        )}

        {/* Generate Button */}
        <button
          type="submit"
          disabled={generateMutation.isPending || !instructions.trim() || (aiStatus !== undefined && !aiStatus.available)}
          className="w-full px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/40 text-white rounded-xl font-medium motion-safe:transition-colors flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-lsc-rose"
        >
          {generateMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" aria-hidden="true" />
              Generate Content
            </>
          )}
        </button>
      </form>

      {/* Result */}
      {result && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
          {/* Result Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-lsc-cream/50 dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
            <div className="flex items-center gap-2">
              {result.success ? (
                <CheckCircle className="w-4 h-4 text-status-success-600 dark:text-status-success-400" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-status-danger-600 dark:text-status-danger-400" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {result.success ? 'Generated Content' : 'Generation Failed'}
              </span>
              {result.generation_time_ms && (
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  ({(result.generation_time_ms / 1000).toFixed(1)}s)
                </span>
              )}
            </div>
            {result.success && (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleRegenerate}
                  disabled={generateMutation.isPending}
                  className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose"
                  title="Regenerate"
                  aria-label="Regenerate"
                >
                  <RefreshCw className={`w-4 h-4 ${generateMutation.isPending ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
                </button>
                <button
                  onClick={handleCopy}
                  className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose"
                  title="Copy to clipboard"
                  aria-label="Copy to clipboard"
                >
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-status-success-600 dark:text-status-success-400" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  onClick={() => saveMutation.mutate()}
                  disabled={saveMutation.isPending}
                  className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose"
                  title="Save to history"
                  aria-label="Save to history"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Result Content */}
          <div className="p-4">
            {result.success ? (
              <div className="whitespace-pre-wrap text-lsc-dark dark:text-lsc-cream leading-relaxed">
                {result.generated_text}
              </div>
            ) : (
              <p className="text-status-danger-600 dark:text-status-danger-400">{result.error}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function getPlaceholder(contentType: ContentType): string {
  switch (contentType) {
    case 'social_post':
      return 'e.g., Write a Bluesky post announcing our Summer Reading Program kickoff this Saturday...'
    case 'newsletter':
      return 'e.g., Write a newsletter section highlighting our new graphic novel collection and upcoming author visit...'
    case 'flyer':
      return 'e.g., Create flyer text for our Teen Book Club meeting every Wednesday in March...'
    case 'program_promo':
      return 'e.g., Write promotional content for our reading challenge, emphasizing the prizes and fun activities...'
    case 'event_promo':
      return 'e.g., Create an announcement for our author meet-and-greet event, making it sound exciting and welcoming...'
    default:
      return 'Describe what marketing content you need...'
  }
}
