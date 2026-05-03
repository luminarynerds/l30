import { Sparkles } from 'lucide-react'

interface StatsHeaderProps {
  token: string
}

// Placeholder — to be enhanced with real quick-stats cards.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function StatsHeader(_props: StatsHeaderProps): React.ReactElement {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-2">
        <Sparkles aria-hidden="true" className="w-8 h-8 text-lsc-orange" />
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Marketing Hub
        </h1>
      </div>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
        Create marketing materials with AI assistance using your library programs, events, and campaigns.
      </p>
    </div>
  )
}
