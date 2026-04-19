/**
 * Staff Indie Ebook Review Page
 * Review queue for indie ebook submissions
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AdminShell } from '../components/shells/AdminShell'
import {
  BookOpen,
  CheckCircle,
  Loader2,
  RotateCcw,
  AlertCircle,
  User,
  FileDown,
  Library,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { formatGenre } from '@/utils/format-utils'
import { useAuth } from '@/contexts/AuthContext'
import {
  getStaffReviewQueue,
  getPendingAuthorVerifications,
  verifyAuthor,
  getPendingCataloging,
  exportBatchMARC,
  getAutoReturnedQueue,
  overrideAutoReturn,
} from '@/api/indie-api'
import {
  AuthorVerificationCard,
  MARCEditModal,
  ReviewQueueCard,
  ReviewDetailPanel,
} from '@/components/staff/indie-review'
import { t } from '@/i18n'

// eslint-disable-next-line complexity
export default function StaffIndieReviewPage(): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [expandedEbook, setExpandedEbook] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<'ebooks' | 'auto-returned' | 'authors' | 'marc'>('ebooks')
  const [page, setPage] = useState(1)
  const [marcPage, setMarcPage] = useState(1)
  const [selectedMarcEbook, setSelectedMarcEbook] = useState<number | null>(null)
  const [selectedForExport, setSelectedForExport] = useState<number[]>([])
  const [autoReturnedPage, _setAutoReturnedPage] = useState(1)

  // Check staff role
  const isStaff = user?.role === 'staff' || user?.role === 'admin' || user?.role === 'super_admin'

  // Fetch review queue
  const { data: queueData, isLoading: queueLoading } = useQuery({
    queryKey: ['staff-review-queue', page],
    queryFn: () => getStaffReviewQueue(page, 10),
    enabled: isStaff,
  })

  const { data: autoReturnedData } = useQuery({
    queryKey: ['auto-returned-queue', autoReturnedPage],
    queryFn: () => getAutoReturnedQueue(autoReturnedPage),
    enabled: isStaff,
  })

  const overrideMutation = useMutation({
    mutationFn: overrideAutoReturn,
    onSuccess: () => {
      toast.success(t('toast.staffIndieReview.movedToStaffReviewQueue'))
      queryClient.invalidateQueries({ queryKey: ['auto-returned-queue'] })
      queryClient.invalidateQueries({ queryKey: ['staff-review-queue'] })
    },
    onError: () => toast.error(t('toast.staffIndieReview.failedToOverride')),
  })

  // Fetch pending author verifications
  const { data: pendingAuthors, isLoading: authorsLoading } = useQuery({
    queryKey: ['pending-author-verifications'],
    queryFn: getPendingAuthorVerifications,
    enabled: isStaff,
  })

  // Fetch pending cataloging
  const { data: catalogingData, isLoading: catalogingLoading } = useQuery({
    queryKey: ['pending-cataloging', marcPage],
    queryFn: () => getPendingCataloging(marcPage, 20),
    enabled: isStaff && activeTab === 'marc',
  })

  // Verify author mutation
  const verifyMutation = useMutation({
    mutationFn: ({ authorId, decision, notes }: { authorId: number; decision: 'verified' | 'rejected'; notes?: string }) => {
      const data: Parameters<typeof verifyAuthor>[1] = { decision }
      if (notes) data.notes = notes
      return verifyAuthor(authorId, data)
    },
    onSuccess: (_, { decision }) => {
      toast.success(decision === 'verified' ? t('toast.staffIndieReview.authorVerified') : t('toast.staffIndieReview.authorReturned'))
      queryClient.invalidateQueries({ queryKey: ['pending-author-verifications'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.staffIndieReview.failedToUpdateAuthor'))
    },
  })

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <Link to="/login" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          Sign In
        </Link>
      </div>
    )
  }

  if (!isStaff) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Staff Only
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          This page is only accessible to library staff.
        </p>
        <Link to="/" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          Go Home
        </Link>
      </div>
    )
  }

  return (
    <AdminShell title="Indie Author Reviews" subtitle="Review submitted eBooks and verify new authors. Coffee recommended.">
    <div className="space-y-6">

      {/* Tabs */}
      <div className="flex gap-2 border-b border-lsc-border dark:border-earth-700">
        <button
          onClick={() => setActiveTab('ebooks')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'ebooks'
              ? 'text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Ebook Queue
            {queueData && queueData.total > 0 && (
              <span className="px-2 py-0.5 bg-lsc-orange text-white text-xs rounded-full">
                {queueData.total}
              </span>
            )}
          </div>
          {activeTab === 'ebooks' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-lsc-orange" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('auto-returned')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'auto-returned'
              ? 'text-red-600 dark:text-red-400'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            Auto-Returned
            {autoReturnedData?.total ? (
              <span className="px-2 py-0.5 bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200 text-xs rounded-full">
                {autoReturnedData.total}
              </span>
            ) : null}
          </div>
          {activeTab === 'auto-returned' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('authors')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'authors'
              ? 'text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Author Verifications
            {pendingAuthors && pendingAuthors.length > 0 && (
              <span className="px-2 py-0.5 bg-lsc-orange text-white text-xs rounded-full">
                {pendingAuthors.length}
              </span>
            )}
          </div>
          {activeTab === 'authors' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-lsc-orange" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('marc')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'marc'
              ? 'text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <Library className="w-4 h-4" />
            MARC Cataloging
            {catalogingData && catalogingData.total > 0 && (
              <span className="px-2 py-0.5 bg-purple-600 text-white text-xs rounded-full">
                {catalogingData.total}
              </span>
            )}
          </div>
          {activeTab === 'marc' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-lsc-orange" />
          )}
        </button>
      </div>

      {/* Ebook Queue Tab */}
      {activeTab === 'ebooks' && (
        <>
          {queueLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : queueData && queueData.items.length > 0 ? (
            <div className="space-y-4">
              {queueData.items.map(item => (
                <div key={item.ebook_id}>
                  <ReviewQueueCard
                    item={item}
                    onExpand={() => setExpandedEbook(expandedEbook === item.ebook_id ? null : item.ebook_id)}
                    isExpanded={expandedEbook === item.ebook_id}
                  />
                  {expandedEbook === item.ebook_id && (
                    <ReviewDetailPanel
                      ebookId={item.ebook_id}
                      onClose={() => setExpandedEbook(null)}
                    />
                  )}
                </div>
              ))}

              {/* Pagination */}
              {queueData.total > 10 && (
                <div className="flex justify-center gap-2 pt-4">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-lsc-dark dark:text-lsc-cream">
                    Page {page} of {Math.ceil(queueData.total / 10)}
                  </span>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= Math.ceil(queueData.total / 10)}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500/50" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                All caught up!
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                No eBooks waiting for review. Time for that coffee break.
              </p>
            </div>
          )}
        </>
      )}

      {/* Auto-Returned Tab */}
      {activeTab === 'auto-returned' && (
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Ebooks automatically returned by the vetting pipeline. Review the decision or override to do a manual review.
          </p>
          {!autoReturnedData?.items?.length ? (
            <p className="text-center py-8 text-lsc-dark/50 dark:text-lsc-cream/50">
              No auto-returned ebooks
            </p>
          ) : (
            <div className="space-y-3">
              {autoReturnedData.items.map((item) => (
                <div key={item.ebook_id}>
                  <ReviewQueueCard
                    item={item}
                    onExpand={() => setExpandedEbook(expandedEbook === item.ebook_id ? null : item.ebook_id)}
                    isExpanded={expandedEbook === item.ebook_id}
                  />
                  {expandedEbook === item.ebook_id && (
                    <div className="border border-t-0 border-lsc-border dark:border-earth-700 p-4 bg-lsc-cream/30 dark:bg-earth-900/30 rounded-b-xl">
                      <ReviewDetailPanel ebookId={item.ebook_id} onClose={() => setExpandedEbook(null)} />
                      <div className="mt-4 flex gap-3 border-t border-lsc-border dark:border-earth-700 pt-4">
                        <button
                          onClick={() => overrideMutation.mutate(item.ebook_id)}
                          disabled={overrideMutation.isPending}
                          className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Override — Move to Staff Review
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Authors Tab */}
      {activeTab === 'authors' && (
        <>
          {authorsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : pendingAuthors && pendingAuthors.length > 0 ? (
            <div className="space-y-4">
              {pendingAuthors.map(author => (
                <AuthorVerificationCard
                  key={author.id}
                  author={author}
                  onVerify={(decision, notes) => {
                    const params: { authorId: number; decision: 'verified' | 'rejected'; notes?: string } = {
                      authorId: author.id,
                      decision
                    }
                    if (notes) params.notes = notes
                    verifyMutation.mutate(params)
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500/50" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                No pending verifications
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                All authors have been verified. Nice work!
              </p>
            </div>
          )}
        </>
      )}

      {/* MARC Cataloging Tab */}
      {activeTab === 'marc' && (
        <>
          {/* Batch Export Bar */}
          {selectedForExport.length > 0 && (
            <div className="bg-purple-50 dark:bg-purple-900/30 rounded-xl p-4 flex items-center justify-between">
              <span className="text-purple-700 dark:text-purple-300 font-medium">
                {selectedForExport.length} book{selectedForExport.length !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedForExport([])}
                  className="px-3 py-1.5 text-sm border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-100 dark:bg-purple-900/30 dark:hover:bg-purple-900/50"
                >
                  Clear Selection
                </button>
                <button
                  onClick={async () => {
                    try {
                      const blob = await exportBatchMARC(selectedForExport, 'marc21')
                      const url = window.URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `marc_export_${new Date().toISOString().slice(0, 10)}.mrc`
                      a.click()
                      window.URL.revokeObjectURL(url)
                      toast.success(t('toast.staffIndieReview.exportedLengthMarcRecords', { length: selectedForExport.length }))
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : t('toast.adminMaterialCosts.exportFailed'))
                    }
                  }}
                  className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4" />
                  Export MARC21
                </button>
              </div>
            </div>
          )}

          {catalogingLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : catalogingData && catalogingData.items.length > 0 ? (
            <div className="space-y-4">
              {/* Cataloging List */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-earth-700">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedForExport.length === catalogingData.items.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedForExport(catalogingData.items.map(i => i.ebook_id))
                            } else {
                              setSelectedForExport([])
                            }
                          }}
                          className="rounded border-lsc-border"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-lsc-dark dark:text-lsc-cream">Title</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-lsc-dark dark:text-lsc-cream">Author</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-lsc-dark dark:text-lsc-cream">Genre</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-lsc-dark dark:text-lsc-cream">LCSH</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-lsc-dark dark:text-lsc-cream">Call #</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-lsc-dark dark:text-lsc-cream">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {catalogingData.items.map(item => (
                      <tr key={item.ebook_id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedForExport.includes(item.ebook_id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedForExport([...selectedForExport, item.ebook_id])
                              } else {
                                setSelectedForExport(selectedForExport.filter(id => id !== item.ebook_id))
                              }
                            }}
                            className="rounded border-lsc-border"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {item.title}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          {item.author_pen_name}
                        </td>
                        <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          {item.genre ? formatGenre(item.genre) : '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.has_lcsh ? (
                            <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                          ) : (
                            <span className="text-lsc-dark/30 dark:text-lsc-cream/60">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.has_call_number ? (
                            <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                          ) : (
                            <span className="text-lsc-dark/30 dark:text-lsc-cream/60">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedMarcEbook(item.ebook_id)}
                            className="px-3 py-1 text-sm bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900"
                          >
                            Edit MARC
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {catalogingData.pages > 1 && (
                <div className="flex justify-center gap-2 pt-4">
                  <button
                    onClick={() => setMarcPage(p => Math.max(1, p - 1))}
                    disabled={marcPage === 1}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-lsc-dark dark:text-lsc-cream">
                    Page {marcPage} of {catalogingData.pages}
                  </span>
                  <button
                    onClick={() => setMarcPage(p => p + 1)}
                    disabled={marcPage >= catalogingData.pages}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <Library className="w-16 h-16 mx-auto mb-4 text-purple-500/50" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                No books pending cataloging
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                All approved books have been cataloged with MARC data.
              </p>
            </div>
          )}

          {/* MARC Edit Modal */}
          {selectedMarcEbook && (
            <MARCEditModal
              ebookId={selectedMarcEbook}
              onClose={() => setSelectedMarcEbook(null)}
            />
          )}
        </>
      )}
    </div>
    </AdminShell>
  )
}
