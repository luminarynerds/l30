import { fetchApi } from '@/lib/api-client'

export interface CopyCatalogBib {
  title?: string
  author?: string
  isbn?: string
  publisher?: string
  publication_year?: number
  edition?: string
  description?: string
  subjects?: string
  call_number?: string
  lc_classification?: string
  dewey_decimal?: string
  cover_url?: string
}

export interface CopyCatalogSubject {
  heading: string
  status: string
}

export interface CopyCatalogPreview {
  found: boolean
  preview_id?: string
  bib?: CopyCatalogBib
  decision?: 'auto_accept' | 'human_review'
  confidence?: number
  flags?: string[]
  subjects?: CopyCatalogSubject[]
}

export interface CopyCatalogCommitBody {
  preview_id: string
  barcode?: string
  location?: string
  call_number?: string
  item_type?: string
}

export interface CopyCatalogCommitResult {
  catalog_item: {
    id: number
    title?: string
    author?: string
    isbn?: string
    call_number?: string
  }
  copy: { id: number; barcode?: string; location?: string }
}

export async function copyCatalogPreview(
  token: string,
  isbn: string,
): Promise<CopyCatalogPreview> {
  return await fetchApi<CopyCatalogPreview>('/cataloging/copy/preview', {
    method: 'POST',
    token,
    body: { isbn },
  })
}

export async function copyCatalogCommit(
  token: string,
  body: CopyCatalogCommitBody,
): Promise<CopyCatalogCommitResult> {
  return await fetchApi<CopyCatalogCommitResult>('/cataloging/copy/commit', {
    method: 'POST',
    token,
    body,
  })
}
