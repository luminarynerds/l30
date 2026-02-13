import { useState, useEffect } from 'react'
import { Upload, BookOpen, CheckCircle2, AlertCircle, ChevronDown, ChevronUp, HelpCircle, Loader } from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'

interface PublishedSubmission {
  id: number
  submitter_name: string
  material_type: string
  title: string
  description: string
  date_or_period?: string
  location?: string
  file_url?: string
  file_type?: string
  published_at: string
}

interface Step {
  id: string
  title: string
  description: string
  details: string
  examples: string[]
}

const submissionSteps: Step[] = [
  {
    id: 'prepare',
    title: '1. Prepare Your Materials',
    description: 'Gather the items you want to contribute to our community archives.',
    details: 'Look for photographs, documents, letters, newspapers, yearbooks, maps, or other historical materials related to our community. Physical items, high-quality scans, or digital files are all welcome.',
    examples: [
      'Old family photographs or portraits',
      'Letters and correspondence',
      'Newspaper clippings about local events',
      'Handwritten diaries or journals',
      'Historical documents or permits',
      'School yearbooks',
      'Maps or blueprints',
      'Business records',
    ],
  },
  {
    id: 'digitize',
    title: '2. Digitize (If Needed)',
    description: 'Convert physical materials to digital format if needed.',
    details: 'If you have physical items, we can help you scan them. We recommend high-resolution color scans (at least 300 DPI) to preserve quality. We also accept items already in digital format (JPG, PDF, etc.).',
    examples: [
      'Photographs: Color scan at 300+ DPI',
      'Documents: Black & white scan at 300+ DPI',
      'Large items: We can scan at the library for free',
      'Already digital? Just upload the file directly',
    ],
  },
  {
    id: 'describe',
    title: '3. Add Description & Metadata',
    description: 'Tell us about the material to help others find and understand it.',
    details: 'Provide context about what you\'re submitting. Include the date (if known), location, people involved, and why it\'s historically significant. This helps researchers find your contribution.',
    examples: [
      'Date or time period (e.g., "circa 1950s" or "January 15, 1987")',
      'Location (street name, building, neighborhood)',
      'People involved (names of people in photos or documents)',
      'Event or context (what was happening, why this matters)',
      'Your name as contributor (optional - you can stay anonymous)',
    ],
  },
  {
    id: 'review',
    title: '4. Review & Rights',
    description: 'Confirm permissions and complete the submission.',
    details: 'Confirm that you have the right to share this material. Most community submissions are made available to the public under a Creative Commons license, which means others can view and learn from them. You retain ownership, but agree to share with the community.',
    examples: [
      'You own the material (taken by you or given to you)',
      'You have permission from the copyright holder',
      'Material is old enough to be in public domain',
      'You understand it will be publicly accessible',
    ],
  },
]

