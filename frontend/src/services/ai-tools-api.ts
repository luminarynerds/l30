import { API_BASE } from './types'

// ==================== AI Tools & Chat Types ====================

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  message: string
  conversation_history?: ChatMessage[]
}

export interface ChatResponse {
  success: boolean
  response?: string
  error?: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface AITool {
  id: string
  name: string
  description: string
  system_prompt: string
  enabled: boolean
  in_library_only: boolean
  model: string
  temperature: number
  max_tokens: number
}

// ==================== AI Tools & Chat Functions ====================

export async function getAITool(toolId: string): Promise<AITool> {
  const res = await fetch(`${API_BASE}/ai-tools/${toolId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch AI tool' }))
    throw new Error(err.detail || 'Failed to fetch AI tool')
  }
  return res.json()
}

export async function sendChatMessage(
  toolId: string,
  message: string,
  conversationHistory?: ChatMessage[]
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/ai-tools/${toolId}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      conversation_history: conversationHistory || [],
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to get chat response' }))
    throw new Error(err.detail || 'Failed to get chat response')
  }
  return res.json()
}
