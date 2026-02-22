import { lazy } from 'react'
import { Route } from 'react-router-dom'

const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const BibframeCatalogPage = lazy(() => import('../pages/BibframeCatalogPage'))
const CatalogItemPage = lazy(() => import('../pages/CatalogItemPage'))
const SemanticSearchPage = lazy(() => import('../pages/SemanticSearchPage'))
const SiteSearchPage = lazy(() => import('../pages/SiteSearchPage'))

export const catalogRoutes: React.ReactElement = (
  <>
      <Route path="catalog" element={<CatalogPage />} />
      <Route path="catalog/bibframe" element={<BibframeCatalogPage />} />
      <Route path="catalog/search" element={<SemanticSearchPage />} />
      <Route path="catalog/:id" element={<CatalogItemPage />} />
      <Route path="search" element={<SiteSearchPage />} />
  </>
)
