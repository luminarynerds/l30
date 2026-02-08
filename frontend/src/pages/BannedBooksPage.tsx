import { useQuery } from '@tanstack/react-query'
import {
  BookOpen, Shield, Scale, ExternalLink, FileText,
  AlertTriangle, CheckCircle, XCircle, Clock, TrendingUp
} from 'lucide-react'
import {
  getPublicChallenges,
  getPublicStats,
  getIntellectualFreedomResources,
  CHALLENGE_OUTCOME_LABELS,
  CHALLENGE_REASON_LABELS,
  type BookChallengePublic,
  type ChallengeOutcome,
  type ChallengeReason,
} from '../api/api'

export default function BannedBooksPage() {
  const { data: challenges, isLoading: challengesLoading } = useQuery({
    queryKey: ['publicChallenges'],
    queryFn: () => getPublicChallenges(20),
  })

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['publicChallengeStats'],
    queryFn: getPublicStats,
  })

  const { data: resources, isLoading: resourcesLoading } = useQuery({
    queryKey: ['intellectualFreedomResources'],
    queryFn: () => getIntellectualFreedomResources(),
  })

  const getOutcomeIcon = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'RETAINED':
      case 'RETAINED_WITH_CHANGES':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'REMOVED':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'RESTRICTED':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />
      case 'WITHDRAWN':
        return <Clock className="w-5 h-5 text-earth-500" />
      default:
        return <Clock className="w-5 h-5 text-earth-400" />
    }
  }

  const getOutcomeColor = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'RETAINED':
      case 'RETAINED_WITH_CHANGES':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'REMOVED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      case 'RESTRICTED':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
      case 'WITHDRAWN':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
      default:
        return 'bg-earth-100 text-earth-600 dark:bg-earth-900/30 dark:text-earth-400'
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-10 h-10 text-lsc-orange dark:text-lsc-orange-light" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            Intellectual Freedom & Banned Books
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 text-lg max-w-3xl">
          Libraries are bastions of intellectual freedom. We believe in the right to read,
          the freedom of thought, and access to diverse perspectives. Here you can learn
          about our commitment to these values and how we handle challenges to library materials.
        </p>
      </div>

      {/* Mission Statement */}
      <section className="mb-12 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl p-6 border border-lsc-orange/20">
        <div className="flex items-start gap-4">
          <Scale className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-1" />
          <div>
            <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Our Commitment
            </h2>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90">
              Little Schitt Creek Library is committed to providing materials that represent
              diverse viewpoints on a wide range of topics. We support the freedom to read and
              oppose censorship. When materials are challenged, we follow a fair and transparent
              review process guided by the American Library Association's Library Bill of Rights.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      {!statsLoading && stats && (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Challenge Statistics
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                {stats.total_challenges}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Total Challenges
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {stats.pending_challenges}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Under Review
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {stats.resolved_this_year}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Resolved This Year
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {stats.outcomes?.RETAINED || 0}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Books Retained
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Educational Resources */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Learn About Intellectual Freedom
          </h2>
        </div>

        {resourcesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : resources && resources.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {resources.map(resource => (
              <div
                key={resource.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg p-5 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                    {resource.resource_type === 'policy' ? (
                      <FileText className="w-5 h-5 text-lsc-orange" />
                    ) : resource.resource_type === 'external_link' ? (
                      <ExternalLink className="w-5 h-5 text-lsc-orange" />
                    ) : (
                      <BookOpen className="w-5 h-5 text-lsc-orange" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
                      {resource.title}
                    </h3>
                    {resource.description && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                        {resource.description}
                      </p>
                    )}
                    {resource.url && (
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-orange hover:underline inline-flex items-center gap-1"
                      >
                        Learn more <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-6 border border-lsc-border dark:border-earth-700">
            <div className="grid md:grid-cols-2 gap-4">
              <a
                href="https://www.ala.org/advocacy/bbooks"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-lsc-orange" />
                <div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">ALA Banned Books</div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    American Library Association resources
                  </div>
                </div>
              </a>
              <a
                href="https://www.ala.org/advocacy/intfreedom/librarybill"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-lsc-orange" />
                <div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">Library Bill of Rights</div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    Core principles of intellectual freedom
                  </div>
                </div>
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Our Challenge Stories */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Our Challenge Stories
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Transparency is important to us. Here are some of the challenges our library has faced
          and how we responded. We share these stories to help our community understand our
          commitment to intellectual freedom.
        </p>

        {challengesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-lsc-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : challenges && challenges.length > 0 ? (
          <div className="space-y-4">
            {challenges.map((challenge: BookChallengePublic) => (
              <div
                key={challenge.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg p-5 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getOutcomeIcon(challenge.outcome)}
                      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                        {challenge.public_title || challenge.title}
                      </h3>
                    </div>
                    {challenge.author && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                        by {challenge.author}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getOutcomeColor(challenge.outcome)}`}>
                        {CHALLENGE_OUTCOME_LABELS[challenge.outcome]}
                      </span>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80">
                        {CHALLENGE_REASON_LABELS[challenge.primary_reason as ChallengeReason] || challenge.primary_reason}
                      </span>
                    </div>
                    {challenge.public_summary && (
                      <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 mb-3">
                        {challenge.public_summary}
                      </p>
                    )}
                    {challenge.lessons_learned && (
                      <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded p-3 mt-3">
                        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                          <strong>What we learned:</strong> {challenge.lessons_learned}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="text-right text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                    <div>{new Date(challenge.date_received).toLocaleDateString()}</div>
                    {challenge.date_resolved && (
                      <div className="text-green-600 dark:text-green-400">
                        Resolved {new Date(challenge.date_resolved).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Shield className="w-12 h-12 text-lsc-orange/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              No Public Challenge Stories Yet
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              We haven't published any challenge stories yet. Check back later to learn
              about how we handle requests to reconsider library materials.
            </p>
          </div>
        )}
      </section>

      {/* How to Submit a Challenge */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Request for Reconsideration
          </h2>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-6 border border-lsc-border dark:border-earth-700">
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            If you have concerns about a library material, we encourage you to speak with a
            librarian first. If you would like to submit a formal request for reconsideration,
            please follow these steps:
          </p>
          <ol className="list-decimal list-inside space-y-2 text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            <li>Read or view the material in its entirety</li>
            <li>Pick up a Request for Reconsideration form at the circulation desk</li>
            <li>Complete the form and return it to the Library Director</li>
            <li>The material will be reviewed by our Materials Review Committee</li>
            <li>You will receive a written response within 30 days</li>
          </ol>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            During the review process, the challenged material will remain available to all patrons.
          </p>
        </div>
      </section>

      {/* Banned Books Week */}
      <section>
        <div className="bg-gradient-to-r from-lsc-orange/20 to-lsc-brown/20 dark:from-lsc-orange/30 dark:to-lsc-brown/30 rounded-xl p-6 border border-lsc-orange/20">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Banned Books Week
            </h2>
          </div>
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            Every year during the last week of September, libraries across the country celebrate
            Banned Books Week - an annual event celebrating the freedom to read. Join us for
            special displays, discussions, and events highlighting challenged and banned books.
          </p>
          <a
            href="https://www.ala.org/advocacy/bbooks/bannedbooksweek"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-lsc-orange hover:text-lsc-orange/80 font-medium"
          >
            Learn more about Banned Books Week <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </section>
    </div>
  )
}
