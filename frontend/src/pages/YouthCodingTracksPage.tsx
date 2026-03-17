import { useState, useMemo } from 'react'
import {
  Code2,
  BookOpen,
  Play,
  CheckCircle,
  Lock,
  Zap,
  Users,
  Award,
  ArrowRight,
  Clock,
  BarChart3,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface Track {
  id: string
  name: string
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  duration: string
  lessons: number
  enrolledCount: number
  icon: React.ReactNode
}

interface Lesson {
  id: string
  title: string
  trackId: string
  position: number
  duration: number
  completed: boolean
  locked: boolean
}

const mockLessons: Lesson[] = [
  { id: '1', title: 'Welcome to Scratch', trackId: 'scratch-basics', position: 1, duration: 15, completed: true, locked: false },
  { id: '2', title: 'Sprites and Motion', trackId: 'scratch-basics', position: 2, duration: 20, completed: true, locked: false },
  { id: '3', title: 'Events and Interactions', trackId: 'scratch-basics', position: 3, duration: 25, completed: false, locked: false },
  { id: '4', title: 'Loops and Conditionals', trackId: 'scratch-basics', position: 4, duration: 30, completed: false, locked: false },
]

function getDifficultyColor(difficulty: Track['difficulty']): string {
  switch (difficulty) {
    case 'beginner':
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
    case 'intermediate':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
    case 'advanced':
      return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
  }
}

export default function YouthCodingTracksPage(): React.ReactElement {
  const { t } = useTranslation()
  const tracks: Track[] = useMemo(() => [
    {
      id: 'scratch-basics',
      name: 'Scratch Basics',
      description: t('youthCodingTracks.learnProgrammingFundamentalsWithVisual'),
      difficulty: 'beginner',
      duration: '4 weeks',
      lessons: 12,
      enrolledCount: 342,
      icon: <Zap aria-hidden="true" className="w-8 h-8" />,
    },
    {
      id: 'web-dev-intro',
      name: 'Web Development Intro',
      description: t('youthCodingTracks.masterHtmlCssAndJavascript'),
      difficulty: 'intermediate',
      duration: '6 weeks',
      lessons: 18,
      enrolledCount: 256,
      icon: <Code2 aria-hidden="true" className="w-8 h-8" />,
    },
    {
      id: 'python-fundamentals',
      name: 'Python Fundamentals',
      description: t('youthCodingTracks.startYourJourneyWithPython'),
      difficulty: 'beginner',
      duration: '5 weeks',
      lessons: 15,
      enrolledCount: 198,
      icon: <Code2 aria-hidden="true" className="w-8 h-8" />,
    },
    {
      id: 'game-dev',
      name: 'Game Development',
      description: t('youthCodingTracks.createDGamesUsingPython'),
      difficulty: 'intermediate',
      duration: '7 weeks',
      lessons: 20,
      enrolledCount: 145,
      icon: <Zap aria-hidden="true" className="w-8 h-8" />,
    },
    {
      id: 'web-advanced',
      name: 'Advanced Web Development',
      description: t('youthCodingTracks.buildModernWebAppsWith'),
      difficulty: 'advanced',
      duration: '8 weeks',
      lessons: 24,
      enrolledCount: 87,
      icon: <Code2 aria-hidden="true" className="w-8 h-8" />,
    },
    {
      id: 'data-science',
      name: 'Data Science with Python',
      description: t('youthCodingTracks.exploreDataAnalysisAndVisualization'),
      difficulty: 'advanced',
      duration: '8 weeks',
      lessons: 22,
      enrolledCount: 64,
      icon: <BarChart3 aria-hidden="true" className="w-8 h-8" />,
    },
  ], [t])
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null)
  const [enrolledTracks, setEnrolledTracks] = useState<string[]>([])
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all')

  const filteredTracks = tracks.filter(
    (track) => difficultyFilter === 'all' || track.difficulty === difficultyFilter
  )

  const trackLessons = selectedTrack ? mockLessons.filter((l) => l.trackId === selectedTrack) : []

  const handleEnroll = (trackId: string) => {
    setEnrolledTracks((prev) => (prev.includes(trackId) ? prev.filter((t) => t !== trackId) : [...prev, trackId]))
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Code2 aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Coding Tracks
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                Learn to code with guided learning paths from beginner to advanced
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Difficulty Filter */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 mb-8">
          <h2 className="font-semibold text-brand-dark dark:text-earth-50 mb-4">Filter by Difficulty</h2>
          <div className="flex flex-wrap gap-3">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((level) => (
              <button
                key={level}
                onClick={() => setDifficultyFilter(level)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  difficultyFilter === level
                    ? 'bg-brand-accent text-white'
                    : 'bg-brand-cream dark:bg-earth-800/50 text-brand-dark dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 hover:border-earth-400'
                }`}
              >
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Tracks Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filteredTracks.map((track) => (
            <div
              key={track.id}
              className={`rounded-xl border-2 transition-all cursor-pointer ${
                selectedTrack === track.id
                  ? 'bg-brand-accent text-white border-earth-600'
                  : 'bg-brand-white dark:bg-earth-800 border-brand-border dark:border-earth-700 hover:shadow-md'
              }`}
              onClick={() => setSelectedTrack(selectedTrack === track.id ? null : track.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setSelectedTrack(selectedTrack === track.id ? null : track.id)
                }
              }}
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div
                    className={`p-3 rounded-lg ${
                      selectedTrack === track.id
                        ? 'bg-white dark:bg-earth-800/20 text-white'
                        : 'bg-brand-cream dark:bg-earth-800/50 text-brand-accent dark:text-brand-accent-light'
                    }`}
                  >
                    {track.icon}
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      selectedTrack === track.id ? 'bg-white dark:bg-earth-800/20 text-white' : getDifficultyColor(track.difficulty)
                    }`}
                  >
                    {track.difficulty.charAt(0).toUpperCase() + track.difficulty.slice(1)}
                  </span>
                </div>

                <h3 className={`font-semibold text-lg mb-2 ${selectedTrack === track.id ? 'text-white' : 'text-brand-dark dark:text-earth-50'}`}>
                  {track.name}
                </h3>
                <p className={`text-sm mb-4 ${selectedTrack === track.id ? 'text-white/80' : 'text-brand-dark/70 dark:text-brand-cream/80'}`}>
                  {track.description}
                </p>

                <div className={`flex flex-wrap gap-4 text-sm mb-4 ${selectedTrack === track.id ? 'text-white/80' : 'text-brand-dark/70 dark:text-brand-cream/80'}`}>
                  <div className="flex items-center gap-1">
                    <Clock aria-hidden="true" className="w-4 h-4" />
                    <span>{track.duration}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <BookOpen aria-hidden="true" className="w-4 h-4" />
                    <span>{track.lessons} lessons</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users aria-hidden="true" className="w-4 h-4" />
                    <span>{track.enrolledCount} enrolled</span>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEnroll(track.id)
                  }}
                  className={`w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                    enrolledTracks.includes(track.id)
                      ? 'bg-white dark:bg-earth-800 text-brand-accent hover:bg-brand-cream'
                      : selectedTrack === track.id
                        ? 'bg-white dark:bg-earth-800 text-brand-accent hover:bg-brand-cream'
                        : 'bg-brand-accent text-white hover:bg-brand-accent dark:hover:bg-brand-accent'
                  }`}
                >
                  {enrolledTracks.includes(track.id) ? (
                    <>
                      <CheckCircle aria-hidden="true" className="w-4 h-4" />
                      <span>Enrolled</span>
                    </>
                  ) : (
                    <>
                      <Play aria-hidden="true" className="w-4 h-4" />
                      <span>Enroll Now</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Track Details */}
        {selectedTrack && (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Lessons in {tracks.find((t) => t.id === selectedTrack)?.name}
              </h2>
              <Award aria-hidden="true" className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
            </div>

            <div className="space-y-4">
              {trackLessons.length > 0 ? (
                trackLessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex items-center gap-4 p-4 bg-brand-cream dark:bg-earth-800/50 rounded-lg border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
                  >
                    <div className="flex-shrink-0">
                      {lesson.completed ? (
                        <CheckCircle aria-hidden="true" className="w-6 h-6 text-green-600 dark:text-green-400" />
                      ) : lesson.locked ? (
                        <Lock aria-hidden="true" className="w-6 h-6 text-brand-dark/50 dark:text-brand-cream/70" />
                      ) : (
                        <Play aria-hidden="true" className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-brand-dark dark:text-earth-50">{lesson.title}</h4>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{lesson.duration} minutes</p>
                    </div>
                    <button
                      disabled={lesson.locked}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                        lesson.completed
                          ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                          : lesson.locked
                            ? 'bg-brand-border dark:bg-earth-700 text-brand-dark/50 dark:text-brand-cream/70 cursor-not-allowed'
                            : 'bg-brand-accent text-white hover:bg-brand-accent'
                      }`}
                    >
                      {lesson.completed ? 'Completed' : lesson.locked ? 'Locked' : 'Start'}
                      {!lesson.completed && !lesson.locked && <ArrowRight aria-hidden="true" className="w-4 h-4" />}
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">{t('youthCodingTracks.noLessonsAvailableYet')}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
