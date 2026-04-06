/**
 * Indie Author Application Page
 * Application gate: author statement + manuscript upload + review call workflow
 */
import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  User,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  Loader2,
  Clock,
  FileText,
  Upload,
  ExternalLink,
  XCircle,
  RefreshCw,
  Video,
  Calendar,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import {
  submitApplication,
  getMyApplicationStatus,
  resubmitApplication,
  CHECKLIST_LABELS,
  type AuthorApplication,
} from '@/api/domains/content/indie-api'
import { clean } from '@/lib/utils'

const INPUT_CLASS =
  'w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange'

// ============================================================================
// Application Form (used for both initial submit and resubmit)
// ============================================================================

function ApplicationForm({ mode, onSuccess }: {
  mode: 'initial' | 'resubmit'
  onSuccess: () => void
}) {
  const [penName, setPenName] = useState('')
  const [statement, setStatement] = useState('')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const submitMut = useMutation({
    mutationFn: () =>
      mode === 'initial'
        ? submitApplication({
            pen_name: penName.trim(),
            author_statement: statement.trim(),
            manuscript_title: title.trim(),
            agreement_accepted: agreed,
            manuscript: file!,
          })
        : resubmitApplication(clean({
            author_statement: statement.trim() || undefined,
            manuscript_title: title.trim() || undefined,
            manuscript: file || undefined,
          })),
    onSuccess,
    onError: (err: Error) => setError(err.message),
  })

  const isInitialValid = penName.trim().length >= 2 && statement.trim().length >= 300 && title.trim() && file && agreed
  const isResubmitValid = statement.trim().length >= 300 || title.trim() || file

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); submitMut.mutate() }}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 space-y-5"
    >
      <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
        {mode === 'initial' ? 'Author Application' : 'Resubmit Your Application'}
      </h2>

      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Pen Name (initial only) */}
      {mode === 'initial' && (
        <div>
          <label htmlFor="pen-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            Pen Name <span className="text-red-500">*</span>
          </label>
          <input
            id="pen-name"
            type="text"
            required
            value={penName}
            onChange={(e) => setPenName(e.target.value)}
            placeholder="The name readers will see"
            className={INPUT_CLASS}
          />
        </div>
      )}

      {/* Author Statement */}
      <div>
        <label htmlFor="statement" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
          Author Statement {mode === 'initial' && <span className="text-red-500">*</span>}
        </label>
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">
          Tell us about yourself and what you write. This is for the librarian reviewing your application only — it won't be shown publicly.
        </p>
        <textarea
          id="statement"
          rows={6}
          required={mode === 'initial'}
          value={statement}
          onChange={(e) => setStatement(e.target.value)}
          placeholder="I'm a self-published romance author with 50K followers on BookTok. My latest novel has 2,000+ ratings on Goodreads and I'd love to get it into libraries..."
          className={`${INPUT_CLASS} resize-y`}
        />
        <p className={`text-xs mt-1 ${statement.trim().length >= 300 ? 'text-green-600 dark:text-green-400' : 'text-lsc-dark/50 dark:text-lsc-cream/50'}`}>
          {statement.trim().length}/300 minimum characters
        </p>
      </div>

      {/* Manuscript Title */}
      <div>
        <label htmlFor="ms-title" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
          Book Title {mode === 'initial' && <span className="text-red-500">*</span>}
        </label>
        <input
          id="ms-title"
          type="text"
          required={mode === 'initial'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="The title of your completed book"
          className={INPUT_CLASS}
        />
      </div>

      {/* Manuscript Upload */}
      <div>
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
          Upload Your Book {mode === 'initial' && <span className="text-red-500">*</span>}
        </label>
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">
          PDF or EPUB. Your manuscript will be watermarked automatically for your protection during review.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.epub"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full text-sm text-lsc-dark dark:text-lsc-cream file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-lsc-cream file:text-lsc-dark dark:file:bg-earth-700 dark:file:text-lsc-cream"
        />
        {file && (
          <p className="mt-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 flex items-center gap-1">
            <FileText className="w-3 h-3" /> {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)
          </p>
        )}
      </div>

      {/* Agreement (initial only) */}
      {mode === 'initial' && (
        <div className="flex items-start gap-3">
          <input
            id="agreement"
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
            required
          />
          <label htmlFor="agreement" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            I accept the{' '}
            <Link to="/terms" className="text-lsc-orange hover:underline">
              Author Agreement & Terms of Service
            </Link>
          </label>
        </div>
      )}

      <button
        type="submit"
        disabled={submitMut.isPending || (mode === 'initial' ? !isInitialValid : !isResubmitValid)}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
      >
        {submitMut.isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            {mode === 'initial' ? 'Submitting...' : 'Resubmitting...'}
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            {mode === 'initial' ? 'Submit Application' : 'Resubmit Application'}
          </>
        )}
      </button>
    </form>
  )
}

