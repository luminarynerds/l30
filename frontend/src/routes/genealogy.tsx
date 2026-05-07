/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from 'react'
import { Route, useParams } from 'react-router-dom'
import { withAuth, withFeature } from './routeGuards'

const GenealogyPage = lazy(() => import('../pages/GenealogyPage'))
const GenealogyTrainingPage = lazy(() => import('../pages/GenealogyTrainingPage'))
const GenealogyInquiryPage = lazy(() => import('../pages/GenealogyInquiryPage'))
const AskGenealogyPage = lazy(() => import('../pages/AskGenealogyPage'))
const CommunityArchivesPage = lazy(() => import('../pages/CommunityArchivesPage'))
const ArchiveSubmissionFormPage = lazy(() => import('../pages/ArchiveSubmissionFormPage'))
const GenealogyResearchPage = lazy(() => import('../pages/GenealogyResearchPage'))
const FamilyTreePage = lazy(() => import('../pages/FamilyTreePage'))
const GenealogyDocumentsPage = lazy(() => import('../pages/GenealogyDocumentsPage'))
const GenealogyDNAPage = lazy(() => import('../pages/GenealogyDNAPage'))

function InlineRouteFallback(): React.ReactElement {
  return <div className="min-h-[30vh] p-4" role="status" aria-live="polite">Loading...</div>
}

function FamilyTreePageWrapper(): React.ReactElement {
  const { projectId } = useParams<{ projectId: string }>()
  return (
    <Suspense fallback={<InlineRouteFallback />}>
      <FamilyTreePage projectId={Number(projectId)} />
    </Suspense>
  )
}

function GenealogyDocumentsPageWrapper(): React.ReactElement {
  const { projectId } = useParams<{ projectId: string }>()
  return (
    <Suspense fallback={<InlineRouteFallback />}>
      <GenealogyDocumentsPage projectId={Number(projectId)} />
    </Suspense>
  )
}

function GenealogyDNAPageWrapper(): React.ReactElement {
  const { projectId } = useParams<{ projectId: string }>()
  return (
    <Suspense fallback={<InlineRouteFallback />}>
      <GenealogyDNAPage projectId={Number(projectId)} />
    </Suspense>
  )
}

export function renderGenealogyRoutesFragment(): React.ReactElement {
  return (
    <>
      <Route path="genealogy" element={withFeature('genealogy_enabled', <GenealogyPage />)} />
      <Route path="genealogy/training" element={withFeature('training_modules_enabled', <GenealogyTrainingPage />)} />
      <Route path="genealogy/inquiry" element={withFeature('genealogy_enabled', <GenealogyInquiryPage />)} />
      <Route path="genealogy/ask-genealogist" element={withFeature('genealogy_enabled', <AskGenealogyPage />)} />
      <Route path="genealogy/archives" element={withFeature('genealogy_enabled', <CommunityArchivesPage />)} />
      <Route path="genealogy/archives/submit" element={withFeature('genealogy_enabled', <ArchiveSubmissionFormPage />)} />
      <Route path="genealogy/research" element={withFeature('genealogy_enabled', withAuth(<GenealogyResearchPage />))} />
      <Route path="genealogy/research/projects/:projectId/tree" element={withFeature('genealogy_enabled', withAuth(<FamilyTreePageWrapper />))} />
      <Route path="genealogy/research/projects/:projectId/documents" element={withFeature('genealogy_enabled', withAuth(<GenealogyDocumentsPageWrapper />))} />
      <Route path="genealogy/research/projects/:projectId/dna" element={withFeature('genealogy_enabled', withAuth(<GenealogyDNAPageWrapper />))} />
    </>
  )
}
