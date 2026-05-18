/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { LucideIcon } from 'lucide-react';
import type { LibraryAgent } from '../../api/library-agents-api';

export interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  conversationId?: number
  suggestedFollowups?: string[]
  feedbackGiven?: 'helpful' | 'not-helpful'
  isStaffReply?: boolean
  staffName?: string
}

export interface LibraryZone {
  id: string
  name: string
  icon: LucideIcon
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
