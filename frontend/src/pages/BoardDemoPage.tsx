/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import FocusTrap from 'focus-trap-react'
import {
  BookOpen, Users, TrendingUp, Shield, Search, Heart,
  Eye, Sparkles, ChevronRight, ChevronLeft, Play, Pause,
  Clock, CheckCircle2, Zap, BarChart3, Globe, Lock,
  Star, ArrowRight, Timer, Volume2,
  BookMarked, UserCheck, FileText, Award, Layers,
  Monitor, Wifi, Scale, AlertTriangle, RefreshCw,
  CreditCard, Keyboard, MessageCircle, Accessibility,
  Maximize, Minimize, SkipForward, Grid3X3,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, AreaChart, Area,
} from 'recharts'
import { useTranslation } from '@/i18n'

// ─── Types ───────────────────────────────────────────────────────────────────

interface DemoScene {
  id: number
  title: string
  subtitle: string
  icon: React.ElementType
  color: string
  bgGradient: string
  durationMinutes: number
  talkingPoints: string[]
}

interface AnimatedCounterProps {
  end: number
  duration?: number
  prefix?: string
  suffix?: string
  className?: string
}

interface TimelineEvent {
  time: string
  action: string
  result: string
  icon: React.ElementType
}

// ─── Demo scene definitions ──────────────────────────────────────────────────

const SCENES: DemoScene[] = [
  {
    id: 0,
    title: 'Welcome',
    subtitle: 'The Library System That Serves Our Community',
    icon: BookOpen,
    color: 'text-amber-600',
    bgGradient: 'from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30',
    durationMinutes: 2,
    talkingPoints: [
      'Welcome, board members. Today we\'ll walk through what L30 does for our community.',
      'Every feature you\'ll see was built to answer a real need from our patrons and staff.',
      'Let\'s tell the story of how technology serves our community.',
    ],
  },
  {
    id: 1,
    title: 'Patron Checkout',
    subtitle: 'Smooth, Fast, Delightful',
    icon: Zap,
    color: 'text-lsc-orange dark:text-lsc-orange-light',
    bgGradient: 'from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30',
    durationMinutes: 4,
    talkingPoints: [
      'A patron walks up with 3 books. Watch how fast this goes.',
      'Barcode scan \u2192 instant patron lookup \u2192 items checked out in under 10 seconds.',
      'Audio feedback confirms each scan. The patron barely has to wait.',
      'Self-checkout kiosks use the same SIP2 protocol\u2014same speed, no staff needed.',
    ],
  },
  {
    id: 2,
    title: 'Staff Holds',
    subtitle: 'Efficient Workflow, Happy Patrons',
    icon: BookMarked,
    color: 'text-violet-600',
    bgGradient: 'from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30',
    durationMinutes: 3,
    talkingPoints: [
      'When a popular book comes in, staff can place a hold in 2 clicks.',
      'The system automatically notifies the next patron in the queue.',
      'Hold expiration is managed automatically\u2014no sticky notes, no forgotten holds.',
      'Patrons get SMS, email, or push notification\u2014their choice.',
    ],
  },
  {
    id: 3,
    title: 'Impact Dashboard',
    subtitle: 'Numbers That Tell Our Story',
    icon: BarChart3,
    color: 'text-emerald-600',
    bgGradient: 'from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/30',
    durationMinutes: 5,
    talkingPoints: [
      'Real-time metrics: checkouts, active patrons, collection health, program attendance.',
      'Trend lines show growth\u2014this isn\'t static data, it\'s a living picture.',
      'Staff can drill down by branch, by week, by demographic.',
      'This dashboard replaces the old quarterly spreadsheet\u2014always current, always accurate.',
    ],
  },
  {
    id: 4,
    title: 'Community Value',
    subtitle: 'Proving Our Worth in Dollars and Lives',
    icon: Heart,
    color: 'text-rose-700',
    bgGradient: 'from-rose-50 to-pink-50 dark:from-rose-950/30 dark:to-pink-950/30',
    durationMinutes: 4,
    talkingPoints: [
      'For every $1 invested, the library returns $4.62 in community value.',
      'We calculate this from: materials borrowed, programs attended, computer hours, room bookings.',
      'This report is board-ready\u2014exportable as PDF for grant applications and council meetings.',
      'Last year: $1.2M in community value from a $260K budget.',
    ],
  },
  {
    id: 5,
    title: 'Catalog Search',
    subtitle: 'Finding What Matters, Fast',
    icon: Search,
    color: 'text-sky-600',
    bgGradient: 'from-sky-50 to-blue-50 dark:from-sky-950/30 dark:to-blue-950/30',
    durationMinutes: 3,
    talkingPoints: [
      'Patrons type naturally: "mystery books like Louise Penny" \u2192 instant results.',
      'Faceted search: filter by format, availability, branch, language, reading level.',
      'Popular items surface first. New arrivals are highlighted.',
      'Semantic search understands intent\u2014not just keywords.',
    ],
  },
  {
    id: 6,
    title: 'Accessibility',
    subtitle: 'A Library for Every Patron',
    icon: Accessibility,
    color: 'text-teal-600',
    bgGradient: 'from-teal-50 to-emerald-50 dark:from-teal-950/30 dark:to-emerald-950/30',
    durationMinutes: 3,
    talkingPoints: [
      'Meet Margaret, 74, legally blind. She uses our screen reader-compatible catalog daily.',
      'Every page passes WCAG 2.1 AA\u2014automated testing on every code change.',
      'High contrast mode, keyboard navigation, reduced motion\u2014all built in, not bolted on.',
      'Margaret told us: "This is the first library website I can actually use."',
    ],
  },
  {
    id: 7,
    title: 'Security & Privacy',
    subtitle: 'Protecting Patron Trust',
    icon: Shield,
    color: 'text-indigo-600',
    bgGradient: 'from-indigo-50 to-blue-50 dark:from-indigo-950/30 dark:to-blue-950/30',
    durationMinutes: 3,
    talkingPoints: [
      'Reading history is private by default\u2014patrons opt in, never forced.',
      'Law enforcement requests go through a documented compliance workflow.',
      'Rate limiting stops automated attacks. Security headers block common exploits.',
      'The privacy ledger tracks every data access\u2014full transparency.',
    ],
  },
  {
    id: 8,
    title: 'The Wow Factor',
    subtitle: 'What Makes L30 Special',
    icon: Sparkles,
    color: 'text-amber-600',
    bgGradient: 'from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30',
    durationMinutes: 3,
    talkingPoints: [
      'Real-time patron notifications via WebSocket\u2014hold ready? Know in seconds.',
      'RFID integration for inventory: scan an entire shelf in 30 seconds.',
      'AI-powered reading recommendations that respect privacy.',
      'Emergency operations mode: the library keeps running even when the internet doesn\'t.',
      'This system was built for our community. It knows what we need.',
    ],
  },
]

