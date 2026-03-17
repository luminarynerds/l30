import { useState } from 'react'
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
import { useTranslation } from '@/i18n'

interface AIContentGeneratorProps {
  onContentGenerated?: (text: string, contentType: string) => void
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

  // Result state
  const [result, setResult] = useState<GenerateContentResponse | null>(null)
  const [copied, setCopied] = useState(false)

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
      generateContent(token!, {
        content_type: contentType,
        instructions,
        program_id: selectedProgramId,
        event_id: selectedEventId,
        tone: tone || undefined,
        temperature,
      }),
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
      saveContent(token!, {
        content_type: contentType,
        generated_text: result?.generated_text ?? '',
        user_prompt: instructions,
        model_used: result?.model_used ?? undefined,
        temperature,
        generation_time_ms: result?.generation_time_ms ?? undefined,
        program_id: selectedProgramId,
        event_id: selectedEventId,
        context_data: result?.context_data ?? undefined,
      }),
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
        toast.success('Copied to clipboard')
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

  const selectedContentOption = CONTENT_TYPE_OPTIONS.find((o) => o.value === contentType)

  return (
    <div className="space-y-6">
      {/* AI Status Banner */}
      {aiStatus && !aiStatus.available && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-yellow-800 dark:text-yellow-200">AI Service Unavailable</p>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              The AI service is not currently running. Content generation requires Ollama to be active.
            </p>
          </div>
        </div>
      )}

      {/* Generator Form */}
      <form onSubmit={handleGenerate} className="space-y-5">
        {/* Content Type Selector */}
        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Content Type
          </label>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {CONTENT_TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setContentType(option.value)}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors text-center ${
                  contentType === option.value
                    ? 'bg-brand-accent text-white'
                    : 'bg-white dark:bg-earth-800 text-brand-dark/70 dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 hover:bg-brand-cream dark:hover:bg-brand-surface'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          {selectedContentOption && (
            <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-2">
              {selectedContentOption.description}
            </p>
          )}
        </div>

        {/* Context Pickers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Program Picker */}
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              <BookOpen className="w-4 h-4 inline mr-1" />
              Reading Program (optional)
            </label>
            <select
              value={selectedProgramId ?? ''}
              onChange={(e) => setSelectedProgramId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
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
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Event (optional)
            </label>
            <select
              value={selectedEventId ?? ''}
              onChange={(e) => setSelectedEventId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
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
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Instructions *
          </label>
          <textarea
            required
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={getPlaceholder(contentType)}
            className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none placeholder:text-brand-dark/40 dark:placeholder:text-brand-cream/40"
          />
        </div>

        {/* Advanced Options Toggle */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-accent transition-colors"
        >
          <Sliders className="w-4 h-4" />
          Advanced Options
          <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>

        {showAdvanced && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              >
                <option value="">Default</option>
                <option value="playful">Playful</option>
                <option value="professional">Professional</option>
                <option value="urgent">Urgent</option>
                <option value="warm">Warm & Inviting</option>
                <option value="enthusiastic">Enthusiastic</option>
                <option value="informative">Informative</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Creativity: {temperature.toFixed(1)}
              </label>
              <input
                type="range"
                min="0"
                max="1.5"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-brand-accent"
              />
              <div className="flex justify-between text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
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
          className="w-full px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent/40 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
        >
          {generateMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Generate Content
            </>
          )}
        </button>
      </form>

      {/* Result */}
      {result && (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
          {/* Result Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-brand-cream/50 dark:bg-brand-surface/30 border-b border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2">
              {result.success ? (
                <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
              )}
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                {result.success ? 'Generated Content' : 'Generation Failed'}
              </span>
              {result.generation_time_ms && (
                <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                  ({(result.generation_time_ms / 1000).toFixed(1)}s)
                </span>
              )}
            </div>
            {result.success && (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleRegenerate}
                  disabled={generateMutation.isPending}
                  className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                  title="Regenerate"
                >
                  <RefreshCw className={`w-4 h-4 ${generateMutation.isPending ? 'motion-safe:animate-spin' : ''}`} />
                </button>
                <button
                  onClick={handleCopy}
                  className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                  title="Copy to clipboard"
                >
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => saveMutation.mutate()}
                  disabled={saveMutation.isPending}
                  className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                  title="Save to history"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Result Content */}
          <div className="p-4">
            {result.success ? (
              <div className="whitespace-pre-wrap text-brand-dark dark:text-brand-cream leading-relaxed">
                {result.generated_text}
              </div>
            ) : (
              <p className="text-red-600 dark:text-red-400">{result.error}</p>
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
