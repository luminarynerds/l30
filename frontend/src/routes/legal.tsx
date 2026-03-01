import { lazy } from 'react'
import { Route } from 'react-router-dom'
import { withAuth, withFeature } from './routeGuards'

const LegalResourcesPage = lazy(() => import('../pages/LegalResourcesPage'))
const LegalCalculatorsPage = lazy(() => import('../pages/LegalCalculatorsPage'))
const LegalDocumentWizardPage = lazy(() => import('../pages/LegalDocumentWizardPage'))
const BannedBooksPage = lazy(() => import('../pages/BannedBooksPage'))
const PublicBanTrackerPage = lazy(() => import('../pages/PublicBanTrackerPage'))
const AdvocacyPage = lazy(() => import('../pages/AdvocacyPage'))

export const legalRoutes: React.ReactElement = (
  <>
      <Route path="legal" element={<LegalResourcesPage />} />
      <Route path="legal/calculators" element={<LegalCalculatorsPage />} />
      <Route path="legal/wizard" element={withAuth(<LegalDocumentWizardPage />)} />
      <Route
        path="banned-books"
        element={withFeature('banned_books_tracking_enabled', <BannedBooksPage />)}
      />
      <Route
        path="intellectual-freedom"
        element={withFeature('banned_books_tracking_enabled', <BannedBooksPage />)}
      />
      <Route path="ban-tracker" element={<PublicBanTrackerPage />} />
      <Route path="advocacy" element={<AdvocacyPage />} />
  </>
)
