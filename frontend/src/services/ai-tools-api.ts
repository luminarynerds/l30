import { fetchApi, isApiError } from '@/lib/api-client'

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
  try {
    return await fetchApi<AITool>(`/ai-tools/${toolId}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch AI tool')
    }
    throw error
  }
}

export async function sendChatMessage(
  toolId: string,
  message: string,
  conversationHistory?: ChatMessage[]
): Promise<ChatResponse> {
  try {
    return await fetchApi<ChatResponse>(`/ai-tools/${toolId}/chat`, {
      method: 'POST',
      body: {
        message,
        conversation_history: conversationHistory || [],
      },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get chat response')
    }
    throw error
  }
}
