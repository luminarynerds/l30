/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'

const IndieCatalogPage = lazy(() => import('../pages/IndieCatalogPage'))
const IndieDiscoverPage = lazy(() => import('../pages/IndieDiscoverPage'))
const IndieBookDetailPage = lazy(() => import('../pages/IndieBookDetailPage'))
const IndieAuthorProfilePage = lazy(() => import('../pages/IndieAuthorProfilePage'))
const IndieAuthorBrowsePage = lazy(() => import('../pages/IndieAuthorBrowsePage'))
const IndieGenrePage = lazy(() => import('../pages/IndieGenrePage'))
const IndieCollectionPage = lazy(() => import('../pages/IndieCollectionPage'))
const IndieMyBorrowsPage = lazy(() => import('../pages/IndieMyBorrowsPage'))
const IndieSavedBooksPage = lazy(() => import('../pages/IndieSavedBooksPage'))
const IndieReadingListsPage = lazy(() => import('../pages/IndieReadingListsPage'))
const IndieReadingListDetailPage = lazy(() => import('../pages/IndieReadingListDetailPage'))
const IndiePublicListPage = lazy(() => import('../pages/IndiePublicListPage'))

function MetisLibRedirect({ path }: { path: string }) {
  window.location.href = `https://metislib.org${path}`
  return null
}

export default function IndieRoutes(): React.ReactElement {
  return (
    <Routes>
      {/* Patron-facing catalog (backed by MetisLib proxy) */}
      <Route index element={<IndieCatalogPage />} />
      <Route path="discover" element={<IndieDiscoverPage />} />
      <Route path="book/:slug" element={<IndieBookDetailPage />} />
      <Route path="author/browse" element={<IndieAuthorBrowsePage />} />
      <Route path="author/:slug" element={<IndieAuthorProfilePage />} />
      <Route path="genre/:genre" element={<IndieGenrePage />} />
      <Route path="collection/:slug" element={<IndieCollectionPage />} />
      <Route path="my-borrows" element={<RequireAuth><IndieMyBorrowsPage /></RequireAuth>} />
      <Route path="saved" element={<RequireAuth><IndieSavedBooksPage /></RequireAuth>} />

      {/* Author portal redirects to MetisLib */}
      <Route path="author/register" element={<MetisLibRedirect path="/author/register" />} />
      <Route path="dashboard" element={<MetisLibRedirect path="/author/dashboard" />} />
      <Route path="earnings" element={<MetisLibRedirect path="/author/earnings" />} />
      <Route path="analytics" element={<MetisLibRedirect path="/author/analytics" />} />
      <Route path="tax" element={<MetisLibRedirect path="/author/tax" />} />
      <Route path="book/new" element={<MetisLibRedirect path="/author/books/new" />} />
      <Route path="book/edit/:id" element={<MetisLibRedirect path="/author/books" />} />
      <Route path="author/edit" element={<MetisLibRedirect path="/author/profile" />} />

      {/* Reading lists */}
      <Route path="lists" element={<RequireAuth><IndieReadingListsPage /></RequireAuth>} />
      <Route path="lists/shared/:token" element={<IndiePublicListPage />} />
      <Route path="lists/:id" element={<RequireAuth><IndieReadingListDetailPage /></RequireAuth>} />

      {/* Catch-all for removed pages */}
      <Route path="*" element={<Navigate to="/indie" replace />} />
    </Routes>
  )
}
