import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, MessageCircle, Send
} from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'
import { useTranslation} from '@/i18n'

export default function BookClubDiscussionPage(): React.ReactElement {
  const { t } = useTranslation()
  const { id, meetingId } = useParams<{ id: string; meetingId: string }>()
  const [newMessage, setNewMessage] = useState('')

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link
        to={`/book-clubs/${id}`}
        className="inline-flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Club
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Discussion Threads - Main Area */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Discussion Threads
            </h2>
            <button
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl text-sm font-medium hover:bg-lsc-orange/90 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              New Thread
            </button>
          </div>

          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6">
            <EmptyState
              icon={MessageCircle}
              title={t('bookClubDiscussion.noDiscussionThreadsYet')}
              description="Be the first to start a conversation about this meeting's reading."
              size="sm"
            />
          </div>
        </div>

        {/* Live Chat Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 flex flex-col h-[500px]">
            {/* Chat Header */}
            <div className="px-4 py-3 border-b border-lsc-border dark:border-earth-700">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-lsc-orange" />
                Live Chat
              </h3>
              <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mt-0.5">
                Meeting #{meetingId}
              </p>
            </div>

            {/* Chat Messages Area */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4" aria-live="polite">
              <div className="flex items-center justify-center h-full">
                <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70 text-center">
                  Chat messages will appear here during the meeting.
                </p>
              </div>
            </div>

            {/* Chat Input */}
            <div className="px-4 py-3 border-t border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/60 italic mb-2">Live discussion coming soon</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={t('placeholder.bookClubDiscussion.typeAMessage')}
                  className="flex-1 px-3 py-2 bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-700 rounded-lg text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  maxLength={500}
                  disabled
                />
                <button
                  type="submit"
                  disabled
                  className="p-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
                  aria-label={t('aria.bookClubDiscussion.sendMessage')}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
