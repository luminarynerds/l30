import { useState, useMemo } from 'react'
import {
  Users,
  Heart,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Award,
  MessageSquare,
  Zap,
  TrendingUp,
  MapPin,
  Phone,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface MentorApplication {
  id: string
  name: string
  bio: string
  expertise: string[]
  availability: string
  hourlyRate: number
  photo?: string
}

interface HourLog {
  id: string
  date: string
  hours: number
  description: string
  status: 'pending' | 'approved' | 'rejected'
}

const mockMentors: MentorApplication[] = [
  {
    id: '1',
    name: 'Alex Chen',
    bio: 'Passionate about coding and helping younger teens learn programming skills.',
    expertise: ['Python', 'Web Development', 'Game Dev'],
    availability: 'Tue, Thu, Sat 2-5 PM',
    hourlyRate: 15,
  },
  {
    id: '2',
    name: 'Jordan Smith',
    bio: 'Love robotics and STEM! Happy to mentor anyone interested in building cool projects.',
    expertise: ['Arduino', 'Robotics', 'Electronics'],
    availability: 'Mon, Wed, Fri 3-6 PM',
    hourlyRate: 12,
  },
  {
    id: '3',
    name: 'Sam Rodriguez',
    bio: 'Tech enthusiast with experience in UI/UX design and digital art.',
    expertise: ['UI Design', 'Graphic Design', 'Digital Art'],
    availability: 'All weekdays 4-7 PM',
    hourlyRate: 14,
  },
]

export default function YouthTeenMentorsPage(): React.ReactElement {
  const { t } = useTranslation()
  const mockHourLogs: HourLog[] = useMemo(() => [
    {
      id: '1',
      date: '2024-02-15',
      hours: 2,
      description: t('youthTeenMentors.mentoredMayaOnPythonLoops'),
      status: 'approved',
    },
    {
      id: '2',
      date: '2024-02-13',
      hours: 1.5,
      description: t('youthTeenMentors.helpedWithArduinoProjectSetup'),
      status: 'approved',
    },
    {
      id: '3',
      date: '2024-02-10',
      hours: 3,
      description: t('youthTeenMentors.conductedWebDevelopmentWorkshopFor'),
      status: 'pending',
    },
  ], [t])
  const [activeTab, setActiveTab] = useState<'browse' | 'apply' | 'logs'>('browse')
  const [showApplicationForm, setShowApplicationForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    expertise: '',
    availability: '',
    hourlyRate: '',
  })
  const [newHourLog, setNewHourLog] = useState({ hours: '', description: '' })
  const [hourLogs, setHourLogs] = useState(mockHourLogs)

  const handleApplicationSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    alert('Application submitted! We\'ll review it shortly.')
    setShowApplicationForm(false)
    setFormData({ name: '', bio: '', expertise: '', availability: '', hourlyRate: '' })
  }

  const handleHourLogSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newLog: HourLog = {
      id: String(hourLogs.length + 1),
      date: new Date().toISOString().split('T')[0],
      hours: parseFloat(newHourLog.hours),
      description: newHourLog.description,
      status: 'pending',
    }
    setHourLogs([newLog, ...hourLogs])
    setNewHourLog({ hours: '', description: '' })
  }

  const getStatusColor = (status: HourLog['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-300'
      case 'pending':
        return 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-300'
      case 'rejected':
        return 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-300'
    }
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Users aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Teen Tech Mentors
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                Connect with experienced teen mentors or become a mentor yourself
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
              <h3 className="font-semibold text-earth-900 dark:text-earth-200 mb-1">{t('youthTeenMentors.getMatchedWithAMentor')}</h3>
              <p className="text-earth-800 dark:text-brand-accent-light text-sm mb-3">
                Our Teen Tech Mentors program pairs you with experienced youth mentors in tech and STEM fields. Get personalized guidance, build projects together, and grow your skills!
              </p>
              <p className="text-earth-800 dark:text-brand-accent-light text-sm">
                Interested in mentoring others? Apply to become a mentor and earn volunteer hours!
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-brand-border dark:border-earth-700 mb-8">
          <nav className="flex gap-6">
            {[
              { id: 'browse', label: 'Browse Mentors', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
              { id: 'apply', label: 'Become a Mentor', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
              { id: 'logs', label: 'Hour Logs', icon: <Clock aria-hidden="true" className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'browse' | 'apply' | 'logs')}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-brand-accent dark:text-brand-accent-light'
                    : 'border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Browse Mentors Tab */}
        {activeTab === 'browse' && (
          <div className="space-y-6">
            {mockMentors.map((mentor) => (
              <div
                key={mentor.id}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex-shrink-0">
                    <div className="w-20 h-20 rounded-full bg-brand-cream dark:bg-earth-800/50 border-2 border-brand-border dark:border-earth-700 flex items-center justify-center">
                      <Users aria-hidden="true" className="w-10 h-10 text-brand-accent dark:text-brand-accent-light" />
                    </div>
                  </div>

                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-brand-dark dark:text-earth-50 mb-2">{mentor.name}</h3>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">{mentor.bio}</p>

                    <div className="space-y-3 mb-4">
                      <div>
                        <h4 className="text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">Expertise</h4>
                        <div className="flex flex-wrap gap-2">
                          {mentor.expertise.map((exp) => (
                            <span
                              key={exp}
                              className="px-3 py-1 bg-brand-cream dark:bg-earth-800/50 text-brand-accent dark:text-brand-accent-light rounded-full text-sm font-medium"
                            >
                              {exp}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80">
                          <Calendar aria-hidden="true" className="w-4 h-4" />
                          <span>{mentor.availability}</span>
                        </div>
                        <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80">
                          <Zap aria-hidden="true" className="w-4 h-4" />
                          <span>${mentor.hourlyRate}/hour</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors">
                        <Heart aria-hidden="true" className="w-4 h-4" />
                        Request Mentoring
                      </button>
                      <button className="flex items-center gap-2 px-4 py-2 bg-brand-cream dark:bg-earth-800/50 text-brand-dark dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 rounded-xl font-medium hover:bg-brand-cream transition-colors">
                        <MessageSquare aria-hidden="true" className="w-4 h-4" />
                        Message
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Apply to Become Mentor Tab */}
        {activeTab === 'apply' && (
          <div>
            {!showApplicationForm ? (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
                <Award aria-hidden="true" className="w-16 h-16 mx-auto text-brand-accent dark:text-brand-accent-light mb-4" />
                <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-4">
                  Become a Teen Tech Mentor
                </h2>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-8 max-w-2xl mx-auto">
                  Share your tech skills and passion with younger students. Earn volunteer hours while making an impact in your community. We provide training and support to ensure you're set up for success!
                </p>
                <button
                  onClick={() => setShowApplicationForm(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-semibold transition-colors"
                >
                  <Heart aria-hidden="true" className="w-5 h-5" />
                  Apply Now
                </button>
              </div>
            ) : (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700">
                <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-6">
                  Mentor Application
                </h2>
                <form onSubmit={handleApplicationSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="Your name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      About You (Bio)
                    </label>
                    <textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      required
                      rows={4}
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder={t('youthTeenMentors.tellUsAboutYourselfAnd')}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Areas of Expertise (comma separated)
                    </label>
                    <input
                      type="text"
                      value={formData.expertise}
                      onChange={(e) => setFormData({ ...formData, expertise: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="e.g., Python, Web Development, Arduino"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Availability
                    </label>
                    <input
                      type="text"
                      value={formData.availability}
                      onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="e.g., Tue, Thu, Sat 2-5 PM"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Hourly Rate ($)
                    </label>
                    <input
                      type="number"
                      value={formData.hourlyRate}
                      onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                      required
                      min="0"
                      step="0.5"
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="Suggested: $10-20/hour"
                    />
                  </div>

                  <div className="flex gap-4">
                    <button
                      type="submit"
                      className="flex-1 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-semibold transition-colors"
                    >
                      Submit Application
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowApplicationForm(false)}
                      className="flex-1 px-6 py-3 bg-brand-cream dark:bg-earth-800/50 text-brand-dark dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 rounded-xl font-semibold hover:bg-brand-cream transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Hour Logs Tab */}
        {activeTab === 'logs' && (
          <div className="space-y-8">
            {/* Log New Hours */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
              <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-4">Log Mentoring Hours</h2>
              <form onSubmit={handleHourLogSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Hours
                    </label>
                    <input
                      type="number"
                      value={newHourLog.hours}
                      onChange={(e) => setNewHourLog({ ...newHourLog, hours: e.target.value })}
                      required
                      min="0.5"
                      step="0.5"
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder="e.g., 2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">
                      Description
                    </label>
                    <input
                      type="text"
                      value={newHourLog.description}
                      onChange={(e) => setNewHourLog({ ...newHourLog, description: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                      placeholder={t('youthTeenMentors.whatDidYouMentorOn')}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors"
                >
                  Log Hours
                </button>
              </form>
            </div>

            {/* Hour Logs List */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-earth-50">
                  Your Hour Logs ({hourLogs.length})
                </h2>
              </div>

              <div className="space-y-4">
                {hourLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 bg-brand-cream dark:bg-earth-800/50 rounded-lg border border-brand-border dark:border-earth-700"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-brand-dark dark:text-earth-50">{log.description}</p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{log.date}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(log.status)}`}>
                        {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock aria-hidden="true" className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
                      <span className="font-semibold text-brand-dark dark:text-earth-50">{log.hours} hours</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
