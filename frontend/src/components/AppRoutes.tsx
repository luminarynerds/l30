import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Routes, Route, useParams } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useTranslation } from '../i18n/I18nContext'
import ErrorBoundary from './ErrorBoundary'
import Layout from './Layout'
import ScrollToTop from './ScrollToTop'
import RouteAnnouncer from './RouteAnnouncer'
import RequireAuth from './RequireAuth'
import RequireFeature from './RequireFeature'
import { lazyWithRetry } from '../utils/lazyWithRetry'

// Eagerly loaded - HomePage is above-the-fold / first paint
import HomePage from '../pages/HomePage'

// Domain route modules - lazy-loaded so their imports are only parsed on first visit
const StaffRoutes = lazy(() => import('../routes/StaffRoutes'))
const AdminRoutes = lazy(() => import('../routes/AdminRoutes'))
const BoardRoutes = lazy(() => import('../routes/BoardRoutes'))
const IndieRoutes = lazy(() => import('../routes/IndieRoutes'))
const LearnRoutes = lazy(() => import('../routes/LearnRoutes'))

// Lazy-loaded page components for remaining public/shared routes
const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const BibframeCatalogPage = lazy(() => import('../pages/BibframeCatalogPage'))
const CatalogItemPage = lazy(() => import('../pages/CatalogItemPage'))
const SemanticSearchPage = lazy(() => import('../pages/SemanticSearchPage'))
const SiteSearchPage = lazy(() => import('../pages/SiteSearchPage'))
const EventsPage = lazy(() => import('../pages/EventsPage'))
const EventDetailPage = lazy(() => import('../pages/EventDetailPage'))
const ReadingProgramsPage = lazy(() => import('../pages/ReadingProgramsPage'))
const ReadingLogsPage = lazy(() => import('../pages/ReadingLogsPage'))
const ReadingMinutesPage = lazy(() => import('../pages/ReadingMinutesPage'))
const TeacherReadingDashboardPage = lazy(() => import('../pages/TeacherReadingDashboardPage'))
const DigitalResourcesPage = lazy(() => import('../pages/DigitalResourcesPage'))
const AIToolsPage = lazy(() => import('../pages/AIToolsPage'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const BusinessResourcesPage = lazy(() => import('../pages/BusinessResourcesPage'))
const LegalResourcesPage = lazy(() => import('../pages/LegalResourcesPage'))
const LegalDocumentWizardPage = lazy(() => import('../pages/LegalDocumentWizardPage'))
const LegalCalculatorsPage = lazy(() => import('../pages/LegalCalculatorsPage'))
const CommunityResourcesPage = lazyWithRetry(() => import('../pages/CommunityResourcesPage'), 'community-resources-page')
const AboutUsPage = lazy(() => import('../pages/AboutUsPage'))
const AccessibilityPage = lazy(() => import('../pages/AccessibilityPage'))
const TechSupportPage = lazy(() => import('../pages/TechSupportPage'))
const MakerspacePage = lazy(() => import('../pages/MakerspacePage'))
const WiFiPage = lazy(() => import('../pages/WiFiPage'))
const RoomBookingPage = lazy(() => import('../pages/RoomBookingPage'))
const ContactPage = lazy(() => import('../pages/ContactPage'))
const FAQPage = lazy(() => import('../pages/FAQPage'))
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'))
const TermsOfServicePage = lazy(() => import('../pages/TermsOfServicePage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
// Auth pages
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'))
const VerifyEmailPage = lazy(() => import('../pages/VerifyEmailPage'))
const LoginPage = lazy(() => import('../pages/LoginPage'))
const RegisterPage = lazy(() => import('../pages/RegisterPage'))
// Learning paths (top-level routes outside /learn)
const LearningPathsPage = lazy(() => import('../pages/LearningPathsPage'))
const LearningPathDetailPage = lazy(() => import('../pages/LearningPathDetailPage'))
// Public pages
const AboutPage = lazy(() => import('../pages/AboutPage'))
const DonatePage = lazy(() => import('../pages/DonatePage'))
const OurStoryPage = lazy(() => import('../pages/OurStoryPage'))
const ReleaseRadarPage = lazy(() => import('../pages/ReleaseRadarPage'))
const StrategicPlanPage = lazy(() => import('../pages/StrategicPlanPage'))
const AskLibrarianPage = lazy(() => import('../pages/AskLibrarianPage'))
const YouthPage = lazy(() => import('../pages/YouthPage'))
// Indie author registration alias
const IndieAuthorRegisterPage = lazy(() => import('../pages/IndieAuthorRegisterPage'))
const IndieBookFormPage = lazy(() => import('../pages/IndieBookFormPage'))
// Announcements & notifications
const AnnouncementsPage = lazy(() => import('../pages/AnnouncementsPage'))
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'))
const KnowledgeBasePage = lazy(() => import('../pages/KnowledgeBasePage'))
// Reading & gamification
const ReadToReducePage = lazy(() => import('../pages/ReadToReducePage'))
const ReadingGamificationPage = lazy(() => import('../pages/ReadingGamificationPage'))
const CertificateVerificationPage = lazy(() => import('../pages/CertificateVerificationPage'))
const PublicReadingListsPage = lazy(() => import('../pages/PublicReadingListsPage'))
// Streaming
const StreamingPage = lazy(() => import('../pages/StreamingPage'))
// Gutenberg
const GutenbergPage = lazy(() => import('../pages/GutenbergPage'))
// Rubrics
const RubricsPage = lazy(() => import('../pages/RubricsPage'))
const RubricDetailPage = lazy(() => import('../pages/RubricDetailPage'))
const RubricAssessPage = lazy(() => import('../pages/RubricAssessPage'))
// Branch finder
const BranchesPage = lazy(() => import('../pages/BranchesPage'))
// Databases
const DatabasesPage = lazy(() => import('../pages/DatabasesPage'))
// Genealogy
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
// Self-serve tech support guides
const SelfServiceTechSupportHub = lazy(() => import('../pages/SelfServiceTechSupportHub'))
const WirelessPrintingGuide = lazy(() => import('../pages/guides/WirelessPrintingGuide'))
const EmailAccountGuide = lazy(() => import('../pages/guides/EmailAccountGuide'))
const WiFiTroubleshootingGuide = lazy(() => import('../pages/guides/WiFiTroubleshootingGuide'))
const PasswordResetGuide = lazy(() => import('../pages/guides/PasswordResetGuide'))
const EmailOnPhoneGuide = lazy(() => import('../pages/guides/EmailOnPhoneGuide'))
const LibraryCardGuide = lazy(() => import('../pages/guides/LibraryCardGuide'))
const ScamRecognitionGuide = lazy(() => import('../pages/guides/ScamRecognitionGuide'))
const CheckPrintJobsGuide = lazy(() => import('../pages/guides/CheckPrintJobsGuide'))
// Seed Library & Cannabis
const SeedLibraryPage = lazy(() => import('../pages/SeedLibraryPage'))
const CannabisPage = lazy(() => import('../pages/CannabisPage'))
// Careers & Status
const CareersPage = lazy(() => import('../pages/CareersPage'))
const StatusPage = lazy(() => import('../pages/StatusPage'))
const SystemStatusPage = lazy(() => import('../pages/SystemStatusPage'))
// Material Costs & Banned Books
const MaterialCostComparisonPage = lazy(() => import('../pages/MaterialCostComparisonPage'))
const BannedBooksPage = lazy(() => import('../pages/BannedBooksPage'))
// Card Application
const CardApplicationPage = lazy(() => import('../pages/CardApplicationPage'))
// Onboarding
const OnboardingWelcomePage = lazy(() => import('../pages/onboarding/WelcomePage'))
const OnboardingPreferencesPage = lazy(() => import('../pages/onboarding/PreferencesPage'))
const OnboardingBranchPage = lazy(() => import('../pages/onboarding/BranchPage'))
const OnboardingTourPage = lazy(() => import('../pages/onboarding/TourPage'))
const OnboardingCompletePage = lazy(() => import('../pages/onboarding/CompletePage'))
// Youth
const YouthHomeworkHelpPage = lazy(() => import('../pages/YouthHomeworkHelpPage'))
const YouthCodingTracksPage = lazy(() => import('../pages/YouthCodingTracksPage'))
const YouthTeenMentorsPage = lazy(() => import('../pages/YouthTeenMentorsPage'))
const YouthMakerspacePage = lazy(() => import('../pages/YouthMakerspacePage'))
const YouthCommunityArchivesPage = lazy(() => import('../pages/YouthCommunityArchivesPage'))
// School-Library Partnership
const TeacherReadingListsPage = lazy(() => import('../pages/TeacherReadingListsPage'))
const ProfessionalDevelopmentPage = lazy(() => import('../pages/ProfessionalDevelopmentPage'))
const LibrarianConsultationPage = lazy(() => import('../pages/LibrarianConsultationPage'))
const FamilyReadingChallengesPage = lazy(() => import('../pages/FamilyReadingChallengesPage'))
const LibraryVisitSchedulingPage = lazy(() => import('../pages/LibraryVisitSchedulingPage'))
// Library AI Agents
const LibraryAgentsPage = lazy(() => import('../pages/LibraryAgentsPage'))
// Shift Swap (top-level alias)
const ShiftSwapBoard = lazy(() => import('../pages/ShiftSwapBoard'))
// Site Enhancement pages
const MyReadingInsightsPage = lazy(() => import('../pages/MyReadingInsightsPage'))
const BookClubsPage = lazy(() => import('../pages/BookClubsPage'))
const BookClubDetailPage = lazy(() => import('../pages/BookClubDetailPage'))
const BookClubDiscussionPage = lazy(() => import('../pages/BookClubDiscussionPage'))
const NotificationPreferencesPage = lazy(() => import('../pages/NotificationPreferencesPage'))
// Emergency operations
const EmergencyOperationsDashboardPage = lazy(() => import('../pages/EmergencyOperationsDashboardPage'))
const EmergencyOperationsOfflineModePage = lazy(() => import('../pages/EmergencyOperationsOfflineModePage'))
const EmergencyOperationsPaperBackupPage = lazy(() => import('../pages/EmergencyOperationsPaperBackupPage'))
const EmergencyOperationsDataSyncPage = lazy(() => import('../pages/EmergencyOperationsDataSyncPage'))
const EmergencyOperationsCascadePage = lazy(() => import('../pages/EmergencyOperationsCascadePage'))
const EmergencyOperationsClosurePage = lazy(() => import('../pages/EmergencyOperationsClosurePage'))
const EmergencyOperationsServicePriorityPage = lazy(() => import('../pages/EmergencyOperationsServicePriorityPage'))
const EmergencyOperationsRecoveryPage = lazy(() => import('../pages/EmergencyOperationsRecoveryPage'))
const EmergencyOperationsInsurancePage = lazy(() => import('../pages/EmergencyOperationsInsurancePage'))
const EmergencyOperationsAssessmentPage = lazy(() => import('../pages/EmergencyOperationsAssessmentPage'))
const EmergencyOperationsCommunityHubPage = lazy(() => import('../pages/EmergencyOperationsCommunityHubPage'))

// Wrapper components for genealogy research sub-pages (extract projectId from URL)
function FamilyTreePageWrapper() {
  const { projectId } = useParams<{ projectId: string }>()
  return <Suspense fallback={<RouteLoadingFallback />}><FamilyTreePage projectId={Number(projectId)} /></Suspense>
}

function GenealogyDocumentsPageWrapper() {
  const { projectId } = useParams<{ projectId: string }>()
  return <Suspense fallback={<RouteLoadingFallback />}><GenealogyDocumentsPage projectId={Number(projectId)} /></Suspense>
}

function GenealogyDNAPageWrapper() {
  const { projectId } = useParams<{ projectId: string }>()
  return <Suspense fallback={<RouteLoadingFallback />}><GenealogyDNAPage projectId={Number(projectId)} /></Suspense>
}

// Skeleton-based loading fallback for code-split routes
// Uses a stable layout to minimize CLS (Cumulative Layout Shift)
function RouteLoadingFallback() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] px-4 py-8 max-w-5xl mx-auto" role="status" aria-label="Loading page" aria-live="polite">
      {/* Skeleton header - fixed height prevents layout shift */}
      <div className="h-8 w-64 bg-earth-200 dark:bg-earth-700 rounded-lg mb-6 motion-safe:animate-pulse" aria-hidden="true" />
      {/* Skeleton content blocks */}
      <div className="space-y-4" aria-hidden="true">
        <div className="h-4 w-full bg-earth-100 dark:bg-earth-800 rounded motion-safe:animate-pulse" />
        <div className="h-4 w-5/6 bg-earth-100 dark:bg-earth-800 rounded motion-safe:animate-pulse" />
        <div className="h-4 w-4/6 bg-earth-100 dark:bg-earth-800 rounded motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8" aria-hidden="true">
        <div className="h-40 bg-earth-100 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
        <div className="h-40 bg-earth-100 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
        <div className="h-40 bg-earth-100 dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" />
      </div>
      <p className="sr-only">{t('common.loading')}</p>
    </div>
  )
}

export default function AppRoutes(): React.ReactElement {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <RouteAnnouncer />
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            {/* Auth routes (no layout) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* Patron onboarding flow (no layout - full-screen wizard) */}
            <Route path="/onboarding/welcome" element={<RequireAuth><OnboardingWelcomePage /></RequireAuth>} />
            <Route path="/onboarding/preferences" element={<RequireAuth><OnboardingPreferencesPage /></RequireAuth>} />
            <Route path="/onboarding/branch" element={<RequireAuth><OnboardingBranchPage /></RequireAuth>} />
            <Route path="/onboarding/tour" element={<RequireAuth><OnboardingTourPage /></RequireAuth>} />
            <Route path="/onboarding/complete" element={<RequireAuth><OnboardingCompletePage /></RequireAuth>} />

            {/* Main routes with layout */}
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />

              {/* Domain route modules - each is a lazy-loaded sub-router */}
              <Route path="staff/*" element={<StaffRoutes />} />
              <Route path="admin/*" element={<AdminRoutes />} />
              <Route path="board/*" element={<BoardRoutes />} />
              <Route path="board-management" element={<Navigate to="/board/meetings" replace />} />
              <Route path="indie/*" element={<IndieRoutes />} />
              <Route path="learn/*" element={<LearnRoutes />} />

              {/* Catalog */}
              <Route path="catalog" element={<CatalogPage />} />
              <Route path="catalog/bibframe" element={<BibframeCatalogPage />} />
              <Route path="catalog/search" element={<SemanticSearchPage />} />
              <Route path="catalog/:id" element={<CatalogItemPage />} />
              <Route path="search" element={<SiteSearchPage />} />

              {/* Events & Programs */}
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:seriesSlug" element={<EventsPage />} />
              <Route path="events/detail/:eventId" element={<EventDetailPage />} />
              <Route path="programs" element={<ReadingProgramsPage />} />
              <Route path="reading-logs" element={<ReadingLogsPage />} />
              <Route path="reading-minutes" element={<RequireAuth><ReadingMinutesPage /></RequireAuth>} />
              <Route path="releases" element={<ReleaseRadarPage />} />

              {/* Digital & Streaming */}
              <Route path="digital" element={<DigitalResourcesPage />} />
              <Route path="streaming" element={<StreamingPage />} />
              <Route path="databases" element={<DatabasesPage />} />
              <Route path="gutenberg" element={<GutenbergPage />} />

              {/* Genealogy */}
              <Route path="genealogy" element={<GenealogyPage />} />
              <Route path="genealogy/training" element={<GenealogyTrainingPage />} />
              <Route path="genealogy/inquiry" element={<GenealogyInquiryPage />} />
              <Route path="genealogy/ask-genealogist" element={<AskGenealogyPage />} />
              <Route path="genealogy/archives" element={<CommunityArchivesPage />} />
              <Route path="genealogy/archives/submit" element={<ArchiveSubmissionFormPage />} />
              <Route path="genealogy/research" element={<RequireAuth><GenealogyResearchPage /></RequireAuth>} />
              <Route path="genealogy/research/projects/:projectId/tree" element={<RequireAuth><FamilyTreePageWrapper /></RequireAuth>} />
              <Route path="genealogy/research/projects/:projectId/documents" element={<RequireAuth><GenealogyDocumentsPageWrapper /></RequireAuth>} />
              <Route path="genealogy/research/projects/:projectId/dna" element={<RequireAuth><GenealogyDNAPageWrapper /></RequireAuth>} />

              {/* AI */}
              <Route path="ai" element={<AIToolsPage />} />
              <Route path="ai/agents" element={<LibraryAgentsPage />} />

              {/* Account & Auth-required */}
              <Route path="accessibility" element={<AccessibilityPage />} />
              <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
              <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
              {/* Enhancement 1: Patron Reading Insights */}
              <Route path="my-reading-insights" element={<RequireAuth><MyReadingInsightsPage /></RequireAuth>} />
              {/* Enhancement 2: Book Club Discussion Forum */}
              <Route path="book-clubs" element={<BookClubsPage />} />
              <Route path="book-clubs/:id" element={<BookClubDetailPage />} />
              <Route path="book-clubs/:id/discuss/:meetingId" element={<BookClubDiscussionPage />} />
              {/* Enhancement 5: Notification Preferences */}
              <Route path="notifications/preferences" element={<RequireAuth><NotificationPreferencesPage /></RequireAuth>} />

              {/* Information pages */}
              <Route path="business" element={<BusinessResourcesPage />} />
              <Route path="legal" element={<LegalResourcesPage />} />
              <Route path="legal/calculators" element={<LegalCalculatorsPage />} />
              <Route path="legal/wizard" element={<RequireAuth><LegalDocumentWizardPage /></RequireAuth>} />
              <Route path="community" element={<CommunityResourcesPage />} />
              <Route path="about" element={<AboutUsPage />} />
              <Route path="about/our-story" element={<OurStoryPage />} />
              <Route path="about/library" element={<AboutPage />} />
              <Route path="tech" element={<TechSupportPage />} />
              <Route path="makerspace" element={<MakerspacePage />} />
              <Route path="wifi" element={<WiFiPage />} />
              <Route path="rooms" element={<RoomBookingPage />} />
              <Route path="branches" element={<BranchesPage />} />
              <Route path="locations" element={<BranchesPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="donate" element={<DonatePage />} />
              <Route path="careers" element={<CareersPage />} />
              <Route path="faq" element={<FAQPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="terms" element={<TermsOfServicePage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="help" element={<KnowledgeBasePage />} />
              <Route path="knowledge-base" element={<KnowledgeBasePage />} />
              <Route path="strategic-plan" element={<StrategicPlanPage />} />
              <Route path="ask-librarian" element={<AskLibrarianPage />} />
              <Route path="transparency/material-costs" element={<MaterialCostComparisonPage />} />
              <Route path="apply-for-card" element={<Navigate to="/card-application" replace />} />
              <Route path="card-application" element={<CardApplicationPage />} />
              <Route path="status" element={<StatusPage />} />
              <Route path="system-status" element={<SystemStatusPage />} />

              {/* Emergency operations */}
              <Route path="emergency-operations" element={<RequireAuth><EmergencyOperationsDashboardPage /></RequireAuth>} />
              <Route path="emergency-operations/status" element={<RequireAuth><EmergencyOperationsDashboardPage /></RequireAuth>} />
              <Route path="emergency-operations/offline-mode" element={<RequireAuth><EmergencyOperationsOfflineModePage /></RequireAuth>} />
              <Route path="emergency-operations/paper-backup" element={<RequireAuth><EmergencyOperationsPaperBackupPage /></RequireAuth>} />
              <Route path="emergency-operations/data-sync" element={<RequireAuth><EmergencyOperationsDataSyncPage /></RequireAuth>} />
              <Route path="emergency-operations/cascades" element={<RequireAuth><EmergencyOperationsCascadePage /></RequireAuth>} />
              <Route path="emergency-operations/closures" element={<RequireAuth><EmergencyOperationsClosurePage /></RequireAuth>} />
              <Route path="emergency-operations/service-priorities" element={<RequireAuth><EmergencyOperationsServicePriorityPage /></RequireAuth>} />
              <Route path="emergency-operations/recovery" element={<RequireAuth><EmergencyOperationsRecoveryPage /></RequireAuth>} />
              <Route path="emergency-operations/insurance" element={<RequireAuth><EmergencyOperationsInsurancePage /></RequireAuth>} />
              <Route path="emergency-operations/assessment" element={<RequireAuth><EmergencyOperationsAssessmentPage /></RequireAuth>} />
              <Route path="emergency-operations/community-hubs" element={<RequireAuth><EmergencyOperationsCommunityHubPage /></RequireAuth>} />

              {/* Youth */}
              <Route path="youth" element={<YouthPage />} />
              <Route path="youth/homework-help" element={<YouthHomeworkHelpPage />} />
              <Route path="youth/coding-tracks" element={<YouthCodingTracksPage />} />
              <Route path="youth/teen-mentors" element={<YouthTeenMentorsPage />} />
              <Route path="youth/makerspace" element={<YouthMakerspacePage />} />
              <Route path="youth/archives" element={<YouthCommunityArchivesPage />} />

              {/* Teacher / School-Library Partnership */}
              <Route path="teacher/reading-dashboard" element={<RequireAuth><TeacherReadingDashboardPage /></RequireAuth>} />
              <Route path="teacher/reading-lists" element={<RequireAuth><TeacherReadingListsPage /></RequireAuth>} />
              <Route path="teacher/professional-development" element={<RequireAuth><ProfessionalDevelopmentPage /></RequireAuth>} />
              <Route path="teacher/library-consultations" element={<RequireAuth><LibrarianConsultationPage /></RequireAuth>} />
              <Route path="teacher/family-challenges" element={<RequireAuth><FamilyReadingChallengesPage /></RequireAuth>} />
              <Route path="teacher/library-visits" element={<RequireAuth><LibraryVisitSchedulingPage /></RequireAuth>} />

              {/* Learning paths (top-level) */}
              <Route path="learning-paths" element={<LearningPathsPage />} />
              <Route path="learning-paths/:id" element={<LearningPathDetailPage />} />

              {/* Rubrics */}
              <Route path="rubrics" element={<RubricsPage />} />
              <Route path="rubrics/:rubricId" element={<RubricDetailPage />} />
              <Route path="rubrics/:rubricId/assess" element={<RubricAssessPage />} />
              <Route path="rubrics/:rubricId/assess/:assessmentId" element={<RubricAssessPage />} />

              {/* Reading & Gamification */}
              <Route path="read-to-reduce" element={<ReadToReducePage />} />
              <Route path="reading-challenge" element={<ReadingGamificationPage />} />
              <Route path="certificates" element={<CertificateVerificationPage />} />
              <Route path="certificates/verify" element={<CertificateVerificationPage />} />
              <Route path="public-reading-lists" element={<PublicReadingListsPage />} />

              {/* Self-serve tech support guides */}
              <Route path="tech-support" element={<SelfServiceTechSupportHub />} />
              <Route path="guides/wireless-printing" element={<WirelessPrintingGuide />} />
              <Route path="guides/email-account" element={<EmailAccountGuide />} />
              <Route path="guides/wifi-troubleshooting" element={<WiFiTroubleshootingGuide />} />
              <Route path="guides/password-reset" element={<PasswordResetGuide />} />
              <Route path="guides/email-on-phone" element={<EmailOnPhoneGuide />} />
              <Route path="guides/library-card" element={<LibraryCardGuide />} />
              <Route path="guides/scam-recognition" element={<ScamRecognitionGuide />} />
              <Route path="guides/check-print-jobs" element={<CheckPrintJobsGuide />} />

              {/* Feature-gated pages */}
              <Route path="seed-library" element={<RequireFeature feature="seed_library_enabled"><SeedLibraryPage /></RequireFeature>} />
              <Route path="cannabis" element={<CannabisPage />} />
              <Route path="banned-books" element={<RequireFeature feature="banned_books_tracking_enabled"><BannedBooksPage /></RequireFeature>} />
              <Route path="intellectual-freedom" element={<RequireFeature feature="banned_books_tracking_enabled"><BannedBooksPage /></RequireFeature>} />

              {/* Indie author registration aliases (top-level) */}
              <Route path="indie-authors/register" element={<IndieAuthorRegisterPage />} />
              <Route path="indie-authors/books/new" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />

              {/* Shift Swap (top-level alias) */}
              <Route path="shift-swap" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ShiftSwapBoard /></RequireAuth>} />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 5500,
            style: {
              background: "#2C2520",
              color: "#F9F7F4",
            },
            success: {
              duration: 4500,
            },
            error: {
              duration: 7000,
            },
            ariaProps: {
              role: 'status',
              'aria-live': 'polite',
            },
          }}
        />
      </BrowserRouter>
    </ErrorBoundary>
  )
}
