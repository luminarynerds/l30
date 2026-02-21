import { useState } from 'react'
import {
  Archive,
  Plus,
  Search,
  Filter,
  FileText,
  Image,
  Music,
  Video,
  Download,
  Trash2,
  AlertCircle,
  BookOpen,
  MapPin,
  Calendar,
  User,
  ExternalLink,
} from 'lucide-react'

interface Submission {
  id: string
  title: string
  description: string
  type: 'document' | 'photo' | 'audio' | 'video'
  submittedDate: string
  status: 'pending' | 'approved' | 'archived'
  category: string
}

interface ArchiveResource {
  id: string
  title: string
  description: string
  type: string
  url?: string
  link: string
}

const mockSubmissions: Submission[] = [
  {
    id: '1',
    title: 'Local Historical Photos - 1950s Main Street',
    description: 'Collection of vintage photographs showing Main Street from the 1950s with original storefronts',
    type: 'photo',
    submittedDate: '2024-02-10',
    status: 'approved',
    category: 'History',
  },
  {
    id: '2',
    title: 'Interview with Community Founder',
    description: 'Recorded oral history interview discussing the founding of our community',
    type: 'audio',
    submittedDate: '2024-02-08',
    status: 'approved',
    category: 'Oral History',
  },
  {
    id: '3',
    title: 'Family Tree Documentation',
    description: 'Digitized family tree records and genealogical documents',
    type: 'document',
    submittedDate: '2024-02-12',
    status: 'pending',
    category: 'Genealogy',
  },
]

const genealogyResources: ArchiveResource[] = [
  {
    id: 'ancestory',
    title: 'Ancestry.com Library Access',
    description: 'Free access to genealogy databases through your library card',
    type: 'Database',
    link: '#',
  },
  {
    id: 'familysearch',
    title: 'FamilySearch.org',
    description: 'Free genealogy research tool with billions of historical records',
    type: 'Online Tool',
    link: '#',
  },
  {
    id: 'newspapers',
    title: 'Historical Newspapers Collection',
    description: 'Search digitized newspapers from local and state archives',
    type: 'Collection',
    link: '#',
  },
  {
    id: 'census',
    title: 'Census Records Archive',
    description: 'Access to historical U.S. Census data and records',
    type: 'Database',
    link: '#',
  },
  {
    id: 'vital-records',
    title: 'Vital Records Guide',
    description: 'Guide to finding birth, marriage, and death records',
    type: 'Guide',
    link: '#',
  },
  {
    id: 'local-history',
    title: 'Local History Room Materials',
    description: 'Physical and digital materials in our special collections',
    type: 'Collection',
    link: '#',
  },
]

function getTypeIcon(type: Submission['type'] | string): React.ReactNode {
  switch (type) {
    case 'document':
      return <FileText aria-hidden="true" className="w-5 h-5" />
    case 'photo':
      return <Image aria-hidden="true" className="w-5 h-5" />
    case 'audio':
      return <Music aria-hidden="true" className="w-5 h-5" />
    case 'video':
      return <Video aria-hidden="true" className="w-5 h-5" />
    default:
      return <Archive aria-hidden="true" className="w-5 h-5" />
  }
}

function getStatusColor(status: Submission['status']): string {
  switch (status) {
    case 'approved':
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
    case 'pending':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
    case 'archived':
      return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
    default:
      return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300'
  }
}

