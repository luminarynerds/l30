const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

interface RequestOptions {
  method?: string
  params?: Record<string, any>
  body?: string
  headers?: Record<string, string>
}

export async function apiClient<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', params, body, headers = {} } = options

  let url = `${API_BASE}${path}`
  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    const qs = searchParams.toString()
    if (qs) url += `?${qs}`
  }

  const token = localStorage.getItem('token')
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body ? { body } : {}),
  })

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }

  return res.json()
}
