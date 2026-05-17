/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy } from 'react'
import { Navigate, Route } from 'react-router-dom'

const DiscoverPage = lazy(() => import('../pages/DiscoverPage'))
const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const BibframeCatalogPage = lazy(() => import('../pages/BibframeCatalogPage'))
const CatalogItemPage = lazy(() => import('../pages/CatalogItemPage'))
const SemanticSearchPage = lazy(() => import('../pages/SemanticSearchPage'))
const SiteSearchPage = lazy(() => import('../pages/SiteSearchPage'))
const FederatedSearchPage = lazy(() => import('../pages/FederatedSearchPage'))
const EbooksPage = lazy(() => import('../pages/EbooksPage'))
const EbookDetailPage = lazy(() => import('../pages/EbookDetailPage'))
const MyEbooksPage = lazy(() => import('../pages/MyEbooksPage'))
const ReadingShelfPage = lazy(() => import('../pages/ReadingShelfPage'))
const EbookCollectionsPage = lazy(() => import('../pages/EbookCollectionsPage'))
const MoodResultsPage = lazy(() => import('../pages/catalog/components/MoodResultsPage'))
const BrowseSeriesPage = lazy(() => import('../pages/catalog/BrowseSeriesPage'))

export const catalogRoutes: React.ReactElement = (
  <>
      <Route path="discover" element={<DiscoverPage />} />
      <Route path="catalog" element={<CatalogPage />} />
      <Route path="catalog/bibframe" element={<BibframeCatalogPage />} />
      <Route path="catalog/search" element={<SemanticSearchPage />} />
      <Route path="catalog/mood/:slug" element={<MoodResultsPage />} />
      <Route path="catalog/series" element={<BrowseSeriesPage />} />
      <Route path="catalog/:id" element={<CatalogItemPage />} />
      <Route path="search" element={<SiteSearchPage />} />
      <Route path="catalog/partner-search" element={<FederatedSearchPage />} />
      <Route path="my-books" element={<Navigate to="/account?tab=ebooks" replace />} />
      <Route path="my-shelf" element={<ReadingShelfPage />} />
      <Route path="ebooks" element={<EbooksPage />} />
      <Route path="ebooks/collections" element={<EbookCollectionsPage />} />
      <Route path="ebooks/my" element={<MyEbooksPage />} />
      <Route path="ebooks/:id" element={<EbookDetailPage />} />
  </>
)
