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
      <Route path="genealogy" element={<GenealogyPage />} />
      <Route path="genealogy/training" element={withFeature('training_modules_enabled', <GenealogyTrainingPage />)} />
      <Route path="genealogy/inquiry" element={<GenealogyInquiryPage />} />
      <Route path="genealogy/ask-genealogist" element={<AskGenealogyPage />} />
      <Route path="genealogy/archives" element={<CommunityArchivesPage />} />
      <Route path="genealogy/archives/submit" element={<ArchiveSubmissionFormPage />} />
      <Route path="genealogy/research" element={withAuth(<GenealogyResearchPage />)} />
      <Route path="genealogy/research/projects/:projectId/tree" element={withAuth(<FamilyTreePageWrapper />)} />
      <Route path="genealogy/research/projects/:projectId/documents" element={withAuth(<GenealogyDocumentsPageWrapper />)} />
      <Route path="genealogy/research/projects/:projectId/dna" element={withAuth(<GenealogyDNAPageWrapper />)} />
    </>
  )
}
