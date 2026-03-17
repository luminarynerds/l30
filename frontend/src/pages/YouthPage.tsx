import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Baby, BookOpen, Code2, Cpu, Users, Archive, Sparkles } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'

interface YouthProgram {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  ageGroup: string
}

export default function YouthPage(): React.ReactElement {
  const { t } = useTranslation()
  const youthPrograms: YouthProgram[] = useMemo(() => [
    {
      title: 'Homework Help',
      description: t('youth.dropInForAfterSchool'),
      href: '/youth/homework-help',
      icon: <BookOpen aria-hidden="true" className="h-5 w-5" />,
      ageGroup: 'Grades 3-12',
    },
    {
      title: 'Coding Tracks',
      description: t('youth.beginnerToAdvancedCodingPathways'),
      href: '/youth/coding-tracks',
      icon: <Code2 aria-hidden="true" className="h-5 w-5" />,
      ageGroup: 'Ages 10-18',
    },
    {
      title: 'Teen Tech Mentors',
      description: t('youth.getPairedWithYouthMentors'),
      href: '/youth/teen-mentors',
      icon: <Users aria-hidden="true" className="h-5 w-5" />,
      ageGroup: 'Ages 12-18',
    },
    {
      title: 'Youth Makerspace',
      description: t('youth.designBuildAndPrototypeWith'),
      href: '/youth/makerspace',
      icon: <Cpu aria-hidden="true" className="h-5 w-5" />,
      ageGroup: 'Ages 9-18',
    },
    {
      title: 'Community Archives',
      description: t('youth.collectLocalStoriesAndPreserve'),
      href: '/youth/archives',
      icon: <Archive aria-hidden="true" className="h-5 w-5" />,
      ageGroup: 'Ages 12-18',
    },
  ], [t])
  return (
    <StandardPageLayout
      title="Kids & Teens"
      subtitle={t('youth.exploreYouthFocusedProgramsDesigned')}
      icon={Baby}
    >
      <section>
        <h2 className="text-xl md:text-2xl font-semibold text-earth-700 dark:text-brand-cream">Featured youth pathways</h2>
        <p className="mt-2 text-brand-dark/70 dark:text-brand-cream/70">
          Every program is free with a library card and led by staff who specialize in youth learning.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {youthPrograms.map((program) => (
            <Link
              key={program.href}
              to={program.href}
              className="group rounded-xl border border-brand-border bg-brand-white p-5 transition hover:border-earth-400 hover:shadow-sm dark:border-earth-700 dark:bg-earth-800"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex rounded-lg bg-brand-cream p-2 text-brand-accent dark:bg-brand-surface/40 dark:text-brand-accent-light">
                  {program.icon}
                </span>
                <span className="rounded-full bg-brand-cream px-2.5 py-1 text-xs font-medium text-brand-dark dark:bg-brand-surface/50 dark:text-brand-cream">
                  {program.ageGroup}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold text-brand-dark dark:text-earth-50">{program.title}</h3>
              <p className="mt-2 text-sm text-brand-dark/75 dark:text-brand-cream/75">{program.description}</p>

              <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand-accent dark:text-brand-accent-light">
                Explore program
                <ArrowRight aria-hidden="true" className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </StandardPageLayout>
  )
}
