/**
 * Axios-style API client adapter.
 * Wraps responses in { data: T } to match axios conventions used by some modules.
 */
import { api } from './client'

interface AxiosLikeResponse<T = unknown> {
  data: T
}

const apiClient = {
  async get<T = unknown>(url: string): Promise<AxiosLikeResponse<T>> {
    const data = await api.get(url) as T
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
