import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'
import { lazyWithRetry } from '../utils/lazyWithRetry'

const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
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
const StaffAnalyticsPage = lazy(() => import('../pages/StaffAnalyticsPage'))
const ReadingLogsReviewPage = lazy(() => import('../pages/ReadingLogsReview'))
const StaffPatronsPage = lazyWithRetry(() => import('../pages/StaffPatronsPage'), 'staff-patrons')
const StaffCardApplicationsPage = lazy(() => import('../pages/StaffCardApplicationsPage'))
const StaffTrainingDashboard = lazy(() => import('../pages/StaffTrainingDashboard'))
const StaffStrategicPage = lazy(() => import('../pages/StaffStrategicPage'))
const StaffRFIDPage = lazy(() => import('../pages/StaffRFIDPage'))
const RFIDSimulatorPage = lazy(() => import('../pages/RFIDSimulatorPage'))
const StaffFeatureFlagsPage = lazy(() => import('../components/staff/StaffFeatureFlagsPage'))
const StaffStreamingPage = lazy(() => import('../pages/StaffStreamingPage'))
const StreamingReportsPage = lazy(() => import('../pages/StreamingReportsPage'))
const StaffPanicAlertsPage = lazy(() => import('../pages/StaffPanicAlertsPage'))
const StaffMedicalEmergencyPage = lazy(() => import('../pages/StaffMedicalEmergencyPage'))
const StaffKnowledgeBase = lazy(() => import('../pages/StaffKnowledgeBase'))
const StaffIndieReviewPage = lazy(() => import('../pages/StaffIndieReviewPage'))
const AdminIndieSettingsPage = lazy(() => import('../pages/AdminIndieSettingsPage'))
const AdminIndieAuthorsPage = lazy(() => import('../pages/AdminIndieAuthorsPage'))
const AdminIndieContentPage = lazy(() => import('../pages/AdminIndieContentPage'))
const AdminIndieAnalyticsPage = lazy(() => import('../pages/AdminIndieAnalyticsPage'))
const AdminIndieAuditPage = lazy(() => import("../pages/AdminIndieAuditPage"))
const AdminIndieCardsPage = lazy(() => import('../pages/AdminIndieCardsPage'))
const AdminIndieFinancialsPage = lazy(() => import('../pages/AdminIndieFinancialsPage'))
const AdminIndieCurationPage = lazy(() => import("../pages/AdminIndieCurationPage"))
const StaffMakerspacePage = lazy(() => import('../pages/StaffMakerspacePage'))
const StaffLostDamagedPage = lazy(() => import('../pages/StaffLostDamagedPage'))
const StaffPicksPage = lazy(() => import('../pages/StaffPicksPage'))
const StaffRoomsPage = lazy(() => import('../pages/staff/rooms/StaffRoomsPage'))
const StaffPatronSegmentationPage = lazy(() => import('../pages/StaffPatronSegmentationPage'))
const StaffAuditLogPage = lazy(() => import('../pages/StaffAuditLogPage'))
const StaffSIP2Page = lazy(() => import('../pages/StaffSIP2Page'))
const StaffContentFlagsPage = lazy(() => import('../pages/StaffContentFlagsPage'))
const StaffReviewResponsesPage = lazy(() => import('../pages/StaffReviewResponsesPage'))
const CashDrawerPage = lazy(() => import("../pages/CashDrawerPage"))
const BookDropManagementPage = lazy(() => import('../pages/BookDropManagementPage'))
const FastBookDropProcessPage = lazy(() => import('../pages/FastBookDropProcessPage'))
const LostDamagedReportsPage = lazy(() => import('../pages/LostDamagedReportsPage'))
const MakerspaceReportsPage = lazy(() => import('../pages/MakerspaceReportsPage'))
const RoomReservationReportsPage = lazy(() => import('../pages/RoomReservationReportsPage'))
const MarketingCampaignsPage = lazy(() => import('../pages/MarketingCampaignsPage'))
const MarketingHubPage = lazy(() => import('../pages/MarketingHubPage'))
const StaffEquipmentPage = lazy(() => import('../pages/StaffEquipmentPage'))
const StaffLifecycleManagementPage = lazy(() => import('../pages/StaffLifecycleManagementPage'))
const StaffOutreachPage = lazy(() => import('../pages/StaffOutreachPage'))
const UsageStatisticsPage = lazy(() => import('../pages/UsageStatisticsPage'))
const InventoryManagementPage = lazy(() => import('../pages/InventoryManagementPage'))
const AcquisitionFundsPage = lazy(() => import('../pages/AcquisitionFundsPage'))
const AcquisitionVendorsPage = lazy(() => import('../pages/AcquisitionVendorsPage'))
const SelectionListPage = lazy(() => import('../pages/SelectionListPage'))
const TrainingCohortsPage = lazy(() => import('../pages/TrainingCohortsPage'))
const HomeDeliveryManagementPage = lazy(() => import('../pages/HomeDeliveryManagementPage'))
const HomeDeliveryDeliveryPage = lazy(() => import('../pages/HomeDeliveryPage'))
const HomeDeliveryVolunteersPage = lazy(() => import('../pages/HomeDeliveryVolunteersPage'))
const HomeDeliveryReportsPage = lazy(() => import('../pages/HomeDeliveryReportsPage'))
const StaffLinkedDataPage = lazy(() => import('../pages/StaffLinkedDataPage'))
const StaffSPARQLPage = lazy(() => import('../pages/StaffSPARQLPage'))
const StaffLCSHPage = lazy(() => import('../pages/StaffLCSHPage'))
const StaffAuditReversalPage = lazy(() => import('../pages/StaffAuditReversalPage'))
const ReleasesManagementPage = lazy(() => import('../pages/ReleasesManagementPage'))
const ShiftSwapBoard = lazy(() => import('../pages/ShiftSwapBoard'))
const StaffWorkflowsPage = lazy(() => import('../pages/StaffWorkflowsPage'))
const EndOfDayPage = lazyWithRetry(() => import('../pages/EndOfDayPage'), 'staff-end-of-day')
const StaffAudiobookReviewPage = lazy(() => import('../pages/StaffAudiobookReviewPage'))
const StaffBookChallengesPage = lazy(() => import('../pages/StaffBookChallengesPage'))
const EndOfShiftPage = lazy(() => import('../pages/staff/EndOfShiftPage'))
const StaffPositivityHubPage = lazy(() => import('../pages/StaffPositivityHubPage'))
const AttendanceTrackingPage = lazy(() => import('../pages/AttendanceTrackingPage'))
const InterlibraryLoanPage = lazy(() => import('../pages/InterlibraryLoanPage'))
const ProgramPlanningPage = lazy(() => import('../pages/ProgramPlanningPage'))
const StaffPurchaseRequestsPage = lazy(() => import('../pages/StaffPurchaseRequestsPage'))
const StaffDonationsPage = lazy(() => import('../pages/StaffDonationsPage'))
const SelectorDashboardPage = lazy(() => import('../pages/SelectorDashboardPage'))
const StaffWeedingPage = lazy(() => import('../pages/StaffWeedingPage'))
const StaffProcessingQueuePage = lazy(() => import("../pages/StaffProcessingQueuePage"))
const StaffFineManagementPage = lazy(() => import("../pages/StaffFineManagementPage"))
const MobileInventoryScanPage = lazy(() => import('../pages/MobileInventoryScanPage'))
const StaffMessageBoardPage = lazy(() => import('../pages/StaffMessageBoardPage'))
const StaffPrintManagementPage = lazy(() => import('../pages/StaffPrintManagementPage'))
const StaffReferenceChatPage = lazy(() => import('../pages/StaffReferenceChatPage'))
const StaffDmcaReviewPage = lazy(() => import('../pages/StaffDmcaReviewPage'))
const StaffVerificationReviewPage = lazy(() => import('../pages/StaffVerificationReviewPage'))
const StaffDownloadMonitorPage = lazy(() => import('../pages/StaffDownloadMonitorPage'))
const StaffAuthorApplicationsPage = lazy(() => import('../pages/StaffAuthorApplicationsPage'))
const UnifiedReportsPage = lazy(() => import('../pages/UnifiedReportsPage'))
const StaffEditorialManagerPage = lazy(() => import('../pages/StaffEditorialManagerPage'))
const StaffIndiePlatformSettingsPage = lazy(() => import('../pages/StaffIndiePlatformSettingsPage'))
const StaffAuthorUpdatesQueuePage = lazy(() => import('../pages/StaffAuthorUpdatesQueuePage'))
const StaffHomepageManagerPage = lazy(() => import('../pages/StaffHomepageManagerPage'))
const StaffAmasPage = lazy(() => import('../pages/StaffAmasPage'))
const StaffBookClubsPage = lazy(() => import('../pages/StaffBookClubsPage'))
const StaffStorytimePage = lazy(() => import('../pages/StaffStorytimePage'))
const StaffFocusTimePage = lazy(() => import('../pages/StaffFocusTimePage'))
const ComputersPage = lazy(() => import("../pages/ComputersPage"))
const StaffVolunteerManagementPage = lazy(() => import("../pages/StaffVolunteerManagementPage"))
const StaffTeenVolunteersPage = lazy(() => import("../pages/StaffTeenVolunteersPage"))
const StaffOnboardingPage = lazy(() => import("../pages/StaffOnboardingPage"))
const SerialsDashboardPage = lazy(() => import('../pages/SerialsDashboardPage'))
const SerialTitlesPage = lazy(() => import('../pages/SerialTitlesPage'))
const SerialIssuesPage = lazy(() => import('../pages/SerialIssuesPage'))

