/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { api } from '@/lib/api-client'

export interface TableCount {
  table: string
  rows: number
}

export interface ExportManifest {
  library_system_id: number
  library_system_name: string
  library_system_code: string
  generated_at: string
  counts: TableCount[]
  notes: string[]
}

export interface LibrarySystemSummary {
  id: number
  code: string
  name: string
  legal_name: string | null
  email: string | null
  website: string | null
  is_active: boolean
}

export interface LibrarySystemExport {
  generated_at: string
  schema_version: string
  library_system: LibrarySystemSummary
  regions: Record<string, unknown>[]
  branches: Record<string, unknown>[]
  manifest: ExportManifest
  wipe_instructions: string
}

export async function getDataExportManifest(): Promise<ExportManifest> {
  return api.get('/admin/data-export/manifest')
}

export async function exportLibrarySystem(): Promise<LibrarySystemExport> {
  return api.post('/admin/data-export/library-system')
}
