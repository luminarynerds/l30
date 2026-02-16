import { useState } from 'react'
import {
  BookOpen,
  Search,
  Filter,
  Star,
  Download,
  ExternalLink,
  Clock,
  Bookmark,
  AlertCircle,
  Zap,
} from 'lucide-react'

type SubjectId = 'math' | 'english' | 'science' | 'history' | 'languages' | 'arts'

interface Subject {
  id: SubjectId
  name: string
  description: string
  icon: React.ReactNode
  resourceCount: number
}

interface HomeworkResource {
  id: string
  title: string
  type: 'worksheet' | 'video' | 'guide' | 'practice'
  subject: SubjectId
  gradeLevel: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  rating: number
  downloads: number
  description: string
  url?: string
}

const subjects: Subject[] = [
  {
    id: 'math',
    name: 'Math',
    description: 'Algebra, geometry, calculus, and more',
    icon: <Zap aria-hidden="true" className="w-6 h-6" />,
    resourceCount: 245,
  },
  {
    id: 'english',
    name: 'English',
    description: 'Literature, writing, grammar, and comprehension',
    icon: <BookOpen aria-hidden="true" className="w-6 h-6" />,
    resourceCount: 198,
  },
  {
    id: 'science',
    name: 'Science',
    description: 'Biology, chemistry, physics, and earth science',
    icon: <ExternalLink aria-hidden="true" className="w-6 h-6" />,
    resourceCount: 187,
  },
  {
    id: 'history',
    name: 'History',
    description: 'World history, civics, and social studies',
    icon: <Clock aria-hidden="true" className="w-6 h-6" />,
    resourceCount: 156,
  },
  {
    id: 'languages',
    name: 'Languages',
    description: 'Spanish, French, Chinese, and more',
    icon: <BookOpen aria-hidden="true" className="w-6 h-6" />,
    resourceCount: 132,
  },
  {
    id: 'arts',
    name: 'Arts',
    description: 'Visual arts, music, and creative projects',
    icon: <Zap aria-hidden="true" className="w-6 h-6" />,
    resourceCount: 98,
  },
]

const mockResources: HomeworkResource[] = [
  {
    id: '1',
    title: 'Algebra Fundamentals Worksheet',
    type: 'worksheet',
    subject: 'math',
    gradeLevel: '7-8',
    difficulty: 'beginner',
    rating: 4.8,
    downloads: 1240,
    description: 'Practice basic algebra concepts with step-by-step solutions',
  },
  {
    id: '2',
    title: 'Photosynthesis Explained',
    type: 'video',
    subject: 'science',
    gradeLevel: '9-10',
    difficulty: 'intermediate',
    rating: 4.9,
    downloads: 856,
    description: 'Visual guide to photosynthesis with animations',
  },
  {
    id: '3',
    title: 'Essay Writing Guide',
    type: 'guide',
    subject: 'english',
    gradeLevel: '8-12',
    difficulty: 'intermediate',
    rating: 4.7,
    downloads: 2103,
    description: 'Comprehensive guide to writing effective essays',
  },
  {
    id: '4',
    title: 'Calculus Practice Problems',
    type: 'practice',
    subject: 'math',
    gradeLevel: '11-12',
    difficulty: 'advanced',
    rating: 4.6,
    downloads: 543,
    description: 'Advanced calculus problems with detailed solutions',
  },
]

function getDifficultyColor(difficulty: HomeworkResource['difficulty']): string {
  switch (difficulty) {
    case 'beginner':
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
    case 'intermediate':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
    case 'advanced':
      return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
  }
}

function getResourceTypeIcon(type: HomeworkResource['type']): React.ReactNode {
  switch (type) {
    case 'worksheet':
      return <BookOpen aria-hidden="true" className="w-4 h-4" />
    case 'video':
      return <ExternalLink aria-hidden="true" className="w-4 h-4" />
    case 'guide':
      return <BookOpen aria-hidden="true" className="w-4 h-4" />
    case 'practice':
      return <Zap aria-hidden="true" className="w-4 h-4" />
  }
}

