import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import RequireAuth from '../components/RequireAuth'
import { useAuth } from '../contexts/AuthContext'

const IndieCatalogPage = lazy(() => import('../pages/IndieCatalogPage'))
const IndieDiscoverPage = lazy(() => import('../pages/IndieDiscoverPage'))
const IndieFeedPage = lazy(() => import('../pages/IndieFeedPage'))
const IndieBookDetailPage = lazy(() => import('../pages/IndieBookDetailPage'))
const IndieAuthorProfilePage = lazy(() => import('../pages/IndieAuthorProfilePage'))
const IndieGenrePage = lazy(() => import('../pages/IndieGenrePage'))
const IndieCollectionPage = lazy(() => import('../pages/IndieCollectionPage'))
const IndieAuthorRegisterPage = lazy(() => import('../pages/IndieAuthorRegisterPage'))
const IndieAuthorDashboardPage = lazy(() => import('../pages/IndieAuthorDashboardPage'))
const IndieAuthorEarningsPage = lazy(() => import('../pages/IndieAuthorEarningsPage'))
const IndieAuthorAnalyticsPage = lazy(() => import('../pages/IndieAuthorAnalyticsPage'))
const IndieTaxCompliancePage = lazy(() => import('../pages/IndieTaxCompliancePage'))
const IndieBookFormPage = lazy(() => import('../pages/IndieBookFormPage'))
const IndieMyBorrowsPage = lazy(() => import('../pages/IndieMyBorrowsPage'))
const IndieAudiobookCatalogPage = lazy(() => import('../pages/IndieAudiobookCatalogPage'))
const IndieAudiobookDetailPage = lazy(() => import('../pages/IndieAudiobookDetailPage'))
const IndieAudiobookBorrowsPage = lazy(() => import('../pages/IndieAudiobookBorrowsPage'))
const IndieAudiobookFormPage = lazy(() => import('../pages/IndieAudiobookFormPage'))
const IndieVaultSubscriptionPage = lazy(() => import('../pages/IndieVaultSubscriptionPage'))
const IndieMySubscriptionPage = lazy(() => import('../pages/IndieMySubscriptionPage'))
const IndiePodConfigPage = lazy(() => import('../pages/IndiePodConfigPage'))
const IndiePodOrdersPage = lazy(() => import('../pages/IndiePodOrdersPage'))
const IndieVerificationPage = lazy(() => import('../pages/IndieVerificationPage'))
const DmcaNoticePage = lazy(() => import('../pages/DmcaNoticePage'))
const IndieMyCardsPage = lazy(() => import('../pages/IndieMyCardsPage'))
const IndieCardGalleryPage = lazy(() => import("../pages/IndieCardGalleryPage"))
const IndieAuthorBrowsePage = lazy(() => import('../pages/IndieAuthorBrowsePage'))
const IndieAuthorEditProfilePage = lazy(() => import('../pages/IndieAuthorEditProfilePage'))
const IndieReadingListPage = lazy(() => import('../pages/IndieReadingListPage'))
const IndieSharedListPage = lazy(() => import('../pages/IndieSharedListPage'))
const IndieEditorialPage = lazy(() => import('../pages/IndieEditorialPage'))
const IndieEditorialDetailPage = lazy(() => import('../pages/IndieEditorialDetailPage'))

/**
 * Redirects /indie/vault to either the subscription management page (active subscribers)
 * or the subscribe page (everyone else).
 */
