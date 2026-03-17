import { lazy } from 'react'
import { Route } from 'react-router-dom'

const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const BibframeCatalogPage = lazy(() => import('../pages/BibframeCatalogPage'))
const CatalogItemPage = lazy(() => import('../pages/CatalogItemPage'))
const SemanticSearchPage = lazy(() => import('../pages/SemanticSearchPage'))
const SiteSearchPage = lazy(() => import('../pages/SiteSearchPage'))
const EbooksPage = lazy(() => import('../pages/EbooksPage'))
const EbookDetailPage = lazy(() => import('../pages/EbookDetailPage'))
const MyEbooksPage = lazy(() => import('../pages/MyEbooksPage'))
const MyBooksPage = lazy(() => import('../pages/MyBooksPage'))
const ReadingShelfPage = lazy(() => import('../pages/ReadingShelfPage'))
const EbookCollectionsPage = lazy(() => import('../pages/EbookCollectionsPage'))

export const catalogRoutes: React.ReactElement = (
  <>
      <Route path="catalog" element={<CatalogPage />} />
      <Route path="catalog/bibframe" element={<BibframeCatalogPage />} />
      <Route path="catalog/search" element={<SemanticSearchPage />} />
      <Route path="catalog/:id" element={<CatalogItemPage />} />
      <Route path="search" element={<SiteSearchPage />} />
      <Route path="my-books" element={<MyBooksPage />} />
      <Route path="my-shelf" element={<ReadingShelfPage />} />
      <Route path="ebooks" element={<EbooksPage />} />
      <Route path="ebooks/collections" element={<EbookCollectionsPage />} />
      <Route path="ebooks/my" element={<MyEbooksPage />} />
      <Route path="ebooks/:id" element={<EbookDetailPage />} />
  </>
)
