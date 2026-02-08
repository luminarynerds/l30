/**
 * Axios-style API client adapter for domain modules.
 * Wraps responses in { data: T } to match axios conventions.
 */
import { api } from '@/api/client'

interface AxiosLikeResponse<T = unknown> {
  data: T
}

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
  async get<T = unknown>(url: string, config?: RequestConfig): Promise<AxiosLikeResponse<T>> {
    const data = await api.get(buildUrl(url, config)) as T
    return { data }
  },
  async post<T = unknown>(url: string, body?: unknown): Promise<AxiosLikeResponse<T>> {
    const data = await api.post<T>(url, body) as T
    return { data }
  },
  async put<T = unknown>(url: string, body?: unknown): Promise<AxiosLikeResponse<T>> {
    const data = await api.put<T>(url, body) as T
    return { data }
  },
  async patch<T = unknown>(url: string, body?: unknown): Promise<AxiosLikeResponse<T>> {
    const data = await api.patch<T>(url, body) as T
    return { data }
  },
  async delete<T = unknown>(url: string): Promise<AxiosLikeResponse<T>> {
    const data = await api.delete(url) as T
    return { data }
  },
}

export default apiClient
