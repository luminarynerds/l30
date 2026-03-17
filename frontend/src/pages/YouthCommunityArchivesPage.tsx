import { useState, useMemo } from 'react'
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
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'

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
      return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-brand-accent-light'
    default:
      return 'bg-earth-100 dark:bg-earth-900/30 text-earth-800 dark:text-earth-300'
  }
}

export default function YouthCommunityArchivesPage(): React.ReactElement {
  const { t } = useTranslation()
  const initialSubmissions: Submission[] = useMemo(() => [
    {
      id: '1',
      title: t('youthCommunityArchives.localHistoricalPhotosSMain'),
      description: t('youthCommunityArchives.collectionOfVintagePhotographsShowing'),
      type: 'photo',
      submittedDate: '2024-02-10',
      status: 'approved',
      category: 'History',
    },
    {
      id: '2',
      title: t('youthCommunityArchives.interviewWithCommunityFounder'),
      description: t('youthCommunityArchives.recordedOralHistoryInterviewDiscussing'),
      type: 'audio',
      submittedDate: '2024-02-08',
      status: 'approved',
      category: 'Oral History',
    },
    {
      id: '3',
      title: 'Family Tree Documentation',
      description: t('youthCommunityArchives.digitizedFamilyTreeRecordsAnd'),
      type: 'document',
      submittedDate: '2024-02-12',
      status: 'pending',
      category: 'Genealogy',
    },
  ], [t])
  const genealogyResources: ArchiveResource[] = useMemo(() => [
    {
      id: 'ancestory',
      title: t('youthCommunityArchives.ancestryComLibraryAccess'),
      description: t('youthCommunityArchives.freeAccessToGenealogyDatabases'),
      type: 'Database',
      link: '#',
    },
    {
      id: 'familysearch',
      title: 'FamilySearch.org',
      description: t('youthCommunityArchives.freeGenealogyResearchToolWith'),
      type: 'Online Tool',
      link: '#',
    },
    {
      id: 'newspapers',
      title: 'Historical Newspapers Collection',
      description: t('youthCommunityArchives.searchDigitizedNewspapersFromLocal'),
      type: 'Collection',
      link: '#',
    },
    {
      id: 'census',
      title: 'Census Records Archive',
      description: t('youthCommunityArchives.accessToHistoricalUS'),
      type: 'Database',
      link: '#',
    },
    {
      id: 'vital-records',
      title: 'Vital Records Guide',
      description: t('youthCommunityArchives.guideToFindingBirthMarriage'),
      type: 'Guide',
      link: '#',
    },
    {
      id: 'local-history',
      title: t('youthCommunityArchives.localHistoryRoomMaterials'),
      description: t('youthCommunityArchives.physicalAndDigitalMaterialsIn'),
      type: 'Collection',
      link: '#',
    },
  ], [t])
  const [activeTab, setActiveTab] = useState<'browse' | 'submit' | 'genealogy'>('browse')
  const [submissions, setSubmissions] = useState(initialSubmissions)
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
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Archive aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Community Archives & Genealogy
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                Preserve our community's history and explore your family roots
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Info Banner */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-6 mb-8">
          <div className="flex gap-3">
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-earth-900 dark:text-earth-200 mb-1">{t('youthCommunityArchives.helpPreserveOurHistory')}</h3>
              <p className="text-earth-800 dark:text-brand-accent-light text-sm mb-3">
                Do you have photographs, documents, or recordings that tell the story of our community? We'd love to include them in our digital archives!
              </p>
              <p className="text-earth-800 dark:text-brand-accent-light text-sm">
                All submissions are reviewed by our archivists and made available to the public with proper attribution.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-brand-border dark:border-earth-700 mb-8">
          <nav className="flex gap-6">
            {[
              { id: 'browse', label: 'Browse Archives', icon: <Archive aria-hidden="true" className="w-4 h-4" /> },
              { id: 'submit', label: 'Submit Materials', icon: <Plus aria-hidden="true" className="w-4 h-4" /> },
              { id: 'genealogy', label: 'Genealogy Resources', icon: <BookOpen aria-hidden="true" className="w-4 h-4" /> },
            ].map((tab) => (
              <Button variant="secondary"
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'browse' | 'submit' | 'genealogy')}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </Button>
            ))}
          </nav>
        </div>

        {/* Browse Archives Tab */}
        {activeTab === 'browse' && (
          <div>
            {/* Search */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
                  <input
                    type="text"
                    placeholder="Search archives..." aria-label="Search archives"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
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
                    className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-brand-cream dark:bg-earth-800/50 rounded-lg text-brand-accent dark:text-brand-accent-light flex-shrink-0">
                        {getTypeIcon(submission.type)}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="text-lg font-semibold text-brand-dark dark:text-earth-50">{submission.title}</h3>
                            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                              {submission.type.charAt(0).toUpperCase() + submission.type.slice(1)} • {submission.category}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(submission.status)}`}>
                            {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                          </span>
                        </div>

                        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-3">{submission.description}</p>

                        <div className="flex items-center gap-4 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                          <div className="flex items-center gap-1">
                            <Calendar aria-hidden="true" className="w-4 h-4" />
                            <span>{submission.submittedDate}</span>
                          </div>
                        </div>
                      </div>

                      {submission.status === 'approved' && (
                        <Button variant="secondary" size="sm">
                          <Download aria-hidden="true" />
                        </Button>
                      )}
                      {submission.status === 'pending' && (
                        <Button variant="danger" size="sm"
                          onClick={() => deleteSubmission(submission.id)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Archive aria-hidden="true" className="w-16 h-16 mx-auto text-brand-border dark:text-brand-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-brand-dark dark:text-earth-50 mb-2">
                  No materials found
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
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
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
                <Archive aria-hidden="true" className="w-16 h-16 mx-auto text-brand-accent dark:text-brand-accent-light mb-4" />
                <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-4">
                  Submit to Community Archives
                </h2>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-8 max-w-2xl mx-auto">
                  Share photographs, documents, audio recordings, or videos that tell the story of our community. Your contributions help preserve our shared history.
                </p>
                <Button variant="primary"
                  onClick={() => setShowSubmissionForm(true)}
                >
                  <Plus aria-hidden="true" />
                  Start Submission
                </Button>
              </div>
            ) : (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700">
                <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-6">
                  Submit Materials
                </h2>
                <form onSubmit={handleSubmissionSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder={t('youthCommunityArchives.titleOfYourSubmission')}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                      rows={4}
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder={t('youthCommunityArchives.provideDetailsAboutWhatYou')}
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                        Type
                      </label>
                      <select
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      >
                        <option value="document">Document</option>
                        <option value="photo">Photo</option>
                        <option value="audio">Audio</option>
                        <option value="video">Video</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                        Category
                      </label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        required
                        className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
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
                      className="flex-1 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-semibold transition-colors"
                    >
                      Submit
                    </button>
                    <Button variant="secondary"
                      type="button"
                      onClick={() => setShowSubmissionForm(false)}
                    >
                      Cancel
                    </Button>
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
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-4">
                Research Your Family History
              </h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
                Use these resources to discover your family roots and connect with your heritage. Many are available free through your library card!
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {genealogyResources.map((resource) => (
                <div
                  key={resource.id}
                  className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg text-brand-dark dark:text-earth-50">{resource.title}</h3>
                      <span className="text-xs font-medium text-brand-accent dark:text-brand-accent-light bg-brand-cream dark:bg-earth-800/50 px-2 py-1 rounded inline-block mt-2">
                        {resource.type}
                      </span>
                    </div>
                  </div>

                  <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">{resource.description}</p>

                  <a
                    href={resource.link}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors"
                  >
                    <span>Access</span>
                    <ExternalLink aria-hidden="true" className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>

            {/* Genealogy Tips */}
            <div className="mt-12 bg-brand-cream dark:bg-earth-800/20 rounded-xl p-6 border border-brand-border dark:border-earth-700">
              <h3 className="text-lg font-semibold text-brand-dark dark:text-earth-50 mb-4">{t('youthCommunityArchives.gettingStartedWithGenealogy')}</h3>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span className="text-brand-accent dark:text-brand-accent-light font-bold flex-shrink-0">1.</span>
                  <span className="text-brand-dark/70 dark:text-brand-cream/80">{t('youthCommunityArchives.startWithWhatYouKnow')}</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-accent dark:text-brand-accent-light font-bold flex-shrink-0">2.</span>
                  <span className="text-brand-dark/70 dark:text-brand-cream/80">{t('youthCommunityArchives.organizeYourFindingsInA')}</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-accent dark:text-brand-accent-light font-bold flex-shrink-0">3.</span>
                  <span className="text-brand-dark/70 dark:text-brand-cream/80">{t('youthCommunityArchives.searchPrimarySourcesLikeCensus')}</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-brand-accent dark:text-brand-accent-light font-bold flex-shrink-0">4.</span>
                  <span className="text-brand-dark/70 dark:text-brand-cream/80">{t('youthCommunityArchives.connectWithOtherResearchersAnd')}</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
