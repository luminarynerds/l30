/**
 * API utilities stub
 */

interface ApiResponse<T = any> {
  data: T
  ok: boolean
  status: number
  statusText: string
  json: () => Promise<T>
}

async function mockResponse<T = any>(data: T, ok = true): Promise<ApiResponse<T>> {
  return {
    data,
    ok,
    status: ok ? 200 : 400,
    statusText: ok ? 'OK' : 'Bad Request',
    json: async () => data,
  }
}

export async function saveUserPreferences(preferences: any) {
  console.log('saveUserPreferences stub called', preferences)
  return mockResponse(preferences)
}

export async function fetchUserPreferences() {
  console.log('fetchUserPreferences stub called')
  return mockResponse(null)
}

export const rawApi = {
  get: async (url: string) => {
    console.log('rawApi.get stub called', url)
    return mockResponse(null)
  },
  post: async (url: string, data: any) => {
    console.log('rawApi.post stub called', url, data)
    return mockResponse(data)
  },
  put: async (url: string, data: any) => {
    console.log('rawApi.put stub called', url, data)
    return mockResponse(data)
  },
  patch: async (url: string, data: any) => {
    console.log('rawApi.patch stub called', url, data)
    return mockResponse(data)
  },
  delete: async (url: string) => {
    console.log('rawApi.delete stub called', url)
    return mockResponse(null)
  },
}
