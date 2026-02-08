/**
 * Axios-style API client adapter for domain modules.
 * Wraps responses in { data: T } to match axios conventions.
 */
import { api } from '@/api/client'

interface RequestConfig {
  params?: Record<string, unknown>
}

function buildUrl(url: string, config?: RequestConfig): string {
  if (!config?.params) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(config.params)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value))
    }
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

export const apiClient = {
  async get<T = unknown>(url: string, config?: RequestConfig): Promise<T> {
    return api.get(buildUrl(url, config)) as Promise<T>
  },
  async post<T = unknown>(url: string, body?: unknown): Promise<T> {
    return api.post<T>(url, body) as Promise<T>
  },
  async put<T = unknown>(url: string, body?: unknown): Promise<T> {
    return api.put<T>(url, body) as Promise<T>
  },
  async patch<T = unknown>(url: string, body?: unknown): Promise<T> {
    return api.patch<T>(url, body) as Promise<T>
  },
  async delete<T = unknown>(url: string): Promise<T> {
    return api.delete(url) as Promise<T>
  },
}

export default apiClient
