/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { listBranches } from '@/api/branch-api'
import { useBranding } from '@/contexts/BrandingContext'
import { resolveLibraryContact } from '@/utils/libraryContact'

function useActiveBranches() {
  const { data } = useQuery({
    queryKey: ['branches-main'],
    queryFn: () => listBranches({ active_only: true }),
    staleTime: 300_000,
  })
  return data
}

/** The branch that stands for the library: the main branch, else the first. */
export function useMainBranch() {
  const branches = useActiveBranches()
  return branches?.find((item) => item.branch_type === 'main') ?? branches?.[0]
}

/** One cached operational contact profile for the homepage, footer and contact page. */
export function useLibraryContact() {
  const branding = useBranding()
  return resolveLibraryContact(branding, useActiveBranches())
}
