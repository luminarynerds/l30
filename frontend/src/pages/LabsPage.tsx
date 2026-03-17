/**
 * AI Labs Hub - Fun, interactive AI literacy games
 * "Learn by playing, not by reading"
 */
import { Link } from 'react-router-dom';
import {
  Camera, MessageSquareWarning, Wand2, PenTool,
  Clock, ArrowRight, Zap, GraduationCap
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '@/i18n'

const LABS = [
  {
    slug: 'real-or-fake',
    title: 'Real or Fake?',
    subtitle: 'Deepfake Detective',
    description: 'Can you spot AI-generated images? Test your eye against the machines.',
    icon: Camera,
    color: 'from-pink-500 to-rose-500',
    bgColor: 'bg-pink-50 dark:bg-pink-900/20',
    time: '5 min',
    difficulty: 'Easy',
  },
  {
    slug: 'ai-said-what',
    title: 'AI Said What?',
    subtitle: 'Hallucination Spotter',
    description: 'AI makes stuff up. Can you tell fact from fiction?',
    icon: MessageSquareWarning,
    color: 'from-brand-accent to-orange-500',
    bgColor: 'bg-brand-cream dark:bg-brand-dark/20',
    time: '5 min',
    difficulty: 'Medium',
  },
  {
    slug: 'fix-this-prompt',
    title: 'Fix This Prompt',
    subtitle: 'Prompt Makeover',
    description: 'Bad prompts = confused AI. Learn to ask better questions.',
    icon: Wand2,
    color: 'from-purple-500 to-violet-500',
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    time: '5 min',
    difficulty: 'Easy',
  },
  {
    slug: 'who-wrote-this',
    title: 'Who Wrote This?',
    subtitle: 'Human vs AI',
    description: 'Three writers, one is AI. Can you tell which?',
    icon: PenTool,
    color: 'from-teal-500 to-cyan-500',
    bgColor: 'bg-teal-50 dark:bg-teal-900/20',
    time: '5 min',
    difficulty: 'Hard',
  },
];

export default function LabsPage() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-cream dark:bg-brand-dark/30 text-brand-accent dark:text-brand-accent-light rounded-full text-sm font-medium mb-4">
            <Zap aria-hidden="true" className="w-4 h-4" />
            Interactive Learning
          </div>
          <h1 className="text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            AI Learning Labs
          </h1>
          <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80 max-w-2xl mx-auto">
            Quick, fun games that teach you how AI really works.
            No lectures, no quizzes-just play and learn.
          </p>
        </div>

        {/* Registration prompt for unauthenticated users */}
        {!isAuthenticated && (
          <div className="bg-brand-accent/10 dark:bg-brand-accent/20 border border-brand-accent/30 rounded-xl p-4 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <GraduationCap aria-hidden="true" className="w-8 h-8 text-brand-accent flex-shrink-0" />
              <p className="text-brand-dark dark:text-brand-cream">
                <span className="font-medium">{t('labs.earnBadgesAsYouPlay')}</span>{' '}
                <span className="text-brand-dark/70 dark:text-brand-cream/80">{t('labs.createAFreeAccountTo')}</span>
              </p>
            </div>
            <Link
              to="/account"
              className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white px-5 py-2 rounded-xl font-medium whitespace-nowrap"
            >
              Sign Up Free
            </Link>
          </div>
        )}

        {/* Labs Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {LABS.map((lab) => {
            const Icon = lab.icon;
            return (
              <Link
                key={lab.slug}
                to={`/learn/labs/${lab.slug}`}
                className="group relative bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-1"
              >
                {/* Gradient Header */}
                <div className={`h-24 bg-gradient-to-r ${lab.color} flex items-center justify-center`}>
                  <Icon aria-hidden="true" className="w-12 h-12 text-white/90" />
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream group-hover:text-brand-accent dark:group-hover:text-brand-accent transition-colors">
                        {lab.title}
                      </h2>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {lab.subtitle}
                      </p>
                    </div>
                    <ArrowRight aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70 group-hover:text-brand-accent group-hover:translate-x-1 transition-all" />
                  </div>

                  <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                    {lab.description}
                  </p>

                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1 text-brand-dark/70 dark:text-brand-cream/70">
                      <Clock aria-hidden="true" className="w-4 h-4" />
                      {lab.time}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${lab.bgColor} ${
                      lab.difficulty === 'Easy' ? 'text-green-700 dark:text-green-300' :
                      lab.difficulty === 'Medium' ? 'text-brand-accent dark:text-brand-accent-light' :
                      'text-red-700 dark:text-red-300'
                    }`}>
                      {lab.difficulty}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Bottom Message */}
        <div className="mt-12 text-center">
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Each lab takes about 5 minutes. Play one, play all-no pressure.
          </p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-2">
            Earn the <span className="font-medium">Lab Rat</span> badge when you complete your first lab!
          </p>
        </div>
      </div>
    </div>
  );
}
