/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy } from 'react'
import { Navigate, Route } from 'react-router-dom'
import { lazyWithRetry } from '../utils/lazyWithRetry'
import { withAuth, withAuthFeature, withFeature, withStreamingFeature } from "./routeGuards"

const HomePage = lazy(() => import('../pages/HomePage'))

const EventsPage = lazy(() => import('../pages/EventsPage'))
const EventDetailPage = lazy(() => import('../pages/EventDetailPage'))
const EventSeriesPage = lazy(() => import('../pages/EventSeriesPage'))
const AmasPage = lazy(() => import('../pages/AmasPage'))
const AmaDetailPage = lazy(() => import('../pages/AmaDetailPage'))
const ReadingProgramsPage = lazy(() => import('../pages/ReadingProgramsPage'))
const PaperLogRedeemPage = lazy(() => import('../pages/programs/PaperLogRedeemPage'))
const ReadingLogsPage = lazy(() => import('../pages/ReadingLogsPage'))
const ReadingMinutesPage = lazy(() => import('../pages/ReadingMinutesPage'))
const TeacherReadingDashboardPage = lazy(() => import('../pages/TeacherReadingDashboardPage'))
const TeacherHomePage = lazy(() => import('../pages/TeacherHomePage'))
const DigitalResourcesPage = lazyWithRetry(() => import('../pages/DigitalResourcesPage'), 'digital-resources-page')
const AIToolsPage = lazy(() => import('../pages/AIToolsPage'))
const AIToolsHowItWorksPage = lazy(() => import('../pages/AIToolsHowItWorksPage'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const BanTrackerSubscriptionsPage = lazyWithRetry(() => import('../pages/account/BanTrackerSubscriptionsPage'), 'account-ban-tracker-subscriptions')
const BusinessResourcesPage = lazy(() => import('../pages/BusinessResourcesPage'))
// CommunityResourcesPage merged into LifeSituationsPage - redirect below
// AboutUsPage merged into AboutPage - redirect below
const AccessibilityPage = lazy(() => import('../pages/AccessibilityPage'))
const TechSupportPage = lazy(() => import('../pages/TechSupportPage'))
const TechPosterPage = lazy(() => import('../pages/TechPosterPage'))
const MakerspacePage = lazy(() => import('../pages/MakerspacePage'))
const MyEquipmentPage = lazy(() => import("../pages/MyEquipmentPage"))
const WiFiPage = lazy(() => import('../pages/WiFiPage'))
const ComputersPage = lazy(() => import("../pages/ComputersPage"))
const RoomBookingPage = lazy(() => import('../pages/RoomBookingPage'))
const ContactPage = lazy(() => import('../pages/ContactPage'))
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'))
const TermsOfServicePage = lazy(() => import('../pages/TermsOfServicePage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const LearningPathsPage = lazy(() => import('../pages/LearningPathsPage'))
const VolunteerApplyPage = lazy(() => import("../pages/VolunteerApplyPage"))
const LearningPathDetailPage = lazy(() => import('../pages/LearningPathDetailPage'))
const AboutPage = lazy(() => import('../pages/AboutPage'))
const AiLegalPage = lazy(() => import('../pages/AiLegalPage'))
const DonatePage = lazy(() => import('../pages/DonatePage'))
const ReleaseRadarPage = lazy(() => import('../pages/ReleaseRadarPage'))
const StrategicPlanPage = lazy(() => import('../pages/StrategicPlanPage'))
const AskLibrarianPage = lazy(() => import('../pages/AskLibrarianPage'))
const YouthPage = lazy(() => import('../pages/YouthPage'))
const TeenPage = lazy(() => import('../pages/TeenPage'))
const AnnouncementsPage = lazy(() => import('../pages/AnnouncementsPage'))
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'))
const KnowledgeBasePage = lazy(() => import('../pages/KnowledgeBasePage'))
const ReadToReducePage = lazy(() => import('../pages/ReadToReducePage'))
const ReadingGamificationPage = lazy(() => import('../pages/ReadingGamificationPage'))
const ReadingLeaderboardsPage = lazy(() => import('../pages/ReadingLeaderboardsPage'))
const CertificateVerificationPage = lazy(() => import('../pages/CertificateVerificationPage'))
const ReadingCertificatesPage = lazy(() => import("../pages/ReadingCertificatesPage"))
const PublicReadingListsPage = lazy(() => import('../pages/PublicReadingListsPage'))
const PublicReadingListDetailPage = lazy(() => import('../pages/PublicReadingListDetailPage'))
const StaffReviewsPage = lazy(() => import('../pages/StaffReviewsPage'))
const StreamingPage = lazy(() => import('../pages/StreamingPage'))
const GutenbergPage = lazy(() => import('../pages/GutenbergPage'))
const RubricsPage = lazy(() => import('../pages/RubricsPage'))
const RubricDetailPage = lazy(() => import('../pages/RubricDetailPage'))
const RubricAssessPage = lazy(() => import('../pages/RubricAssessPage'))
const BranchesPage = lazy(() => import('../pages/BranchesPage'))
const DatabasesPage = lazy(() => import('../pages/DatabasesPage'))
// SelfServiceTechSupportHub merged into TechSupportPage - redirect below
const WirelessPrintingGuide = lazy(() => import('../pages/guides/WirelessPrintingGuide'))
const MyPrintJobsPage = lazy(() => import("../pages/MyPrintJobsPage"))
const EmailAccountGuide = lazy(() => import('../pages/guides/EmailAccountGuide'))
const WiFiTroubleshootingGuide = lazy(() => import('../pages/guides/WiFiTroubleshootingGuide'))
const PasswordResetGuide = lazy(() => import('../pages/guides/PasswordResetGuide'))
const EmailOnPhoneGuide = lazy(() => import('../pages/guides/EmailOnPhoneGuide'))
const LibraryCardGuide = lazy(() => import('../pages/guides/LibraryCardGuide'))
const ScamRecognitionGuide = lazy(() => import('../pages/guides/ScamRecognitionGuide'))
const CheckPrintJobsGuide = lazy(() => import('../pages/guides/CheckPrintJobsGuide'))
const PlacingHoldsGuide = lazy(() => import('../pages/guides/PlacingHoldsGuide'))
const GuidesIndexPage = lazy(() => import("../pages/GuidesIndexPage"))
const GetStartedPage = lazy(() => import('../pages/GetStartedPage'))
const CareersPage = lazy(() => import('../pages/CareersPage'))
const DemoLandingPage = lazy(() => import('../pages/DemoLandingPage'))
const StatusPage = lazy(() => import('../pages/StatusPage'))
const SystemStatusPage = lazy(() => import('../pages/SystemStatusPage'))
const MaterialCostComparisonPage = lazy(() => import('../pages/MaterialCostComparisonPage'))
const TransparencyPage = lazy(() => import('../pages/transparency/TransparencyPage'))
const PublicRecordsRequestPage = lazy(() => import('../pages/transparency/PublicRecordsRequestPage'))
const CardApplicationPage = lazy(() => import('../pages/CardApplicationPage'))
const TeacherApplicationPage = lazy(() => import('../pages/TeacherApplicationPage'))
const CardApplicationStatusPage = lazy(() => import('../pages/CardApplicationStatusPage'))
const YouthHomeworkHelpPage = lazy(() => import('../pages/YouthHomeworkHelpPage'))
const YouthCodingTracksPage = lazy(() => import('../pages/YouthCodingTracksPage'))
const YouthTeenMentorsPage = lazy(() => import('../pages/YouthTeenMentorsPage'))
const YouthMakerspacePage = lazy(() => import('../pages/YouthMakerspacePage'))
const YouthCommunityArchivesPage = lazy(() => import('../pages/YouthCommunityArchivesPage'))
const TeacherReadingListsPage = lazy(() => import('../pages/TeacherReadingListsPage'))
const ProfessionalDevelopmentPage = lazy(() => import('../pages/ProfessionalDevelopmentPage'))
const LibrarianConsultationPage = lazy(() => import('../pages/LibrarianConsultationPage'))
const FamilyReadingChallengesPage = lazy(() => import('../pages/FamilyReadingChallengesPage'))
const LibraryVisitSchedulingPage = lazy(() => import('../pages/LibraryVisitSchedulingPage'))
const ShiftSwapBoard = lazy(() => import('../pages/ShiftSwapBoard'))
const PatronPositivityPage = lazy(() => import('../pages/PatronPositivityPage'))
const MyReadingInsightsPage = lazy(() => import('../pages/MyReadingInsightsPage'))
const InterlibraryLoanPage = lazy(() => import('../pages/InterlibraryLoanPage'))
const BookClubsPage = lazy(() => import('../pages/BookClubsPage'))
const BookClubDetailPage = lazy(() => import('../pages/BookClubDetailPage'))
const BookClubDiscussionPage = lazy(() => import('../pages/BookClubDiscussionPage'))
const NotificationPreferencesPage = lazy(() => import('../pages/NotificationPreferencesPage'))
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
const PurchaseRequestPage = lazy(() => import('../pages/PurchaseRequestPage'))
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'))
const VerifyEmailPage = lazy(() => import('../pages/VerifyEmailPage'))
const MagicLinkVerifyPage = lazy(() => import('../pages/MagicLinkVerifyPage'))
const ConsentPage = lazy(() => import('../pages/ConsentPage'))
const LoginPage = lazyWithRetry(() => import('../pages/LoginPage'), 'login-page')
const TwoFactorVerifyPage = lazy(() => import('../pages/TwoFactorVerifyPage'))
const RegisterPage = lazy(() => import('../pages/RegisterPage'))
const OnboardingWelcomePage = lazy(() => import('../pages/onboarding/WelcomePage'))
const OnboardingPreferencesPage = lazy(() => import('../pages/onboarding/PreferencesPage'))
const OnboardingBranchPage = lazy(() => import('../pages/onboarding/BranchPage'))
const OnboardingTourPage = lazy(() => import('../pages/onboarding/TourPage'))
const OnboardingCompletePage = lazy(() => import('../pages/onboarding/CompletePage'))
const OnboardingMigrationPage = lazy(() => import('../pages/OnboardingMigrationPage'))
const PatronHomeDeliveryPage = lazy(() => import('../pages/PatronHomeDeliveryPage'))
const BetaFeedbackPage = lazy(() => import("../pages/BetaFeedbackPage"))
const BetaInvitePage = lazy(() => import("../pages/BetaInvitePage"))
const LibrarianConnectPage = lazy(() => import('../pages/LibrarianConnectPage'))
const BookRequestPage = lazy(() => import('../pages/BookRequestPage'))
const PatronReportsDashboardPage = lazy(() => import('../pages/PatronReportsDashboardPage'))
const ParentMentorsPage = lazy(() => import('../pages/ParentMentorsPage'))
const ParentMentorRequestPage = lazy(() => import('../pages/ParentMentorRequestPage'))
const ParentMentorVolunteerPage = lazy(() => import('../pages/ParentMentorVolunteerPage'))
const LifeSituationsPage = lazy(() => import('../pages/LifeSituationsPage'))
const FaqChatbotPage = lazy(() => import("../pages/FaqChatbotPage"))
const GetHelpPage = lazy(() => import('../pages/GetHelpPage'))
const SustainabilityPage = lazy(() => import("../pages/SustainabilityPage"))

export const publicAuthRoutes: React.ReactElement = (
  <>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/2fa-verify" element={<TwoFactorVerifyPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/auth/magic-link" element={<MagicLinkVerifyPage />} />
      <Route path="/consent" element={<ConsentPage />} />

      <Route path="/onboarding/welcome" element={withAuth(<OnboardingWelcomePage />)} />
      <Route path="/onboarding/preferences" element={withAuth(<OnboardingPreferencesPage />)} />
      <Route path="/onboarding/branch" element={withAuth(<OnboardingBranchPage />)} />
      <Route path="/onboarding/migration" element={withAuth(<OnboardingMigrationPage />)} />
      <Route path="/onboarding/tour" element={withAuth(<OnboardingTourPage />)} />
      <Route path="/onboarding/complete" element={withAuth(<OnboardingCompletePage />)} />
  </>
)

export const publicLayoutRoutes: React.ReactElement = (
  <>
      <Route index element={<HomePage />} />
      <Route path="events" element={withFeature('events_enabled', <EventsPage />)} />
      {/* Dedicated per-series enroll page. Must register BEFORE :seriesSlug
          and detail/:eventId routes so the literal "series" segment wins. */}
      <Route path="events/series/:seriesId" element={withFeature('events_enabled', <EventSeriesPage />)} />
      <Route path="events/:seriesSlug" element={withFeature('events_enabled', <EventsPage />)} />
      <Route path="events/detail/:eventId" element={withFeature('events_enabled', <EventDetailPage />)} />
      <Route path="amas" element={withFeature('ama_enabled', <AmasPage />)} />
      <Route path="amas/:sessionId" element={withFeature('ama_enabled', <AmaDetailPage />)} />
      <Route path="programs" element={withFeature('reading_programs_enabled', <ReadingProgramsPage />)} />
      <Route path="programs/redeem" element={withAuthFeature('reading_programs_paper_log_enabled', <PaperLogRedeemPage />)} />
      <Route path="reading-logs" element={withFeature('gamification_enabled', <ReadingLogsPage />)} />
      <Route path="reading-minutes" element={withFeature('gamification_enabled', withAuth(<ReadingMinutesPage />))} />
      <Route path="releases" element={<ReleaseRadarPage />} />
      <Route path="digital" element={withFeature('collection_management_enabled', <DigitalResourcesPage />)} />
      <Route path="streaming" element={withStreamingFeature(<StreamingPage />)} />
      <Route path="databases" element={withFeature('collection_management_enabled', <DatabasesPage />)} />
      <Route path="gutenberg" element={withFeature('free_ebooks_enabled', <GutenbergPage />)} />
      <Route path="ai" element={withFeature('ai_tools_enabled', <AIToolsPage />)} />
      <Route path="ai/how-it-works" element={withFeature('ai_tools_enabled', <AIToolsHowItWorksPage />)} />
      <Route path="ai/legal" element={withFeature('ai_tools_enabled', <AiLegalPage />)} />
      <Route path="ai/agents" element={<Navigate to="/ask-librarian" replace />} />
      <Route path="accessibility" element={<AccessibilityPage />} />
      <Route path="account" element={withAuth(<AccountPage />)} />
      <Route path="account/ban-tracker-subscriptions" element={withAuth(<BanTrackerSubscriptionsPage />)} />
      <Route path="account/preferences" element={withAuth(<Navigate to="/account?tab=settings" replace />)} />
      <Route path="account/settings" element={withAuth(<Navigate to="/account?tab=settings" replace />)} />
      <Route path="account/settings/accessibility" element={withAuth(<Navigate to="/account?tab=accessibility" replace />)} />
      <Route path="account/notifications" element={withAuth(<Navigate to="/account?tab=notifications" replace />)} />
      <Route path="my-account" element={<Navigate to="/account" replace />} />
      <Route path="my-account/checkouts" element={<Navigate to="/account?tab=checkouts" replace />} />
      <Route path="my-account/holds" element={<Navigate to="/account?tab=holds" replace />} />
      <Route path="my-account/fines" element={<Navigate to="/account?tab=overview" replace />} />
      <Route path="my-account/settings" element={<Navigate to="/account?tab=settings" replace />} />
      <Route path="home-delivery" element={withFeature('home_delivery_enabled', withAuth(<PatronHomeDeliveryPage />))} />
      <Route path="suggest-purchase" element={withAuth(<PurchaseRequestPage />)} />
      <Route path="notifications" element={withFeature('notifications_enabled', withAuth(<NotificationsPage />))} />
      <Route path="my-reading-insights" element={withFeature('gamification_enabled', withAuth(<MyReadingInsightsPage />))} />
      <Route path="book-clubs" element={withFeature('book_clubs_enabled', <BookClubsPage />)} />
      <Route path="book-clubs/:id" element={withFeature('book_clubs_enabled', <BookClubDetailPage />)} />
      <Route path="book-clubs/:id/discuss/:meetingId" element={withFeature('book_clubs_enabled', <BookClubDiscussionPage />)} />
      <Route path="notifications/preferences" element={withFeature('notifications_enabled', withAuth(<NotificationPreferencesPage />))} />
      <Route path="business" element={<BusinessResourcesPage />} />
      <Route path="community" element={<Navigate to="/help-guide#community" replace />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="about-us" element={<Navigate to="/about" replace />} />
      <Route path="about/our-story" element={<Navigate to="/about?tab=story" replace />} />
      <Route path="about/library" element={<Navigate to="/about" replace />} />
      <Route path="about/digital-transition" element={<Navigate to="/about?tab=approach" replace />} />
      <Route path="about/ai-policy" element={<Navigate to="/about?tab=approach" replace />} />
      <Route path="tech/poster" element={withAuth(<TechPosterPage />, ['staff', 'admin', 'director', 'legal', 'bookmobile', 'homebond', 'board_member'])} />
      <Route path="tech" element={<TechSupportPage />} />
      <Route path="makerspace" element={withFeature('makerspace_enabled', <MakerspacePage />)} />
      <Route path="equipment" element={withFeature('tech_services_enabled', withAuth(<MyEquipmentPage />))} />
      <Route path="laptops" element={<Navigate to="/equipment" replace />} />
      <Route path="wifi" element={<WiFiPage />} />
      <Route path="rooms" element={withFeature('meeting_rooms_enabled', <RoomBookingPage />)} />
      <Route path="computers" element={withFeature('tech_services_enabled', withAuth(<ComputersPage />))} />
      <Route path="branches" element={<BranchesPage />} />
      <Route path="locations" element={<BranchesPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="feedback" element={<BetaFeedbackPage />} />
      <Route path="invite/:code" element={<BetaInvitePage />} />
      <Route path="donate" element={<DonatePage />} />
      <Route path="careers" element={<CareersPage />} />
      <Route path="faq" element={<Navigate to="/help" replace />} />
      <Route path="hours" element={<Navigate to="/branches" replace />} />
      <Route path="privacy" element={<PrivacyPage />} />
      <Route path="terms" element={<TermsOfServicePage />} />
      <Route path="announcements" element={withFeature('notifications_enabled', <AnnouncementsPage />)} />
      <Route path="help" element={<KnowledgeBasePage />} />
      <Route path="knowledge" element={<Navigate to="/help" replace />} />
      <Route path="knowledge-base" element={<KnowledgeBasePage />} />
      <Route path="strategic-plan" element={withFeature('strategic_planning_enabled', <StrategicPlanPage />)} />
      <Route path="get-help" element={<GetHelpPage />} />
      <Route path="help/chat" element={<FaqChatbotPage />} />
      <Route path="ask-librarian" element={<AskLibrarianPage />} />
      <Route path="transparency" element={<TransparencyPage />} />
      <Route path="sustainability" element={<SustainabilityPage />} />
      <Route path="transparency/material-costs" element={<MaterialCostComparisonPage />} />
      <Route path="transparency/records-requests" element={<PublicRecordsRequestPage />} />
      <Route path="apply-for-card" element={<Navigate to="/card-application" replace />} />
      <Route path="card" element={<Navigate to="/card-application" replace />} />
      <Route path="card-application" element={<CardApplicationPage />} />
      <Route path="teacher/apply" element={<TeacherApplicationPage />} />
      {/* Issue #1028 — token-gated public status link emailed at submit. */}
      <Route path="card-application/status/:token" element={<CardApplicationStatusPage />} />
      <Route path="resources" element={<Navigate to="/digital" replace />} />
      <Route path="resources/digital" element={<Navigate to="/digital" replace />} />
      <Route path="status" element={<StatusPage />} />
      <Route path="system-status" element={<SystemStatusPage />} />
      {/* Emergency operations routes moved to publicStaffShellRoutes (below) — they use StaffLayout */}
      <Route path="youth" element={withFeature('community_features_enabled', <YouthPage />)} />
      <Route path="teen" element={withFeature('community_features_enabled', <TeenPage />)} />
      <Route path="youth/homework-help" element={withFeature('community_features_enabled', <YouthHomeworkHelpPage />)} />
      <Route path="youth/coding-tracks" element={withFeature('community_features_enabled', <YouthCodingTracksPage />)} />
      <Route path="youth/teen-mentors" element={withFeature('community_features_enabled', <YouthTeenMentorsPage />)} />
      <Route path="youth/makerspace" element={withFeature('community_features_enabled', <YouthMakerspacePage />)} />
      <Route path="youth/archives" element={withFeature('community_features_enabled', <YouthCommunityArchivesPage />)} />
      <Route path="teacher" element={withAuthFeature('for_teachers_enabled', <TeacherHomePage />, ['teacher', 'staff', 'admin', 'super_admin', 'director'])} />
      <Route path="teacher/reading-dashboard" element={withAuthFeature('for_teachers_enabled', <TeacherReadingDashboardPage />, ['teacher', 'staff', 'admin', 'super_admin', 'director'])} />
      <Route path="teacher/reading-lists" element={withAuthFeature('for_teachers_enabled', <TeacherReadingListsPage />)} />
      <Route path="teacher/professional-development" element={withAuthFeature('for_teachers_enabled', <ProfessionalDevelopmentPage />)} />
      <Route path="teacher/library-consultations" element={withAuthFeature('for_teachers_enabled', <LibrarianConsultationPage />)} />
      <Route path="teacher/family-challenges" element={withAuthFeature('for_teachers_enabled', <FamilyReadingChallengesPage />)} />
      <Route path="teacher/library-visits" element={withAuthFeature('for_teachers_enabled', <LibraryVisitSchedulingPage />)} />
      <Route path="learning-paths" element={withFeature('learning_platform_enabled', <LearningPathsPage />)} />
      <Route path="learning" element={<Navigate to="/learn" replace />} />
      <Route path="learning-paths/:id" element={withFeature('learning_platform_enabled', <LearningPathDetailPage />)} />
      <Route path="rubrics" element={withFeature('learning_platform_enabled', <RubricsPage />)} />
      <Route path="rubrics/:rubricId" element={withFeature('learning_platform_enabled', <RubricDetailPage />)} />
      <Route path="rubrics/:rubricId/assess" element={withFeature('learning_platform_enabled', <RubricAssessPage />)} />
      <Route path="rubrics/:rubricId/assess/:assessmentId" element={withFeature('learning_platform_enabled', <RubricAssessPage />)} />
      <Route path="read-to-reduce" element={withFeature('gamification_enabled', <ReadToReducePage />)} />
      <Route path="reading-challenge" element={withFeature('gamification_enabled', <ReadingGamificationPage />)} />
      <Route path="reading-leaderboards" element={withFeature('gamification_enabled', <ReadingLeaderboardsPage />)} />
      <Route path="certificates" element={withFeature('gamification_enabled', <CertificateVerificationPage />)} />
      <Route path="certificates/verify" element={withFeature('gamification_enabled', <CertificateVerificationPage />)} />
      {/* Public certificate verification — branded share link surfaced via QR on PDF. */}
      <Route path="verify/:certNumber" element={<CertificateVerificationPage />} />
      <Route path="reading/certificates" element={withFeature('gamification_enabled', withAuth(<ReadingCertificatesPage />))} />
      <Route path="public-reading-lists" element={withFeature('reading_shelf_enabled', <PublicReadingListsPage />)} />
      <Route path="public-reading-lists/:id" element={withFeature('reading_shelf_enabled', <PublicReadingListDetailPage />)} />
      <Route path="staff-reviews" element={withFeature('reading_shelf_enabled', <StaffReviewsPage />)} />
      <Route path="tech-support" element={<Navigate to="/tech" replace />} />
      <Route path="tech-help" element={<Navigate to="/tech" replace />} />
      <Route path="self-service-tech" element={<Navigate to="/tech" replace />} />
      <Route path="legal-help" element={<Navigate to="/legal" replace />} />
      <Route path="hotspot" element={<Navigate to="/catalog?q=hotspot" replace />} />
      <Route path="guides" element={<GuidesIndexPage />} />
      <Route path="guides/wireless-printing" element={<WirelessPrintingGuide />} />
      <Route path="my-prints" element={withFeature("printing_enabled", withAuth(<MyPrintJobsPage />))} />
      <Route path="printing" element={<Navigate to="/my-prints" replace />} />
      <Route path="guides/email-account" element={<EmailAccountGuide />} />
      <Route path="guides/wifi-troubleshooting" element={<WiFiTroubleshootingGuide />} />
      <Route path="guides/password-reset" element={<PasswordResetGuide />} />
      <Route path="guides/email-on-phone" element={<EmailOnPhoneGuide />} />
      <Route path="guides/library-card" element={<LibraryCardGuide />} />
      <Route path="guides/scam-recognition" element={<ScamRecognitionGuide />} />
      <Route path="guides/check-print-jobs" element={<CheckPrintJobsGuide />} />
      <Route path="guides/placing-holds" element={<PlacingHoldsGuide />} />
      <Route path="get-started" element={<GetStartedPage />} />
      <Route path="new-patron" element={<Navigate to="/get-started" replace />} />
      {/* interlibrary-loan and shift-swap use StaffLayout and live in publicStaffShellRoutes (below) */}
      <Route path="ill" element={<Navigate to="/interlibrary-loan" replace />} />
      <Route path="share-experience" element={<PatronPositivityPage />} />
      <Route path="my-reports" element={withAuth(<PatronReportsDashboardPage />)} />
      <Route path="about/stats" element={<Navigate to="/about?tab=stats" replace />} />
      <Route path="library-stats" element={<Navigate to="/about?tab=stats" replace />} />
      <Route path="help-guide" element={<LifeSituationsPage />} />
      <Route path="life-situations" element={<Navigate to="/help-guide" replace />} />
      <Route path="board-management" element={<Navigate to="/board/meetings" replace />} />
      <Route path="board-demo" element={<Navigate to="/staff/board-demo" replace />} />
      <Route path="parent-mentors" element={withFeature('community_features_enabled', <ParentMentorsPage />)} />
      <Route path="parent-mentors/request" element={withFeature('community_features_enabled', <ParentMentorRequestPage />)} />
      <Route path="parent-mentors/volunteer" element={withFeature('community_features_enabled', <ParentMentorVolunteerPage />)} />
      <Route path="volunteer/apply" element={withAuthFeature("volunteers_enabled", <VolunteerApplyPage />)} />
      <Route path="connect" element={<LibrarianConnectPage />} />
      <Route path="demo" element={<DemoLandingPage />} />
      <Route path="request/:ebookId" element={<BookRequestPage />} />
      <Route path="*" element={<NotFoundPage />} />
  </>
)

/**
 * Public URLs that render with the staff shell because their pages use <StaffLayout>.
 * These are mounted under a `<Layout staffShell />` parent in AppRoutes.tsx so the
 * StaffLayout sidebar renders flush-left without the patron site chrome constraining it.
 */
export const publicStaffShellRoutes: React.ReactElement = (
  <>
      <Route path="emergency-operations" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsDashboardPage />))} />
      <Route path="emergency-operations/status" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsDashboardPage />))} />
      <Route path="emergency-operations/offline-mode" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsOfflineModePage />))} />
      <Route path="emergency-operations/paper-backup" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsPaperBackupPage />))} />
      <Route path="emergency-operations/data-sync" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsDataSyncPage />))} />
      <Route path="emergency-operations/cascades" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsCascadePage />))} />
      <Route path="emergency-operations/closures" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsClosurePage />))} />
      <Route path="emergency-operations/service-priorities" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsServicePriorityPage />))} />
      <Route path="emergency-operations/recovery" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsRecoveryPage />))} />
      <Route path="emergency-operations/insurance" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsInsurancePage />))} />
      <Route path="emergency-operations/assessment" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsAssessmentPage />))} />
      <Route path="emergency-operations/community-hubs" element={withFeature('emergency_services_enabled', withAuth(<EmergencyOperationsCommunityHubPage />))} />
      <Route path="interlibrary-loan" element={withFeature('ill_enabled', withAuth(<InterlibraryLoanPage />))} />
      <Route path="shift-swap" element={withFeature('staff_scheduling_enabled', withAuth(<ShiftSwapBoard />, ['staff', 'admin']))} />
  </>
)