// ─── Admin page imports (moved from AdminRoutes) ───
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const AdminAISettingsPage = lazy(() => import('../pages/AdminAISettingsPage'))
const AdminLibraryAgentsPage = lazy(() => import('../pages/AdminLibraryAgentsPage'))
const AdminTrainingPipelinePage = lazy(() => import('../pages/AdminTrainingPipelinePage'))
const AdminAboutUsPage = lazy(() => import('../pages/AdminAboutUsPage'))
const AdminOrganizationFeaturesPage = lazy(() => import('../pages/AdminOrganizationFeaturesPage'))
const AdminPersonalizationConfigPage = lazy(() => import('../pages/AdminPersonalizationConfigPage'))
const AdminEmailNotificationConfigPage = lazy(() => import('../pages/AdminEmailNotificationConfigPage'))
const AdminFinancialConfigPage = lazy(() => import('../pages/AdminFinancialConfigPage'))
const AdminSiteSettingsPage = lazy(() => import('../pages/AdminSiteSettingsPage'))
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage'))
const AdminBetaInvitesPage = lazy(() => import('../pages/AdminBetaInvitesPage'))
const EventManagementPage = lazy(() => import('../pages/EventManagementPage'))
const EventMarketingDashboard = lazy(() => import('../components/EventMarketingDashboard'))
const AdminLearningPathsPage = lazy(() => import('../pages/AdminLearningPathsPage'))
const AdminLearningPathFormPage = lazy(() => import('../pages/AdminLearningPathFormPage'))
const AdminCoursesPage = lazy(() => import('../pages/AdminCoursesPage'))
const AdminCourseFormPage = lazy(() => import('../pages/AdminCourseFormPage'))
const AdminLessonEditorPage = lazy(() => import('../pages/AdminLessonEditorPage'))
const AdminCourseTemplatesPage = lazy(() => import('../pages/AdminCourseTemplatesPage'))
const AdminCourseBulkImportPage = lazy(() => import('../pages/AdminCourseBulkImportPage'))
const AdminCourseFeedbackPage = lazy(() => import('../pages/AdminCourseFeedbackPage'))
const StrategicAdminPage = lazy(() => import('../pages/StrategicAdminPage'))
const BoardManagementPage = lazy(() => import('../pages/BoardManagementPage'))
const BoardPublicCommentsAdminPage = lazy(() => import('../pages/board/BoardPublicCommentsAdminPage'))
const StaffManagementPage = lazy(() => import('../pages/StaffManagementPage'))
const FinancialReportsPage = lazy(() => import('../pages/FinancialReportsPage'))
const AnnualReportsPage = lazy(() => import('../pages/AnnualReportsPage'))
const AcquisitionManagementPage = lazy(() => import('../pages/AcquisitionManagementPage'))
const AdminDatabasesPage = lazy(() => import('../pages/AdminDatabasesPage'))
const AdminReadingProgramsPage = lazy(() => import('../pages/AdminReadingProgramsPage'))
const SchoolImpactReportingPage = lazy(() => import('../pages/SchoolImpactReportingPage'))
const PartnershipTierManagementPage = lazy(() => import('../pages/PartnershipTierManagementPage'))
const ReadingAmbassadorPage = lazy(() => import('../pages/ReadingAmbassadorPage'))
const ReadingBundleDistributionPage = lazy(() => import('../pages/ReadingBundleDistributionPage'))
const AnalyticsDashboardPage = lazy(() => import('../pages/AnalyticsDashboardPage'))
const AdminSharingAnalyticsPage = lazy(() => import('../pages/AdminSharingAnalyticsPage'))
const AdminLegalPage = lazy(() => import('../pages/AdminLegalPage'))
const UnifiedComplianceAuditPage = lazy(() => import('../pages/UnifiedComplianceAuditPage'))
const AdminCIPACompliancePage = lazy(() => import('../pages/AdminCIPACompliancePage'))
const AdminStateCompliancePage = lazy(() => import('../pages/AdminStateCompliancePage'))
const AdminLawEnforcementPage = lazy(() => import('../pages/AdminLawEnforcementPage'))
const AdminPublicRecordsPage = lazy(() => import('../pages/AdminPublicRecordsPage'))
const AdminSMSSettingsPage = lazy(() => import('../pages/AdminSMSSettingsPage'))
const AdminMetaTagsPage = lazy(() => import('../pages/AdminMetaTagsPage'))
const AdminSocialSharingPage = lazy(() => import('../pages/AdminSocialSharingPage'))
const AdminEDISettingsPage = lazy(() => import('../pages/AdminEDISettingsPage'))
const AdminRecommendationsPage = lazy(() => import('../pages/AdminRecommendationsPage'))
const AdminSemanticSearchPage = lazy(() => import('../pages/AdminSemanticSearchPage'))
const AdminSystemLimitsPage = lazy(() => import('../pages/AdminSystemLimitsPage'))
const AdminAPIStatusPage = lazy(() => import('../pages/AdminAPIStatusPage'))
const AdminSystemHealthPage = lazy(() => import('../pages/AdminSystemHealthPage'))
const AdminMonitoringPage = lazy(() => import('../pages/AdminMonitoringPage'))
const AdminCacheMetricsPage = lazy(() => import('../pages/AdminCacheMetricsPage'))
const AdminLinkHealthPage = lazy(() => import('../pages/AdminLinkHealthPage'))
const ConsortiumManagementPage = lazy(() => import('../pages/ConsortiumManagementPage'))
const TreasurerDashboardPage = lazy(() => import('../pages/TreasurerDashboardPage'))
const BoardTreasurerDashboardPage = lazy(() => import('../pages/BoardTreasurerDashboardPage'))
const StrategicAnalyticsPage = lazy(() => import('../pages/StrategicAnalyticsPage'))
const AdminAudiobooksPage = lazy(() => import('../pages/AdminAudiobooksPage'))
const JourneyAnalyticsDashboard = lazy(() => import('../pages/JourneyAnalyticsDashboard'))
const AdminBanTrackerPage = lazy(() => import('../pages/AdminBanTrackerPage'))
const AdminSettingsHubPage = lazy(() => import("../pages/AdminSettingsHubPage"))
const AdminSchedulerSettingsPage = lazy(() => import('../pages/AdminSchedulerSettingsPage'))
const AdminSecuritySettingsPage = lazy(() => import('../pages/AdminSecuritySettingsPage'))
const AdminSIP2SettingsPage = lazy(() => import('../pages/AdminSIP2SettingsPage'))
const AdminHomeDeliverySettingsPage = lazy(() => import('../pages/AdminHomeDeliverySettingsPage'))
const AdminMailchimpSettingsPage = lazy(() => import('../pages/AdminMailchimpSettingsPage'))
const AdminVirusScanSettingsPage = lazy(() => import('../pages/AdminVirusScanSettingsPage'))
const AdminSearchEngineSettingsPage = lazy(() => import('../pages/AdminSearchEngineSettingsPage'))
const AdminStorageSettingsPage = lazy(() => import('../pages/AdminStorageSettingsPage'))
const AdminZ3950SettingsPage = lazy(() => import("../pages/AdminZ3950SettingsPage"))
const AdminMigrationWizardPage = lazy(() => import('../pages/AdminMigrationWizardPage'))
const MigrationProjectPage = lazy(() => import('../pages/MigrationProjectPage'))
const AdminMaterialCostsPage = lazy(() => import('../pages/AdminMaterialCostsPage'))
const AdminPatronSettingsPage = lazy(() => import('../pages/AdminPatronSettingsPage'))
const AdminStaffSettingsPage = lazy(() => import('../pages/AdminStaffSettingsPage'))
const AdminCirculationRulesPage = lazy(() => import('../pages/AdminCirculationRulesPage'))
const ParentOnboardingDashboardPage = lazy(() => import('../pages/ParentOnboardingDashboardPage'))
const ParentOnboardingSessionPage = lazy(() => import('../pages/ParentOnboardingSessionPage'))
const ChildcarePage = lazy(() => import('../pages/ChildcarePage'))
const ParentHomeVisitsPage = lazy(() => import('../pages/ParentHomeVisitsPage'))
const ParentConnectionGroupsPage = lazy(() => import('../pages/ParentConnectionGroupsPage'))
const ParentResourcesPage = lazy(() => import('../pages/ParentResourcesPage'))
const StaffTransitPage = lazy(() => import('../pages/StaffTransitPage'))
const AdminComputersPage = lazy(() => import('../pages/AdminComputersPage'))

