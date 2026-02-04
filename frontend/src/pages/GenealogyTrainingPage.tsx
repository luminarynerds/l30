import { useState } from 'react'
import { Book, Clock, Users, ChevronDown, ChevronUp, CheckCircle2, AlertCircle } from 'lucide-react'
import { clsx } from '@/utils/helpers'

interface Course {
  id: string
  title: string
  description: string
  duration: string
  modules: Module[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  nextSession?: string
}

interface Module {
  title: string
  duration: string
  description: string
  keyTopics: string[]
}

const courses: Course[] = [
  {
    id: 'getting-started',
    title: 'Getting Started with Genealogy',
    description: 'Start your family history research journey with the fundamentals of genealogy research.',
    duration: '30 minutes',
    difficulty: 'beginner',
    nextSession: 'Saturdays, 10 AM',
    modules: [
      {
        title: 'What is Genealogy?',
        duration: '10 min',
        description: 'Understanding the basics of genealogy research and how to begin.',
        keyTopics: ['Definition of genealogy', 'Why research family history', 'Getting organized', 'Basic tools needed'],
      },
      {
        title: 'Starting Your Research',
        duration: '20 min',
        description: 'Steps to start collecting information from family members and organizing it.',
        keyTopics: ['Interviewing relatives', 'Creating a family tree outline', 'Organizing documents', 'Setting goals'],
      },
    ],
  },
  {
    id: 'vital-records',
    title: 'Vital Records',
    description: 'Learn to find and interpret birth, marriage, and death records.',
    duration: '45 minutes',
    difficulty: 'beginner',
    nextSession: 'Tuesdays, 2 PM',
    modules: [
      {
        title: 'Birth Records',
        duration: '15 min',
        description: 'How to find and read birth certificates and records.',
        keyTopics: ['Where to find birth records', 'Reading birth certificates', 'Common abbreviations', 'What information they contain'],
      },
      {
        title: 'Marriage Records',
        duration: '15 min',
        description: 'Locating and understanding marriage records.',
        keyTopics: ['Marriage license vs. certificate', 'Finding marriage records', 'Information contained', 'Name variations'],
      },
      {
        title: 'Death Records',
        duration: '15 min',
        description: 'Using death records in genealogy research.',
        keyTopics: ['Death certificates', 'Obituaries', 'Cemetery records', 'What each tells you'],
      },
    ],
  },
  {
    id: 'census-records',
    title: 'Census Records',
    description: 'Master the use of census records to trace your family timeline.',
    duration: '45 minutes',
    difficulty: 'intermediate',
    nextSession: 'Thursdays, 6 PM',
    modules: [
      {
        title: 'Census Basics',
        duration: '15 min',
        description: 'Understanding what census records are and why they matter.',
        keyTopics: ['What is a census', '10-year censuses', 'Information collected', 'When they occurred'],
      },
      {
        title: 'Reading Census Records',
        duration: '15 min',
        description: 'How to locate and interpret census data.',
        keyTopics: ['Finding your family', 'Column abbreviations', 'Household information', 'Occupations and birthplaces'],
      },
      {
        title: 'Census Research Strategies',
        duration: '15 min',
        description: 'Advanced techniques for census record research.',
        keyTopics: ['Multiple censuses for dating', 'Migration patterns', 'Name variations', 'Missing records'],
      },
    ],
  },
  {
    id: 'immigration-naturalization',
    title: 'Immigration & Naturalization',
    description: 'Trace your ancestors through immigration and naturalization records.',
    duration: '45 minutes',
    difficulty: 'intermediate',
    nextSession: 'Saturdays, 1 PM',
    modules: [
      {
        title: 'Understanding Immigration Records',
        duration: '15 min',
        description: 'Overview of immigration documentation.',
        keyTopics: ['Passenger lists', 'Port of entry information', 'Ship manifests', 'Historical context'],
      },
      {
        title: 'Naturalization Process',
        duration: '15 min',
        description: 'How the naturalization process works and finding related documents.',
        keyTopics: ['Declaration of intention', 'Petition for naturalization', 'Certificate of naturalization', 'Timeline'],
      },
      {
        title: 'Accessing Immigration Records',
        duration: '15 min',
        description: 'Where to find immigration and naturalization documents.',
        keyTopics: ['NARA resources', 'Ellis Island database', 'Court records', 'Regional archives'],
      },
    ],
  },
  {
    id: 'dna-testing',
    title: 'DNA Testing for Family History',
    description: 'Understand how DNA testing fits into genealogy research.',
    duration: '30 minutes',
    difficulty: 'beginner',
    nextSession: 'Fridays, 3 PM',
    modules: [
      {
        title: 'DNA Basics',
        duration: '10 min',
        description: 'Introduction to DNA testing and genealogy.',
        keyTopics: ['Types of DNA tests', 'Autosomal DNA', 'Mitochondrial DNA', 'Y-DNA'],
      },
      {
        title: 'Using DNA Results',
        duration: '20 min',
        description: 'Interpreting DNA results and connecting with DNA matches.',
        keyTopics: ['Reading your results', 'Ethnicity estimates', 'DNA matches', 'Family connections'],
      },
    ],
  },
  {
    id: 'local-resources',
    title: 'Local History Resources',
    description: 'Discover local archives and resources for your area.',
    duration: '30 minutes',
    difficulty: 'beginner',
    nextSession: 'Wednesdays, 10 AM',
    modules: [
      {
        title: 'Finding Local Archives',
        duration: '15 min',
        description: 'Locating local historical societies and archives.',
        keyTopics: ['County records', 'City archives', 'Historical societies', 'Library special collections'],
      },
      {
        title: 'Using Local Resources',
        duration: '15 min',
        description: 'Making the most of local history collections.',
        keyTopics: ['Accessing collections', 'Plat maps', 'Newspapers', 'Oral histories'],
      },
    ],
  },
  {
    id: 'ancestry-familysearch',
    title: 'Ancestry.com & FamilySearch',
    description: 'Master the genealogy databases available through your library.',
    duration: '45 minutes',
    difficulty: 'intermediate',
    nextSession: 'Mondays, 4 PM',
    modules: [
      {
        title: 'Ancestry Library Edition',
        duration: '15 min',
        description: 'How to use Ancestry through the library in-house.',
        keyTopics: ['Available at library', 'Database access', 'Search tips', 'Family tree building'],
      },
      {
        title: 'FamilySearch Basics',
        duration: '15 min',
        description: 'Getting started with the free FamilySearch platform.',
        keyTopics: ['Free access', 'Community trees', 'Record database', 'Collaborative research'],
      },
      {
        title: 'Comparing Both Platforms',
        duration: '15 min',
        description: 'When to use each platform and how they complement each other.',
        keyTopics: ['Unique records', 'Search capabilities', 'Collaboration features', 'Cost comparison'],
      },
    ],
  },
]

function CourseCard({ course, isExpanded, onToggle }: { course: Course; isExpanded: boolean; onToggle: () => void }) {
  const difficultyColors = {
    beginner: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20',
    intermediate: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20',
    advanced: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
  }

  const difficultyLabel = {
    beginner: 'Good starting point',
    intermediate: 'Build on basics',
    advanced: 'For experienced researchers',
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-lsc-border dark:border-earth-700">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
        aria-expanded={isExpanded}
        aria-controls={`course-${course.id}`}
      >
        <div className="w-12 h-12 rounded-lg bg-lsc-orange/10 flex items-center justify-center flex-shrink-0">
          <Book className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
            {course.title}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            {course.description}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <span className={clsx('text-xs font-medium px-2.5 py-1 rounded-full', difficultyColors[course.difficulty])}>
              {difficultyLabel[course.difficulty]}
            </span>
            <div className="flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{course.duration}</span>
            </div>
            {course.nextSession && (
              <div className="flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>{course.nextSession}</span>
              </div>
            )}
          </div>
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
        <div id={`course-${course.id}`} className="px-5 pb-5 border-t border-lsc-border dark:border-earth-700 space-y-4">
          <div>
            <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm mb-3">
              What You'll Learn
            </h4>
            <div className="space-y-3">
              {course.modules.map((module, idx) => (
                <div key={idx} className="p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="flex-1">
                      <h5 className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {module.title}
                      </h5>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        {module.duration}
                      </p>
                      <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 mt-2">
                        {module.description}
                      </p>
                      {module.keyTopics.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {module.keyTopics.map((topic, topicIdx) => (
                            <span
                              key={topicIdx}
                              className="text-xs bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light px-2 py-1 rounded"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-lsc-border dark:border-earth-700">
            <a
              href="/genealogy/ask-genealogist"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-earth-800"
            >
              Register for This Course
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

export default function GenealogyTrainingPage(): React.ReactElement {
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null)

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Genealogy Research Training
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          Learn the fundamentals of family history research through our structured courses.
        </p>
      </div>

      {/* Key Information */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-5 flex gap-4">
        <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm">
          <p className="font-medium text-blue-900 dark:text-blue-100 mb-2">
            Getting Started
          </p>
          <ul className="space-y-1 text-blue-800 dark:text-blue-200 list-disc list-inside">
            <li>
              All courses are <strong>free</strong> for library cardholders
            </li>
            <li>
              Start with <strong>Getting Started with Genealogy</strong> if you're new
            </li>
            <li>
              No computer experience needed—we'll show you everything
            </li>
            <li>
              Questions during class? Ask anytime—no such thing as a silly question
            </li>
          </ul>
        </div>
      </div>

      {/* Course List */}
      <div>
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Available Courses
        </h2>
        <div className="space-y-3">
          {courses.map(course => (
            <CourseCard
              key={course.id}
              course={course}
              isExpanded={expandedCourse === course.id}
              onToggle={() => setExpandedCourse(expandedCourse === course.id ? null : course.id)}
            />
          ))}
        </div>
      </div>

      {/* Registration Info */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg mb-3">
          How to Register
        </h3>
        <ol className="space-y-3 text-lsc-dark/80 dark:text-lsc-cream/80 list-decimal list-inside">
          <li>Choose a course that interests you above</li>
          <li>Click "Register for This Course"</li>
          <li>Contact Patricia Williams (our genealogy expert) with any questions</li>
          <li>Attend during the scheduled time at your library location</li>
          <li>Bring questions and notebook (computer optional)</li>
        </ol>
      </div>

      {/* Contact Genealogist */}
      <div className="bg-lsc-orange/5 border border-lsc-orange/30 rounded-xl p-6 text-center">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Have questions before registering? Need a different time?
        </p>
        <a
          href="/genealogy/ask-genealogist"
          className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-earth-800"
        >
          Ask a Genealogist
        </a>
      </div>
    </div>
  )
}
