import { fetchApi } from "@/lib/api-client"

export interface ChatbotQuestion {
  question: string
  device_type?: string
  location?: string
}

export interface ChatbotResponse {
  id: number
  question: string
  answer: string | null
  category: string | null
  confidence_score: number
  faq_id: number | null
  has_answer: boolean
}

export interface ChatbotFeedback {
  was_helpful: boolean
  escalate?: boolean
}

export async function askChatbot(data: ChatbotQuestion): Promise<ChatbotResponse> {
  return fetchApi<ChatbotResponse>("/faq-chatbot/chat", {
    method: "POST",
    body: data,
  })
}

export async function submitChatbotFeedback(
  conversationId: number,
  feedback: ChatbotFeedback
): Promise<void> {
  return fetchApi<void>(`/faq-chatbot/chat/${conversationId}/feedback`, {
    method: "POST",
    body: feedback,
    skipJsonParse: true,
  })
}
