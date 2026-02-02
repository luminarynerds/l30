import { useState, useEffect } from 'react'
import {
  Leaf,
  Search,
  AlertTriangle,
  BookOpen,
  GraduationCap,
  Users,
  Shield,
  CheckCircle,
  Info,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lock,
  Calendar,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { clsx } from '@/utils/helpers'

interface FAQ {
  question: string
  answer: string
}

interface StrainType {
  id: string
  name: string
  description: string
  effects: string[]
}

const strainTypes: StrainType[] = [
  {
    id: 'indica',
    name: 'Indica',
    description: 'Known for relaxing, calming effects. Often used in the evening for rest and relaxation.',
    effects: ['Relaxation', 'Sleep Aid', 'Pain Relief', 'Appetite Stimulation'],
  },
  {
    id: 'sativa',
    name: 'Sativa',
    description: 'Known for uplifting, energizing effects. Often used during the day for creativity and focus.',
    effects: ['Energy', 'Creativity', 'Focus', 'Mood Enhancement'],
  },
  {
    id: 'hybrid',
    name: 'Hybrid',
    description: 'A combination of Indica and Sativa genetics, offering balanced effects based on the specific cross.',
    effects: ['Balanced Effects', 'Customizable Experience', 'Variety of Options'],
  },
]

const faqs: FAQ[] = [
  {
    question: 'What is the Seed Library Cannabis Collection?',
    answer: 'Our cannabis information collection provides educational resources about cannabis strains, their properties, effects, and responsible use. We do not sell, distribute, or facilitate the acquisition of cannabis products. This is an educational resource only.',
  },
  {
    question: 'Why does the library offer this?',
    answer: 'As cannabis legalization expands, libraries play an important role in providing accurate, unbiased information. Many patrons seek reliable educational materials about cannabis for personal knowledge, medical research, or academic study.',
  },
  {
    question: 'Why is age verification required?',
    answer: 'Access to cannabis-related information is restricted to patrons 21 and older in compliance with local regulations and our commitment to responsible information access. Age verification is a one-time process that grants ongoing access.',
  },
  {
    question: 'What kind of information is available?',
    answer: 'Our collection includes strain profiles (genetics, effects, terpene profiles), educational articles about the endocannabinoid system, responsible use guidelines, medical research summaries, and community discussion forums for patrons.',
  },
  {
    question: 'Is my privacy protected?',
    answer: 'Absolutely. Your browsing of cannabis information is protected under the same strict privacy policies that govern all library materials. We do not share patron reading habits with any third parties.',
  },
  {
    question: 'Can I contribute reviews or information?',
    answer: 'Yes, verified patrons (21+) can contribute strain reviews, participate in community discussions, and share educational content. All contributions are moderated to ensure accuracy and appropriate content.',
  },
]

const quickStats = [
  { label: 'Strain Profiles', value: '500+', icon: Leaf },
  { label: 'Educational Articles', value: '100+', icon: BookOpen },
  { label: 'Community Members', value: '1,000+', icon: Users },
  { label: 'Age Verified (21+)', value: 'Required', icon: Shield },
]

function AgeVerificationGate({ onVerify }: { onVerify: () => void }): React.ReactElement {
  const [birthDate, setBirthDate] = useState('')
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)

  const handleVerify = (e: React.FormEvent): void => {
    e.preventDefault()
    setError('')

    if (!birthDate) {
      setError('Please enter your date of birth')
      return
    }

    if (!agreed) {
      setError('You must agree to the terms to continue')
      return
    }

    const birth = new Date(birthDate)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }

    if (age >= 21) {
      onVerify()
    } else {
      setError('You must be 21 or older to access this content')
    }
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Age Verification Required
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
            You must be 21 or older to access cannabis strain information.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label htmlFor="birthdate" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Date of Birth
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" aria-hidden="true" />
              <input
                type="date"
                id="birthdate"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full pl-10 pr-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="agree"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
            />
            <label htmlFor="agree" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              I confirm I am 21 years of age or older and understand this is an educational resource. I agree to the library's terms of use.
            </label>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
          >
            Verify Age & Continue
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-700">
          <div className="flex items-start gap-3 text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
            <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Your age verification is stored securely and protected under our privacy policy.
              This is a one-time verification for your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StrainTypeCard({ strain, expanded, onToggle }: {
  strain: StrainType
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`strain-details-${strain.id}`}
      >
        <div className="w-12 h-12 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
          <Leaf className="w-6 h-6 text-green-600 dark:text-green-400" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {strain.name}
          </h3>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
            {strain.description}
          </p>
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>

      {expanded && (
        <div id={`strain-details-${strain.id}`} className="px-5 pb-5 pt-0">
          <div className="border-t border-lsc-border dark:border-earth-700 pt-5">
            <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-3">
              Common Effects
            </p>
            <div className="flex flex-wrap gap-2">
              {strain.effects.map((effect, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm rounded-full"
                >
                  {effect}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SeedLibraryContent(): React.ReactElement {
  const [expandedStrains, setExpandedStrains] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')

  const toggleStrain = (id: string): void => {
    setExpandedStrains(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    if (searchQuery.trim()) {
      // In a real implementation, this would search the API
      console.log('Searching for:', searchQuery)
    }
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Hero Section */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <Leaf className="w-8 h-8 text-green-600 dark:text-green-400" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Seed Library Cannabis Collection
                </h1>
                <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium rounded-full">
                  21+
                </span>
              </div>
              <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
                Educational cannabis strain information, research resources, and community discussions.
              </p>
            </div>
          </div>

          {/* Legal Disclaimer */}
          <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Educational Resource Only:</strong> This library provides information for educational purposes only in a legal jurisdiction.
                We do not sell, distribute, or facilitate the acquisition of cannabis products.
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            {quickStats.map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl p-4 text-center"
                >
                  <Icon className="w-6 h-6 mx-auto text-green-600 dark:text-green-400 mb-2" aria-hidden="true" />
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stat.value}</p>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">{stat.label}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Search Section */}
        <section>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Search Strains
            </h2>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search by strain name, effects, or terpenes..."
                  aria-label="Search cannabis strains"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-earth-800"
              >
                Search
              </button>
            </form>
          </div>
        </section>

        {/* Strain Types */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Leaf className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Understanding Strain Types
            </h2>
          </div>
          <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
            Learn about the three main categories of cannabis strains and their typical effects.
          </p>
          <div className="grid gap-4">
            {strainTypes.map((strain) => (
              <StrainTypeCard
                key={strain.id}
                strain={strain}
                expanded={expandedStrains.has(strain.id)}
                onToggle={() => toggleStrain(strain.id)}
              />
            ))}
          </div>
        </section>

        {/* Educational Resources */}
        <section>
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Educational Resources
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
              <GraduationCap className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Cannabis 101
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                Beginner-friendly guides to understanding cannabis, the endocannabinoid system, and responsible use.
              </p>
              <button className="text-sm font-medium text-green-600 dark:text-green-400 hover:underline">
                Browse Articles
              </button>
            </div>

            <div className="p-5 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
              <BookOpen className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Terpene Guide
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                Learn about terpenes - the aromatic compounds that influence cannabis effects and flavors.
              </p>
              <button className="text-sm font-medium text-green-600 dark:text-green-400 hover:underline">
                Explore Terpenes
              </button>
            </div>

            <div className="p-5 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
              <Users className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Community Discussions
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                Join conversations with other patrons about strains, experiences, and educational topics.
              </p>
              <button className="text-sm font-medium text-green-600 dark:text-green-400 hover:underline">
                Join Discussion
              </button>
            </div>
          </div>
        </section>

        {/* Responsible Use */}
        <section>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-6 border border-green-200 dark:border-green-700">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
              Responsible Use Guidelines
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Do</h3>
                <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Start with low doses and go slow</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Consult healthcare providers for medical use</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Store safely away from children and pets</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Know your local laws and regulations</span>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Don't</h3>
                <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Drive or operate machinery while impaired</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Mix with alcohol or other substances</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Use if pregnant or breastfeeding</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Share with minors under any circumstances</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section>
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Frequently Asked Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
              >
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  {faq.question}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer CTA */}
        <section className="text-center py-8">
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 italic">
            "Knowledge is the seed of liberation."
            <br />
            - Little Schitt Creek Library
          </p>
        </section>
      </div>
    </div>
  )
}

export default function SeedLibraryPage(): React.ReactElement {
  const { isAuthenticated } = useAuth()
  const [isVerified, setIsVerified] = useState(false)

  // Check if already verified (in a real app, this would check API/localStorage)
  useEffect(() => {
    const verified = localStorage.getItem('cannabis_age_verified')
    if (verified === 'true') {
      setIsVerified(true)
    }
  }, [])

  const handleVerify = (): void => {
    localStorage.setItem('cannabis_age_verified', 'true')
    setIsVerified(true)
  }

  // Show age verification gate if not verified
  if (!isVerified) {
    return <AgeVerificationGate onVerify={handleVerify} />
  }

  return <SeedLibraryContent />
}
