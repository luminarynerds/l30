import type { LibraryAgent } from '../../api/library-agents-api';

export interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  conversationId?: number
  suggestedFollowups?: string[]
  feedbackGiven?: 'helpful' | 'not-helpful'
}

export interface LibraryZone {
  id: string
  name: string
  icon: React.ElementType
  description: string
  colors: {
    accent: string
    bg: string
    iconBg: string
    iconText: string
    text: string
  }
  gridClass: string
  matchAgent: (agent: LibraryAgent) => boolean
}
