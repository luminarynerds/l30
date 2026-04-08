import { fetchApi } from '@/lib/api-client'

export interface LibraryContactInfo {
  email: string | null
  phone: string | null
  fax: string | null
  contact_email: string | null
  privacy_email: string | null
  giving_email: string | null
  events_email: string | null
  makerspace_email: string | null
}

export interface LibrarySocialLinks {
  bluesky: string | null
  mastodon: string | null
  facebook: string | null
  instagram: string | null
}

export interface LibraryAddress {
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  country: string | null
}

export interface BranchSummary {
  id: number
  code: string
  name: string
  short_name: string | null
  branch_type: string
  phone: string | null
  email: string | null
  address_line1: string | null
  city: string | null
  state: string | null
  zip_code: string | null
}

export interface LibraryInfo {
  code: string
  name: string
  short_name: string | null
  legal_name: string | null
  website: string | null
  copyright_holder: string | null
  timezone: string | null
  contact: LibraryContactInfo
  social: LibrarySocialLinks
  address: LibraryAddress
  branches: BranchSummary[]
}

/**
 * Fetch the primary library system's public identity.
 * No auth required.
 */
export async function getLibraryInfo(): Promise<LibraryInfo> {
  return fetchApi<LibraryInfo>('/library-info')
}
