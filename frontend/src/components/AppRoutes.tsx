import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useTranslation } from '../i18n/I18nContext'
import ErrorBoundary from './ErrorBoundary'
import Layout from './Layout'
import ScrollToTop from './ScrollToTop'
import RouteAnnouncer from './RouteAnnouncer'

// Lazy-loaded page components for code splitting
const HomePage = lazy(() => import('../pages/HomePage'))
const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const CatalogItemPage = lazy(() => import('../pages/CatalogItemPage'))
const EventsPage = lazy(() => import('../pages/EventsPage'))
const ReadingProgramsPage = lazy(() => import('../pages/ReadingProgramsPage'))
const ReadingLogsPage = lazy(() => import('../pages/ReadingLogsPage'))
const AdminReadingProgramsPage = lazy(() => import('../pages/AdminReadingProgramsPage'))
const DigitalResourcesPage = lazy(() => import('../pages/DigitalResourcesPage'))
const AIToolsPage = lazy(() => import('../pages/AIToolsPage'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const BusinessResourcesPage = lazy(() => import('../pages/BusinessResourcesPage'))
const LegalResourcesPage = lazy(() => import('../pages/LegalResourcesPage'))
const CommunityResourcesPage = lazy(() => import('../pages/CommunityResourcesPage'))
const AboutUsPage = lazy(() => import('../pages/AboutUsPage'))
const AccessibilityPage = lazy(() => import('../pages/AccessibilityPage'))
const TechSupportPage = lazy(() => import('../pages/TechSupportPage'))
const MakerspacePage = lazy(() => import('../pages/MakerspacePage'))
const ContactPage = lazy(() => import('../pages/ContactPage'))
const FAQPage = lazy(() => import('../pages/FAQPage'))
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
// Auth pages
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'))
const VerifyEmailPage = lazy(() => import('../pages/VerifyEmailPage'))
const LoginPage = lazy(() => import('../pages/LoginPage'))
const RegisterPage = lazy(() => import('../pages/RegisterPage'))
// Learning pages
const LearnPage = lazy(() => import('../pages/LearnPage'))
const LearnCatalogPage = lazy(() => import('../pages/LearnCatalogPage'))
const CourseDetailPage = lazy(() => import('../pages/CourseDetailPage'))
const LessonViewerPage = lazy(() => import('../pages/LessonViewerPage'))
const LearningSettingsPage = lazy(() => import('../pages/LearningSettingsPage'))
const AchievementsPage = lazy(() => import('../pages/AchievementsPage'))
const LearningAnalyticsPage = lazy(() => import('../pages/LearningAnalyticsPage'))
const LabsPage = lazy(() => import('../pages/LabsPage'))
const AISaidWhatLab = lazy(() => import('../pages/labs/AISaidWhatLab'))
const WhoWroteThisLab = lazy(() => import('../pages/labs/WhoWroteThisLab'))
const FixThisPromptLab = lazy(() => import('../pages/labs/FixThisPromptLab'))
const RealOrFakeLab = lazy(() => import('../pages/labs/RealOrFakeLab'))
// Staff pages
const StaffDashboardPage = lazy(() => import('../pages/StaffDashboardPage'))
const StaffCirculationPage = lazy(() => import('../pages/StaffCirculationPage'))
const StaffCatalogingPage = lazy(() => import('../pages/StaffCatalogingPage'))
const StaffAcquisitionPage = lazy(() => import('../pages/StaffAcquisitionPage'))
const StaffInventoryPage = lazy(() => import('../pages/StaffInventoryPage'))
const CirculationReportsPage = lazy(() => import('../pages/CirculationReportsPage'))
const ReadToReducePage = lazy(() => import('../pages/ReadToReducePage'))
const ReadingLogsReviewPage = lazy(() => import('../pages/ReadingLogsReview'))
const StaffPatronsPage = lazy(() => import('../pages/StaffPatronsPage'))
const StaffTrainingDashboard = lazy(() => import('../pages/StaffTrainingDashboard'))
const StaffStrategicPage = lazy(() => import('../pages/StaffStrategicPage'))
const StaffRFIDPage = lazy(() => import('../pages/StaffRFIDPage'))
// Board pages
const BoardMembersPage = lazy(() => import('../pages/board/BoardMembersPage'))
const BoardMeetingsPage = lazy(() => import('../pages/board/BoardMeetingsPage'))
const MeetingDetailPage = lazy(() => import('../pages/board/MeetingDetailPage'))
const BoardDocumentsPage = lazy(() => import('../pages/board/BoardDocumentsPage'))
const BoardMinutesPage = lazy(() => import('../pages/board/BoardMinutesPage'))
const AdminAISettingsPage = lazy(() => import('../pages/AdminAISettingsPage'))
const AdminAboutUsPage = lazy(() => import('../pages/AdminAboutUsPage'))
const AdminOrganizationFeaturesPage = lazy(() => import('../pages/AdminOrganizationFeaturesPage'))
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage'))
const EventManagementPage = lazy(() => import('../pages/EventManagementPage'))
const LearningPathsPage = lazy(() => import('../pages/LearningPathsPage'))
const LearningPathDetailPage = lazy(() => import('../pages/LearningPathDetailPage'))
const AdminLearningPathsPage = lazy(() => import('../pages/AdminLearningPathsPage'))
const AdminLearningPathFormPage = lazy(() => import('../pages/AdminLearningPathFormPage'))
const AdminCoursesPage = lazy(() => import('../pages/AdminCoursesPage'))
const AdminCourseFormPage = lazy(() => import('../pages/AdminCourseFormPage'))
const AdminLessonEditorPage = lazy(() => import('../pages/AdminLessonEditorPage'))
const AdminCourseTemplatesPage = lazy(() => import('../pages/AdminCourseTemplatesPage'))
const AdminCourseBulkImportPage = lazy(() => import('../pages/AdminCourseBulkImportPage'))
const StrategicPlanPage = lazy(() => import('../pages/StrategicPlanPage'))
const StrategicAdminPage = lazy(() => import('../pages/StrategicAdminPage'))
const AskLibrarianPage = lazy(() => import('../pages/AskLibrarianPage'))
// Public pages
const AboutPage = lazy(() => import('../pages/AboutPage'))
const OurStoryPage = lazy(() => import('../pages/OurStoryPage'))
const ReleaseRadarPage = lazy(() => import('../pages/ReleaseRadarPage'))
// Admin management pages
const BoardManagementPage = lazy(() => import('../pages/BoardManagementPage'))
const StaffManagementPage = lazy(() => import('../pages/StaffManagementPage'))
const FinancialReportsPage = lazy(() => import('../pages/FinancialReportsPage'))
const AcquisitionManagementPage = lazy(() => import('../pages/AcquisitionManagementPage'))
// Indie Author pages
const IndieCatalogPage = lazy(() => import('../pages/IndieCatalogPage'))
const IndieAuthorRegisterPage = lazy(() => import('../pages/IndieAuthorRegisterPage'))
const IndieAuthorDashboardPage = lazy(() => import('../pages/IndieAuthorDashboardPage'))
const IndieBookFormPage = lazy(() => import('../pages/IndieBookFormPage'))
const StaffIndieReviewPage = lazy(() => import('../pages/StaffIndieReviewPage'))
const StaffMakerspacePage = lazy(() => import('../pages/StaffMakerspacePage'))
const StaffLostDamagedPage = lazy(() => import('../pages/StaffLostDamagedPage'))
const StaffAnalyticsPage = lazy(() => import('../pages/StaffAnalyticsPage'))
const StaffPicksPage = lazy(() => import('../pages/StaffPicksPage'))
const StaffRoomsPage = lazy(() => import('../pages/StaffRoomsPage'))
// Indie Public Discovery pages
const IndieBookDetailPage = lazy(() => import('../pages/IndieBookDetailPage'))
const IndieAuthorProfilePage = lazy(() => import('../pages/IndieAuthorProfilePage'))
const IndieDiscoverPage = lazy(() => import('../pages/IndieDiscoverPage'))
const IndieGenrePage = lazy(() => import('../pages/IndieGenrePage'))
const IndieCollectionPage = lazy(() => import('../pages/IndieCollectionPage'))
const IndieFeedPage = lazy(() => import('../pages/IndieFeedPage'))
// New pages for missing UI components
const AnalyticsDashboardPage = lazy(() => import('../pages/AnalyticsDashboardPage'))
const AdminSharingAnalyticsPage = lazy(() => import('../pages/AdminSharingAnalyticsPage'))
const InventoryManagementPage = lazy(() => import('../pages/InventoryManagementPage'))
const AnnouncementsPage = lazy(() => import('../pages/AnnouncementsPage'))
const KnowledgeBasePage = lazy(() => import('../pages/KnowledgeBasePage'))
const AcquisitionFundsPage = lazy(() => import('../pages/AcquisitionFundsPage'))
const AcquisitionVendorsPage = lazy(() => import('../pages/AcquisitionVendorsPage'))
const SelectionListPage = lazy(() => import('../pages/SelectionListPage'))
const TrainingCohortsPage = lazy(() => import('../pages/TrainingCohortsPage'))
const ReadingGamificationPage = lazy(() => import('../pages/ReadingGamificationPage'))
const CertificateVerificationPage = lazy(() => import('../pages/CertificateVerificationPage'))
const HomeboundManagementPage = lazy(() => import('../pages/HomeboundManagementPage'))
const StaffHomeboundPage = lazy(() => import('../pages/StaffHomeboundPage'))
// Streaming pages
const StreamingPage = lazy(() => import('../pages/StreamingPage'))
const StaffStreamingPage = lazy(() => import('../pages/StaffStreamingPage'))
const StreamingReportsPage = lazy(() => import('../pages/StreamingReportsPage'))
// Public domain eBooks (Project Gutenberg)
const GutenbergPage = lazy(() => import('../pages/GutenbergPage'))
// Rubrics pages
const RubricsPage = lazy(() => import('../pages/RubricsPage'))
const RubricDetailPage = lazy(() => import('../pages/RubricDetailPage'))
const RubricAssessPage = lazy(() => import('../pages/RubricAssessPage'))
// Branch finder page
const BranchesPage = lazy(() => import('../pages/BranchesPage'))
// Public reading lists discovery
const PublicReadingListsPage = lazy(() => import('../pages/PublicReadingListsPage'))
// Database pages
const DatabasesPage = lazy(() => import('../pages/DatabasesPage'))
const AdminDatabasesPage = lazy(() => import('../pages/AdminDatabasesPage'))
// Seed Library (Cannabis)
const SeedLibraryPage = lazy(() => import('../pages/SeedLibraryPage'))

// Loading fallback component for Suspense
function PageLoadingFallback() {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-50">
      <div className="text-center">
        <div className="motion-safe:animate-spin motion-reduce:animate-none rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
        <p className="text-earth-600">{t('common.loading')}</p>
      </div>
    </div>
  )
}

export default function AppRoutes(): React.ReactElement {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <RouteAnnouncer />
        <Suspense fallback={<PageLoadingFallback />}>
          <Routes>
            {/* Auth routes (no layout) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* Main routes with layout */}
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="catalog" element={<CatalogPage />} />
              <Route path="catalog/:id" element={<CatalogItemPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:seriesSlug" element={<EventsPage />} />
              <Route path="programs" element={<ReadingProgramsPage />} />
              <Route path="reading-logs" element={<ReadingLogsPage />} />
              <Route path="releases" element={<ReleaseRadarPage />} />
              <Route path="digital" element={<DigitalResourcesPage />} />
              <Route path="streaming" element={<StreamingPage />} />
              <Route path="databases" element={<DatabasesPage />} />
              <Route path="gutenberg" element={<GutenbergPage />} />
              <Route path="ai" element={<AIToolsPage />} />
              <Route path="accessibility" element={<AccessibilityPage />} />
              <Route path="account" element={<AccountPage />} />
              <Route path="business" element={<BusinessResourcesPage />} />
              <Route path="legal" element={<LegalResourcesPage />} />
              <Route path="community" element={<CommunityResourcesPage />} />
              <Route path="about" element={<AboutUsPage />} />
              <Route path="tech" element={<TechSupportPage />} />
              <Route path="makerspace" element={<MakerspacePage />} />
              <Route path="branches" element={<BranchesPage />} />
              <Route path="locations" element={<BranchesPage />} />
              <Route path="about/our-story" element={<OurStoryPage />} />
              <Route path="about/library" element={<AboutPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="faq" element={<FAQPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              {/* Learning routes */}
              <Route path="learn" element={<LearnPage />} />
              <Route path="learn/catalog" element={<LearnCatalogPage />} />
              <Route path="learn/course/:id" element={<CourseDetailPage />} />
              <Route path="learn/course/:id/lesson/:lessonId" element={<LessonViewerPage />} />
              <Route path="learning-paths" element={<LearningPathsPage />} />
              <Route path="learning-paths/:id" element={<LearningPathDetailPage />} />
              <Route path="learn/settings" element={<LearningSettingsPage />} />
              <Route path="learn/achievements" element={<AchievementsPage />} />
              <Route path="learn/analytics" element={<LearningAnalyticsPage />} />
              <Route path="learn/labs" element={<LabsPage />} />
              <Route path="learn/labs/ai-said-what" element={<AISaidWhatLab />} />
              <Route path="learn/labs/who-wrote-this" element={<WhoWroteThisLab />} />
              <Route path="learn/labs/fix-this-prompt" element={<FixThisPromptLab />} />
              <Route path="learn/labs/real-or-fake" element={<RealOrFakeLab />} />
              {/* Rubrics routes */}
              <Route path="rubrics" element={<RubricsPage />} />
              <Route path="rubrics/:rubricId" element={<RubricDetailPage />} />
              <Route path="rubrics/:rubricId/assess" element={<RubricAssessPage />} />
              <Route path="rubrics/:rubricId/assess/:assessmentId" element={<RubricAssessPage />} />
              {/* Staff routes */}
              <Route path="staff" element={<StaffDashboardPage />} />
              <Route path="staff/circulation" element={<StaffCirculationPage />} />
              <Route path="staff/cataloging" element={<StaffCatalogingPage />} />
              <Route path="staff/acquisition" element={<StaffAcquisitionPage />} />
              <Route path="staff/inventory" element={<StaffInventoryPage />} />
              <Route path="staff/reports" element={<CirculationReportsPage />} />
              <Route path="staff/analytics" element={<StaffAnalyticsPage />} />
              <Route path="read-to-reduce" element={<ReadToReducePage />} />
              <Route path="staff/reading-review" element={<ReadingLogsReviewPage />} />
              <Route path="admin/reading-programs" element={<AdminReadingProgramsPage />} />
              <Route path="staff/patrons" element={<StaffPatronsPage />} />
              <Route path="staff/training" element={<StaffTrainingDashboard />} />
              <Route path="staff/strategic" element={<StaffStrategicPage />} />
              <Route path="staff/rfid" element={<StaffRFIDPage />} />
              <Route path="staff/streaming" element={<StaffStreamingPage />} />
              <Route path="staff/streaming/reports" element={<StreamingReportsPage />} />
              {/* Board routes */}
              <Route path="board" element={<BoardMembersPage />} />
              <Route path="board/members" element={<BoardMembersPage />} />
              <Route path="board/meetings" element={<BoardMeetingsPage />} />
              <Route path="board/meetings/:meetingId" element={<MeetingDetailPage />} />
              <Route path="board/documents" element={<BoardDocumentsPage />} />
              <Route path="board/minutes" element={<BoardMinutesPage />} />
              <Route path="admin/ai" element={<AdminAISettingsPage />} />
              <Route path="admin/about" element={<AdminAboutUsPage />} />
              <Route path="admin/features" element={<AdminOrganizationFeaturesPage />} />
              <Route path="admin/learning-paths" element={<AdminLearningPathsPage />} />
              <Route path="admin/learning-paths/new" element={<AdminLearningPathFormPage />} />
              <Route path="admin/learning-paths/:id/edit" element={<AdminLearningPathFormPage />} />
              <Route path="admin/courses" element={<AdminCoursesPage />} />
              <Route path="admin/courses/new" element={<AdminCourseFormPage />} />
              <Route path="admin/courses/:id/edit" element={<AdminCourseFormPage />} />
              <Route path="admin/courses/:courseId/lessons/:lessonId" element={<AdminLessonEditorPage />} />
              <Route path="admin/courses/templates" element={<AdminCourseTemplatesPage />} />
              <Route path="admin/courses/import" element={<AdminCourseBulkImportPage />} />
              <Route path="admin/strategic" element={<StrategicAdminPage />} />
              <Route path="admin/users" element={<AdminUsersPage />} />
              <Route path="admin/events" element={<EventManagementPage />} />
              <Route path="strategic-plan" element={<StrategicPlanPage />} />
              <Route path="ask-librarian" element={<AskLibrarianPage />} />
              <Route path="admin/board" element={<BoardManagementPage />} />
              <Route path="admin/staff" element={<StaffManagementPage />} />
              <Route path="admin/financial" element={<FinancialReportsPage />} />
              <Route path="admin/acquisition" element={<AcquisitionManagementPage />} />
              <Route path="admin/databases" element={<AdminDatabasesPage />} />
              {/* Indie Author routes */}
              <Route path="indie" element={<IndieCatalogPage />} />
              <Route path="indie/discover" element={<IndieDiscoverPage />} />
              <Route path="indie/feed" element={<IndieFeedPage />} />
              <Route path="indie/book/:slug" element={<IndieBookDetailPage />} />
              <Route path="indie/author/:slug" element={<IndieAuthorProfilePage />} />
              <Route path="indie/genre/:genre" element={<IndieGenrePage />} />
              <Route path="indie/collection/:slug" element={<IndieCollectionPage />} />
              <Route path="indie/author/register" element={<IndieAuthorRegisterPage />} />
              <Route path="indie-authors/register" element={<IndieAuthorRegisterPage />} />
              <Route path="indie/dashboard" element={<IndieAuthorDashboardPage />} />
              <Route path="indie/book/new" element={<IndieBookFormPage />} />
              <Route path="indie-authors/books/new" element={<IndieBookFormPage />} />
              <Route path="indie/book/edit/:id" element={<IndieBookFormPage />} />
              <Route path="staff/indie-review" element={<StaffIndieReviewPage />} />
              <Route path="staff/makerspace" element={<StaffMakerspacePage />} />
              <Route path="staff/lost-damaged" element={<StaffLostDamagedPage />} />
              <Route path="staff/picks" element={<StaffPicksPage />} />
              <Route path="staff/rooms" element={<StaffRoomsPage />} />
              {/* New routes for missing UI components */}
              <Route path="admin/analytics" element={<AnalyticsDashboardPage />} />
              <Route path="admin/analytics/sharing" element={<AdminSharingAnalyticsPage />} />
              <Route path="staff/inventory-management" element={<InventoryManagementPage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="help" element={<KnowledgeBasePage />} />
              <Route path="knowledge-base" element={<KnowledgeBasePage />} />
              <Route path="staff/funds" element={<AcquisitionFundsPage />} />
              <Route path="staff/vendors" element={<AcquisitionVendorsPage />} />
              <Route path="staff/selection-list" element={<SelectionListPage />} />
              <Route path="staff/cohorts" element={<TrainingCohortsPage />} />
              <Route path="staff/homebound" element={<StaffHomeboundPage />} />
              <Route path="reading-challenge" element={<ReadingGamificationPage />} />
              <Route path="certificates" element={<CertificateVerificationPage />} />
              <Route path="certificates/verify" element={<CertificateVerificationPage />} />
              <Route path="public-reading-lists" element={<PublicReadingListsPage />} />
              {/* Seed Library (Cannabis - 21+ age verified) */}
              <Route path="seed-library" element={<SeedLibraryPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#2C2520",
              color: "#F9F7F4",
            },
          }}
        />
      </BrowserRouter>
    </ErrorBoundary>
  )
}