// ============================================================================
// Status View (shows current application state)
// ============================================================================

function StatusView({ app, onRefresh }: { app: AuthorApplication; onRefresh: () => void }) {
  const status = app.application_status

  // Approved -> go to dashboard
  if (status === 'approved') {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          You're In!
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Your application has been approved. Start submitting your books.
        </p>
        <Link
          to="/indie/dashboard"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
        >
          Go to Dashboard
        </Link>
      </div>
    )
  }

  // Returned
  if (status === 'rejected') {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <XCircle className="w-16 h-16 mx-auto mb-4 text-red-400" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Application Returned
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Your application has been returned at this time. If you have questions, please contact the library.
        </p>
      </div>
    )
  }

  // Deferred — show checklist + resubmit form
  if (status === 'deferred') {
    const checklist = app.readiness_checklist || {}
    const failedItems = Object.entries(checklist)
      .filter(([, passed]) => !passed)
      .map(([key]) => CHECKLIST_LABELS[key] || key)

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
          <div className="flex items-start gap-3 mb-4">
            <RefreshCw className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Almost There
              </h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                Your manuscript needs a few things before it's ready to publish. Here's what to work on:
              </p>
            </div>
          </div>

          {failedItems.length > 0 && (
            <ul className="space-y-2 mb-4">
              {failedItems.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                  <XCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          )}

          {app.deferral_notes && (
            <div className="mt-4 p-3 bg-lsc-white dark:bg-earth-800 rounded-lg">
              <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">Notes from your reviewer:</p>
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{app.deferral_notes}</p>
            </div>
          )}
        </div>

        {/* Resources sidebar */}
        <div className="bg-lsc-cream/50 dark:bg-earth-800/50 rounded-xl p-4">
          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">Need help?</p>
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">
            Check out our library programs — we offer workshops on writing, design, and publishing.
          </p>
          <Link to="/events" className="text-xs text-lsc-orange hover:underline flex items-center gap-1">
            <ExternalLink className="w-3 h-3" /> Browse library programs
          </Link>
        </div>

        {/* Resubmit form */}
        <ApplicationForm mode="resubmit" onSuccess={onRefresh} />
      </div>
    )
  }

  // Submitted / Resubmitted / Call Scheduled / Call Completed — waiting states
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 text-center">
        {status === 'call_scheduled' ? (
          <>
            <Calendar className="w-12 h-12 mx-auto mb-4 text-lsc-orange" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Review Call Scheduled
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              We'd love to chat about your book. This is a brief, informal conversation — no preparation needed.
            </p>
            {app.review_call_scheduled_at && (
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                <Clock className="w-4 h-4 inline mr-1" />
                {new Date(app.review_call_scheduled_at).toLocaleString()}
              </p>
            )}
            {app.review_call_meeting_url && (
              <a
                href={app.review_call_meeting_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 mt-2"
              >
                <Video className="w-4 h-4" /> Join Call
              </a>
            )}
          </>
        ) : status === 'call_completed' ? (
          <>
            <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Thanks for Chatting With Us
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              We're reviewing your application now. You'll hear from us soon.
            </p>
          </>
        ) : (
          <>
            <Clock className="w-12 h-12 mx-auto mb-4 text-lsc-orange" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Application Under Review
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              We're reviewing your application. If everything looks good, we'll schedule a brief call to meet you.
            </p>
            {app.created_at && (
              <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-4">
                Submitted {new Date(app.created_at).toLocaleDateString()}
              </p>
            )}
          </>
        )}
      </div>

      {/* Application summary */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
        <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">Your Application</h3>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Pen Name</dt>
            <dd className="text-lsc-dark dark:text-lsc-cream font-medium">{app.pen_name}</dd>
          </div>
          {app.manuscript_title && (
            <div className="flex justify-between">
              <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Book Title</dt>
              <dd className="text-lsc-dark dark:text-lsc-cream font-medium">{app.manuscript_title}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

export default function IndieAuthorRegisterPage(): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const appQuery = useQuery({
    queryKey: ['indie', 'my-application'],
    queryFn: getMyApplicationStatus,
    enabled: !!user,
    retry: false,
  })

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto py-12 space-y-10">
        {/* Marketing Hero */}
        <div className="text-center space-y-6">
          <div className="inline-flex items-center justify-center p-4 bg-lsc-orange/10 rounded-full">
            <BookOpen className="w-10 h-10 text-lsc-orange" />
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-tight">
            Libraries pay $10.<br />You get $9.41.
          </h1>
          <p className="text-xl text-earth-600 dark:text-earth-300 max-w-xl mx-auto">
            Keep your rights. Keep selling everywhere else. Earn $0.25 every time a patron borrows your book.
          </p>
        </div>

        {/* The Math */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-lsc-orange">$10</p>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">per copy to libraries</p>
          </div>
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-lsc-orange">94%</p>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">goes directly to you</p>
          </div>
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-lsc-orange">$0.25</p>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">every time someone borrows</p>
          </div>
        </div>

        {/* How It's Different */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-earth-200 dark:border-earth-700 p-6 max-w-2xl mx-auto">
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 text-center">
            How We Compare
          </h2>
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-sm min-w-[400px]">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-2 pr-4 text-earth-500 dark:text-earth-400 font-medium"></th>
                  <th className="py-2 px-3 text-lsc-orange font-semibold">MetisLib</th>
                  <th className="py-2 px-3 text-earth-500 dark:text-earth-400 font-medium">OverDrive</th>
                  <th className="py-2 px-3 text-earth-500 dark:text-earth-400 font-medium">KDP Select</th>
                </tr>
              </thead>
              <tbody className="text-earth-700 dark:text-earth-300">
                <tr className="border-b border-earth-100 dark:border-earth-700/50">
                  <td className="py-2 pr-4 font-medium">Author royalty</td>
                  <td className="py-2 px-3 text-center text-lsc-orange font-semibold">94%</td>
                  <td className="py-2 px-3 text-center">15-25%</td>
                  <td className="py-2 px-3 text-center">~$0.005/page</td>
                </tr>
                <tr className="border-b border-earth-100 dark:border-earth-700/50">
                  <td className="py-2 pr-4 font-medium">Exclusivity required</td>
                  <td className="py-2 px-3 text-center text-green-600">No</td>
                  <td className="py-2 px-3 text-center text-red-500">Often</td>
                  <td className="py-2 px-3 text-center text-red-500">Yes (90 days)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-medium">You keep your rights</td>
                  <td className="py-2 px-3 text-center text-green-600">Always</td>
                  <td className="py-2 px-3 text-center">Varies</td>
                  <td className="py-2 px-3 text-center">Varies</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center space-y-3">
          <Link
            to="/login"
            className="inline-block px-8 py-4 bg-lsc-orange text-white text-lg rounded-xl font-semibold hover:bg-lsc-orange/90 transition-colors"
          >
            Sign In to Apply
          </Link>
          <p className="text-sm text-earth-500 dark:text-earth-400">
            Free library account required. Takes 30 seconds.
          </p>
        </div>
      </div>
    )
  }

  // Loading
  if (appQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
      </div>
    )
  }

  // Has existing application — show status
  if (appQuery.data) {
    return (
      <StatusView
        app={appQuery.data}
        onRefresh={() => queryClient.invalidateQueries({ queryKey: ['indie', 'my-application'] })}
      />
    )
  }

  // No application — show form with benefits header
  return (
    
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center p-3 bg-lsc-orange/10 rounded-full mb-4">
          <User className="w-8 h-8 text-lsc-orange" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Get Your Book Into Libraries
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Libraries buy your book at $10 per copy — you keep every dollar.
          Plus $0.25 every time a patron borrows it. No middleman, no exclusivity.
        </p>
      </div>

      {/* Benefits */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <BookOpen className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">$10 Per Copy</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            Libraries pay $10 per copy, directly to you. No revenue splits.
          </p>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Keep Your Rights</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            No exclusivity. Keep selling on Amazon, Barnes & Noble, everywhere.
          </p>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Your Readers Help</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            Share your request link — fans ask their local library to carry your book.
          </p>
        </div>
      </div>

      {/* Application Form */}
      <ApplicationForm
        mode="initial"
        onSuccess={async () => {
          await queryClient.refetchQueries({ queryKey: ['indie', 'my-application'] })
          await queryClient.refetchQueries({ queryKey: ['author-profile'] })
        }}
      />

      {/* How it works */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          How It Works
        </h2>
        <ol className="space-y-3">
          {[
            { title: 'Apply', desc: 'Tell us about yourself and upload your completed book.' },
            { title: 'Quick Review', desc: 'A librarian reviews your manuscript — usually within a few days.' },
            { title: 'Get Approved', desc: "Once you're in, your book goes live in the catalog." },
            { title: 'Earn', desc: '$10 per copy sold to libraries + $0.25 per borrow. Your fans do the marketing.' },
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
                {i + 1}
              </span>
              <div>
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{step.title}</p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  
  )
}
