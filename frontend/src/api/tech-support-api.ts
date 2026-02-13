import { fetchApi, isApiError } from '@/lib/api-client'

export interface TechClass {
  id?: string | number
  title: string
  date: string
  time: string
  location: string
  level: string
  description: string
}

export interface QuickLink {
  name: string
  url: string
}

export interface QuickAccessSection {
  title: string
  icon?: string
  links: QuickLink[]
}

export interface TechHelpOption {
  id?: string | number
  title: string
  icon?: string
  description: string
  schedule: string
  location?: string
  phone?: string
}

export async function getUpcomingClasses(): Promise<TechClass[]> {
  try {
    return await fetchApi<TechClass[]>('/tech-support/classes')
  } catch (error: unknown) {
    if (isApiError(error)) {
      console.error('Failed to fetch tech classes:', error.detail)
    }
    return []
  }
}

export async function getTechHelpOptions(): Promise<TechHelpOption[]> {
  try {
    return await fetchApi<TechHelpOption[]>('/tech-support/help-options')
  } catch (error: unknown) {
    if (isApiError(error)) {
      console.error('Failed to fetch tech help options:', error.detail)
    }
    return []
  }
}

export async function getQuickAccessSections(): Promise<QuickAccessSection[]> {
  try {
    return await fetchApi<QuickAccessSection[]>('/tech-support/resources')
  } catch (error: unknown) {
    if (isApiError(error)) {
      console.error('Failed to fetch quick access sections:', error.detail)
    }
    return []
  }
}