export default function YouthHomeworkHelpPage(): React.ReactElement {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState<'' | 'beginner' | 'intermediate' | 'advanced'>('')
  const [savedResources, setSavedResources] = useState<string[]>([])

  const filteredResources = mockResources.filter((resource) => {
    if (selectedSubject && resource.subject !== selectedSubject) return false
    if (searchQuery && !resource.title.toLowerCase().includes(searchQuery.toLowerCase())) return false
    if (difficultyFilter && resource.difficulty !== difficultyFilter) return false
    return true
  })

  const toggleSaveResource = (id: string) => {
    setSavedResources((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]))
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Homework Help Hub
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                Access worksheets, videos, and guides for all subjects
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
              <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Need Live Help?</h3>
              <p className="text-blue-800 dark:text-blue-300 text-sm">
                Join our weekly homework help sessions with certified tutors every Tuesday and Thursday from 4-6 PM
              </p>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 mb-8">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
              <input
                type="text"
                placeholder="Search resources..." aria-label="Search homework resources"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Filter className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
              {(['beginner', 'intermediate', 'advanced'] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => setDifficultyFilter(difficultyFilter === level ? '' : level)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    difficultyFilter === level
                      ? 'bg-lsc-orange text-white'
                      : 'bg-lsc-cream dark:bg-earth-800/50 text-lsc-dark dark:text-lsc-cream/80 border border-lsc-border dark:border-earth-700 hover:border-lsc-400'
                  }`}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Subjects Grid */}
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50 mb-6">Browse by Subject</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
          {subjects.map((subject) => (
            <button
              key={subject.id}
              onClick={() => setSelectedSubject(selectedSubject === subject.id ? null : subject.id)}
              className={`text-left p-6 rounded-xl border-2 transition-colors ${
                selectedSubject === subject.id
                  ? 'bg-lsc-orange text-white border-lsc-600'
                  : 'bg-lsc-white dark:bg-earth-800 border-lsc-border dark:border-earth-700 hover:border-lsc-400 text-lsc-dark dark:text-earth-50'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={selectedSubject === subject.id ? 'text-white' : 'text-lsc-orange dark:text-lsc-orange-light'}>
                  {subject.icon}
                </div>
                <span className={`text-sm font-semibold ${selectedSubject === subject.id ? 'text-white' : 'text-lsc-dark/70 dark:text-lsc-cream/80'}`}>
                  {subject.resourceCount}
                </span>
              </div>
              <h3 className="font-semibold text-lg mb-1">{subject.name}</h3>
              <p className={`text-sm ${selectedSubject === subject.id ? 'text-white/80' : 'text-lsc-dark/70 dark:text-lsc-cream/80'}`}>
                {subject.description}
              </p>
            </button>
          ))}
        </div>

        {/* Resources */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50">
            {selectedSubject ? `${subjects.find((s) => s.id === selectedSubject)?.name} Resources` : 'All Resources'}
          </h2>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{filteredResources.length} results</span>
        </div>

        {filteredResources.length > 0 ? (
          <div className="space-y-4">
            {filteredResources.map((resource) => (
              <div
                key={resource.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="p-2 bg-lsc-cream dark:bg-earth-800/50 rounded-lg text-lsc-orange dark:text-lsc-orange-light">
                        {getResourceTypeIcon(resource.type)}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">{resource.title}</h3>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                          Grade {resource.gradeLevel} • {resource.type.charAt(0).toUpperCase() + resource.type.slice(1)}
                        </p>
                      </div>
                    </div>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{resource.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <span className={`px-3 py-1 rounded-full font-medium ${getDifficultyColor(resource.difficulty)}`}>
                        {resource.difficulty.charAt(0).toUpperCase() + resource.difficulty.slice(1)}
                      </span>
                      <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                        <Star aria-hidden="true" className="w-4 h-4 fill-current" />
                        <span>{resource.rating}</span>
                      </div>
                      <div className="flex items-center gap-1 text-lsc-dark/70 dark:text-lsc-cream/80">
                        <Download aria-hidden="true" className="w-4 h-4" />
                        <span>{resource.downloads.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 md:flex-col">
                    <button
                      onClick={() => toggleSaveResource(resource.id)}
                      className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${
                        savedResources.includes(resource.id)
                          ? 'bg-lsc-orange text-white'
                          : 'bg-lsc-cream dark:bg-earth-800/50 text-lsc-dark dark:text-lsc-cream/80 border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream'
                      }`}
                    >
                      <Bookmark aria-hidden="true" className="w-4 h-4" />
                      <span className="text-sm">Save</span>
                    </button>
                    <button className="flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-xl font-medium transition-colors">
                      <Download aria-hidden="true" className="w-4 h-4" />
                      <span className="text-sm">Get</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Search aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
            <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">No resources found</h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  )
}
