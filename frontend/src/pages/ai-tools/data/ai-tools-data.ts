import {
  PenTool, BookOpen, Cat, Sprout, MapPin, Palette, Headphones,
} from 'lucide-react'
import { libraryConfig } from '@/config/library'

export interface AITool {
  name: string
  tagline: string
  description: string
  icon: React.ElementType
  status: 'available' | 'in-library' | 'coming-soon'
  iconColor?: string
  link?: string
}

export const aiTools: AITool[] = [
  {
    name: 'AI Writing Assistant',
    tagline: 'Your words stay yours.',
    description: 'Get help brainstorming, editing, drafting cover letters, or getting unstuck. Runs entirely on library computers.',
    icon: PenTool,
    status: 'in-library',
    iconColor: 'text-green-600 dark:text-green-400',
  },
  {
    name: 'What Should I Read Next?',
    tagline: 'Better than "customers also bought."',
    description: 'Tell us what you liked (or didn\'t), and we\'ll suggest your next read. No tracking, no ads, just books.',
    icon: BookOpen,
    status: 'available',
    iconColor: 'text-brand-accent',
  },
  {
    name: 'Ask Ernie',
    tagline: 'Reference help with cattitude.',
    description: 'Quick answers about library hours, events, your account, and basic reference questions. Ernie judges silently.',
    icon: Cat,
    status: 'available',
    iconColor: 'text-brand-accent',
  },
  {
    name: 'Seed Library Helper',
    tagline: 'From our Master Gardeners to your garden.',
    description: 'Planting guides, growing tips, and cannabis strain information (21+). Explore our seed library collection and educational resources.',
    icon: Sprout,
    status: 'available',
    iconColor: 'text-green-500 dark:text-green-400',
    link: '/seed-library',
  },
  {
    name: 'AR Local History Tours',
    tagline: 'See the past come alive.',
    description: `Augmented reality walking tours of ${libraryConfig.city}. Point your device at buildings and landmarks to see how they looked in the past.`,
    icon: MapPin,
    status: 'available',
    iconColor: 'text-purple-500 dark:text-purple-400',
  },
  {
    name: 'Immersive Content Creation',
    tagline: 'Create in virtual space.',
    description: 'Use VR/AR tools to create art, music, and stories in immersive environments. Build virtual worlds or enhance real spaces with digital elements.',
    icon: Palette,
    status: 'coming-soon',
    iconColor: 'text-pink-500 dark:text-pink-400',
  },
  {
    name: 'AI Podcasting Assistant',
    tagline: 'From idea to episode.',
    description: 'Create professional podcasts with AI-powered script writing, voice cloning, and audio editing. Perfect for local creators, businesses, and storytellers.',
    icon: Headphones,
    status: 'available',
    iconColor: 'text-indigo-500 dark:text-indigo-400',
  },
]

export interface ReadingMood {
  emoji: string
  label: string
  prompt: string
}

export const readingMoods: ReadingMood[] = [
  { emoji: '☕', label: 'Something cozy', prompt: 'Recommend a cozy book for me - something warm and comforting' },
  { emoji: '😱', label: "Can't put it down", prompt: "I need a page-turner - a book I can't put down. What would you recommend?" },
  { emoji: '😂', label: 'Make me laugh', prompt: 'I want to laugh - give me a funny book recommendation' },
]
