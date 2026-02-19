import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useTranslation } from '../i18n/I18nContext'
import ErrorBoundary from './ErrorBoundary'
import Layout from './Layout'
import ScrollToTop from './ScrollToTop'
import RouteAnnouncer from './RouteAnnouncer'
import RequireAuth from './RequireAuth'
import RequireFeature from './RequireFeature'

// Eagerly loaded - HomePage is above-the-fold / first paint
import HomePage from '../pages/HomePage'

// Lazy-loaded page components for code splitting
const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const BibframeCatalogPage = lazy(() => import('../pages/BibframeCatalogPage'))
const CatalogItemPage = lazy(() => import('../pages/CatalogItemPage'))
const SemanticSearchPage = lazy(() => import('../pages/SemanticSearchPage'))
const EventsPage = lazy(() => import('../pages/EventsPage'))
const ReadingProgramsPage = lazy(() => import('../pages/ReadingProgramsPage'))
const ReadingLogsPage = lazy(() => import('../pages/ReadingLogsPage'))
const ReadingMinutesPage = lazy(() => import('../pages/ReadingMinutesPage'))
const AdminReadingProgramsPage = lazy(() => import('../pages/AdminReadingProgramsPage'))
const TeacherReadingDashboardPage = lazy(() => import('../pages/TeacherReadingDashboardPage'))
const DigitalResourcesPage = lazy(() => import('../pages/DigitalResourcesPage'))
const AIToolsPage = lazy(() => import('../pages/AIToolsPage'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const BusinessResourcesPage = lazy(() => import('../pages/BusinessResourcesPage'))
const LegalResourcesPage = lazy(() => import('../pages/LegalResourcesPage'))
const AdminLegalPage = lazy(() => import('../pages/AdminLegalPage'))
const LegalDocumentWizardPage = lazy(() => import('../pages/LegalDocumentWizardPage'))
const LegalCalculatorsPage = lazy(() => import('../pages/LegalCalculatorsPage'))
const CommunityResourcesPage = lazy(() => import('../pages/CommunityResourcesPage'))
const AboutUsPage = lazy(() => import('../pages/AboutUsPage'))
const AccessibilityPage = lazy(() => import('../pages/AccessibilityPage'))
const TechSupportPage = lazy(() => import('../pages/TechSupportPage'))
const MakerspacePage = lazy(() => import('../pages/MakerspacePage'))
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
// Learning pages
const LearnPage = lazy(() => import('../pages/LearnPage'))
const LearnCatalogPage = lazy(() => import('../pages/LearnCatalogPage'))
const CourseDetailPage = lazy(() => import('../pages/CourseDetailPage'))
const LessonViewerPage = lazy(() => import('../pages/LessonViewerPage'))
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
const StreamlinedCheckoutPage = lazy(() => import('../pages/StreamlinedCheckoutPage'))
const StaffHoldShelfPage = lazy(() => import('../pages/StaffHoldShelfPage'))
const StaffCatalogingPage = lazy(() => import('../pages/StaffCatalogingPage'))
const StaffMangaCatalogingPage = lazy(() => import('../pages/StaffMangaCatalogingPage'))
const StaffComicCatalogingPage = lazy(() => import('../pages/StaffComicCatalogingPage'))
const StaffAcquisitionPage = lazy(() => import('../pages/StaffAcquisitionPage'))
const StaffInventoryPage = lazy(() => import('../pages/StaffInventoryPage'))
const CirculationReportsPage = lazy(() => import('../pages/CirculationReportsPage'))
const ReadToReducePage = lazy(() => import('../pages/ReadToReducePage'))
const ReadingLogsReviewPage = lazy(() => import('../pages/ReadingLogsReview'))
const StaffPatronsPage = lazy(() => import(/* webpackChunkName: 'staff-patrons-page' */ '../pages/StaffPatronsPage'))
const StaffTrainingDashboard = lazy(() => import('../pages/StaffTrainingDashboard'))
const StaffStrategicPage = lazy(() => import('../pages/StaffStrategicPage'))
const StaffRFIDPage = lazy(() => import('../pages/StaffRFIDPage'))
const RFIDSimulatorPage = lazy(() => import('../pages/RFIDSimulatorPage'))
const StaffFeatureFlagsPage = lazy(() => import('../components/staff/StaffFeatureFlagsPage'))
// Board pages
const BoardMembersPage = lazy(() => import('../pages/board/BoardMembersPage'))
const BoardMeetingsPage = lazy(() => import('../pages/board/BoardMeetingsPage'))
const MeetingDetailPage = lazy(() => import('../pages/board/MeetingDetailPage'))
const BoardDocumentsPage = lazy(() => import('../pages/board/BoardDocumentsPage'))
const BoardMinutesPage = lazy(() => import('../pages/board/BoardMinutesPage'))
const BoardMotionsPage = lazy(() => import('../pages/board/BoardMotionsPage'))
const BoardMotionDetailPage = lazy(() => import('../pages/board/BoardMotionDetailPage'))
const BoardCommittees = lazy(() => import('../pages/board/BoardCommittees'))
const BoardCommitteeDetail = lazy(() => import('../pages/board/BoardCommitteeDetail'))
const AdminAISettingsPage = lazy(() => import('../pages/AdminAISettingsPage'))
const AdminAboutUsPage = lazy(() => import('../pages/AdminAboutUsPage'))
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const AdminOrganizationFeaturesPage = lazy(() => import('../pages/AdminOrganizationFeaturesPage'))
const AdminPersonalizationConfigPage = lazy(() => import('../pages/AdminPersonalizationConfigPage'))
const AdminEmailNotificationConfigPage = lazy(() => import('../pages/AdminEmailNotificationConfigPage'))
const AdminFinancialConfigPage = lazy(() => import('../pages/AdminFinancialConfigPage'))
const AdminSiteSettingsPage = lazy(() => import('../pages/AdminSiteSettingsPage'))
const AdminUsersPage = lazy(() => import(/* webpackChunkName: 'admin-users-page' */ '../pages/AdminUsersPage'))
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
const DonatePage = lazy(() => import('../pages/DonatePage'))
const OurStoryPage = lazy(() => import('../pages/OurStoryPage'))
const ReleaseRadarPage = lazy(() => import('../pages/ReleaseRadarPage'))
// Admin management pages
const BoardManagementPage = lazy(() => import('../pages/BoardManagementPage'))
const StaffManagementPage = lazy(() => import('../pages/StaffManagementPage'))
const FinancialReportsPage = lazy(() => import('../pages/FinancialReportsPage'))
const AnnualReportsPage = lazy(() => import('../pages/AnnualReportsPage'))
const AcquisitionManagementPage = lazy(() => import('../pages/AcquisitionManagementPage'))
// Indie Author pages
const IndieCatalogPage = lazy(() => import('../pages/IndieCatalogPage'))
const IndieAuthorRegisterPage = lazy(() => import('../pages/IndieAuthorRegisterPage'))
const IndieAuthorDashboardPage = lazy(() => import('../pages/IndieAuthorDashboardPage'))
const IndieAuthorEarningsPage = lazy(() => import('../pages/IndieAuthorEarningsPage'))
const IndieAuthorAnalyticsPage = lazy(() => import('../pages/IndieAuthorAnalyticsPage'))
const IndieBookFormPage = lazy(() => import('../pages/IndieBookFormPage'))
const StaffIndieReviewPage = lazy(() => import('../pages/StaffIndieReviewPage'))
const StaffMakerspacePage = lazy(() => import('../pages/StaffMakerspacePage'))
const StaffLostDamagedPage = lazy(() => import(/* webpackChunkName: 'staff-lost-damaged-page' */ '../pages/StaffLostDamagedPage'))
const StaffAnalyticsPage = lazy(() => import('../pages/StaffAnalyticsPage'))
const StaffPicksPage = lazy(() => import('../pages/StaffPicksPage'))
const StaffRoomsPage = lazy(() => import('../pages/StaffRoomsPage'))
// New staff pages for API endpoints
const StaffPatronSegmentationPage = lazy(() => import('../pages/StaffPatronSegmentationPage'))
const StaffAuditLogPage = lazy(() => import('../pages/StaffAuditLogPage'))
const StaffSIP2Page = lazy(() => import('../pages/StaffSIP2Page'))
const StaffContentFlagsPage = lazy(() => import('../pages/StaffContentFlagsPage'))
const StaffReviewResponsesPage = lazy(() => import('../pages/StaffReviewResponsesPage'))
const _StaffClaimsReturnedPage = lazy(() => import('../pages/StaffClaimsReturnedPage'))
const StaffCardApplicationsPage = lazy(() => import('../pages/StaffCardApplicationsPage'))
// Card Application page (public)
const CardApplicationPage = lazy(() => import('../pages/CardApplicationPage'))
// Indie Public Discovery pages
const IndieBookDetailPage = lazy(() => import('../pages/IndieBookDetailPage'))
const IndieAuthorProfilePage = lazy(() => import('../pages/IndieAuthorProfilePage'))
const IndieDiscoverPage = lazy(() => import('../pages/IndieDiscoverPage'))
const IndieGenrePage = lazy(() => import('../pages/IndieGenrePage'))
const IndieCollectionPage = lazy(() => import('../pages/IndieCollectionPage'))
const IndieFeedPage = lazy(() => import('../pages/IndieFeedPage'))
// Indie Audiobook pages
const IndieAudiobookCatalogPage = lazy(() => import('../pages/IndieAudiobookCatalogPage'))
const IndieAudiobookDetailPage = lazy(() => import('../pages/IndieAudiobookDetailPage'))
const IndieAudiobookBorrowsPage = lazy(() => import('../pages/IndieAudiobookBorrowsPage'))
const IndieAudiobookFormPage = lazy(() => import('../pages/IndieAudiobookFormPage'))
// Staff & Admin Audiobook pages
const StaffAudiobookReviewPage = lazy(() => import('../pages/StaffAudiobookReviewPage'))
const AdminAudiobooksPage = lazy(() => import('../pages/AdminAudiobooksPage'))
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
const _StaffHomeboundPage = lazy(() => import('../pages/StaffHomeboundPage'))
// Panic Alert Management page
const StaffPanicAlertsPage = lazy(() => import('../pages/StaffPanicAlertsPage'))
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
// Genealogy pages
const GenealogyPage = lazy(() => import('../pages/GenealogyPage'))
const GenealogyTrainingPage = lazy(() => import('../pages/GenealogyTrainingPage'))
const GenealogyInquiryPage = lazy(() => import('../pages/GenealogyInquiryPage'))
const AskGenealogyPage = lazy(() => import('../pages/AskGenealogyPage'))
const CommunityArchivesPage = lazy(() => import('../pages/CommunityArchivesPage'))
const ArchiveSubmissionFormPage = lazy(() => import('../pages/ArchiveSubmissionFormPage'))
// Genealogy Research Platform pages (DNA, family tree, documents)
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
// Seed Library (Cannabis)
const SeedLibraryPage = lazy(() => import('../pages/SeedLibraryPage'))
// Cannabis Information Resource (full patron + admin pages)
const CannabisPage = lazy(() => import('../pages/CannabisPage'))
const AdminCannabisPage = lazy(() => import('../pages/AdminCannabisPage'))
// Careers page
const CareersPage = lazy(() => import('../pages/CareersPage'))
// System Status page
const StatusPage = lazy(() => import('../pages/StatusPage'))
const SystemStatusPage = lazy(() => import('../pages/SystemStatusPage'))
// Material Cost Transparency page
const MaterialCostComparisonPage = lazy(() => import('../pages/MaterialCostComparisonPage'))
// Banned Books / Intellectual Freedom pages
const BannedBooksPage = lazy(() => import('../pages/BannedBooksPage'))
const StaffBookChallengesPage = lazy(() => import('../pages/StaffBookChallengesPage'))
// New admin/staff pages for compliance, settings, and monitoring
const AdminCIPACompliancePage = lazy(() => import('../pages/AdminCIPACompliancePage'))
const AdminStateCompliancePage = lazy(() => import('../pages/AdminStateCompliancePage'))
const UnifiedComplianceAuditPage = lazy(() => import('../pages/UnifiedComplianceAuditPage'))
const AdminLawEnforcementPage = lazy(() => import('../pages/AdminLawEnforcementPage'))
const AdminPublicRecordsPage = lazy(() => import('../pages/AdminPublicRecordsPage'))
const AdminSMSSettingsPage = lazy(() => import('../pages/AdminSMSSettingsPage'))
const AdminMetaTagsPage = lazy(() => import('../pages/AdminMetaTagsPage'))
const AdminSocialSharingPage = lazy(() => import('../pages/AdminSocialSharingPage'))
const AdminAPIStatusPage = lazy(() => import('../pages/AdminAPIStatusPage'))
const AdminMonitoringPage = lazy(() => import('../pages/AdminMonitoringPage'))
const AdminCacheMetricsPage = lazy(() => import('../pages/AdminCacheMetricsPage'))
const StaffLinkedDataPage = lazy(() => import('../pages/StaffLinkedDataPage'))
const StaffSPARQLPage = lazy(() => import('../pages/StaffSPARQLPage'))
const StaffLCSHPage = lazy(() => import('../pages/StaffLCSHPage'))
const StaffAuditReversalPage = lazy(() => import('../pages/StaffAuditReversalPage'))
const AdminOverDriveSettingsPage = lazy(() => import('../pages/AdminOverDriveSettingsPage'))
const AdminEDISettingsPage = lazy(() => import('../pages/AdminEDISettingsPage'))
const AdminRecommendationsPage = lazy(() => import('../pages/AdminRecommendationsPage'))
const AdminSemanticSearchPage = lazy(() => import('../pages/AdminSemanticSearchPage'))
const _AdminMaterialCostsPage = lazy(() => import('../pages/AdminMaterialCostsPage'))
const AdminSystemLimitsPage = lazy(() => import('../pages/AdminSystemLimitsPage'))
// Release Alerts Management
const ReleasesManagementPage = lazy(() => import('../pages/ReleasesManagementPage'))
const _StaffPrintNoticesPage = lazy(() => import('../pages/StaffPrintNoticesPage'))
// New routes batch - API-UI gap pages
const AdminLinkHealthPage = lazy(() => import('../pages/AdminLinkHealthPage'))
const AdminOverDriveWebhooksPage = lazy(() => import('../pages/AdminOverDriveWebhooksPage'))
const AdminSeedLibraryPage = lazy(() => import('../pages/AdminSeedLibraryPage'))
const BookDropManagementPage = lazy(() => import('../pages/BookDropManagementPage'))
const FastBookDropProcessPage = lazy(() => import('../pages/FastBookDropProcessPage'))
const ConsortiumManagementPage = lazy(() => import('../pages/ConsortiumManagementPage'))
const TreasurerDashboardPage = lazy(() => import('../pages/TreasurerDashboardPage'))
const BoardTreasurerDashboardPage = lazy(() => import('../pages/BoardTreasurerDashboardPage'))
const HomeboundManagementPage = lazy(() => import('../pages/HomeboundManagementPage'))
const HomeboundDeliveryPage = lazy(() => import('../pages/HomeboundDeliveryPage'))
const HomeboundVolunteersPage = lazy(() => import('../pages/HomeboundVolunteersPage'))
const HomeboundReportsPage = lazy(() => import('../pages/HomeboundReportsPage'))
const LostDamagedReportsPage = lazy(() => import('../pages/LostDamagedReportsPage'))
const MakerspaceReportsPage = lazy(() => import('../pages/MakerspaceReportsPage'))
const MarketingCampaignsPage = lazy(() => import('../pages/MarketingCampaignsPage'))
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'))
const RoomReservationReportsPage = lazy(() => import('../pages/RoomReservationReportsPage'))
const StaffEquipmentPage = lazy(() => import('../pages/StaffEquipmentPage'))
const StaffLifecycleManagementPage = lazy(() => import('../pages/StaffLifecycleManagementPage'))
const StaffOutreachPage = lazy(() => import('../pages/StaffOutreachPage'))
const StrategicAnalyticsPage = lazy(() => import('../pages/StrategicAnalyticsPage'))
const UsageStatisticsPage = lazy(() => import('../pages/UsageStatisticsPage'))
const BoardPublicCommentsAdminPage = lazy(() => import('../pages/board/BoardPublicCommentsAdminPage'))
const PublicCommentsPage = lazy(() => import('../pages/board/PublicCommentsPage'))
// Shift Swap Board
const ShiftSwapBoard = lazy(() => import('../pages/ShiftSwapBoard'))
// Patron Onboarding pages
const OnboardingWelcomePage = lazy(() => import('../pages/onboarding/WelcomePage'))
const OnboardingPreferencesPage = lazy(() => import('../pages/onboarding/PreferencesPage'))
const OnboardingBranchPage = lazy(() => import('../pages/onboarding/BranchPage'))
const OnboardingTourPage = lazy(() => import('../pages/onboarding/TourPage'))
const OnboardingCompletePage = lazy(() => import('../pages/onboarding/CompletePage'))
// Workflow Automation
const StaffWorkflowsPage = lazy(() => import('../pages/StaffWorkflowsPage'))
const EndOfDayPage = lazy(() => import('../pages/EndOfDayPage'))
// Youth API pages
const YouthHomeworkHelpPage = lazy(() => import('../pages/YouthHomeworkHelpPage'))
const YouthCodingTracksPage = lazy(() => import('../pages/YouthCodingTracksPage'))
const YouthTeenMentorsPage = lazy(() => import('../pages/YouthTeenMentorsPage'))
const YouthMakerspacePage = lazy(() => import('../pages/YouthMakerspacePage'))
const YouthCommunityArchivesPage = lazy(() => import('../pages/YouthCommunityArchivesPage'))
// School-Library Partnership pages
const SchoolImpactReportingPage = lazy(() => import('../pages/SchoolImpactReportingPage'))
const PartnershipTierManagementPage = lazy(() => import('../pages/PartnershipTierManagementPage'))
const ProfessionalDevelopmentPage = lazy(() => import('../pages/ProfessionalDevelopmentPage'))
const TeacherReadingListsPage = lazy(() => import('../pages/TeacherReadingListsPage'))
// Additional School-Library Partnership pages
const LibrarianConsultationPage = lazy(() => import('../pages/LibrarianConsultationPage'))
const ReadingAmbassadorPage = lazy(() => import('../pages/ReadingAmbassadorPage'))
const ReadingBundleDistributionPage = lazy(() => import('../pages/ReadingBundleDistributionPage'))
const FamilyReadingChallengesPage = lazy(() => import('../pages/FamilyReadingChallengesPage'))
const LibraryVisitSchedulingPage = lazy(() => import('../pages/LibraryVisitSchedulingPage'))
// Library AI Agents pages
const LibraryAgentsPage = lazy(() => import('../pages/LibraryAgentsPage'))
const AdminLibraryAgentsPage = lazy(() => import('../pages/AdminLibraryAgentsPage'))
// Site Enhancement pages
const MyReadingInsightsPage = lazy(() => import('../pages/MyReadingInsightsPage'))
const BookClubsPage = lazy(() => import('../pages/BookClubsPage'))
const BookClubDetailPage = lazy(() => import('../pages/BookClubDetailPage'))
const BookClubDiscussionPage = lazy(() => import('../pages/BookClubDiscussionPage'))
const MeetingPrepPage = lazy(() => import('../pages/board/MeetingPrepPage'))
const NotificationPreferencesPage = lazy(() => import('../pages/NotificationPreferencesPage'))

// ============================================================================
// Wrapper components for genealogy research sub-pages (extract projectId from URL)
// ============================================================================

function FamilyTreePageWrapper() {
  const { projectId } = useParams<{ projectId: string }>()
  const FamilyTreePage = lazy(() => import('../pages/FamilyTreePage'))
  return <Suspense fallback={<RouteLoadingFallback />}><FamilyTreePage projectId={Number(projectId)} /></Suspense>
}

function GenealogyDocumentsPageWrapper() {
  const { projectId } = useParams<{ projectId: string }>()
  const GenealogyDocumentsPage = lazy(() => import('../pages/GenealogyDocumentsPage'))
  return <Suspense fallback={<RouteLoadingFallback />}><GenealogyDocumentsPage projectId={Number(projectId)} /></Suspense>
}

function GenealogyDNAPageWrapper() {
  const { projectId } = useParams<{ projectId: string }>()
  const GenealogyDNAPage = lazy(() => import('../pages/GenealogyDNAPage'))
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
              <Route path="catalog" element={<CatalogPage />} />
              <Route path="catalog/bibframe" element={<BibframeCatalogPage />} />
              <Route path="catalog/search" element={<SemanticSearchPage />} />
              <Route path="catalog/:id" element={<CatalogItemPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:seriesSlug" element={<EventsPage />} />
              <Route path="programs" element={<ReadingProgramsPage />} />
              <Route path="reading-logs" element={<ReadingLogsPage />} />
              <Route path="reading-minutes" element={<RequireAuth><ReadingMinutesPage /></RequireAuth>} />
              <Route path="releases" element={<ReleaseRadarPage />} />
              <Route path="digital" element={<DigitalResourcesPage />} />
              <Route path="streaming" element={<StreamingPage />} />
              <Route path="databases" element={<DatabasesPage />} />
              <Route path="genealogy" element={<GenealogyPage />} />
              <Route path="genealogy/training" element={<GenealogyTrainingPage />} />
              <Route path="genealogy/inquiry" element={<GenealogyInquiryPage />} />
              <Route path="genealogy/ask-genealogist" element={<AskGenealogyPage />} />
              <Route path="genealogy/archives" element={<CommunityArchivesPage />} />
              <Route path="genealogy/archives/submit" element={<ArchiveSubmissionFormPage />} />
              {/* Genealogy Research Platform */}
              <Route path="genealogy/research" element={<RequireAuth><GenealogyResearchPage /></RequireAuth>} />
              <Route path="genealogy/research/projects/:projectId/tree" element={<RequireAuth><FamilyTreePageWrapper /></RequireAuth>} />
              <Route path="genealogy/research/projects/:projectId/documents" element={<RequireAuth><GenealogyDocumentsPageWrapper /></RequireAuth>} />
              <Route path="genealogy/research/projects/:projectId/dna" element={<RequireAuth><GenealogyDNAPageWrapper /></RequireAuth>} />
              <Route path="gutenberg" element={<GutenbergPage />} />
              <Route path="ai" element={<AIToolsPage />} />
              <Route path="ai/agents" element={<LibraryAgentsPage />} />
              <Route path="accessibility" element={<AccessibilityPage />} />
              <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
              {/* Enhancement 1: Patron Reading Insights */}
              <Route path="my-reading-insights" element={<RequireAuth><MyReadingInsightsPage /></RequireAuth>} />
              {/* Enhancement 2: Book Club Discussion Forum */}
              <Route path="book-clubs" element={<BookClubsPage />} />
              <Route path="book-clubs/:id" element={<BookClubDetailPage />} />
              <Route path="book-clubs/:id/discuss/:meetingId" element={<BookClubDiscussionPage />} />
              {/* Enhancement 5: Notification Preferences */}
              <Route path="notifications/preferences" element={<RequireAuth><NotificationPreferencesPage /></RequireAuth>} />
              <Route path="business" element={<BusinessResourcesPage />} />
              <Route path="legal" element={<LegalResourcesPage />} />
              <Route path="community" element={<CommunityResourcesPage />} />
              {/* Youth API pages */}
              <Route path="youth/homework-help" element={<YouthHomeworkHelpPage />} />
              <Route path="youth/coding-tracks" element={<YouthCodingTracksPage />} />
              <Route path="youth/teen-mentors" element={<YouthTeenMentorsPage />} />
              <Route path="youth/makerspace" element={<YouthMakerspacePage />} />
              <Route path="youth/archives" element={<YouthCommunityArchivesPage />} />
              <Route path="about" element={<AboutUsPage />} />
              <Route path="tech" element={<TechSupportPage />} />
              <Route path="makerspace" element={<MakerspacePage />} />
              <Route path="branches" element={<BranchesPage />} />
              <Route path="locations" element={<BranchesPage />} />
              <Route path="about/our-story" element={<OurStoryPage />} />
              <Route path="about/library" element={<AboutPage />} />
              <Route path="transparency/material-costs" element={<MaterialCostComparisonPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="apply-for-card" element={<CardApplicationPage />} />
              <Route path="card-application" element={<CardApplicationPage />} />
              <Route path="donate" element={<DonatePage />} />
              <Route path="careers" element={<CareersPage />} />
              <Route path="faq" element={<FAQPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="terms" element={<TermsOfServicePage />} />
              <Route path="status" element={<StatusPage />} />
              <Route path="system-status" element={<SystemStatusPage />} />
              {/* Learning routes */}
              <Route path="learn" element={<LearnPage />} />
              <Route path="learn/catalog" element={<LearnCatalogPage />} />
              <Route path="learn/course/:id" element={<CourseDetailPage />} />
              <Route path="learn/course/:id/lesson/:lessonId" element={<LessonViewerPage />} />
              <Route path="learning-paths" element={<LearningPathsPage />} />
              <Route path="learning-paths/:id" element={<LearningPathDetailPage />} />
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
              {/* Staff routes - require STAFF or ADMIN role */}
              <Route path="staff" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffDashboardPage /></RequireAuth>} />
              <Route path="staff/circulation" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffCirculationPage /></RequireAuth>} />
              <Route path="staff/checkout/streamlined" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StreamlinedCheckoutPage /></RequireAuth>} />
              <Route path="staff/holds/shelf" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffHoldShelfPage /></RequireAuth>} />
              <Route path="staff/cataloging" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffCatalogingPage /></RequireAuth>} />
              <Route path="staff/manga-cataloging" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffMangaCatalogingPage /></RequireAuth>} />
              <Route path="staff/comic-cataloging" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffComicCatalogingPage /></RequireAuth>} />
              <Route path="staff/acquisition" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffAcquisitionPage /></RequireAuth>} />
              <Route path="staff/inventory" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffInventoryPage /></RequireAuth>} />
              <Route path="staff/reports" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><CirculationReportsPage /></RequireAuth>} />
              <Route path="staff/analytics" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffAnalyticsPage /></RequireAuth>} />
              <Route path="read-to-reduce" element={<ReadToReducePage />} />
              <Route path="staff/reading-review" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ReadingLogsReviewPage /></RequireAuth>} />
              <Route path="admin/reading-programs" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminReadingProgramsPage /></RequireAuth>} />
              <Route path="teacher/reading-dashboard" element={<RequireAuth><TeacherReadingDashboardPage /></RequireAuth>} />
              <Route path="teacher/reading-lists" element={<RequireAuth><TeacherReadingListsPage /></RequireAuth>} />
              <Route path="teacher/professional-development" element={<RequireAuth><ProfessionalDevelopmentPage /></RequireAuth>} />
              <Route path="teacher/library-consultations" element={<RequireAuth><LibrarianConsultationPage /></RequireAuth>} />
              <Route path="teacher/family-challenges" element={<RequireAuth><FamilyReadingChallengesPage /></RequireAuth>} />
              <Route path="teacher/library-visits" element={<RequireAuth><LibraryVisitSchedulingPage /></RequireAuth>} />
              <Route path="staff/patrons" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffPatronsPage /></RequireAuth>} />
              <Route path="staff/card-applications" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffCardApplicationsPage /></RequireAuth>} />
              <Route path="staff/training" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffTrainingDashboard /></RequireAuth>} />
              <Route path="staff/strategic" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffStrategicPage /></RequireAuth>} />
              <Route path="staff/rfid" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffRFIDPage /></RequireAuth>} />
              <Route path="staff/rfid/simulator" element={<RequireAuth requiredRoles={['ADMIN']}><RFIDSimulatorPage /></RequireAuth>} />
              <Route path="staff/streaming" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffStreamingPage /></RequireAuth>} />
              <Route path="staff/streaming/reports" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StreamingReportsPage /></RequireAuth>} />
              <Route path="staff/panic-alerts" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffPanicAlertsPage /></RequireAuth>} />
              {/* Board routes */}
              <Route path="board" element={<BoardMembersPage />} />
              <Route path="board/members" element={<BoardMembersPage />} />
              <Route path="board/meetings" element={<BoardMeetingsPage />} />
              <Route path="board/meetings/:meetingId" element={<MeetingDetailPage />} />
              {/* Enhancement 4: Board Meeting Prep Packet */}
              <Route path="board/meetings/:meetingId/prep" element={<RequireAuth requiredRoles={['ADMIN', 'BOARD_MEMBER']}><MeetingPrepPage /></RequireAuth>} />
              <Route path="board/documents" element={<BoardDocumentsPage />} />
              <Route path="board/minutes" element={<BoardMinutesPage />} />
              <Route path="board/motions" element={<BoardMotionsPage />} />
              <Route path="board/motions/:motionId" element={<BoardMotionDetailPage />} />
              <Route path="board/committees" element={<BoardCommittees />} />
              <Route path="board/committees/:committeeId" element={<BoardCommitteeDetail />} />
              <Route path="board/public-comments" element={<PublicCommentsPage />} />
              {/* Admin routes - require STAFF or ADMIN role */}
              <Route path="admin" element={<RequireAuth requiredRoles={['ADMIN']}><AdminDashboardPage /></RequireAuth>} />
              <Route path="admin/dashboard" element={<RequireAuth requiredRoles={['ADMIN']}><AdminDashboardPage /></RequireAuth>} />
              <Route path="admin/ai" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminAISettingsPage /></RequireAuth>} />
              <Route path="admin/ai/agents" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminLibraryAgentsPage /></RequireAuth>} />
              <Route path="admin/about" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminAboutUsPage /></RequireAuth>} />
              <Route path="admin/features" element={<RequireAuth requiredRoles={['ADMIN']}><AdminOrganizationFeaturesPage /></RequireAuth>} />
              <Route path="admin/personalization" element={<RequireAuth requiredRoles={['ADMIN']}><AdminPersonalizationConfigPage /></RequireAuth>} />
              <Route path="admin/email-notifications" element={<RequireAuth requiredRoles={['ADMIN']}><AdminEmailNotificationConfigPage /></RequireAuth>} />
              <Route path="admin/financial-config" element={<RequireAuth requiredRoles={['ADMIN']}><AdminFinancialConfigPage /></RequireAuth>} />
              <Route path="staff/feature-flags" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffFeatureFlagsPage /></RequireAuth>} />
              <Route path="admin/site-settings" element={<RequireAuth requiredRoles={['ADMIN']}><AdminSiteSettingsPage /></RequireAuth>} />
              <Route path="admin/learning-paths" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminLearningPathsPage /></RequireAuth>} />
              <Route path="admin/learning-paths/new" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminLearningPathFormPage /></RequireAuth>} />
              <Route path="admin/learning-paths/:id/edit" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminLearningPathFormPage /></RequireAuth>} />
              <Route path="admin/courses" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminCoursesPage /></RequireAuth>} />
              <Route path="admin/courses/new" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminCourseFormPage /></RequireAuth>} />
              <Route path="admin/courses/:id/edit" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminCourseFormPage /></RequireAuth>} />
              <Route path="admin/courses/:courseId/lessons/:lessonId" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminLessonEditorPage /></RequireAuth>} />
              <Route path="admin/courses/templates" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminCourseTemplatesPage /></RequireAuth>} />
              <Route path="admin/courses/import" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminCourseBulkImportPage /></RequireAuth>} />
              <Route path="admin/strategic" element={<RequireAuth requiredRoles={['ADMIN']}><StrategicAdminPage /></RequireAuth>} />
              <Route path="admin/users" element={<RequireAuth requiredRoles={['ADMIN']}><AdminUsersPage /></RequireAuth>} />
              <Route path="admin/events" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><EventManagementPage /></RequireAuth>} />
              <Route path="strategic-plan" element={<StrategicPlanPage />} />
              <Route path="ask-librarian" element={<AskLibrarianPage />} />
              <Route path="admin/board" element={<RequireAuth requiredRoles={['ADMIN']}><BoardManagementPage /></RequireAuth>} />
              <Route path="admin/board/public-comments" element={<RequireAuth requiredRoles={['ADMIN']}><BoardPublicCommentsAdminPage /></RequireAuth>} />
              <Route path="admin/staff" element={<RequireAuth requiredRoles={['ADMIN']}><StaffManagementPage /></RequireAuth>} />
              <Route path="admin/financial" element={<RequireAuth requiredRoles={['ADMIN']}><FinancialReportsPage /></RequireAuth>} />
              <Route path="admin/annual-reports" element={<RequireAuth requiredRoles={['ADMIN', 'DIRECTOR', 'STAFF']}><AnnualReportsPage /></RequireAuth>} />
              <Route path="admin/acquisition" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AcquisitionManagementPage /></RequireAuth>} />
              <Route path="admin/databases" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminDatabasesPage /></RequireAuth>} />
              <Route path="admin/school-impact" element={<RequireAuth requiredRoles={['ADMIN']}><SchoolImpactReportingPage /></RequireAuth>} />
              <Route path="admin/partnership-tiers" element={<RequireAuth requiredRoles={['ADMIN']}><PartnershipTierManagementPage /></RequireAuth>} />
              <Route path="admin/reading-ambassadors" element={<RequireAuth requiredRoles={['ADMIN']}><ReadingAmbassadorPage /></RequireAuth>} />
              <Route path="admin/reading-bundles" element={<RequireAuth requiredRoles={['ADMIN']}><ReadingBundleDistributionPage /></RequireAuth>} />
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
              <Route path="indie/dashboard" element={<RequireAuth><IndieAuthorDashboardPage /></RequireAuth>} />
              <Route path="indie/earnings" element={<RequireAuth><IndieAuthorEarningsPage /></RequireAuth>} />
              <Route path="indie/analytics" element={<RequireAuth><IndieAuthorAnalyticsPage /></RequireAuth>} />
              <Route path="indie/book/new" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
              <Route path="indie-authors/books/new" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
              <Route path="indie/book/edit/:id" element={<RequireAuth><IndieBookFormPage /></RequireAuth>} />
              {/* Indie Audiobook routes */}
              <Route path="indie/audiobooks" element={<IndieAudiobookCatalogPage />} />
              <Route path="indie/audiobooks/:id" element={<IndieAudiobookDetailPage />} />
              <Route path="indie/audiobooks/my-borrows" element={<RequireAuth><IndieAudiobookBorrowsPage /></RequireAuth>} />
              <Route path="indie/audiobooks/upload" element={<RequireAuth><IndieAudiobookFormPage /></RequireAuth>} />
              <Route path="indie/audiobooks/new" element={<RequireAuth><IndieAudiobookFormPage /></RequireAuth>} />
              {/* Staff & Admin Audiobook routes */}
              <Route path="staff/audiobooks/review" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffAudiobookReviewPage /></RequireAuth>} />
              <Route path="admin/audiobooks" element={<RequireAuth requiredRoles={['ADMIN']}><AdminAudiobooksPage /></RequireAuth>} />
              <Route path="staff/indie-review" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffIndieReviewPage /></RequireAuth>} />
              <Route path="staff/makerspace" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffMakerspacePage /></RequireAuth>} />
              <Route path="staff/lost-damaged" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffLostDamagedPage /></RequireAuth>} />
              <Route path="staff/picks" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffPicksPage /></RequireAuth>} />
              <Route path="staff/rooms" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffRoomsPage /></RequireAuth>} />
              <Route path="staff/patron-segmentation" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffPatronSegmentationPage /></RequireAuth>} />
              <Route path="staff/audit-logs" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffAuditLogPage /></RequireAuth>} />
              <Route path="staff/sip2" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffSIP2Page /></RequireAuth>} />
              <Route path="staff/content-flags" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffContentFlagsPage /></RequireAuth>} />
              <Route path="staff/review-responses" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffReviewResponsesPage /></RequireAuth>} />
              <Route path="staff/book-drop" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><BookDropManagementPage /></RequireAuth>} />
              <Route path="staff/book-drop/fast-process" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><FastBookDropProcessPage /></RequireAuth>} />
              <Route path="staff/reports/lost-damaged" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><LostDamagedReportsPage /></RequireAuth>} />
              <Route path="staff/reports/makerspace" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><MakerspaceReportsPage /></RequireAuth>} />
              <Route path="staff/reports/rooms" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><RoomReservationReportsPage /></RequireAuth>} />
              <Route path="staff/marketing" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><MarketingCampaignsPage /></RequireAuth>} />
              <Route path="staff/equipment" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffEquipmentPage /></RequireAuth>} />
              <Route path="staff/lifecycle" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffLifecycleManagementPage /></RequireAuth>} />
              <Route path="staff/outreach" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffOutreachPage /></RequireAuth>} />
              <Route path="staff/usage-statistics" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><UsageStatisticsPage /></RequireAuth>} />
              {/* New routes for missing UI components */}
              <Route path="admin/analytics" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AnalyticsDashboardPage /></RequireAuth>} />
              <Route path="admin/analytics/sharing" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminSharingAnalyticsPage /></RequireAuth>} />
              <Route path="staff/inventory-management" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><InventoryManagementPage /></RequireAuth>} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
              <Route path="help" element={<KnowledgeBasePage />} />
              <Route path="knowledge-base" element={<KnowledgeBasePage />} />
              {/* Self-serve tech support */}
              <Route path="tech-support" element={<SelfServiceTechSupportHub />} />
              <Route path="guides/wireless-printing" element={<WirelessPrintingGuide />} />
              <Route path="guides/email-account" element={<EmailAccountGuide />} />
              <Route path="guides/wifi-troubleshooting" element={<WiFiTroubleshootingGuide />} />
              <Route path="guides/password-reset" element={<PasswordResetGuide />} />
              <Route path="guides/email-on-phone" element={<EmailOnPhoneGuide />} />
              <Route path="guides/library-card" element={<LibraryCardGuide />} />
              <Route path="guides/scam-recognition" element={<ScamRecognitionGuide />} />
              <Route path="guides/check-print-jobs" element={<CheckPrintJobsGuide />} />
              <Route path="staff/funds" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AcquisitionFundsPage /></RequireAuth>} />
              <Route path="staff/vendors" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AcquisitionVendorsPage /></RequireAuth>} />
              <Route path="staff/selection-list" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><SelectionListPage /></RequireAuth>} />
              <Route path="staff/cohorts" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><TrainingCohortsPage /></RequireAuth>} />
              <Route path="staff/homebound" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><HomeboundManagementPage /></RequireAuth>} />
              <Route path="staff/homebound/deliveries" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><HomeboundDeliveryPage /></RequireAuth>} />
              <Route path="staff/homebound/volunteers" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><HomeboundVolunteersPage /></RequireAuth>} />
              <Route path="staff/homebound/reports" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><HomeboundReportsPage /></RequireAuth>} />
              <Route path="reading-challenge" element={<ReadingGamificationPage />} />
              <Route path="certificates" element={<CertificateVerificationPage />} />
              <Route path="certificates/verify" element={<CertificateVerificationPage />} />
              <Route path="public-reading-lists" element={<PublicReadingListsPage />} />
              {/* Seed Library (Cannabis - 21+ age verified) */}
              <Route path="seed-library" element={<RequireFeature feature="seed_library_enabled"><SeedLibraryPage /></RequireFeature>} />
              {/* Cannabis Information Resource - strain catalog, education, terpenes, events (21+ age verified inline) */}
              <Route path="cannabis" element={<CannabisPage />} />
              {/* Banned Books / Intellectual Freedom */}
              <Route path="banned-books" element={<RequireFeature feature="banned_books_tracking_enabled"><BannedBooksPage /></RequireFeature>} />
              <Route path="intellectual-freedom" element={<RequireFeature feature="banned_books_tracking_enabled"><BannedBooksPage /></RequireFeature>} />
              <Route path="staff/book-challenges" element={<RequireFeature feature="banned_books_tracking_enabled"><RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffBookChallengesPage /></RequireAuth></RequireFeature>} />
              {/* Legal sub-router pages */}
              <Route path="legal/calculators" element={<LegalCalculatorsPage />} />
              <Route path="legal/wizard" element={<RequireAuth><LegalDocumentWizardPage /></RequireAuth>} />
              <Route path="admin/legal" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminLegalPage /></RequireAuth>} />
              {/* Compliance and Legal routes */}
              <Route path="admin/unified-compliance" element={<RequireAuth requiredRoles={['ADMIN']}><UnifiedComplianceAuditPage /></RequireAuth>} />
              <Route path="admin/cipa" element={<RequireAuth requiredRoles={['ADMIN']}><AdminCIPACompliancePage /></RequireAuth>} />
              <Route path="admin/state-compliance" element={<RequireAuth requiredRoles={['ADMIN']}><AdminStateCompliancePage /></RequireAuth>} />
              <Route path="admin/law-enforcement" element={<RequireAuth requiredRoles={['ADMIN']}><AdminLawEnforcementPage /></RequireAuth>} />
              <Route path="admin/public-records" element={<RequireAuth requiredRoles={['ADMIN']}><AdminPublicRecordsPage /></RequireAuth>} />
              {/* Admin Settings routes */}
              <Route path="admin/sms" element={<RequireAuth requiredRoles={['ADMIN']}><AdminSMSSettingsPage /></RequireAuth>} />
              <Route path="admin/meta-tags" element={<RequireAuth requiredRoles={['ADMIN']}><AdminMetaTagsPage /></RequireAuth>} />
              <Route path="admin/social-sharing" element={<RequireAuth requiredRoles={['ADMIN']}><AdminSocialSharingPage /></RequireAuth>} />
              <Route path="admin/overdrive" element={<RequireAuth requiredRoles={['ADMIN']}><AdminOverDriveSettingsPage /></RequireAuth>} />
              <Route path="admin/overdrive/webhooks" element={<RequireAuth requiredRoles={['ADMIN']}><AdminOverDriveWebhooksPage /></RequireAuth>} />
              <Route path="admin/edi" element={<RequireAuth requiredRoles={['ADMIN']}><AdminEDISettingsPage /></RequireAuth>} />
              <Route path="admin/recommendations" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminRecommendationsPage /></RequireAuth>} />
              <Route path="admin/semantic-search" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminSemanticSearchPage /></RequireAuth>} />
              <Route path="admin/system-limits" element={<RequireAuth requiredRoles={['ADMIN']}><AdminSystemLimitsPage /></RequireAuth>} />
              {/* System Monitoring routes */}
              <Route path="admin/api-status" element={<RequireAuth requiredRoles={['ADMIN']}><AdminAPIStatusPage /></RequireAuth>} />
              <Route path="admin/monitoring" element={<RequireAuth requiredRoles={['ADMIN']}><AdminMonitoringPage /></RequireAuth>} />
              <Route path="admin/cache" element={<RequireAuth requiredRoles={['ADMIN']}><AdminCacheMetricsPage /></RequireAuth>} />
              <Route path="admin/link-health" element={<RequireAuth requiredRoles={['ADMIN']}><AdminLinkHealthPage /></RequireAuth>} />
              <Route path="admin/seed-library" element={<RequireFeature feature="seed_library_enabled"><RequireAuth requiredRoles={['ADMIN']}><AdminSeedLibraryPage /></RequireAuth></RequireFeature>} />
              {/* Cannabis Information Resource Administration - strain management, moderation, analytics */}
              <Route path="admin/cannabis" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><AdminCannabisPage /></RequireAuth>} />
              <Route path="admin/consortium" element={<RequireAuth requiredRoles={['ADMIN']}><ConsortiumManagementPage /></RequireAuth>} />
              <Route path="admin/treasurer" element={<RequireAuth requiredRoles={['ADMIN', 'STAFF']}><TreasurerDashboardPage /></RequireAuth>} />
              <Route path="admin/board-treasurer" element={<RequireAuth requiredRoles={['ADMIN']}><BoardTreasurerDashboardPage /></RequireAuth>} />
              <Route path="admin/strategic/analytics" element={<RequireAuth requiredRoles={['ADMIN']}><StrategicAnalyticsPage /></RequireAuth>} />
              {/* Cataloging and Linked Data routes */}
              <Route path="staff/linked-data" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffLinkedDataPage /></RequireAuth>} />
              <Route path="staff/sparql" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffSPARQLPage /></RequireAuth>} />
              <Route path="staff/lcsh" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffLCSHPage /></RequireAuth>} />
              <Route path="staff/audit-reversal" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffAuditReversalPage /></RequireAuth>} />
                            {/* Release Alerts Management */}
              <Route path="staff/releases" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ReleasesManagementPage /></RequireAuth>} />
              <Route path="admin/releases" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ReleasesManagementPage /></RequireAuth>} />
              {/* Shift Swap Board */}
              <Route path="shift-swap" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ShiftSwapBoard /></RequireAuth>} />
              <Route path="staff/shift-swap" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ShiftSwapBoard /></RequireAuth>} />
              {/* Workflow Automation */}
              <Route path="staff/workflows" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><StaffWorkflowsPage /></RequireAuth>} />
              <Route path="staff/end-of-day" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><EndOfDayPage /></RequireAuth>} />
              {/* Youth API pages */}
              <Route path="youth/homework-help" element={<YouthHomeworkHelpPage />} />
              <Route path="youth/coding-tracks" element={<YouthCodingTracksPage />} />
              <Route path="youth/teen-mentors" element={<YouthTeenMentorsPage />} />
              <Route path="youth/makerspace" element={<YouthMakerspacePage />} />
              <Route path="youth/archives" element={<YouthCommunityArchivesPage />} />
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
