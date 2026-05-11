/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Baby, BookOpen, Code2, Cpu, Users, Archive } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'

interface YouthProgram {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  ageGroup: string
}

function ProgramCard({ program }: { program: YouthProgram }) {
  return (
    <Link
      key={program.href}
      to={program.href}
      className="group rounded-xl border border-lsc-border bg-lsc-white p-5 transition hover:border-earth-400 hover:shadow-sm dark:border-earth-700 dark:bg-earth-800"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex rounded-lg bg-lsc-cream p-2 text-lsc-orange dark:bg-lsc-brown/40 dark:text-lsc-orange-light">
          {program.icon}
        </span>
        <span className="rounded-full bg-lsc-cream px-2.5 py-1 text-xs font-medium text-lsc-dark dark:bg-lsc-brown/50 dark:text-lsc-cream">
          {program.ageGroup}
        </span>
      </div>

      <h3 className="mt-4 font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">{program.title}</h3>
      <p className="mt-2 text-sm text-lsc-dark/75 dark:text-lsc-cream/75">{program.description}</p>

      <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light">
        Explore program
        <ArrowRight aria-hidden="true" className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </div>
    </Link>
  )
}

export default function YouthPage(): React.ReactElement {
  const { t } = useTranslation()

  const kidsPrograms: YouthProgram[] = useMemo(() => [
    {
      title: 'Homework Help',
      description: t('youth.dropInForAfterSchool'),
      href: '/youth/homework-help',
      icon: <BookOpen aria-hidden="true" className="h-5 w-5" />,
      ageGroup: t('youth.programs.homeworkHelp.ageGroup', { defaultValue: 'Grades 3-12' }),
    },
    {
      title: 'Youth Makerspace',
      description: t('youth.designBuildAndPrototypeWith'),
      href: '/youth/makerspace',
      icon: <Cpu aria-hidden="true" className="h-5 w-5" />,
      ageGroup: t('youth.programs.makerspace.ageGroup', { defaultValue: 'Ages 9-18' }),
    },
  ], [t])

  const teensPrograms: YouthProgram[] = useMemo(() => [
    {
      title: 'Coding Tracks',
      description: t('youth.beginnerToAdvancedCodingPathways'),
      href: '/youth/coding-tracks',
      icon: <Code2 aria-hidden="true" className="h-5 w-5" />,
      ageGroup: t('youth.programs.codingTracks.ageGroup', { defaultValue: 'Ages 10-18' }),
    },
    {
      title: 'Teen Tech Mentors',
      description: t('youth.getPairedWithYouthMentors'),
      href: '/youth/teen-mentors',
      icon: <Users aria-hidden="true" className="h-5 w-5" />,
      ageGroup: t('youth.programs.teenMentors.ageGroup', { defaultValue: 'Ages 12-18' }),
    },
    {
      title: 'Community Archives',
      description: t('youth.collectLocalStoriesAndPreserve'),
      href: '/youth/archives',
      icon: <Archive aria-hidden="true" className="h-5 w-5" />,
      ageGroup: t('youth.programs.archives.ageGroup', { defaultValue: 'Ages 12-18' }),
    },
  ], [t])

  return (
    <StandardPageLayout
      title="Kids & Teens"
      subtitle={t('youth.exploreYouthFocusedProgramsDesigned')}
      icon={Baby}
    >
      <section className="mb-12">
        <div className="flex items-center gap-3 mb-2">
          <Baby aria-hidden="true" className="h-6 w-6 text-lsc-orange" />
          <h2 className="font-serif text-xl md:text-2xl font-semibold text-earth-700 dark:text-lsc-cream">
            Kids (Ages 5-12)
          </h2>
        </div>
        <p className="mt-1 mb-6 text-lsc-dark/70 dark:text-lsc-cream/70">
          After-school help, hands-on making, and guided learning for younger readers.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {kidsPrograms.map((program) => (
            <ProgramCard key={program.href} program={program} />
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center gap-3 mb-2">
          <Users aria-hidden="true" className="h-6 w-6 text-lsc-orange" />
          <h2 className="font-serif text-xl md:text-2xl font-semibold text-earth-700 dark:text-lsc-cream">
            Teens (Ages 13-17)
          </h2>
        </div>
        <p className="mt-1 mb-6 text-lsc-dark/70 dark:text-lsc-cream/70">
          Code, mentor, and preserve community history with programs built for teens.
        </p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teensPrograms.map((program) => (
            <ProgramCard key={program.href} program={program} />
          ))}
        </div>
      </section>
    </StandardPageLayout>
  )
}
