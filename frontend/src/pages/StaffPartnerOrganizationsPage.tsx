/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Plus,
  Search,
  Edit2,
  Power,
  PowerOff,
  Loader2,
  AlertCircle,
  ExternalLink,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'
import PartnerOrgForm from '../components/PartnerOrgForm'
import {
  listPartnerOrganizations,
  createPartnerOrganization,
  updatePartnerOrganization,
  deletePartnerOrganization,
  type PartnerOrganization,
  type PartnerOrganizationCreate,
  type PartnerOrganizationUpdate,
} from '@/api/domains/services/partner-organizations-api'

const PER_PAGE = 20

export default function StaffPartnerOrganizationsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { token } = useAuth()
  const queryClient = useQueryClient()

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PartnerOrganization | null>(null)
  const [confirmDeactivate, setConfirmDeactivate] = useState<PartnerOrganization | null>(null)

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(handle)
  }, [searchInput])

  const queryKey = useMemo(
    () => ['partner-organizations', debouncedSearch, includeInactive, page],
    [debouncedSearch, includeInactive, page],
  )

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey,
    queryFn: () =>
      listPartnerOrganizations({
        search: debouncedSearch || undefined,
        include_inactive: includeInactive || undefined,
        page,
        per_page: PER_PAGE,
      }, token ?? undefined),
  })

  const createMutation = useMutation({
    mutationFn: (payload: PartnerOrganizationCreate) =>
      createPartnerOrganization(token!, payload),
    onSuccess: () => {
      toast.success(t('partnerOrgs.toast.created', 'Partner organization created'))
      queryClient.invalidateQueries({ queryKey: ['partner-organizations'] })
      setShowForm(false)
      setEditing(null)
    },
    onError: (e: Error) => {
      toast.error(e.message || t('partnerOrgs.toast.createFailed', 'Could not create partner organization'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PartnerOrganizationUpdate }) =>
      updatePartnerOrganization(token!, id, payload),
    onSuccess: () => {
      toast.success(t('partnerOrgs.toast.updated', 'Partner organization updated'))
      queryClient.invalidateQueries({ queryKey: ['partner-organizations'] })
      setShowForm(false)
      setEditing(null)
    },
    onError: (e: Error) => {
      toast.error(e.message || t('partnerOrgs.toast.updateFailed', 'Could not update partner organization'))
    },
  })

  const deactivateMutation = useMutation({
    mutationFn: (id: number) => deletePartnerOrganization(token!, id, false),
    onSuccess: () => {
      toast.success(t('partnerOrgs.toast.deactivated', 'Partner organization deactivated'))
      queryClient.invalidateQueries({ queryKey: ['partner-organizations'] })
      setConfirmDeactivate(null)
    },
    onError: (e: Error) => {
      toast.error(e.message || t('partnerOrgs.toast.deactivateFailed', 'Could not deactivate partner organization'))
    },
  })

  const reactivateMutation = useMutation({
    mutationFn: (id: number) =>
      updatePartnerOrganization(token!, id, { is_active: true }),
    onSuccess: () => {
      toast.success(t('partnerOrgs.toast.reactivated', 'Partner organization reactivated'))
      queryClient.invalidateQueries({ queryKey: ['partner-organizations'] })
    },
    onError: (e: Error) => {
      toast.error(e.message || t('partnerOrgs.toast.reactivateFailed', 'Could not reactivate partner organization'))
    },
  })

  const handleSubmit = async (payload: PartnerOrganizationCreate | PartnerOrganizationUpdate) => {
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, payload })
    } else {
      await createMutation.mutateAsync(payload as PartnerOrganizationCreate)
    }
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditing(null)
  }

  const formatDateTime = (s: string) => {
    const d = new Date(s)
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const rows = data?.data ?? []
  const pagination = data?.pagination
  const showEmptyState = !isLoading && !isError && rows.length === 0 && !debouncedSearch && !includeInactive
  const showNoResults = !isLoading && !isError && rows.length === 0 && (debouncedSearch || includeInactive)

  return (
    <AdminShell
      title={t('partnerOrgs.pageTitle', 'Programming Partners')}
      subtitle={t('partnerOrgs.subtitle', 'Manage partner organizations for library events.')}
    >
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Top bar */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-4 md:items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('partnerOrgs.searchPlaceholder', 'Search by name...')}
              aria-label={t('partnerOrgs.searchAria', 'Search partner organizations by name')}
              className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => {
                setIncludeInactive(e.target.checked)
                setPage(1)
              }}
              className="h-4 w-4"
            />
            {t('partnerOrgs.showInactive', 'Show inactive')}
          </label>
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setShowForm(true)
            }}
            className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl flex items-center gap-2 transition-colors focus:ring-2 focus:ring-lsc-rose"
          >
            <Plus className="w-5 h-5" />
            {t('partnerOrgs.addButton', 'Add partner')}
          </button>
        </div>

        {/* States */}
        {isError ? (
          <div
            role="alert"
            className="bg-status-danger-50 dark:bg-status-danger-900/30 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-4 mb-6 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-status-danger-800 dark:text-status-danger-100 font-medium">
                {t('partnerOrgs.error.title', 'Could not load partner organizations')}
              </p>
              {error instanceof Error && (
                <p className="text-status-danger-700 dark:text-status-danger-200 text-sm mt-1">
                  {error.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-3 py-1.5 bg-status-danger-600 hover:bg-status-danger-700 text-white rounded-xl text-sm"
            >
              {t('partnerOrgs.error.retry', 'Retry')}
            </button>
          </div>
        ) : isLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl overflow-hidden">
            <div className="p-4 space-y-3" aria-busy="true" aria-label={t('partnerOrgs.loading', 'Loading partner organizations')}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-10 bg-lsc-cream dark:bg-lsc-brown/50 rounded motion-safe:animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : showEmptyState ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-10 text-center">
            <Users className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-3" />
            <p className="text-lsc-dark dark:text-lsc-cream font-medium mb-2">
              {t('partnerOrgs.empty.title', 'No partner organizations yet')}
            </p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
              {t('partnerOrgs.empty.body', 'Add your first programming partner to use them on event records.')}
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setShowForm(true)
              }}
              className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              {t('partnerOrgs.empty.cta', 'Add your first partner')}
            </button>
          </div>
        ) : showNoResults ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 text-center">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('partnerOrgs.noResults', 'No partner organizations match your filters.')}
            </p>
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full" aria-label={t('partnerOrgs.tableAria', 'Partner organizations')}>
                <thead className="bg-lsc-cream dark:bg-lsc-brown">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.name', 'Name')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.email', 'Contact email')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.phone', 'Contact phone')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.website', 'Website')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.status', 'Status')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.updated', 'Last updated')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                      {t('partnerOrgs.col.actions', 'Actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {rows.map((org) => (
                    <tr key={org.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">{org.name}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {org.contact_email ? (
                          <a className="hover:underline" href={`mailto:${org.contact_email}`}>
                            {org.contact_email}
                          </a>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {org.contact_phone || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {org.website ? (
                          <a
                            href={org.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-lsc-rose hover:underline inline-flex items-center gap-1"
                          >
                            {org.website}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        {org.is_active ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-lsc-rose dark:text-lsc-rose-light bg-lsc-cream dark:bg-lsc-dark/30">
                            {t('partnerOrgs.badge.active', 'Active')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 bg-lsc-cream dark:bg-earth-800">
                            {t('partnerOrgs.badge.inactive', 'Inactive')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {formatDateTime(org.updated_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(org)
                              setShowForm(true)
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/90 rounded-xl transition-colors"
                            aria-label={t('partnerOrgs.actions.editAria', { name: org.name })}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {org.is_active ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeactivate(org)}
                              className="p-2 text-status-danger-600 dark:text-status-danger-400 hover:bg-status-danger-100 dark:hover:bg-status-danger-900/30 rounded-xl transition-colors"
                              aria-label={t('partnerOrgs.actions.deactivateAria', { name: org.name })}
                            >
                              <PowerOff className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => reactivateMutation.mutate(org.id)}
                              disabled={reactivateMutation.isPending}
                              className="p-2 text-lsc-rose dark:text-lsc-rose-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/90 rounded-xl transition-colors"
                              aria-label={t('partnerOrgs.actions.reactivateAria', { name: org.name })}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.total_pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-lsc-border dark:border-earth-700">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {t('partnerOrgs.pagination.summary', {
                    page: pagination.page,
                    total: pagination.total_pages,
                  })}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!pagination.has_previous || isFetching}
                    className="px-3 py-1.5 border border-lsc-border dark:border-earth-700 rounded-xl text-sm text-lsc-dark dark:text-lsc-cream disabled:opacity-50"
                  >
                    {t('partnerOrgs.pagination.prev', 'Previous')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!pagination.has_next || isFetching}
                    className="px-3 py-1.5 border border-lsc-border dark:border-earth-700 rounded-xl text-sm text-lsc-dark dark:text-lsc-cream disabled:opacity-50"
                  >
                    {t('partnerOrgs.pagination.next', 'Next')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showForm && (
        <ModalBackdrop
          onClose={handleCloseForm}
          title={
            editing
              ? t('partnerOrgs.form.editTitle', 'Edit partner organization')
              : t('partnerOrgs.form.createTitle', 'Add partner organization')
          }
        >
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-xl w-full" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700 sticky top-0 bg-lsc-white dark:bg-earth-800 z-10">
              <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                {editing
                  ? t('partnerOrgs.form.editTitle', 'Edit partner organization')
                  : t('partnerOrgs.form.createTitle', 'Add partner organization')}
              </h2>
              <button
                type="button"
                onClick={handleCloseForm}
                className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
                aria-label={t('partnerOrgs.form.closeAria', 'Close form')}
              >
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
            <div className="p-4">
              <PartnerOrgForm
                mode={editing ? 'edit' : 'create'}
                initial={editing ?? undefined}
                onSubmit={handleSubmit}
                onCancel={handleCloseForm}
                isSubmitting={createMutation.isPending || updateMutation.isPending}
              />
            </div>
          </div>
        </ModalBackdrop>
      )}

      {confirmDeactivate && (
        <ModalBackdrop
          onClose={() => setConfirmDeactivate(null)}
          title={t('partnerOrgs.deactivate.title', 'Deactivate partner organization')}
          role="alertdialog"
        >
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-6">
              <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                {t('partnerOrgs.deactivate.title', 'Deactivate partner organization')}
              </h2>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                {t('partnerOrgs.deactivate.body', { name: confirmDeactivate.name })}
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeactivate(null)}
                  disabled={deactivateMutation.isPending}
                  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50"
                >
                  {t('partnerOrgs.deactivate.cancel', 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => deactivateMutation.mutate(confirmDeactivate.id)}
                  disabled={deactivateMutation.isPending}
                  className="flex-1 px-4 py-2 bg-status-danger-600 hover:bg-status-danger-700 disabled:bg-status-danger-400 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  {deactivateMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      {t('partnerOrgs.deactivate.working', 'Deactivating...')}
                    </>
                  ) : (
                    t('partnerOrgs.deactivate.confirm', 'Deactivate')
                  )}
                </button>
              </div>
            </div>
          </div>
        </ModalBackdrop>
      )}
    </AdminShell>
  )
}