const Auth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['staff', 'admin', 'director']}>{children}</RequireAuth>
)

const AdminAuth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['admin', 'director']}>{children}</RequireAuth>
)

export default function StaffRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<Auth><StaffDashboardPage /></Auth>} />
      <Route path="circulation" element={<Auth><StaffCirculationPage /></Auth>} />
      <Route path="checkout/streamlined" element={<Auth><StreamlinedCheckoutPage /></Auth>} />
      <Route path="holds/shelf" element={<Auth><StaffHoldShelfPage /></Auth>} />
      <Route path="cataloging" element={<Auth><StaffCatalogingPage /></Auth>} />
      <Route path="manga-cataloging" element={<Auth><StaffMangaCatalogingPage /></Auth>} />
      <Route path="comic-cataloging" element={<Auth><StaffComicCatalogingPage /></Auth>} />
      <Route path="acquisition" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffAcquisitionPage /></Auth></RequireFeature>} />
      <Route path="acquisitions" element={<Navigate to="/staff/acquisition" replace />} />
      <Route path="inventory" element={<Auth><StaffInventoryPage /></Auth>} />
      <Route path="reports" element={<Auth><CirculationReportsPage /></Auth>} />
      <Route path="analytics" element={<Auth><StaffAnalyticsPage /></Auth>} />
      <Route path="reading-review" element={<RequireFeature feature="gamification_enabled"><Auth><ReadingLogsReviewPage /></Auth></RequireFeature>} />
      <Route path="patrons" element={<Auth><StaffPatronsPage /></Auth>} />
      <Route path="card-applications" element={<Auth><StaffCardApplicationsPage /></Auth>} />
      <Route path="training" element={<RequireFeature feature="training_modules_enabled"><Auth><StaffTrainingDashboard /></Auth></RequireFeature>} />
      <Route path="strategic" element={<RequireFeature feature="board_features_enabled"><Auth><StaffStrategicPage /></Auth></RequireFeature>} />
      <Route path="strategic/analytics" element={<RequireFeature feature="board_features_enabled"><Auth><StrategicAnalyticsPage /></Auth></RequireFeature>} />
      <Route path="rfid" element={<Auth><StaffRFIDPage /></Auth>} />
      <Route path="rfid/simulator" element={<RequireAuth requiredRoles={['admin']}><RFIDSimulatorPage /></RequireAuth>} />
      <Route path="feature-flags" element={<Auth><StaffFeatureFlagsPage /></Auth>} />
      <Route path="streaming" element={<RequireFeature feature="streaming_enabled"><Auth><StaffStreamingPage /></Auth></RequireFeature>} />
      <Route path="streaming/reports" element={<RequireFeature feature="streaming_enabled"><Auth><StreamingReportsPage /></Auth></RequireFeature>} />
      <Route path="panic-alerts" element={<RequireFeature feature="emergency_services_enabled"><Auth><StaffPanicAlertsPage /></Auth></RequireFeature>} />
      <Route path="medical-emergency" element={<RequireFeature feature="emergency_services_enabled"><Auth><StaffMedicalEmergencyPage /></Auth></RequireFeature>} />
      <Route path="knowledge-base" element={<Auth><StaffKnowledgeBase /></Auth>} />
      <Route path="indie-review" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffIndieReviewPage /></Auth></RequireFeature>} />
      <Route path="indie-settings" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieSettingsPage /></Auth></RequireFeature>} />
      <Route path="indie-authors" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieAuthorsPage /></Auth></RequireFeature>} />
      <Route path="indie-content" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieContentPage /></Auth></RequireFeature>} />
      <Route path="indie-analytics" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieAnalyticsPage /></Auth></RequireFeature>} />
      <Route path="indie-audit" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieAuditPage /></Auth></RequireFeature>} />
      <Route path="indie-cards" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieCardsPage /></Auth></RequireFeature>} />
      <Route path="indie-financials" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieFinancialsPage /></Auth></RequireFeature>} />
      <Route path="indie-dmca" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffDmcaReviewPage /></Auth></RequireFeature>} />
      <Route path="indie-verification" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffVerificationReviewPage /></Auth></RequireFeature>} />
      <Route path="indie-downloads" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffDownloadMonitorPage /></Auth></RequireFeature>} />
      <Route path="indie-curation" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieCurationPage /></Auth></RequireFeature>} />
      <Route path="indie-editorial" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffEditorialManagerPage /></Auth></RequireFeature>} />
      <Route path="indie-platform-settings" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffIndiePlatformSettingsPage /></Auth></RequireFeature>} />
      <Route path="indie-updates-queue" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffAuthorUpdatesQueuePage /></Auth></RequireFeature>} />
      <Route path="author-applications" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffAuthorApplicationsPage /></Auth></RequireFeature>} />
      <Route path="makerspace" element={<RequireFeature feature="makerspace_enabled"><Auth><StaffMakerspacePage /></Auth></RequireFeature>} />
      <Route path="lost-damaged" element={<Auth><StaffLostDamagedPage /></Auth>} />
      <Route path="picks" element={<Auth><StaffPicksPage /></Auth>} />
      <Route path="rooms" element={<RequireFeature feature="meeting_rooms_enabled"><Auth><StaffRoomsPage /></Auth></RequireFeature>} />
      <Route path="patron-segmentation" element={<Auth><StaffPatronSegmentationPage /></Auth>} />
      <Route path="audit-logs" element={<Auth><StaffAuditLogPage /></Auth>} />
      <Route path="sip2" element={<RequireFeature feature="sip2_rfid_enabled"><Auth><StaffSIP2Page /></Auth></RequireFeature>} />
      <Route path="content-flags" element={<Auth><StaffContentFlagsPage /></Auth>} />
      <Route path="review-responses" element={<Auth><StaffReviewResponsesPage /></Auth>} />
      <Route path="book-drop" element={<Auth><BookDropManagementPage /></Auth>} />
      <Route path="book-drop/fast-process" element={<Auth><FastBookDropProcessPage /></Auth>} />
      <Route path="reports/lost-damaged" element={<Auth><LostDamagedReportsPage /></Auth>} />
      <Route path="reports/makerspace" element={<RequireFeature feature="makerspace_enabled"><Auth><MakerspaceReportsPage /></Auth></RequireFeature>} />
      <Route path="reports/rooms" element={<RequireFeature feature="meeting_rooms_enabled"><Auth><RoomReservationReportsPage /></Auth></RequireFeature>} />
      <Route path="marketing" element={<RequireFeature feature="outreach_enabled"><Auth><MarketingCampaignsPage /></Auth></RequireFeature>} />
      <Route path="marketing-hub" element={<RequireFeature feature="ai_tools_enabled"><Auth><MarketingHubPage /></Auth></RequireFeature>} />
      <Route path="equipment" element={<Auth><StaffEquipmentPage /></Auth>} />
      <Route path="lifecycle" element={<Auth><StaffLifecycleManagementPage /></Auth>} />
      <Route path="outreach" element={<RequireFeature feature="outreach_enabled"><Auth><StaffOutreachPage /></Auth></RequireFeature>} />
      <Route path="usage-statistics" element={<Auth><UsageStatisticsPage /></Auth>} />
      <Route path="inventory-management" element={<Auth><InventoryManagementPage /></Auth>} />
      <Route path="funds" element={<RequireFeature feature="acquisition_enabled"><Auth><AcquisitionFundsPage /></Auth></RequireFeature>} />
      <Route path="vendors" element={<RequireFeature feature="acquisition_enabled"><Auth><AcquisitionVendorsPage /></Auth></RequireFeature>} />
      <Route path="selection-list" element={<RequireFeature feature="acquisition_enabled"><Auth><SelectionListPage /></Auth></RequireFeature>} />
      <Route path="cohorts" element={<RequireFeature feature="training_modules_enabled"><Auth><TrainingCohortsPage /></Auth></RequireFeature>} />
      <Route path="home-delivery" element={<RequireFeature feature="home_delivery_enabled"><Auth><HomeDeliveryManagementPage /></Auth></RequireFeature>} />
      <Route path="home-delivery/deliveries" element={<RequireFeature feature="home_delivery_enabled"><Auth><HomeDeliveryDeliveryPage /></Auth></RequireFeature>} />
      <Route path="home-delivery/volunteers" element={<RequireFeature feature="home_delivery_enabled"><Auth><HomeDeliveryVolunteersPage /></Auth></RequireFeature>} />
      <Route path="home-delivery/reports" element={<RequireFeature feature="home_delivery_enabled"><Auth><HomeDeliveryReportsPage /></Auth></RequireFeature>} />
      <Route path="linked-data" element={<Auth><StaffLinkedDataPage /></Auth>} />
      <Route path="sparql" element={<Auth><StaffSPARQLPage /></Auth>} />
      <Route path="lcsh" element={<Auth><StaffLCSHPage /></Auth>} />
      <Route path="audit-reversal" element={<Auth><StaffAuditReversalPage /></Auth>} />
      <Route path="releases" element={<Auth><ReleasesManagementPage /></Auth>} />
      <Route path="shift-swap" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><ShiftSwapBoard /></Auth></RequireFeature>} />
      <Route path="focus-time" element={<RequireFeature feature="staff_wellness_enabled"><Auth><StaffFocusTimePage /></Auth></RequireFeature>} />
      <Route path="computers" element={<RequireFeature feature="tech_services_enabled"><Auth><ComputersPage /></Auth></RequireFeature>} />
      <Route path="volunteers" element={<RequireFeature feature="volunteers_enabled"><Auth><StaffVolunteerManagementPage /></Auth></RequireFeature>} />
      <Route path="teen-volunteers" element={<RequireFeature feature="volunteers_enabled"><Auth><StaffTeenVolunteersPage /></Auth></RequireFeature>} />
      <Route path="transit" element={<Auth><StaffTransitPage /></Auth>} />
      <Route path="computers" element={<Auth><AdminComputersPage /></Auth>} />
      <Route path="onboarding" element={<Auth><StaffOnboardingPage /></Auth>} />
      <Route path="workflows" element={<Auth><StaffWorkflowsPage /></Auth>} />
      <Route path="end-of-day" element={<Auth><EndOfDayPage /></Auth>} />
      <Route path="cash-drawer" element={<Auth><CashDrawerPage /></Auth>} />
      <Route path="audiobooks/review" element={<Auth><StaffAudiobookReviewPage /></Auth>} />
      <Route path="book-challenges" element={<RequireFeature feature="banned_books_tracking_enabled"><Auth><StaffBookChallengesPage /></Auth></RequireFeature>} />
      <Route path="end-of-shift" element={<Auth><EndOfShiftPage /></Auth>} />
      <Route path="positivity" element={<RequireFeature feature="staff_wellness_enabled"><Auth><StaffPositivityHubPage /></Auth></RequireFeature>} />
      <Route path="events" element={<RequireFeature feature="events_enabled"><Auth><EventManagementPage /></Auth></RequireFeature>} />
      <Route path="attendance" element={<RequireFeature feature="events_enabled"><Auth><AttendanceTrackingPage /></Auth></RequireFeature>} />
      <Route path="interlibrary-loan" element={<RequireFeature feature="ill_enabled"><Auth><InterlibraryLoanPage /></Auth></RequireFeature>} />
      <Route path="program-planning" element={<RequireFeature feature="events_enabled"><Auth><ProgramPlanningPage /></Auth></RequireFeature>} />
      <Route path="purchase-requests" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffPurchaseRequestsPage /></Auth></RequireFeature>} />
      <Route path="selectors" element={<RequireFeature feature="acquisition_enabled"><Auth><SelectorDashboardPage /></Auth></RequireFeature>} />
      <Route path="donations" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffDonationsPage /></Auth></RequireFeature>} />
      <Route path="weeding" element={<Auth><StaffWeedingPage /></Auth>} />
      <Route path="processing" element={<RequireFeature feature="processing_queue_enabled"><Auth><StaffProcessingQueuePage /></Auth></RequireFeature>} />
      <Route path="fines" element={<RequireFeature feature="financial_reports_enabled"><Auth><StaffFineManagementPage /></Auth></RequireFeature>} />
      <Route path="inventory/scan" element={<Auth><MobileInventoryScanPage /></Auth>} />
      <Route path="message-board" element={<Auth><StaffMessageBoardPage /></Auth>} />
      <Route path="print" element={<RequireFeature feature="printing_enabled"><Auth><StaffPrintManagementPage /></Auth></RequireFeature>} />
      <Route path="reports/unified" element={<Auth><UnifiedReportsPage /></Auth>} />
      <Route path="reference-chat" element={<RequireFeature feature="ai_tools_enabled"><Auth><StaffReferenceChatPage /></Auth></RequireFeature>} />
      <Route path="homepage" element={<Auth><StaffHomepageManagerPage /></Auth>} />

      {/* ─── Admin routes (moved from /admin/*) ─── */}
      <Route path="admin" element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="admin/dashboard" element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="admin/settings" element={<AdminAuth><AdminSettingsHubPage /></AdminAuth>} />
      <Route path="admin/ai" element={<RequireFeature feature="ai_tools_enabled"><Auth><AdminAISettingsPage /></Auth></RequireFeature>} />
      <Route path="admin/ai/agents" element={<RequireFeature feature="ai_tools_enabled"><Auth><AdminLibraryAgentsPage /></Auth></RequireFeature>} />
      <Route path="admin/ai/training" element={<RequireFeature feature="ai_tools_enabled"><AdminAuth><AdminTrainingPipelinePage /></AdminAuth></RequireFeature>} />
      <Route path="admin/about" element={<Auth><AdminAboutUsPage /></Auth>} />
      <Route path="admin/features" element={<AdminAuth><AdminOrganizationFeaturesPage /></AdminAuth>} />
      <Route path="admin/personalization" element={<AdminAuth><AdminPersonalizationConfigPage /></AdminAuth>} />
      <Route path="admin/email-notifications" element={<RequireFeature feature="email_notifications_enabled"><AdminAuth><AdminEmailNotificationConfigPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/financial-config" element={<AdminAuth><AdminFinancialConfigPage /></AdminAuth>} />
      <Route path="admin/site-settings" element={<AdminAuth><AdminSiteSettingsPage /></AdminAuth>} />
      <Route path="admin/learning-paths" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLearningPathsPage /></Auth></RequireFeature>} />
      <Route path="admin/learning-paths/new" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLearningPathFormPage /></Auth></RequireFeature>} />
      <Route path="admin/learning-paths/:id/edit" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLearningPathFormPage /></Auth></RequireFeature>} />
      <Route path="admin/courses" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCoursesPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/new" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseFormPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/:id/edit" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseFormPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/:courseId/lessons/:lessonId" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLessonEditorPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/templates" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseTemplatesPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/import" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseBulkImportPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/feedback" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseFeedbackPage /></Auth></RequireFeature>} />
      <Route path="admin/strategic" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/users" element={<AdminAuth><AdminUsersPage /></AdminAuth>} />
      <Route path="admin/beta-invites" element={<AdminAuth><AdminBetaInvitesPage /></AdminAuth>} />
      <Route path="admin/events" element={<RequireFeature feature="events_enabled"><Auth><EventManagementPage /></Auth></RequireFeature>} />
      <Route path="admin/event-marketing" element={<RequireFeature feature="events_enabled"><Auth><EventMarketingDashboard /></Auth></RequireFeature>} />
      <Route path="admin/board" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/board/public-comments" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardPublicCommentsAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/staff" element={<AdminAuth><StaffManagementPage /></AdminAuth>} />
      <Route path="admin/financial" element={<RequireFeature feature="board_features_enabled"><AdminAuth><FinancialReportsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/annual-reports" element={<RequireFeature feature="board_features_enabled"><RequireAuth requiredRoles={['admin', 'director', 'staff']}><AnnualReportsPage /></RequireAuth></RequireFeature>} />
      <Route path="admin/acquisition" element={<RequireFeature feature="acquisition_enabled"><Auth><AcquisitionManagementPage /></Auth></RequireFeature>} />
      <Route path="admin/databases" element={<Auth><AdminDatabasesPage /></Auth>} />
      <Route path="admin/migration" element={<RequireFeature feature="migration_enabled"><AdminAuth><AdminMigrationWizardPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/migration-project" element={<RequireFeature feature="migration_enabled"><AdminAuth><MigrationProjectPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/reading-programs" element={<RequireFeature feature="reading_programs_enabled"><Auth><AdminReadingProgramsPage /></Auth></RequireFeature>} />
      <Route path="admin/school-impact" element={<AdminAuth><SchoolImpactReportingPage /></AdminAuth>} />
      <Route path="admin/partnership-tiers" element={<AdminAuth><PartnershipTierManagementPage /></AdminAuth>} />
      <Route path="admin/reading-ambassadors" element={<AdminAuth><ReadingAmbassadorPage /></AdminAuth>} />
      <Route path="admin/reading-bundles" element={<AdminAuth><ReadingBundleDistributionPage /></AdminAuth>} />
      <Route path="admin/analytics" element={<Auth><AnalyticsDashboardPage /></Auth>} />
      <Route path="admin/analytics/sharing" element={<Auth><AdminSharingAnalyticsPage /></Auth>} />
      <Route path="admin/analytics/journeys" element={<RequireFeature feature="outreach_enabled"><Auth><JourneyAnalyticsDashboard /></Auth></RequireFeature>} />
      <Route path="admin/legal" element={<RequireFeature feature="legal_services_enabled"><Auth><AdminLegalPage /></Auth></RequireFeature>} />
      <Route path="admin/unified-compliance" element={<RequireFeature feature="compliance_enabled"><AdminAuth><UnifiedComplianceAuditPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/cipa" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminCIPACompliancePage /></AdminAuth></RequireFeature>} />
      <Route path="admin/state-compliance" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminStateCompliancePage /></AdminAuth></RequireFeature>} />
      <Route path="admin/law-enforcement" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminLawEnforcementPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/ban-tracker" element={<RequireFeature feature="banned_books_tracking_enabled"><AdminAuth><AdminBanTrackerPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/public-records" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminPublicRecordsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/sms" element={<AdminAuth><AdminSMSSettingsPage /></AdminAuth>} />
      <Route path="admin/meta-tags" element={<AdminAuth><AdminMetaTagsPage /></AdminAuth>} />
      <Route path="admin/social-sharing" element={<AdminAuth><AdminSocialSharingPage /></AdminAuth>} />
      <Route path="admin/edi" element={<RequireFeature feature="acquisition_enabled"><AdminAuth><AdminEDISettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/recommendations" element={<Auth><AdminRecommendationsPage /></Auth>} />
      <Route path="admin/semantic-search" element={<Auth><AdminSemanticSearchPage /></Auth>} />
      <Route path="admin/system-limits" element={<AdminAuth><AdminSystemLimitsPage /></AdminAuth>} />
      <Route path="admin/material-costs" element={<AdminAuth><AdminMaterialCostsPage /></AdminAuth>} />
      <Route path="admin/patron-settings" element={<RequireFeature feature="advanced_settings_preview"><AdminAuth><AdminPatronSettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/staff-settings" element={<RequireFeature feature="advanced_settings_preview"><AdminAuth><AdminStaffSettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/circulation-rules" element={<RequireFeature feature="advanced_settings_preview"><AdminAuth><AdminCirculationRulesPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/api-status" element={<AdminAuth><AdminAPIStatusPage /></AdminAuth>} />
      <Route path="admin/system-health" element={<AdminAuth><AdminSystemHealthPage /></AdminAuth>} />
      <Route path="admin/monitoring" element={<AdminAuth><AdminMonitoringPage /></AdminAuth>} />
      <Route path="admin/cache" element={<AdminAuth><AdminCacheMetricsPage /></AdminAuth>} />
      <Route path="admin/link-health" element={<AdminAuth><AdminLinkHealthPage /></AdminAuth>} />
      <Route path="admin/consortium" element={<RequireFeature feature="outreach_enabled"><AdminAuth><ConsortiumManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/treasurer" element={<RequireFeature feature="financial_reports_enabled"><RequireAuth requiredRoles={['admin', 'staff']}><TreasurerDashboardPage /></RequireAuth></RequireFeature>} />
      <Route path="admin/board-treasurer" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardTreasurerDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/strategic/analytics" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAnalyticsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/audiobooks" element={<RequireFeature feature="streaming_enabled"><AdminAuth><AdminAudiobooksPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/serials" element={<RequireFeature feature="serials_enabled"><Auth><SerialsDashboardPage /></Auth></RequireFeature>} />
      <Route path="admin/serials/titles" element={<RequireFeature feature="serials_enabled"><Auth><SerialTitlesPage /></Auth></RequireFeature>} />
      <Route path="admin/serials/issues" element={<RequireFeature feature="serials_enabled"><Auth><SerialIssuesPage /></Auth></RequireFeature>} />
      <Route path="admin/releases" element={<RequireFeature feature="acquisition_enabled"><Auth><ReleasesManagementPage /></Auth></RequireFeature>} />
      <Route path="admin/attendance" element={<RequireFeature feature="events_enabled"><Auth><AttendanceTrackingPage /></Auth></RequireFeature>} />
      <Route path="admin/scheduler" element={<RequireFeature feature="staff_scheduling_enabled"><AdminAuth><AdminSchedulerSettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/security" element={<AdminAuth><AdminSecuritySettingsPage /></AdminAuth>} />
      <Route path="admin/sip2" element={<RequireFeature feature="sip2_rfid_enabled"><AdminAuth><AdminSIP2SettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/z3950" element={<AdminAuth><AdminZ3950SettingsPage /></AdminAuth>} />
      <Route path="admin/home-delivery-settings" element={<RequireFeature feature="home_delivery_enabled"><AdminAuth><AdminHomeDeliverySettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/email-marketing" element={<RequireFeature feature="marketing_enabled"><AdminAuth><AdminMailchimpSettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/virus-scan" element={<AdminAuth><AdminVirusScanSettingsPage /></AdminAuth>} />
      <Route path="admin/search-engine" element={<AdminAuth><AdminSearchEngineSettingsPage /></AdminAuth>} />
      <Route path="admin/storage" element={<AdminAuth><AdminStorageSettingsPage /></AdminAuth>} />
      <Route path="admin/amas" element={<RequireFeature feature="ama_enabled"><Auth><StaffAmasPage /></Auth></RequireFeature>} />
      <Route path="admin/book-clubs" element={<RequireFeature feature="book_clubs_enabled"><Auth><StaffBookClubsPage /></Auth></RequireFeature>} />
      <Route path="storytime" element={<RequireFeature feature="storytime_enabled"><Auth><StaffStorytimePage /></Auth></RequireFeature>} />

      {/* Parent Onboarding */}
      <Route path="parent-onboarding" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentOnboardingDashboardPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/sessions/:id" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentOnboardingSessionPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/childcare" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ChildcarePage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/home-visits" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentHomeVisitsPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/connection-groups" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentConnectionGroupsPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/resources" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentResourcesPage /></Auth></RequireFeature>} />

      {/* Catch-all 404 for staff routes */}
      <Route path="*" element={<Suspense fallback={null}><NotFoundPage /></Suspense>} />
    </Routes>
  )
}
