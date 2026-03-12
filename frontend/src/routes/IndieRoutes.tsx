import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'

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
const IndiePayoutSettingsPage = lazy(() => import('../pages/IndiePayoutSettingsPage'))
const IndiePayoutHistoryPage = lazy(() => import('../pages/IndiePayoutHistoryPage'))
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

export default function IndieRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<IndieCatalogPage />} />
      <Route path="discover" element={<IndieDiscoverPage />} />
      <Route path="feed" element={<IndieFeedPage />} />
      <Route path="my-borrows" element={<RequireAuth><IndieMyBorrowsPage /></RequireAuth>} />
      <Route path="book/new" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
      <Route path="book/edit/:id" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
      <Route path="book/:slug" element={<IndieBookDetailPage />} />
      <Route path="author/register" element={<IndieAuthorRegisterPage />} />
      <Route path="author/:slug" element={<IndieAuthorProfilePage />} />
      <Route path="genre/:genre" element={<IndieGenrePage />} />
      <Route path="collection/:slug" element={<IndieCollectionPage />} />
      <Route path="dashboard" element={<RequireAuth><IndieAuthorDashboardPage /></RequireAuth>} />
      <Route path="earnings" element={<RequireAuth><IndieAuthorEarningsPage /></RequireAuth>} />
      <Route path="analytics" element={<RequireAuth><IndieAuthorAnalyticsPage /></RequireAuth>} />
      <Route path="settings" element={<RequireAuth><IndiePayoutSettingsPage /></RequireAuth>} />
      <Route path="payouts" element={<RequireAuth><IndiePayoutHistoryPage /></RequireAuth>} />
      <Route path="tax" element={<RequireAuth><IndieTaxCompliancePage /></RequireAuth>} />
      <Route path="audiobooks" element={<IndieAudiobookCatalogPage />} />
      <Route path="audiobooks/my-borrows" element={<RequireAuth><IndieAudiobookBorrowsPage /></RequireAuth>} />
      <Route path="audiobooks/upload" element={<RequireAuth><IndieAudiobookFormPage /></RequireAuth>} />
      <Route path="audiobooks/new" element={<RequireAuth><IndieAudiobookFormPage /></RequireAuth>} />
      <Route path="audiobooks/:id" element={<IndieAudiobookDetailPage />} />
      <Route path="vault" element={<Navigate to="/indie/vault/subscribe" replace />} />
      <Route path="vault/subscribe" element={<IndieVaultSubscriptionPage />} />
      <Route path="vault/my-subscription" element={<RequireAuth><IndieMySubscriptionPage /></RequireAuth>} />
      <Route path="pod/config" element={<RequireAuth><IndiePodConfigPage /></RequireAuth>} />
      <Route path="pod/orders" element={<RequireAuth><IndiePodOrdersPage /></RequireAuth>} />
      <Route path="verification" element={<RequireAuth><IndieVerificationPage /></RequireAuth>} />
      <Route path="dmca" element={<DmcaNoticePage />} />
      <Route path="my-cards" element={<RequireAuth><IndieMyCardsPage /></RequireAuth>} />
    </Routes>
  )
}