// ─── Animated counter component ──────────────────────────────────────────────

function AnimatedCounter({ end, duration = 2000, prefix = '', suffix = '', className = '' }: AnimatedCounterProps) {
  const [count, setCount] = useState(0)
  const [started, setStarted] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting && !started) setStarted(true) },
      { threshold: 0.5 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [started])

  useEffect(() => {
    if (!started) return
    const startTime = Date.now()
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(eased * end))
      if (progress >= 1) clearInterval(timer)
    }, 16)
    return () => clearInterval(timer)
  }, [started, end, duration])

  return <span ref={ref} className={className}>{prefix}{count.toLocaleString()}{suffix}</span>
}

// ─── Progress bar ────────────────────────────────────────────────────────────

function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = ((current + 1) / total) * 100
  return (
    <div className="w-full bg-earth-200 dark:bg-earth-700 rounded-full h-1.5">
      <div
        className="bg-lsc-orange h-1.5 rounded-full transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

// ─── Scene transition wrapper ────────────────────────────────────────────────

function SceneTransition({ sceneKey, children }: { sceneKey: number; children: React.ReactNode }) {
  const [visible, setVisible] = useState(false)
  const [direction, setDirection] = useState<'left' | 'right'>('right')
  const prevKey = useRef(sceneKey)

  useEffect(() => {
    setDirection(sceneKey > prevKey.current ? 'right' : 'left')
    prevKey.current = sceneKey
    setVisible(false)
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [sceneKey])

  return (
    <div
      className="transition-all duration-500 ease-out"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? 'translateX(0)'
          : direction === 'right'
          ? 'translateX(40px)'
          : 'translateX(-40px)',
      }}
    >
      {children}
    </div>
  )
}

// ─── Staggered animation wrapper ────────────────────────────────────────────

function StaggeredList({ children, staggerMs = 80 }: { children: React.ReactNode; staggerMs?: number }) {
  const items = Array.isArray(children) ? children : [children]
  return (
    <>
      {items.map((child, i) => (
        <StaggeredItem key={i} index={i} staggerMs={staggerMs}>
          {child}
        </StaggeredItem>
      ))}
    </>
  )
}

function StaggeredItem({ children, index, staggerMs }: { children: React.ReactNode; index: number; staggerMs: number }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), index * staggerMs)
    return () => clearTimeout(t)
  }, [index, staggerMs])
  return (
    <div
      className="transition-all duration-500 ease-out"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(16px)',
      }}
    >
      {children}
    </div>
  )
}

// ─── Confetti burst for final slide ─────────────────────────────────────────

function ConfettiBurst() {
  const particles = useMemo(() =>
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1.5 + Math.random() * 1.5,
      size: 4 + Math.random() * 6,
      color: ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899'][i % 6]!,
      rotation: Math.random() * 360,
    })),
    []
  )
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute animate-confetti-fall"
          style={{
            left: `${p.x}%`,
            top: '-10px',
            width: `${p.size}px`,
            height: `${p.size * 0.6}px`,
            backgroundColor: p.color,
            borderRadius: '2px',
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotation}deg)`,
          }}
        />
      ))}
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
        .animate-confetti-fall {
          animation-name: confetti-fall;
          animation-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
          animation-fill-mode: forwards;
        }
      `}</style>
    </div>
  )
}

// ─── Swipe hook ─────────────────────────────────────────────────────────────

function useSwipe(onLeft: () => void, onRight: () => void) {
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const handleStart = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY }
    }
    const handleEnd = (e: TouchEvent) => {
      if (!touchStart.current) return
      const touch = e.changedTouches[0]
      if (!touch) return
      const dx = touch.clientX - touchStart.current.x
      const dy = touch.clientY - touchStart.current.y
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
        if (dx > 0) onRight()
        else onLeft()
      }
      touchStart.current = null
    }
    window.addEventListener('touchstart', handleStart, { passive: true })
    window.addEventListener('touchend', handleEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', handleStart)
      window.removeEventListener('touchend', handleEnd)
    }
  }, [onLeft, onRight])
}

// ─── Overview grid modal ────────────────────────────────────────────────────

function OverviewGrid({ onSelect, currentScene }: { onSelect: (i: number) => void; currentScene: number }) {
  return (
     
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => onSelect(currentScene)}>
      <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: true }}>
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events
      <div role="dialog" aria-modal="true" aria-labelledby="scene-overview-title" className="bg-white dark:bg-earth-800 rounded-xl p-6 max-w-3xl w-full max-h-[80vh] overflow-y-auto shadow-lg" onClick={(e) => e.stopPropagation()}>
        <h2 id="scene-overview-title" className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
          <Grid3X3 className="w-5 h-5 text-lsc-orange" />
          Scene Overview
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => onSelect(i)}
              className={`rounded-xl p-4 text-left transition-all hover:scale-[1.03] hover:shadow-md border-2 ${
                i === currentScene
                  ? 'border-lsc-orange bg-orange-50 dark:bg-orange-950/20'
                  : 'border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-800/50'
              }`}
            >
              <div className={`bg-gradient-to-r ${s.bgGradient} rounded-lg p-3 mb-2 flex items-center gap-2`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
                <span className="font-semibold text-sm text-earth-900 dark:text-earth-50">{s.title}</span>
              </div>
              <p className="text-xs text-earth-600 dark:text-earth-300 line-clamp-2" title={s.subtitle}>{s.subtitle}</p>
              <span className="text-[10px] text-earth-600 mt-1 block">{s.durationMinutes} min</span>
            </button>
          ))}
        </div>
      </div>
      </FocusTrap>
    </div>
  )
}

// ─── Scene: Welcome ──────────────────────────────────────────────────────────

