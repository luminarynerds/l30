import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Code2, Cpu, Users, Archive, Sparkles } from 'lucide-react'

interface YouthProgram {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  ageGroup: string
}

const youthPrograms: YouthProgram[] = [
  {
    title: 'Homework Help',
    description: 'Drop in for after-school study support, research help, and project coaching.',
    href: '/youth/homework-help',
    icon: <BookOpen aria-hidden="true" className="h-5 w-5" />,
    ageGroup: 'Grades 3-12',
  },
  {
    title: 'Coding Tracks',
    description: 'Beginner-to-advanced coding pathways in web, game, and creative tech projects.',
    href: '/youth/coding-tracks',
    icon: <Code2 aria-hidden="true" className="h-5 w-5" />,
    ageGroup: 'Ages 10-18',
  },
  {
    title: 'Teen Tech Mentors',
    description: 'Get paired with youth mentors for one-on-one guidance and portfolio building.',
    href: '/youth/teen-mentors',
    icon: <Users aria-hidden="true" className="h-5 w-5" />,
    ageGroup: 'Ages 12-18',
  },
  {
    title: 'Youth Makerspace',
    description: 'Design, build, and prototype with hands-on tools in supervised open-lab sessions.',
    href: '/youth/makerspace',
    icon: <Cpu aria-hidden="true" className="h-5 w-5" />,
    ageGroup: 'Ages 9-18',
  },
  {
    title: 'Community Archives',
    description: 'Collect local stories and preserve community history through youth-led projects.',
    href: '/youth/archives',
    icon: <Archive aria-hidden="true" className="h-5 w-5" />,
    ageGroup: 'Ages 12-18',
  },
]

export default function YouthPage(): React.ReactElement {
  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      <section className="border-b border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-lsc-cream px-3 py-1 text-sm font-medium text-lsc-dark dark:bg-lsc-brown/50 dark:text-lsc-cream">
            <Sparkles aria-hidden="true" className="h-4 w-4 text-lsc-orange" />
            Youth at Little Schitt
          </p>
          <h1 className="mt-4 text-4xl font-bold text-lsc-dark dark:text-earth-50 md:text-5xl">
            Learn, create, and connect.
          </h1>
          <p className="mt-4 max-w-3xl text-lg text-lsc-dark/80 dark:text-lsc-cream/80">
            Explore youth-focused programs designed for homework support, digital skills, creative making,
            and community leadership.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 md:py-12">
        <h2 className="text-2xl font-semibold text-lsc-dark dark:text-earth-50">Featured youth pathways</h2>
        <p className="mt-2 text-lsc-dark/70 dark:text-lsc-cream/70">
          Every program is free with a library card and led by staff who specialize in youth learning.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {youthPrograms.map((program) => (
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

              <h3 className="mt-4 text-lg font-semibold text-lsc-dark dark:text-earth-50">{program.title}</h3>
              <p className="mt-2 text-sm text-lsc-dark/75 dark:text-lsc-cream/75">{program.description}</p>

              <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light">
                Explore program
                <ArrowRight aria-hidden="true" className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
