/**
 * AI Settings API Service
 *
 * Provides functions for managing AI configurations, Ollama status,
 * and AI generation testing.
 * All endpoints require ADMIN role.
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export interface AIConfigResponse {
  id: number
  config_key: string
  config_value: Record<string, unknown>
  description: string | null
  updated_at: string | null
}

export interface AIConfigUpdate {
  config_value: Record<string, unknown>
}

export interface OllamaModelInfo {
  name: string
  size: number | null
  modified_at: string | null
  digest: string | null
}

export interface OllamaStatus {
  connected: boolean
  base_url: string
  models: OllamaModelInfo[]
  error: string | null
}

export interface TestGenerationRequest {
  prompt: string
  system_prompt?: string
  model?: string
  temperature?: number
  max_tokens?: number
}

export interface TestGenerationResponse {
  success: boolean
  response: string | null
  model: string | null
  generation_time_ms: number | null
  error: string | null
}

export interface PullModelResponse {
  message: string
}

export interface AIStats {
  total_generations: number
  completed: number
  failed: number
  generating: number
  success_rate: number
  average_generation_time_ms: number
  models_used: Record<string, number>
}

// ==================== API Functions ====================

/**
 * Get all AI configurations (admin only)
 */
export async function getAllAIConfigs(
  token: string
): Promise<AIConfigResponse[]> {
  try {
    return await fetchApi<AIConfigResponse[]>('/admin/ai/configs', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch AI configurations')
    }
    throw error
  }
}

/**
 * Get a specific AI configuration by key (admin only)
 */
export async function getAIConfig(
  token: string,
  configKey: string
): Promise<AIConfigResponse> {
  try {
    return await fetchApi<AIConfigResponse>(
      `/admin/ai/configs/${encodeURIComponent(configKey)}`,
      { token }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch AI configuration')
    }
    throw error
  }
}

/**
 * Update an AI configuration (admin only)
 */
export async function updateAIConfig(
  token: string,
  configKey: string,
  update: AIConfigUpdate
): Promise<AIConfigResponse> {
  try {
    return await fetchApi<AIConfigResponse>(
      `/admin/ai/configs/${encodeURIComponent(configKey)}`,
      {
        token,
        method: 'PUT',
        body: update,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update AI configuration')
    }
    throw error
  }
}

/**
 * Get Ollama server status and available models (admin only)
 */
export async function getOllamaStatus(token: string): Promise<OllamaStatus> {
  try {
    return await fetchApi<OllamaStatus>('/admin/ai/ollama/status', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch Ollama status')
    }
    throw error
  }
}

/**
 * Test AI generation with custom prompt (admin only)
 */
export async function testAIGeneration(
  token: string,
  request: TestGenerationRequest
): Promise<TestGenerationResponse> {
  try {
    return await fetchApi<TestGenerationResponse>('/admin/ai/test-generation', {
      token,
      method: 'POST',
      body: request,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to test AI generation')
    }
    throw error
  }
}

/**
 * Pull an Ollama model (admin only)
 * Returns immediately, pull happens in background
 */
export async function pullOllamaModel(
  token: string,
  modelName: string
): Promise<PullModelResponse> {
  try {
    const params = new URLSearchParams({ model_name: modelName })
    return await fetchApi<PullModelResponse>(
      `/admin/ai/ollama/pull-model?${params.toString()}`,
      {
        token,
        method: 'POST',
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to pull Ollama model')
    }
    throw error
  }
}

/**
 * Get AI usage statistics (admin only)
 */
export async function getAIStats(token: string): Promise<AIStats> {
  try {
    return await fetchApi<AIStats>('/admin/ai/stats', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch AI statistics')
    }
    throw error
  }
}

// ==================== Utility Constants ====================

/**
 * Common AI model options for selection
 */
export const COMMON_AI_MODELS = [
  { value: 'llama3.2:3b', label: 'Llama 3.2 (3B)' },
  { value: 'llama3.2:1b', label: 'Llama 3.2 (1B)' },
  { value: 'llama3.1:8b', label: 'Llama 3.1 (8B)' },
  { value: 'mistral:7b', label: 'Mistral (7B)' },
  { value: 'gemma2:2b', label: 'Gemma 2 (2B)' },
  { value: 'phi3:mini', label: 'Phi-3 Mini' },
]

/**
 * Default generation parameters
 */
export const DEFAULT_GENERATION_PARAMS = {
  temperature: 0.7,
  max_tokens: 500,
}