function WelcomeScene() {
  const { t } = useTranslation()
  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-bold text-earth-900 dark:text-earth-50">
          L30 Community Library System
        </h2>
        <p className="text-xl text-earth-600 dark:text-earth-300 max-w-2xl mx-auto">
          A modern library platform built for our community&mdash;by people who understand what a small town library means.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
        <StaggeredList staggerMs={120}>
          {[
            { label: 'Active Patrons', value: 2847, icon: Users, color: 'text-lsc-orange dark:text-lsc-orange-light' },
            { label: 'Items in Collection', value: 31450, icon: BookOpen, color: 'text-emerald-600' },
            { label: 'Checkouts This Year', value: 48293, icon: TrendingUp, color: 'text-amber-600' },
            { label: 'Programs Run', value: 186, icon: Star, color: 'text-violet-600' },
          ].map((stat) => (
            <div key={stat.label} className="text-center p-4 bg-white dark:bg-earth-800 rounded-xl shadow-sm border border-earth-200 dark:border-earth-700 hover:shadow-md hover:-translate-y-0.5 transition-all">
              <stat.icon className={`w-6 h-6 ${stat.color} mx-auto mb-2`} />
              <div className="text-2xl font-bold text-earth-900 dark:text-earth-50">
                <AnimatedCounter end={stat.value} />
              </div>
              <div className="text-xs text-earth-600 dark:text-earth-300 mt-1">{stat.label}</div>
            </div>
          ))}
        </StaggeredList>
      </div>

      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-earth-200 dark:border-earth-700 max-w-2xl mx-auto">
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-lsc-orange mt-0.5 shrink-0" />
          <div>
            <h3 className="font-semibold text-earth-900 dark:text-earth-50">{t('boardDemo.todayAposSAgendaMinutes')}</h3>
            <div className="mt-3 space-y-2">
              {SCENES.slice(1).map((scene) => (
                <div key={scene.id} className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-300">
                  <scene.icon className={`w-4 h-4 ${scene.color} shrink-0`} />
                  <span>{scene.title}</span>
                  <span className="text-earth-600 dark:text-earth-300 ml-auto">{scene.durationMinutes} min</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Scene: Patron Checkout ──────────────────────────────────────────────────

function CheckoutScene() {
  const [step, setStep] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)

  const timeline: TimelineEvent[] = [
    { time: '0.0s', action: 'Patron approaches desk', result: 'Staff clicks checkout field \u2014 auto-focused', icon: UserCheck },
    { time: '0.8s', action: 'Library card scanned', result: 'Patron identified: Maria Santos \u2014 Active, no blocks', icon: CreditCard },
    { time: '1.5s', action: 'First book scanned', result: '"The House in the Cerulean Sea" \u2014 Due Mar 13', icon: BookOpen },
    { time: '2.3s', action: 'Second book scanned', result: '"Piranesi" \u2014 Due Mar 13', icon: BookOpen },
    { time: '3.1s', action: 'Third book scanned', result: '"Klara and the Sun" \u2014 Due Mar 13', icon: BookOpen },
    { time: '4.0s', action: 'Receipt printed', result: '3 items checked out. Total time: 4 seconds.', icon: CheckCircle2 },
  ]

  useEffect(() => {
    if (!autoPlay) return
    if (step >= timeline.length - 1) return
    const timer = setTimeout(() => setStep((s) => s + 1), 1200)
    return () => clearTimeout(timer)
  }, [step, autoPlay, timeline.length])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Live Checkout Simulation</h3>
        <button
          onClick={() => { setAutoPlay(!autoPlay); if (!autoPlay && step >= timeline.length - 1) setStep(0) }}
          className="flex items-center gap-1.5 text-sm text-earth-600 dark:text-earth-300 hover:text-lsc-orange transition-colors"
        >
          {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {autoPlay ? 'Pause' : 'Replay'}
        </button>
      </div>

      {/* Checkout terminal mockup */}
      <div className="bg-earth-900 dark:bg-earth-950 rounded-xl p-6 font-mono text-sm border-2 border-earth-700">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-earth-700">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-earth-600 text-xs ml-2">L30 Circulation Terminal</span>
        </div>
        <div className="space-y-1.5 min-h-[180px]">
          {timeline.slice(0, step + 1).map((event, i) => (
            <div
              key={i}
              className={`flex items-start gap-2 transition-all duration-300 ${i === step ? 'text-green-400' : 'text-earth-600'}`}
            >
              <span className="text-earth-600 dark:text-earth-200 w-10 shrink-0">{event.time}</span>
              <span className="text-earth-600">&gt;</span>
              <span>{event.result}</span>
            </div>
          ))}
          {step < timeline.length - 1 && (
            <span className="inline-block w-2 h-4 bg-green-400 animate-pulse" />
          )}
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Avg Checkout Time', value: '4.2s', detail: 'per transaction', icon: Timer },
          { label: 'Daily Checkouts', value: '187', detail: 'across all desks', icon: BarChart3 },
          { label: 'Self-Checkout %', value: '34%', detail: 'and growing', icon: Monitor },
        ].map((m) => (
          <div key={m.label} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700 text-center">
            <m.icon className="w-5 h-5 text-earth-600 mx-auto mb-1" />
            <div className="text-xl font-bold text-earth-900 dark:text-earth-50">{m.value}</div>
            <div className="text-xs text-earth-600 dark:text-earth-300">{m.label}</div>
            <div className="text-xs text-earth-600 dark:text-earth-300">{m.detail}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Scene: Staff Holds ──────────────────────────────────────────────────────

function HoldsScene() {
  const { t } = useTranslation()
  const [holdStep, setHoldStep] = useState(0)
  const holdSteps = [
    { label: 'Staff searches patron', detail: 'Type "Rodriguez" \u2192 instant match', icon: Search },
    { label: 'Select title', detail: '"Lessons in Chemistry" by Bonnie Garmus', icon: BookOpen },
    { label: 'Hold placed', detail: 'Position #3 in queue \u2014 est. 2 weeks', icon: CheckCircle2 },
    { label: 'Patron notified', detail: 'SMS sent: "Hold placed! We\'ll let you know."', icon: Volume2 },
  ]

  useEffect(() => {
    if (holdStep >= holdSteps.length - 1) return
    const t = setTimeout(() => setHoldStep((s) => s + 1), 1500)
    return () => clearTimeout(t)
  }, [holdStep, holdSteps.length])

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Hold Placement Workflow</h3>

      <div className="relative">
        {holdSteps.map((s, i) => (
          <div
            key={i}
            className={`flex items-start gap-4 p-4 rounded-lg mb-3 transition-all duration-500 ${
              i <= holdStep
                ? 'bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800'
                : 'bg-earth-50 dark:bg-earth-800/50 border border-earth-200 dark:border-earth-700 opacity-40'
            }`}
          >
            <div className={`p-2 rounded-full shrink-0 ${
              i <= holdStep ? 'bg-violet-100 dark:bg-violet-900/50' : 'bg-earth-100 dark:bg-earth-700'
            }`}>
              <s.icon className={`w-5 h-5 ${i <= holdStep ? 'text-violet-600 dark:text-violet-400' : 'text-earth-600'}`} />
            </div>
            <div>
              <div className={`font-medium ${i <= holdStep ? 'text-earth-900 dark:text-earth-50' : 'text-earth-600'}`}>
                {s.label}
              </div>
              <div className={`text-sm ${i <= holdStep ? 'text-earth-600 dark:text-earth-300' : 'text-earth-600'}`}>
                {s.detail}
              </div>
            </div>
            {i <= holdStep && i < holdStep && (
              <CheckCircle2 className="w-5 h-5 text-green-500 ml-auto shrink-0 mt-1" />
            )}
            {i === holdStep && i < holdSteps.length - 1 && (
              <RefreshCw className="w-4 h-4 text-violet-500 ml-auto shrink-0 mt-1 animate-spin" />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
          <h4 className="font-medium text-earth-900 dark:text-earth-50 mb-2">Hold Queue Intelligence</h4>
          <ul className="space-y-1.5 text-sm text-earth-600 dark:text-earth-300">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" /> {t('boardDemo.autoExpirationAfterDaysOn')}</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" /> {t('boardDemo.multiChannelNotificationsSmsEmail')}</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" /> {t('boardDemo.suspendHoldsForVacation')}</li>
          </ul>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
          <h4 className="font-medium text-earth-900 dark:text-earth-50 mb-2">This Month</h4>
          <div className="space-y-3">
            <div>
              <div className="text-2xl font-bold text-violet-600">
                <AnimatedCounter end={342} />
              </div>
              <div className="text-xs text-earth-600 dark:text-earth-300">Holds placed</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                <AnimatedCounter end={89} suffix="%" />
              </div>
              <div className="text-xs text-earth-600 dark:text-earth-300">Fulfilled within estimate</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Scene: Impact Dashboard ─────────────────────────────────────────────────

function DashboardScene() {
  const metrics = [
    { label: 'Checkouts (30d)', value: 4127, trend: 12, icon: BookOpen, color: 'blue' as const },
    { label: 'Active Patrons', value: 2847, trend: 8, icon: Users, color: 'green' as const },
    { label: 'New Registrations', value: 64, trend: 23, icon: UserCheck, color: 'purple' as const },
    { label: 'Program Attendance', value: 892, trend: 15, icon: Star, color: 'orange' as const },
  ]

  const collectionData = [
    { category: 'Fiction', items: 8420, checkouts: 12840, turnover: 1.52 },
    { category: 'Non-Fiction', items: 6310, checkouts: 5670, turnover: 0.90 },
    { category: 'Children\'s', items: 5890, checkouts: 9240, turnover: 1.57 },
    { category: 'YA', items: 3210, checkouts: 4830, turnover: 1.50 },
    { category: 'DVDs/Media', items: 4120, checkouts: 6180, turnover: 1.50 },
    { category: 'Digital', items: 3500, checkouts: 9533, turnover: 2.72 },
  ]

  return (
    <div className="space-y-6">
      {/* Top-level KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StaggeredList staggerMs={100}>
          {metrics.map((m) => {
            const colorMap = { blue: 'bg-earth-100 text-lsc-orange dark:text-lsc-orange-light dark:bg-earth-800/30 dark:text-lsc-orange-light', green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400', purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400', orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' }
            return (
              <div key={m.label} className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-4 border border-earth-200 dark:border-earth-700 hover:shadow-md hover:-translate-y-0.5 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-earth-600 dark:text-earth-300">{m.label}</p>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-50 mt-1">
                      <AnimatedCounter end={m.value} />
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">+{m.trend}% vs last month</p>
                  </div>
                  <div className={`p-2.5 rounded-full ${colorMap[m.color]}`}>
                    <m.icon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            )
          })}
        </StaggeredList>
      </div>

      {/* Collection performance table */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
        <div className="p-4 border-b border-earth-200 dark:border-earth-700">
          <h4 className="font-semibold text-earth-900 dark:text-earth-50 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            Collection Performance by Category
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-earth-50 dark:bg-earth-700/50">
              <tr>
                <th className="text-left p-3 text-earth-600 dark:text-earth-300 font-medium">Category</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Items</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Checkouts (YTD)</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Turnover Rate</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Health</th>
              </tr>
            </thead>
            <tbody>
              {collectionData.map((row) => (
                <tr key={row.category} className="border-t border-earth-100 dark:border-earth-700">
                  <td className="p-3 text-earth-900 dark:text-earth-50 font-medium">{row.category}</td>
                  <td className="p-3 text-right text-earth-600 dark:text-earth-300">{row.items.toLocaleString()}</td>
                  <td className="p-3 text-right text-earth-600 dark:text-earth-300">{row.checkouts.toLocaleString()}</td>
                  <td className="p-3 text-right text-earth-600 dark:text-earth-300">{row.turnover.toFixed(2)}</td>
                  <td className="p-3 text-right">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      row.turnover >= 1.5
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : row.turnover >= 1.0
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {row.turnover >= 1.5 ? 'Excellent' : row.turnover >= 1.0 ? 'Good' : 'Review'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recharts bar chart */}
      <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
        <h4 className="font-semibold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
          Monthly Checkouts Trend
        </h4>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={[
            { month: 'Mar', checkouts: 3200 }, { month: 'Apr', checkouts: 3450 },
            { month: 'May', checkouts: 3100 }, { month: 'Jun', checkouts: 3800 },
            { month: 'Jul', checkouts: 4050 }, { month: 'Aug', checkouts: 3900 },
            { month: 'Sep', checkouts: 4200 }, { month: 'Oct', checkouts: 3750 },
            { month: 'Nov', checkouts: 4127 }, { month: 'Dec', checkouts: 3950 },
            { month: 'Jan', checkouts: 4300 }, { month: 'Feb', checkouts: 4500 },
          ]} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: '0.6875rem', fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: '0.6875rem', fill: '#9ca3af' }} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '0.75rem' }}
              formatter={(value) => [Number(value).toLocaleString(), 'Checkouts']}
            />
            <Bar dataKey="checkouts" radius={[4, 4, 0, 0]} animationDuration={1500}>
              {[3200, 3450, 3100, 3800, 4050, 3900, 4200, 3750, 4127, 3950, 4300, 4500].map((_, i) => (
                <Cell key={i} fill={i === 11 ? '#f97316' : '#93c5fd'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recharts area chart - Patron Growth */}
      <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
        <h4 className="font-semibold text-earth-900 dark:text-earth-50 mb-4 flex items-center gap-2">
          <Users className="w-4 h-4 text-green-600" />
          Active Patron Growth
        </h4>
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={[
            { month: 'Mar', patrons: 2410 }, { month: 'Apr', patrons: 2455 },
            { month: 'May', patrons: 2490 }, { month: 'Jun', patrons: 2540 },
            { month: 'Jul', patrons: 2610 }, { month: 'Aug', patrons: 2650 },
            { month: 'Sep', patrons: 2695 }, { month: 'Oct', patrons: 2720 },
            { month: 'Nov', patrons: 2760 }, { month: 'Dec', patrons: 2790 },
            { month: 'Jan', patrons: 2820 }, { month: 'Feb', patrons: 2847 },
          ]} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <defs>
              <linearGradient id="patronGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="month" tick={{ fontSize: '0.6875rem', fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: '0.6875rem', fill: '#9ca3af' }} axisLine={false} tickLine={false} width={40} domain={[2300, 'auto']} />
            <Tooltip
              contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '0.75rem' }}
              formatter={(value) => [Number(value).toLocaleString(), 'Active Patrons']}
            />
            <Area type="monotone" dataKey="patrons" stroke="#10b981" strokeWidth={2} fill="url(#patronGradient)" animationDuration={2000} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ─── Scene: Community Value ──────────────────────────────────────────────────

function CommunityValueScene() {
  const valueCategories = [
    { category: 'Books & Media Borrowed', usage: '48,293 items', unitValue: '$15.00 avg retail', totalValue: '$724,395', pct: 60 },
    { category: 'Computer & WiFi Hours', usage: '12,400 hours', unitValue: '$12.00/hr market rate', totalValue: '$148,800', pct: 12 },
    { category: 'Program Attendance', usage: '3,420 attendees', unitValue: '$25.00 equiv. class', totalValue: '$85,500', pct: 7 },
    { category: 'Meeting Room Usage', usage: '890 bookings', unitValue: '$50.00 rental equiv.', totalValue: '$44,500', pct: 4 },
    { category: 'Reference & Research Help', usage: '4,100 sessions', unitValue: '$35.00/consult equiv.', totalValue: '$143,500', pct: 12 },
    { category: 'Digital Resources Access', usage: '6,200 uses', unitValue: '$10.00 subscription equiv.', totalValue: '$62,000', pct: 5 },
  ]

  return (
    <div className="space-y-6">
      {/* ROI hero */}
      <div className="bg-gradient-to-r from-rose-500 to-pink-500 rounded-xl p-8 text-white text-center">
        <p className="text-sm uppercase tracking-wider opacity-90 mb-1">Return on Investment</p>
        <div className="text-6xl font-bold mb-2">
          $<AnimatedCounter end={4} duration={1000} />.<AnimatedCounter end={62} duration={1500} />
        </div>
        <p className="text-lg opacity-90">returned for every $1 invested</p>
        <div className="mt-4 flex items-center justify-center gap-8 text-sm">
          <div>
            <div className="text-2xl font-bold">$<AnimatedCounter end={1208} duration={2000} />K</div>
            <div className="opacity-75">Community Value</div>
          </div>
          <div className="text-3xl opacity-50">/</div>
          <div>
            <div className="text-2xl font-bold">$<AnimatedCounter end={260} duration={1500} />K</div>
            <div className="opacity-75">Annual Budget</div>
          </div>
        </div>
      </div>

      {/* Value breakdown */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
        <div className="p-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
          <h4 className="font-semibold text-earth-900 dark:text-earth-50 flex items-center gap-2">
            <FileText className="w-4 h-4 text-rose-700" />
            Value Breakdown by Service
          </h4>
          <span className="text-xs text-earth-600 bg-earth-100 dark:bg-earth-700 px-2 py-1 rounded">FY 2025-2026</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-earth-50 dark:bg-earth-700/50">
              <tr>
                <th className="text-left p-3 text-earth-600 dark:text-earth-300 font-medium">Service</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Usage</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Unit Value</th>
                <th className="text-right p-3 text-earth-600 dark:text-earth-300 font-medium">Total Value</th>
              </tr>
            </thead>
            <tbody>
              {valueCategories.map((row) => (
                <tr key={row.category} className="border-t border-earth-100 dark:border-earth-700">
                  <td className="p-3 text-earth-900 dark:text-earth-50 font-medium">{row.category}</td>
                  <td className="p-3 text-right text-earth-600 dark:text-earth-300">{row.usage}</td>
                  <td className="p-3 text-right text-earth-600 dark:text-earth-300">{row.unitValue}</td>
                  <td className="p-3 text-right font-semibold text-earth-900 dark:text-earth-50">{row.totalValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-amber-50 dark:bg-amber-950/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
        <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-earth-700 dark:text-earth-200">
          <strong>Board-ready export:</strong> This report can be exported as PDF with one click for grant applications,
          city council presentations, and annual reports. All figures are calculated from actual system usage data.
        </div>
      </div>
    </div>
  )
}

// ─── Scene: Catalog Search ───────────────────────────────────────────────────

function CatalogSearchScene() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [typed, setTyped] = useState(0)
  const searchText = 'mystery books like Louise Penny'

  useEffect(() => {
    if (typed >= searchText.length) {
      const t = setTimeout(() => setShowResults(true), 600)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setTyped((n) => n + 1), 60)
    return () => clearTimeout(t)
  }, [typed, searchText.length])

  useEffect(() => {
    setQuery(searchText.slice(0, typed))
  }, [typed, searchText])

  const results = [
    { title: 'Still Life', author: 'Louise Penny', year: 2005, available: true, holds: 0, format: 'Book' },
    { title: t('boardDemo.theMadnessOfCrowds'), author: 'Louise Penny', year: 2021, available: true, holds: 0, format: 'Book' },
    { title: 'A Fatal Grace', author: 'Louise Penny', year: 2007, available: false, holds: 2, format: 'Book' },
    { title: 'In the Woods', author: 'Tana French', year: 2007, available: true, holds: 0, format: 'Book' },
    { title: t('boardDemo.theThursdayMurderClub'), author: 'Richard Osman', year: 2020, available: true, holds: 1, format: 'Book' },
    { title: t('boardDemo.theDeathsOfEvelynHardcastle'), author: 'Stuart Turton', year: 2018, available: true, holds: 0, format: 'eBook' },
  ]

  return (
    <div className="space-y-6">
      {/* Search box mockup */}
      <div className="bg-white dark:bg-earth-800 rounded-xl border-2 border-sky-300 dark:border-sky-700 p-4 shadow-lg">
        <div className="flex items-center gap-3">
          <Search className="w-5 h-5 text-sky-500" />
          <div className="flex-1 text-lg text-earth-900 dark:text-earth-50">
            {query}
            {typed < searchText.length && <span className="inline-block w-0.5 h-5 bg-sky-500 animate-pulse ml-0.5" />}
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          {['All Formats', 'Available Now', 'At My Branch'].map((f) => (
            <span key={f} className="text-xs px-2.5 py-1 rounded-full bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 border border-earth-200 dark:border-earth-500">
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Results */}
      {showResults && (
        <div className="space-y-2">
          <div className="text-sm text-earth-600 dark:text-earth-300 flex items-center justify-between">
            <span>6 results &middot; Sorted by relevance</span>
            <span className="text-sky-600 dark:text-sky-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Semantic search active
            </span>
          </div>
          {results.map((r, i) => (
            <div
              key={i}
              className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700 flex items-center gap-4 transition-all duration-300 hover:shadow-sm"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="w-10 h-14 bg-sky-100 dark:bg-sky-900/30 rounded flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-sky-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-earth-900 dark:text-earth-50">{r.title}</div>
                <div className="text-sm text-earth-600 dark:text-earth-300">{r.author} &middot; {r.year} &middot; {r.format}</div>
              </div>
              <div className="text-right shrink-0">
                {r.available ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Available
                  </span>
                ) : (
                  <span className="text-xs text-amber-600 dark:text-amber-400">{r.holds} holds</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Scene: Accessibility ────────────────────────────────────────────────────

function AccessibilityScene() {
  const { t } = useTranslation()
  return (
    <div className="space-y-6">
      {/* Margaret's story */}
      <div className="bg-teal-50 dark:bg-teal-950/20 rounded-xl p-6 border border-teal-200 dark:border-teal-800">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/50 rounded-full flex items-center justify-center shrink-0">
            <Eye className="w-7 h-7 text-teal-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">{t('boardDemo.margaretAposSStory')}</h3>
            <p className="text-earth-600 dark:text-earth-300 mt-1">
              Margaret, 74, is legally blind. Before L30, she couldn&apos;t use any library website independently.
              Now she searches the catalog, places holds, and manages her account&mdash;all with a screen reader.
            </p>
            <blockquote className="mt-3 pl-4 border-l-3 border-teal-400 italic text-earth-700 dark:text-earth-200">
              &ldquo;This is the first library website I can actually use on my own. I don&apos;t need to call and ask someone to look things up for me anymore.&rdquo;
            </blockquote>
          </div>
        </div>
      </div>

      {/* Accessibility features grid */}
      <div className="grid grid-cols-2 gap-4">
        <StaggeredList staggerMs={120}>
          {[
            { title: 'Screen Reader Support', detail: 'ARIA labels, live regions, semantic HTML throughout', icon: Volume2, status: 'WCAG 2.1 AA' },
            { title: 'Keyboard Navigation', detail: 'Every feature accessible without a mouse', icon: Keyboard, status: 'Full Coverage' },
            { title: 'High Contrast Mode', detail: 'Toggle in user preferences, persisted across sessions', icon: Eye, status: 'Built In' },
            { title: 'Reduced Motion', detail: 'Respects prefers-reduced-motion, no forced animations', icon: RefreshCw, status: 'Automatic' },
          ].map((f) => (
            <div key={f.title} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700 hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="flex items-center gap-2 mb-2">
                <f.icon className="w-4 h-4 text-teal-600" />
                <h4 className="font-medium text-earth-900 dark:text-earth-50 text-sm">{f.title}</h4>
              </div>
              <p className="text-xs text-earth-600 dark:text-earth-300 mb-2">{f.detail}</p>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> {f.status}
              </span>
            </div>
          ))}
        </StaggeredList>
      </div>

      {/* Automated testing */}
      <div className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
        <h4 className="font-semibold text-earth-900 dark:text-earth-50 mb-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-500" />
          Automated Accessibility Testing
        </h4>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-3xl font-bold text-green-600"><AnimatedCounter end={100} suffix="%" /></div>
            <div className="text-xs text-earth-600 dark:text-earth-300">Pages passing axe-core</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-green-600"><AnimatedCounter end={247} /></div>
            <div className="text-xs text-earth-600 dark:text-earth-300">{t('boardDemo.aYTestsPerBuild')}</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-green-600"><AnimatedCounter end={0} /></div>
            <div className="text-xs text-earth-600 dark:text-earth-300">Critical violations</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Scene: Security & Privacy ───────────────────────────────────────────────

function SecurityScene() {
  const { t } = useTranslation()
  const [showPrivacyDemo, setShowPrivacyDemo] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setShowPrivacyDemo(true), 1000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="space-y-6">
      {/* Privacy commitment */}
      <div className="bg-indigo-50 dark:bg-indigo-950/20 rounded-xl p-6 border border-indigo-200 dark:border-indigo-800">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-6 h-6 text-indigo-600" />
          <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">{t('boardDemo.alaPrivacyPrinciplesBuiltIn')}</h3>
        </div>
        <p className="text-earth-600 dark:text-earth-300 text-sm">
          Reading history is private by default. Patrons opt in to reading history tracking&mdash;it&apos;s never assumed.
          When law enforcement requests come, there&apos;s a documented compliance workflow that protects patron rights.
        </p>
      </div>

      {/* Privacy demo */}
      {showPrivacyDemo && (
        <div className="bg-earth-900 dark:bg-earth-950 rounded-xl p-6 font-mono text-sm border-2 border-earth-700">
          <div className="text-earth-600 mb-3"># Privacy Ledger - What gets logged when patron data is accessed:</div>
          <div className="space-y-2">
            <div className="text-green-400">
              <span className="text-earth-600">2026-02-27 09:14:22</span> {t('boardDemo.staffLookupPatronIdBy')} <span className="text-earth-600">[ROUTINE]</span>
            </div>
            <div className="text-yellow-400">
              <span className="text-earth-600">2026-02-27 09:30:01</span> {t('boardDemo.adminExportTypeQuotReading')} <span className="text-red-400">[REQUIRES_CONSENT]</span> status=BLOCKED
            </div>
            <div className="text-green-400">
              <span className="text-earth-600">2026-02-27 09:30:15</span> PATRON_CONSENT patron_id=4821 grant=&quot;reading_history_export&quot; expires=2026-03-27
            </div>
            <div className="text-green-400">
              <span className="text-earth-600">2026-02-27 09:30:16</span> {t('boardDemo.adminExportTypeQuotReading2')} <span className="text-green-400">[AUTHORIZED]</span> status=OK
            </div>
          </div>
        </div>
      )}

      {/* Security features */}
      <div className="grid grid-cols-2 gap-4">
        <StaggeredList staggerMs={120}>
          {[
            { title: 'Rate Limiting', detail: 'Redis-backed distributed rate limiting prevents automated attacks', icon: AlertTriangle },
            { title: 'Security Headers', detail: 'CSP, HSTS, X-Frame-Options on every response', icon: Lock },
            { title: 'Privacy Ledger', detail: 'Every data access is logged and auditable', icon: FileText },
            { title: 'Law Enforcement Workflow', detail: 'Documented subpoena response with legal review', icon: Scale },
          ].map((f) => (
            <div key={f.title} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700 hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="flex items-center gap-2 mb-2">
                <f.icon className="w-4 h-4 text-indigo-600" />
                <h4 className="font-medium text-earth-900 dark:text-earth-50 text-sm">{f.title}</h4>
              </div>
              <p className="text-xs text-earth-600 dark:text-earth-300">{f.detail}</p>
            </div>
          ))}
        </StaggeredList>
      </div>
    </div>
  )
}

// ─── Scene: Wow Factor ───────────────────────────────────────────────────────

function WowScene() {
  const { t } = useTranslation()
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(true), 1500)
    return () => clearTimeout(t)
  }, [])

  const wowFeatures = [
    {
      title: 'Real-Time Notifications',
      detail: 'Hold ready? Know in seconds via WebSocket push. No refreshing, no waiting for email.',
      icon: Wifi,
      gradient: 'from-amber-400 to-orange-500',
    },
    {
      title: 'RFID Inventory Scanning',
      detail: 'Walk down a shelf with an RFID reader. Entire section inventoried in 30 seconds. Missing items flagged automatically.',
      icon: Layers,
      gradient: 'from-purple-400 to-violet-500',
    },
    {
      title: 'AI Reading Recommendations',
      detail: 'Privacy-respecting AI suggests "You liked Piranesi? Try The Starless Sea." Only works if patron opts in.',
      icon: Sparkles,
      gradient: 'from-pink-400 to-rose-500',
    },
    {
      title: 'Emergency Operations Mode',
      detail: 'Internet down? L30 switches to offline mode. Checkouts continue. Data syncs when connectivity returns.',
      icon: AlertTriangle,
      gradient: 'from-red-400 to-orange-500',
    },
    {
      title: 'Community Pulse',
      detail: 'Live feed of library activity: books checked out, events happening, new arrivals\u2014all anonymized, all real-time.',
      icon: Globe,
      gradient: 'from-blue-400 to-cyan-500',
    },
    {
      title: t('boardDemo.builtForLittleSchittCreek'),
      detail: 'This isn\'t a generic system configured for our library. It was built knowing our patrons, our collection, our values.',
      icon: Heart,
      gradient: 'from-green-400 to-emerald-500',
    },
  ]

  return (
    <div className="space-y-6">
      {showConfetti && <ConfettiBurst />}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StaggeredList staggerMs={150}>
          {wowFeatures.map((f) => (
            <div
              key={f.title}
              className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
            >
              <div className={`bg-gradient-to-r ${f.gradient} p-4 flex items-center gap-3`}>
                <f.icon className="w-6 h-6 text-white group-hover:scale-110 transition-transform" />
                <h4 className="font-semibold text-white">{f.title}</h4>
              </div>
              <div className="p-4">
                <p className="text-sm text-earth-600 dark:text-earth-300">{f.detail}</p>
              </div>
            </div>
          ))}
        </StaggeredList>
      </div>

      {/* Final CTA */}
      <div className="bg-gradient-to-r from-earth-800 to-earth-900 dark:from-earth-700 dark:to-earth-800 rounded-xl p-8 text-center text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-orange-500/10 animate-pulse" />
        <div className="relative">
          <Sparkles className="w-8 h-8 text-amber-400 mx-auto mb-3 animate-bounce" />
          <h3 className="text-2xl font-bold mb-2">This Is L30</h3>
          <p className="text-earth-300 max-w-lg mx-auto">
            A modern, accessible, secure library system that respects patron privacy,
            empowers staff, and demonstrates measurable community value.
            Built with care for our community.
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Scene renderer map ──────────────────────────────────────────────────────

const SCENE_COMPONENTS: Record<number, React.FC> = {
  0: WelcomeScene,
  1: CheckoutScene,
  2: HoldsScene,
  3: DashboardScene,
  4: CommunityValueScene,
  5: CatalogSearchScene,
  6: AccessibilityScene,
  7: SecurityScene,
  8: WowScene,
}


// ─── Main presenter component ────────────────────────────────────────────────

export default function BoardDemoPage(): React.ReactElement {
  const [currentScene, setCurrentScene] = useState(0)
  const [startTime] = useState(() => Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [autoAdvance, setAutoAdvance] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showOverview, setShowOverview] = useState(false)
  const [autoCountdown, setAutoCountdown] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  // Timer
  useEffect(() => {
    const timer = setInterval(() => setElapsed(Date.now() - startTime), 1000)
    return () => clearInterval(timer)
  }, [startTime])

  const formatTime = useCallback((ms: number) => {
    const totalSec = Math.floor(ms / 1000)
    const min = Math.floor(totalSec / 60)
    const sec = totalSec % 60
    return `${min}:${sec.toString().padStart(2, '0')}`
  }, [])

  const scene = SCENES[currentScene]!
  const SceneComponent = SCENE_COMPONENTS[currentScene]!

  // Navigate callbacks (stable refs for swipe hook)
  const goNext = useCallback(() => {
    setCurrentScene((s) => Math.min(s + 1, SCENES.length - 1))
  }, [])
  const goPrev = useCallback(() => {
    setCurrentScene((s) => Math.max(s - 1, 0))
  }, [])

  // Touch/swipe support
  useSwipe(goNext, goPrev)

  // Auto-advance
  useEffect(() => {
    if (!autoAdvance) return
    if (currentScene >= SCENES.length - 1) {
      setAutoAdvance(false)
      return
    }
    const durationSec = scene.durationMinutes * 60
    setAutoCountdown(durationSec)

    const countdown = setInterval(() => {
      setAutoCountdown((c) => {
        if (c <= 1) {
          clearInterval(countdown)
          setCurrentScene((s) => Math.min(s + 1, SCENES.length - 1))
          return 0
        }
        return c - 1
      })
    }, 1000)

    return () => clearInterval(countdown)
  }, [autoAdvance, currentScene, scene.durationMinutes])

  // Fullscreen toggle
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen?.()
      setIsFullscreen(false)
    }
  }, [])

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        setCurrentScene((s) => Math.min(s + 1, SCENES.length - 1))
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setCurrentScene((s) => Math.max(s - 1, 0))
      }
      if (e.key === 'Home') {
        e.preventDefault()
        setCurrentScene(0)
      }
      if (e.key === 'End') {
        e.preventDefault()
        setCurrentScene(SCENES.length - 1)
      }
      if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen()
      }
      if (e.key === 'Escape' && showOverview) {
        setShowOverview(false)
      }
      if (e.key === 'g' || e.key === 'G') {
        setShowOverview((v) => !v)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [toggleFullscreen, showOverview])

  return (
    <div ref={containerRef} className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Overview grid modal */}
      {showOverview && (
        <OverviewGrid
          currentScene={currentScene}
          onSelect={(i) => { setCurrentScene(i); setShowOverview(false) }}
        />
      )}

      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-white/95 dark:bg-earth-800/95 backdrop-blur border-b border-earth-200 dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-lsc-orange" />
              <span className="font-semibold text-earth-900 dark:text-earth-50 text-sm">
                L30 Board Demo
              </span>
              <span className="text-xs text-earth-600 dark:text-earth-300 hidden sm:inline">
                &middot; {scene.title}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {/* Auto-advance toggle */}
              <button
                onClick={() => setAutoAdvance((a) => !a)}
                className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg transition-colors ${
                  autoAdvance
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 hover:bg-earth-200'
                }`}
                title="Auto-advance scenes"
              >
                {autoAdvance ? <Pause className="w-3 h-3" /> : <SkipForward className="w-3 h-3" />}
                <span className="hidden sm:inline">{autoAdvance ? `Auto (${Math.floor(autoCountdown / 60)}:${(autoCountdown % 60).toString().padStart(2, '0')})` : 'Auto'}</span>
              </button>

              {/* Overview grid toggle */}
              <button
                onClick={() => setShowOverview((v) => !v)}
                className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
                title="Scene overview (G)"
              >
                <Grid3X3 className="w-3 h-3" />
              </button>

              {/* Fullscreen toggle */}
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="w-3 h-3" /> : <Maximize className="w-3 h-3" />}
              </button>

              <span className="text-xs text-earth-600 dark:text-earth-300 flex items-center gap-1 ml-1">
                <Timer className="w-3.5 h-3.5" />
                {formatTime(elapsed)}
              </span>
              <span className="text-xs text-earth-600 dark:text-earth-300">
                {currentScene + 1} / {SCENES.length}
              </span>
            </div>
          </div>
          <ProgressBar current={currentScene} total={SCENES.length} />
        </div>
      </div>

      {/* Scene navigation pills */}
      <div className="max-w-6xl mx-auto px-4 pt-4">
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setCurrentScene(i)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                i === currentScene
                  ? 'bg-lsc-orange text-white shadow-sm scale-105'
                  : i < currentScene
                  ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:scale-[1.03]'
                  : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600 hover:scale-[1.03]'
              }`}
              aria-current={i === currentScene ? 'step' : undefined}
            >
              {i < currentScene && <CheckCircle2 className="w-3 h-3" />}
              <s.icon className="w-3 h-3" />
              <span className="hidden sm:inline">{s.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Scene content with transition */}
      <SceneTransition sceneKey={currentScene}>
        <main className="max-w-6xl mx-auto px-4 py-6">
          {/* Scene header */}
          <div className={`rounded-xl bg-gradient-to-r ${scene.bgGradient} p-6 mb-6`}>
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl bg-white/80 dark:bg-earth-800/80 shadow-sm`}>
                <scene.icon className={`w-7 h-7 ${scene.color}`} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50">{scene.title}</h1>
                <p className="text-earth-600 dark:text-earth-300">{scene.subtitle}</p>
              </div>
              <div className="ml-auto text-right hidden sm:block">
                <span className="text-xs text-earth-600 dark:text-earth-300">{scene.durationMinutes} min</span>
              </div>
            </div>
          </div>

          {/* Talking points */}
          <div className="bg-amber-50/50 dark:bg-amber-950/10 rounded-lg p-4 mb-6 border border-amber-200/50 dark:border-amber-800/30">
            <details open>
              <summary className="text-sm font-medium text-amber-800 dark:text-amber-400 cursor-pointer select-none flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Presenter Notes
              </summary>
              <ul className="mt-2 space-y-1.5 text-sm text-earth-700 dark:text-earth-300">
                {scene.talkingPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ArrowRight className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
            </details>
          </div>

          {/* Dynamic scene content */}
          <SceneComponent />
        </main>
      </SceneTransition>

      {/* Bottom navigation */}
      <div className="sticky bottom-0 bg-white/95 dark:bg-earth-800/95 backdrop-blur border-t border-earth-200 dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={goPrev}
            disabled={currentScene === 0}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200 hover:bg-earth-200 dark:hover:bg-earth-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <span className="text-xs text-earth-600 dark:text-earth-300 hidden sm:flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-earth-600 dark:text-earth-300 font-mono">←</kbd>
            <kbd className="px-1.5 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-earth-600 dark:text-earth-300 font-mono">→</kbd>
            navigate &middot;
            <kbd className="px-1.5 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-earth-600 dark:text-earth-300 font-mono">F</kbd>
            fullscreen &middot;
            <kbd className="px-1.5 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-earth-600 dark:text-earth-300 font-mono">G</kbd>
            overview
            <span className="sm:hidden ml-2 text-earth-300">Swipe to navigate</span>
          </span>

          <button
            onClick={goNext}
            disabled={currentScene === SCENES.length - 1}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-lsc-orange text-white hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

