import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import type { ReadingMilestone } from '@/api/domains/content/reading-milestones-api'
import { t } from '@/i18n'

interface ConfettiCelebrationProps {
  milestone: ReadingMilestone | null
}

/** Lightweight CSS confetti — respects prefers-reduced-motion. */
export default function ConfettiCelebration({ milestone }: ConfettiCelebrationProps) {
  const [visible, setVisible] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (!milestone) return
    if (prefersReducedMotion) {
      toast.success(t('toast.shelf.title', { title: milestone.title }))
      return
    }
    setVisible(true)
    const timer = setTimeout(() => setVisible(false), 3000)
    return () => clearTimeout(timer)
  }, [milestone, prefersReducedMotion])

  if (!visible || !milestone) return null

  // Generate confetti pieces
  const pieces = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 0.5}s`,
    color: ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899'][i % 6],
    size: 6 + Math.random() * 6,
  }))

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      aria-live="polite"
      aria-label={`Celebration: ${milestone.title}`}
    >
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute animate-confetti-fall"
          style={{
            left: p.left,
            top: '-10px',
            animationDelay: p.delay,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
          }}
        />
      ))}

      {/* Inline keyframes */}
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
        .animate-confetti-fall {
          animation: confetti-fall 2.5s ease-in forwards;
        }
      `}</style>
    </div>
  )
}