export default function YouthCommunityArchivesPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<'browse' | 'submit' | 'genealogy'>('browse')
  const [submissions, setSubmissions] = useState(mockSubmissions)
  const [showSubmissionForm, setShowSubmissionForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    type: 'document',
  })

  const filteredSubmissions = submissions.filter(
    (submission) =>
      submission.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      submission.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSubmissionSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newSubmission: Submission = {
      id: String(submissions.length + 1),
      title: formData.title,
      description: formData.description,
      type: formData.type as Submission['type'],
      submittedDate: new Date().toISOString().split('T')[0],
      status: 'pending',
      category: formData.category,
    }
    setSubmissions([newSubmission, ...submissions])
    setFormData({ title: '', description: '', category: '', type: 'document' })
    setShowSubmissionForm(false)
    alert('Submission received! Our archivists will review it shortly.')
  }

  const deleteSubmission = (id: string) => {
    if (confirm('Are you sure you want to delete this submission?')) {
      setSubmissions(submissions.filter((s) => s.id !== id))
    }
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Archive aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Community Archives & Genealogy
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                Preserve our community's history and explore your family roots
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Info Banner */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mb-8">
          <div className="flex gap-3">
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Help Preserve Our History</h3>
              <p className="text-blue-800 dark:text-blue-300 text-sm mb-3">
                Do you have photographs, documents, or recordings that tell the story of our community? We'd love to include them in our digital archives!
              </p>
              <p className="text-blue-800 dark:text-blue-300 text-sm">
                All submissions are reviewed by our archivists and made available to the public with proper attribution.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-8">
          <nav className="flex gap-6">
            {[
              { id: 'browse', label: 'Browse Archives', icon: <Archive aria-hidden="true" className="w-4 h-4" /> },
              { id: 'submit', label: 'Submit Materials', icon: <Plus aria-hidden="true" className="w-4 h-4" /> },
              { id: 'genealogy', label: 'Genealogy Resources', icon: <BookOpen aria-hidden="true" className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'browse' | 'submit' | 'genealogy')}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-lsc-600 text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Browse Archives Tab */}
        {activeTab === 'browse' && (
          <div>
            {/* Search */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
                  <input
                    type="text"
                    placeholder="Search archives..." aria-label="Search archives"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Submissions List */}
            {filteredSubmissions.length > 0 ? (
              <div className="space-y-4">
                {filteredSubmissions.map((submission) => (
                  <div
                    key={submission.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-lsc-cream dark:bg-earth-800/50 rounded-lg text-lsc-orange dark:text-lsc-orange-light flex-shrink-0">
                        {getTypeIcon(submission.type)}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">{submission.title}</h3>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                              {submission.type.charAt(0).toUpperCase() + submission.type.slice(1)} • {submission.category}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(submission.status)}`}>
                            {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                          </span>
                        </div>

                        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{submission.description}</p>

                        <div className="flex items-center gap-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                          <div className="flex items-center gap-1">
                            <Calendar aria-hidden="true" className="w-4 h-4" />
                            <span>{submission.submittedDate}</span>
                          </div>
                        </div>
                      </div>

                      {submission.status === 'approved' && (
                        <button className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-800/50 rounded-lg transition-colors">
                          <Download aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                        </button>
                      )}
                      {submission.status === 'pending' && (
                        <button
                          onClick={() => deleteSubmission(submission.id)}
                          className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        >
                          <Trash2 aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Archive aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No materials found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  Try adjusting your search or browse other sections
                </p>
              </div>
            )}
          </div>
        )}

        {/* Submit Materials Tab */}
        {activeTab === 'submit' && (
          <div>
            {!showSubmissionForm ? (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Archive aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-orange dark:text-lsc-orange-light mb-4" />
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50 mb-4">
                  Submit to Community Archives
                </h2>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8 max-w-2xl mx-auto">
                  Share photographs, documents, audio recordings, or videos that tell the story of our community. Your contributions help preserve our shared history.
                </p>
                <button
                  onClick={() => setShowSubmissionForm(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-semibold transition-colors"
                >
                  <Plus aria-hidden="true" className="w-5 h-5" />
                  Start Submission
                </button>
              </div>
            ) : (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50 mb-6">
                  Submit Materials
                </h2>
                <form onSubmit={handleSubmissionSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-2">
                      Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      placeholder="Title of your submission"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                      rows={4}
                      className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      placeholder="Provide details about what you're submitting and why it's important to our community history..."
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-2">
                        Type
                      </label>
                      <select
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      >
                        <option value="document">Document</option>
                        <option value="photo">Photo</option>
                        <option value="audio">Audio</option>
                        <option value="video">Video</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-2">
                        Category
                      </label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        required
                        className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      >
                        <option value="">Select a category</option>
                        <option value="History">History</option>
                        <option value="Genealogy">Genealogy</option>
                        <option value="Oral History">Oral History</option>
                        <option value="Local Business">Local Business</option>
                        <option value="Schools">Schools</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button
                      type="submit"
                      className="flex-1 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-semibold transition-colors"
                    >
                      Submit
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSubmissionForm(false)}
                      className="flex-1 px-6 py-3 bg-lsc-cream dark:bg-earth-800/50 text-lsc-dark dark:text-lsc-cream/80 border border-lsc-border dark:border-earth-700 rounded-xl font-semibold hover:bg-lsc-cream transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Genealogy Resources Tab */}
        {activeTab === 'genealogy' && (
          <div>
            <div className="mb-8">
              <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50 mb-4">
                Research Your Family History
              </h2>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
                Use these resources to discover your family roots and connect with your heritage. Many are available free through your library card!
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {genealogyResources.map((resource) => (
                <div
                  key={resource.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">{resource.title}</h3>
                      <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light bg-lsc-cream dark:bg-earth-800/50 px-2 py-1 rounded inline-block mt-2">
                        {resource.type}
                      </span>
                    </div>
                  </div>

                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{resource.description}</p>

                  <a
                    href={resource.link}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
                  >
                    <span>Access</span>
                    <ExternalLink aria-hidden="true" className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>

            {/* Genealogy Tips */}
            <div className="mt-12 bg-lsc-cream dark:bg-earth-800/20 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-4">Getting Started with Genealogy</h3>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span className="text-lsc-orange dark:text-lsc-orange-light font-bold flex-shrink-0">1.</span>
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Start with what you know: gather information about your living relatives and work backward</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-lsc-orange dark:text-lsc-orange-light font-bold flex-shrink-0">2.</span>
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Organize your findings in a family tree chart or use genealogy software</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-lsc-orange dark:text-lsc-orange-light font-bold flex-shrink-0">3.</span>
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Search primary sources like census records, vital records, and newspapers</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-lsc-orange dark:text-lsc-orange-light font-bold flex-shrink-0">4.</span>
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Connect with other researchers and genealogy societies in your area</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