function StepCard({ step, isExpanded, onToggle }: { step: Step; isExpanded: boolean; onToggle: () => void }) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
        aria-expanded={isExpanded}
        aria-controls={`step-${step.id}`}
      >
        <div className="w-10 h-10 rounded-lg bg-lsc-orange/10 flex items-center justify-center flex-shrink-0 font-serif font-semibold text-lsc-orange dark:text-lsc-orange-light">
          {step.id.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {step.title}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            {step.description}
          </p>
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/80">
          {isExpanded ? (
            <ChevronUp className="w-5 h-5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div id={`step-${step.id}`} className="px-5 pb-5 border-t border-lsc-border dark:border-earth-700 space-y-4">
          <p className="text-lsc-dark/80 dark:text-lsc-cream/80">
            {step.details}
          </p>

          <div>
            <p className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider mb-2">
              Examples:
            </p>
            <ul className="space-y-2">
              {step.examples.map((example, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                  <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{example}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CommunityArchivesPage(): React.ReactElement {
  const [expandedStep, setExpandedStep] = useState<string | null>('prepare')
  const [faqOpen, setFaqOpen] = useState<Record<string, boolean>>({})
  const [submissions, setSubmissions] = useState<PublishedSubmission[]>([])
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(true)
  const [stats, setStats] = useState({ active_courses: 0, pending_inquiries: 0, published_submissions: 0 })

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load dashboard stats
        const dashResponse = await fetch('/api/v1/genealogy/dashboard')
        if (dashResponse.ok) {
          const dashData = await dashResponse.json()
          setStats({
            active_courses: dashData.active_courses || 0,
            pending_inquiries: dashData.pending_inquiries || 0,
            published_submissions: dashData.published_submissions || 0,
          })
        }

        // Load published submissions
        const submissionsResponse = await fetch('/api/v1/genealogy/archives/public?limit=10')
        if (submissionsResponse.ok) {
          const submissionsData = await submissionsResponse.json()
          setSubmissions(submissionsData)
        }
      } catch (error: unknown) {
        console.error('Error loading data:', error)
        toast.error('Failed to load some data')
      } finally {
        setIsLoadingSubmissions(false)
      }
    }

    loadData()
  }, [])

  const faqs = [
    {
      id: 'physical-items',
      question: 'What if I have physical items I want to donate?',
      answer: 'You can bring them to the library, and we\'ll help you scan them for free if you\'d like. We can keep the originals (with your permission) as part of our permanent collection, or return them to you after scanning.',
    },
    {
      id: 'privacy',
      question: 'Can I keep something private?',
      answer: 'Yes. You can submit items with restricted access (for example, items visible only to library staff or researchers with permission). Tell us about any privacy concerns when you submit.',
    },
    {
      id: 'permissions',
      question: 'What if I don\'t own the original?',
      answer: 'That\'s okay. If someone gave you the item, we just need written permission from the original owner (email is fine). For very old items, copyright usually isn\'t an issue.',
    },
    {
      id: 'timeline',
      question: 'How long does the process take?',
      answer: 'Once you submit, it usually takes 1-2 weeks for review. After approval, your item appears in the community archive within a few days.',
    },
    {
      id: 'credit',
      question: 'Will I get credit for my contribution?',
      answer: 'Yes, unless you choose to remain anonymous. We always acknowledge contributors and link to their submissions.',
    },
  ]

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-lsc-orange/10 flex items-center justify-center">
            <Upload className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Community Archives
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          Help preserve our community's history. Share photographs, documents, and memories from local life.
        </p>
      </div>

      {/* What Are Community Archives? */}
      <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-xl p-6 border border-lsc-border dark:border-earth-700 space-y-3">
        <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
          What Are Community Archives?
        </h2>
        <p className="text-lsc-dark/80 dark:text-lsc-cream/80">
          Community archives are collections created and preserved by people like you. They're a way to keep local stories alive—photographs of old buildings, memories of community events, documents from local businesses, family histories, and more.
        </p>
        <p className="text-lsc-dark/80 dark:text-lsc-cream/80">
          Your contribution helps future generations understand what life was like in our community.
        </p>
      </div>

      {/* Key Points */}
      <div className="grid md:grid-cols-3 gap-4">
        {[
          { icon: BookOpen, title: 'Preserve History', desc: 'Keep local stories alive' },
          { icon: Upload, title: 'Easy to Share', desc: 'Simple submission process' },
          { icon: CheckCircle2, title: 'Your Choice', desc: 'Control who can access items' },
        ].map((item, idx) => {
          const Icon = item.icon
          return (
            <div key={idx} className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <Icon className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {item.title}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {item.desc}
              </p>
            </div>
          )
        })}
      </div>

      {/* How It Works - Submission Steps */}
      <div className="space-y-4">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          How to Submit Your Materials
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          The process is straightforward. Click each step below to learn more.
        </p>

        <div className="space-y-3">
          {submissionSteps.map(step => (
            <StepCard
              key={step.id}
              step={step}
              isExpanded={expandedStep === step.id}
              onToggle={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
            />
          ))}
        </div>
      </div>

      {/* What We Accept */}
      <div className="space-y-4">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          What We Accept
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {[
            ['Photographs', 'Printed photos, slides, negatives'],
            ['Documents', 'Letters, certificates, permits, records'],
            ['Newspapers', 'Clippings or full pages'],
            ['Maps & Plans', 'Historical maps, blueprints, drawings'],
            ['Business Records', 'Advertisements, invoices, ledgers'],
            ['School Materials', 'Yearbooks, report cards, programs'],
            ['Personal Items', 'Diaries, journals, scrapbooks'],
            ['Audio & Video', 'Recordings, oral histories, films'],
          ].map((item, idx) => (
            <div key={idx} className="p-4 bg-lsc-cream/50 dark:bg-earth-700/30 rounded-lg">
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{item[0]}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{item[1]}</p>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ - Progressive Disclosure */}
      <div className="space-y-4">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <HelpCircle className="w-6 h-6" aria-hidden="true" />
          Common Questions
        </h2>

        <div className="space-y-2">
          {faqs.map(faq => (
            <div
              key={faq.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden"
            >
              <button
                onClick={() => setFaqOpen(prev => ({ ...prev, [faq.id]: !prev[faq.id] }))}
                className="w-full p-4 flex items-center justify-between text-left hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                aria-expanded={faqOpen[faq.id]}
              >
                <span className="font-medium text-lsc-dark dark:text-lsc-cream pr-4">
                  {faq.question}
                </span>
                <div className="flex-shrink-0">
                  {faqOpen[faq.id] ? (
                    <ChevronUp className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
                  )}
                </div>
              </button>

              {faqOpen[faq.id] && (
                <div className="px-4 pb-4 border-t border-lsc-border dark:border-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Published Submissions */}
      {submissions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Recently Published
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            Browse items our community has shared. {stats.published_submissions} items published so far.
          </p>
          {isLoadingSubmissions ? (
            <div className="flex items-center justify-center py-8">
              <Loader className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" aria-hidden="true" />
              <span className="ml-3 text-lsc-dark/70 dark:text-lsc-cream/70">Loading items...</span>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {submissions.map(submission => (
                <div key={submission.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg p-5 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-lsc-orange/10 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">
                        {submission.title}
                      </h3>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        {submission.material_type}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 mb-3 line-clamp-2">
                    {submission.description}
                  </p>

                  <div className="space-y-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {submission.date_or_period && (
                      <p><strong>Date:</strong> {submission.date_or_period}</p>
                    )}
                    {submission.location && (
                      <p><strong>Location:</strong> {submission.location}</p>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                      Shared by <strong>{submission.submitter_name}</strong>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Call to Action */}
      <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-orange/5 dark:from-lsc-orange/20 dark:to-lsc-orange/10 border-2 border-lsc-orange/30 dark:border-lsc-orange/40 rounded-xl p-8 text-center space-y-4">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Ready to Share Your History?
        </h2>
        <p className="text-lsc-dark/80 dark:text-lsc-cream/80 max-w-xl mx-auto">
          Bring your items to the library, or start an online submission. Our team will help you prepare your contribution.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => {
              // Scroll to submission form or navigate
              window.location.href = '#submission-form'
            }}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-earth-800"
          >
            Start a Submission
          </button>
          <a
            href="/genealogy/ask-genealogist"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg font-medium transition-colors border border-lsc-border dark:border-earth-700 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-earth-800"
          >
            Ask a Question
          </a>
        </div>
      </div>

      {/* Contact Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 space-y-3">
        <h3 className="font-semibold text-blue-900 dark:text-blue-100 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" aria-hidden="true" />
          Questions?
        </h3>
        <p className="text-blue-900 dark:text-blue-100">
          Contact Patricia Williams at <strong>patricia@littleschitt.com</strong> or call the library with questions about submitting items.
        </p>
      </div>
    </div>
  )
}
