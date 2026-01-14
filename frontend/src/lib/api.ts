/**
 * lib/api stub for LearningPathsPage
 */

export const api = {
  get: async (url: string) => {
    console.log('lib/api.get stub called', url)
    return { data: {} as any }
  },
  post: async (url: string, data?: any) => {
    console.log('lib/api.post stub called', url, data)
    return { data: data || {} }
  },
  put: async (url: string, data: any) => {
    console.log('lib/api.put stub called', url, data)
    return { data }
  },
  delete: async (url: string) => {
    console.log('lib/api.delete stub called', url)
    return { data: null }
  },
}

export default api
