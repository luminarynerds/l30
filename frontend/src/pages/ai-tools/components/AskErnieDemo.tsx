import { useState } from 'react'
import { Cat, Send, Loader } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { getDemoResponse } from '../data/ernie-responses'
import { readingMoods } from '../data/ai-tools-data'
import { BookOpen } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export default function AskErnieDemo(): React.ReactElement {
  const { t } = useTranslation()
  const [ernieQuestion, setErnieQuestion] = useState('')
  const [ernieMessages, setErnieMessages] = useState<ChatMessage[]>([])
  const [ernieLoading, setErnieLoading] = useState(false)
  const [ernieError, setErnieError] = useState<string | null>(null)

  const sendMessage = async (message: string): Promise<void> => {
    if (!message.trim()) return

    setErnieError(null)
    const userMessage: ChatMessage = { role: 'user', content: message }
    const updatedMessages = [...ernieMessages, userMessage]
    setErnieMessages(updatedMessages)
    setErnieQuestion('')
    setErnieLoading(true)

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800))

    try {
      const demoResponse = getDemoResponse(message)
      const assistantMessage: ChatMessage = { role: 'assistant', content: demoResponse }
      setErnieMessages(prev => [...prev, assistantMessage])
    } catch (_err) {
      const errorMsg = 'Unable to get a response right now. Please wait a moment and try again. If this continues, the service may be temporarily unavailable.'
      setErnieError(errorMsg)
      setErnieMessages(prev => prev.slice(0, -1))
    } finally {
      setErnieLoading(false)
    }
  }

  const handleErnieSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    await sendMessage(ernieQuestion)
  }

  const handleMoodClick = async (prompt: string): Promise<void> => {
    await sendMessage(prompt)
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Ask Ernie Demo */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm flex flex-col h-96">
        <div className="flex items-center gap-2 mb-4">
          <Cat aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            Ask Ernie
          </h3>
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">• Live Demo</span>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto mb-4 space-y-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg p-4">
          {ernieMessages.length === 0 ? (
            <div className="text-center py-8">
              <Cat aria-hidden="true" className="w-12 h-12 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-3 opacity-50" />
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Ask me about library hours, events, getting a card, or the wifi password.
              </p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 italic">
                I judge silently regardless of the question.
              </p>
            </div>
          ) : (
            ernieMessages.map((msg, idx) => (
              <div key={idx} className={clsx('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={clsx(
                  'max-w-xs px-4 py-2 rounded-xl text-sm',
                  msg.role === 'user'
                    ? 'bg-lsc-orange text-lsc-white rounded-br-none'
                    : 'bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-bl-none'
                )}>
                  {msg.content}
                </div>
              </div>
            ))
          )}
          {ernieLoading && (
            <div className="flex justify-start">
              <div className="bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream px-4 py-2 rounded-xl rounded-bl-none flex items-center gap-2">
                <Loader aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
                <span className="text-sm">Ernie is thinking...</span>
              </div>
            </div>
          )}
          {ernieError && (
            <div className="flex justify-start">
              <div className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-4 py-2 rounded-xl text-sm">
                {ernieError}
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleErnieSubmit} className="flex gap-2">
          <input
            type="text"
            value={ernieQuestion}
            onChange={(e) => setErnieQuestion(e.target.value)}
            disabled={ernieLoading}
            placeholder="Ask Ernie something..."
            aria-label={t('askErnieDemo.askErnieAiAQuestion')}
            className="flex-1 px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={ernieLoading || !ernieQuestion.trim()}
            aria-label="Send message"
            className="px-4 py-2 bg-lsc-orange text-lsc-white rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {ernieLoading ? (
              <Loader aria-hidden="true" className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <Send aria-hidden="true" className="w-5 h-5" />
            )}
          </button>
        </form>
      </div>

      {/* Reading Recommendations Demo */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            What Should I Read Next?
          </h3>
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">• Demo</span>
        </div>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          What kind of reading mood are you in?
        </p>
        <div className="flex flex-wrap gap-2">
          {readingMoods.map(mood => (
            <button
              key={mood.label}
              onClick={() => handleMoodClick(mood.prompt)}
              disabled={ernieLoading}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl hover:bg-lsc-white dark:hover:bg-lsc-brown/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{mood.emoji}</span>
              <span className="text-sm">{mood.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