function VaultRedirect(): React.ReactElement {
  const { user } = useAuth()

  const { data: card, isLoading } = useQuery<{
    status: string
    tier: string
    expires_at: string
    can_borrow: boolean
  } | null>({
    queryKey: ['ebook-access-card', 'my-card'],
    queryFn: async () => {
      const { fetchApi, isApiError } = await import('@/lib/api-client')
      try {
        return await fetchApi('/ebook-access-cards/my-card')
      } catch (error) {
        if (isApiError(error) && error.status === 404) return null
        throw error
      }
    },
    enabled: !!user,
    retry: false,
    staleTime: 60_000,
  })

  // Not logged in — go to subscribe page
  if (!user) {
    return <Navigate to="/indie/vault/subscribe" replace />
  }

  // Still loading subscription status — show nothing briefly
  if (isLoading) {
    return <div className="flex justify-center py-12"><div className="animate-spin w-8 h-8 border-4 border-lsc-orange border-t-transparent rounded-full" /></div>
  }

  // Active subscription — go to management page
  if (card && card.status === 'active') {
    return <Navigate to="/indie/vault/my-subscription" replace />
  }

  // No subscription or inactive — go to subscribe page
  return <Navigate to="/indie/vault/subscribe" replace />
}

export default function IndieRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<IndieCatalogPage />} />
      <Route path="catalog" element={<IndieCatalogPage />} />
      <Route path="discover" element={<IndieDiscoverPage />} />
      <Route path="feed" element={<IndieFeedPage />} />
      <Route path="my-borrows" element={<RequireAuth><IndieMyBorrowsPage /></RequireAuth>} />
      <Route path="book/new" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
      <Route path="book/edit/:id" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
      <Route path="book/:slug" element={<IndieBookDetailPage />} />
      <Route path="author/register" element={<IndieAuthorRegisterPage />} />
      <Route path="author/edit" element={<RequireAuth><IndieAuthorEditProfilePage /></RequireAuth>} />
      <Route path="authors" element={<Navigate to="/indie/author/browse" replace />} />
      <Route path="author/browse" element={<IndieAuthorBrowsePage />} />
      <Route path="author/:slug" element={<IndieAuthorProfilePage />} />
      <Route path="genre/:genre" element={<IndieGenrePage />} />
      <Route path="collection/:slug" element={<IndieCollectionPage />} />
      <Route path="dashboard" element={<RequireAuth><IndieAuthorDashboardPage /></RequireAuth>} />
      <Route path="earnings" element={<RequireAuth><IndieAuthorEarningsPage /></RequireAuth>} />
      <Route path="analytics" element={<RequireAuth><IndieAuthorAnalyticsPage /></RequireAuth>} />
      <Route path="tax" element={<RequireAuth><IndieTaxCompliancePage /></RequireAuth>} />
      <Route path="audiobooks" element={<IndieAudiobookCatalogPage />} />
      <Route path="audiobooks/my-borrows" element={<RequireAuth><IndieAudiobookBorrowsPage /></RequireAuth>} />
      <Route path="audiobooks/upload" element={<RequireAuth><IndieAudiobookFormPage /></RequireAuth>} />
      <Route path="audiobooks/new" element={<RequireAuth><IndieAudiobookFormPage /></RequireAuth>} />
      <Route path="audiobooks/:id" element={<IndieAudiobookDetailPage />} />
      <Route path="vault" element={<VaultRedirect />} />
      <Route path="vault/subscribe" element={<IndieVaultSubscriptionPage />} />
      <Route path="vault/my-subscription" element={<RequireAuth><IndieMySubscriptionPage /></RequireAuth>} />
      <Route path="pod/config" element={<RequireAuth><IndiePodConfigPage /></RequireAuth>} />
      <Route path="pod/orders" element={<RequireAuth><IndiePodOrdersPage /></RequireAuth>} />
      <Route path="verification" element={<RequireAuth><IndieVerificationPage /></RequireAuth>} />
      <Route path="dmca" element={<DmcaNoticePage />} />
      <Route path="my-cards" element={<RequireAuth><IndieMyCardsPage /></RequireAuth>} />
      <Route path="cards" element={<IndieCardGalleryPage />} />
      <Route path="reading-lists/:id" element={<RequireAuth><IndieReadingListPage /></RequireAuth>} />
      <Route path="lists/:shareToken" element={<IndieSharedListPage />} />
      <Route path="editorial" element={<IndieEditorialPage />} />
      <Route path="editorial/:id" element={<IndieEditorialDetailPage />} />
    </Routes>
  )
}
