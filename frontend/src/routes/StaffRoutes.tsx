/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'
import { lazyWithRetry } from '../utils/lazyWithRetry'

const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const StaffDashboardPage = lazy(() => import('../pages/StaffDashboardPage'))
const StaffCirculationPage = lazy(() => import('../pages/staff/circulation/StaffCirculationPage'))
const PatronDisplayPage = lazy(() => import('../pages/staff/circulation/PatronDisplayPage'))
const StreamlinedCheckoutPage = lazy(() => import('../pages/StreamlinedCheckoutPage'))
const StaffHoldShelfPage = lazy(() => import('../pages/staff/hold-shelf/StaffHoldShelfPage'))
const StaffLexileBulkImportPage = lazy(() => import('../pages/staff/StaffLexileBulkImportPage'))
const StaffCatalogingPage = lazy(() => import('../pages/StaffCatalogingPage'))
const AdminRationaleBackfillPage = lazy(() => import('../pages/AdminRationaleBackfillPage'))
const AdminCollectionMemoryPage = lazy(() => import('../pages/AdminCollectionMemoryPage'))
const StaffMangaCatalogingPage = lazy(() => import('../pages/StaffMangaCatalogingPage'))
const StaffComicCatalogingPage = lazy(() => import('../pages/StaffComicCatalogingPage'))
const StaffAcquisitionPage = lazy(() => import('../pages/StaffAcquisitionPage'))
const StaffInventoryPage = lazy(() => import('../pages/StaffInventoryPage'))
const CirculationReportsPage = lazy(() => import('../pages/CirculationReportsPage'))
const StaffAnalyticsPage = lazy(() => import('../pages/StaffAnalyticsPage'))
const ReadingLogsReviewPage = lazy(() => import('../pages/ReadingLogsReview'))
const StaffPatronsPage = lazyWithRetry(() => import('../pages/StaffPatronsPage'), 'staff-patrons')
const PendingFineWaiversPage = lazyWithRetry(() => import('../pages/staff/fines/PendingFineWaiversPage'), 'pending-fine-waivers')
const StaffCardApplicationsPage = lazy(() => import('../pages/StaffCardApplicationsPage'))
const StaffTeacherApplicationsPage = lazy(() => import('../pages/StaffTeacherApplicationsPage'))
const StaffTrainingDashboard = lazy(() => import('../pages/StaffTrainingDashboard'))
const StaffStrategicPage = lazy(() => import('../pages/StaffStrategicPage'))
const StaffRFIDPage = lazy(() => import('../pages/StaffRFIDPage'))
const RFIDSimulatorPage = lazy(() => import('../pages/RFIDSimulatorPage'))
const StaffFeatureFlagsPage = lazy(() => import('../components/staff/StaffFeatureFlagsPage'))
const StaffLibraryVisitsPage = lazy(() => import('../components/staff/StaffLibraryVisitsPage'))
const StaffStreamingPage = lazy(() => import('../pages/StaffStreamingPage'))
const StaffDownloadMonitorPage = lazy(() => import('../pages/StaffDownloadMonitorPage'))
const StreamingReportsPage = lazy(() => import('../pages/StreamingReportsPage'))
const StaffPanicAlertsPage = lazy(() => import('../pages/StaffPanicAlertsPage'))
const StaffMedicalEmergencyPage = lazy(() => import('../pages/StaffMedicalEmergencyPage'))
const StaffKnowledgeBase = lazy(() => import('../pages/StaffKnowledgeBase'))
const StaffMakerspacePage = lazy(() => import('../pages/StaffMakerspacePage'))
const StaffLostDamagedPage = lazy(() => import('../pages/StaffLostDamagedPage'))
const StaffPicksPage = lazy(() => import('../pages/StaffPicksPage'))
const AdminReadingListsPage = lazy(() => import('../pages/AdminReadingListsPage'))
const AdminCuratedShelvesPage = lazy(() => import('../pages/AdminCuratedShelvesPage'))
const AdminHomePage = lazy(() => import('../pages/AdminHomePage'))
const StaffRoomsPage = lazy(() => import('../pages/staff/rooms/StaffRoomsPage'))
const StaffPatronSegmentationPage = lazy(() => import('../pages/StaffPatronSegmentationPage'))
const CohortAnalysisPage = lazy(() => import("../pages/staff/CohortAnalysisPage"))
const StaffAuditLogPage = lazy(() => import('../pages/StaffAuditLogPage'))
const StaffSIP2Page = lazy(() => import('../pages/staff/sip2/StaffSIP2Page'))
const StaffContentFlagsPage = lazy(() => import('../pages/StaffContentFlagsPage'))
const StaffReviewResponsesPage = lazy(() => import('../pages/StaffReviewResponsesPage'))
const StaffEventReviewsPage = lazy(() => import('../pages/StaffEventReviewsPage'))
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
const StaffLocalAuthoritiesPage = lazy(() => import('../pages/StaffLocalAuthoritiesPage'))
const StaffAuditReversalPage = lazy(() => import('../pages/StaffAuditReversalPage'))
const ReleasesManagementPage = lazy(() => import('../pages/ReleasesManagementPage'))
const ShiftSwapBoard = lazy(() => import('../pages/ShiftSwapBoard'))
const FairSchedulingDashboardPage = lazy(() => import("../pages/FairSchedulingDashboardPage"))
const FairSchedulingGeneratePage = lazy(() => import("../pages/FairSchedulingGeneratePage"))
const FairSchedulingExplanationsPage = lazy(() => import("../pages/FairSchedulingExplanationsPage"))
const FairSchedulingCallOutsPage = lazy(() => import("../pages/FairSchedulingCallOutsPage"))
const FairSchedulingFatiguePage = lazy(() => import("../pages/FairSchedulingFatiguePage"))
const FairSchedulingPayrollPage = lazy(() => import("../pages/FairSchedulingPayrollPage"))
const FairSchedulingProfilesPage = lazy(() => import("../pages/FairSchedulingProfilesPage"))
const FairSchedulingPreferencesPage = lazy(() => import("../pages/FairSchedulingPreferencesPage"))
const StaffWorkflowsPage = lazy(() => import('../pages/StaffWorkflowsPage'))
const EndOfDayPage = lazyWithRetry(() => import('../pages/EndOfDayPage'), 'staff-end-of-day')
const StaffAudiobookReviewPage = lazy(() => import('../pages/StaffAudiobookReviewPage'))
const StaffBookChallengesPage = lazy(() => import('../pages/StaffBookChallengesPage'))
const EndOfShiftPage = lazy(() => import('../pages/staff/EndOfShiftPage'))
const StaffFoundItemsPage = lazy(() => import("../pages/staff/StaffFoundItemsPage"))
const StaffPositivityHubPage = lazy(() => import('../pages/StaffPositivityHubPage'))
const AttendanceTrackingPage = lazy(() => import('../pages/AttendanceTrackingPage'))
const InterlibraryLoanPage = lazy(() => import('../pages/InterlibraryLoanPage'))
const ProgramPlanningPage = lazy(() => import('../pages/staff/program-planning/ProgramPlanningPage'))
const StaffPurchaseRequestsPage = lazy(() => import('../pages/StaffPurchaseRequestsPage'))
const StaffDonationsPage = lazy(() => import('../pages/StaffDonationsPage'))
const SelectorDashboardPage = lazy(() => import('../pages/SelectorDashboardPage'))
const StaffWeedingPage = lazy(() => import('../pages/StaffWeedingPage'))
const RepairQueuePage = lazy(() => import('../pages/staff/RepairQueuePage'))
const StaffProcessingQueuePage = lazy(() => import("../pages/StaffProcessingQueuePage"))
const StaffFineManagementPage = lazy(() => import("../pages/StaffFineManagementPage"))
const MobileInventoryScanPage = lazy(() => import('../pages/MobileInventoryScanPage'))
const MobileAuditPage = lazy(() => import("../pages/staff/MobileAuditPage"))
const StaffShelfReadingPage = lazy(() => import('../pages/staff/StaffShelfReadingPage'))
const StaffArchivalCollectionsPage = lazy(() => import('../pages/staff/StaffArchivalCollectionsPage'))
const StaffMarcMacrosPage = lazy(() => import('../pages/staff/StaffMarcMacrosPage'))
const ExportMarcPage = lazy(() => import('../pages/staff/ExportMarcPage'))
const StaffMessageBoardPage = lazy(() => import('../pages/StaffMessageBoardPage'))
const StaffPrintManagementPage = lazy(() => import('../pages/StaffPrintManagementPage'))
const StaffReferenceChatPage = lazy(() => import('../pages/StaffReferenceChatPage'))
const UnifiedReportsPage = lazy(() => import('../pages/UnifiedReportsPage'))
const CustomReportBuilderPage = lazy(() => import('../pages/staff/CustomReportBuilderPage'))
const ReportAuditLogPage = lazy(() => import('../pages/staff/ReportAuditLogPage'))
const StaffHomepageManagerPage = lazy(() => import('../pages/StaffHomepageManagerPage'))
const StaffAmasPage = lazy(() => import('../pages/StaffAmasPage'))
const StaffBookClubsPage = lazy(() => import('../pages/StaffBookClubsPage'))
const StaffStorytimePage = lazy(() => import('../pages/StaffStorytimePage'))
const StaffFocusTimePage = lazy(() => import('../pages/StaffFocusTimePage'))
const StaffComputersPage = lazy(() => import("../pages/StaffComputersPage"))
const StaffVolunteerManagementPage = lazy(() => import("../pages/StaffVolunteerManagementPage"))
const StaffTeenVolunteersPage = lazy(() => import("../pages/StaffTeenVolunteersPage"))
const StaffOnboardingPage = lazy(() => import("../pages/StaffOnboardingPage"))
const SerialsDashboardPage = lazy(() => import('../pages/SerialsDashboardPage'))
const SerialTitlesPage = lazy(() => import('../pages/SerialTitlesPage'))
const SerialIssuesPage = lazy(() => import('../pages/SerialIssuesPage'))

const StaffSupportAgentPage = lazy(() => import('../pages/StaffSupportAgentPage'))
const SupportTicketsPage = lazy(() => import("../pages/SupportTicketsPage"))
const AiSupportTicketsPage = lazy(() => import("../pages/AiSupportTicketsPage"))
const StaffSupportTriagePage = lazy(() => import("../pages/staff/StaffSupportTriagePage"))
// ─── Admin page imports (moved from AdminRoutes) ───
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const AdminAISettingsPage = lazy(() => import('../pages/AdminAISettingsPage'))
const AdminIntegrationsPage = lazy(() => import('../pages/AdminIntegrationsPage'))
const AdminComplianceDashboardPage = lazy(() => import("../pages/AdminComplianceDashboardPage"))
const AdminAboutUsPage = lazy(() => import('../pages/AdminAboutUsPage'))
const AdminPersonalizationConfigPage = lazy(() => import('../pages/AdminPersonalizationConfigPage'))
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage'))
const AdminBetaInvitesPage = lazy(() => import('../pages/AdminBetaInvitesPage'))
const EventManagementPage = lazy(() => import('../pages/EventManagementPage'))
const StaffProgramPartnersPage = lazy(() => import('../pages/StaffProgramPartnersPage'))
const EventRosterPage = lazy(() => import('../pages/EventRosterPage'))
const AdminLearningPathsPage = lazy(() => import('../pages/AdminLearningPathsPage'))
const AdminLearningPathFormPage = lazy(() => import('../pages/AdminLearningPathFormPage'))
const AdminSessionsPage = lazy(() => import('../pages/AdminSessionsPage'))
const AdminCoursesPage = lazy(() => import('../pages/AdminCoursesPage'))
const AdminCourseFormPage = lazy(() => import('../pages/AdminCourseFormPage'))
const AdminLessonEditorPage = lazy(() => import('../pages/AdminLessonEditorPage'))
const AlternateFormatsRequestPage = lazy(() => import('../pages/AlternateFormatsRequestPage'))
const AdminCourseTemplatesPage = lazy(() => import('../pages/AdminCourseTemplatesPage'))
const AdminCourseBulkImportPage = lazy(() => import('../pages/AdminCourseBulkImportPage'))
const AdminCourseFeedbackPage = lazy(() => import('../pages/AdminCourseFeedbackPage'))
const StrategicAdminPage = lazy(() => import('../pages/StrategicAdminPage'))
const BoardManagementPage = lazy(() => import('../pages/BoardManagementPage'))
const BoardPublicCommentsAdminPage = lazy(() => import('../pages/board/BoardPublicCommentsAdminPage'))
const BoardAuditLogPage = lazy(() => import('../pages/board/BoardAuditLogPage'))
const BoardDemoPage = lazy(() => import("../pages/BoardDemoPage"))
const StaffManagementPage = lazy(() => import('../pages/StaffManagementPage'))
const StaffTimesheetEditorPage = lazy(() => import('../pages/staff/StaffTimesheetEditorPage'))
const StaffPayRatesPage = lazy(() => import('../pages/staff/StaffPayRatesPage'))
const FinancialReportsPage = lazy(() => import('../pages/FinancialReportsPage'))
const AnnualReportsPage = lazy(() => import('../pages/AnnualReportsPage'))
const AcquisitionManagementPage = lazy(() => import('../pages/AcquisitionManagementPage'))
const AdminDatabasesPage = lazy(() => import('../pages/AdminDatabasesPage'))
const AdminReadingProgramsPage = lazy(() => import('../pages/AdminReadingProgramsPage'))
const SchoolImpactReportingPage = lazy(() => import('../pages/SchoolImpactReportingPage'))
const CommunityOutcomesDashboardPage = lazy(() => import('../pages/CommunityOutcomesDashboardPage'))
const PartnershipTierManagementPage = lazy(() => import('../pages/PartnershipTierManagementPage'))
const ReadingAmbassadorPage = lazy(() => import('../pages/ReadingAmbassadorPage'))
const ReadingBundleDistributionPage = lazy(() => import('../pages/ReadingBundleDistributionPage'))
const AnalyticsDashboardPage = lazy(() => import('../pages/AnalyticsDashboardPage'))
const AdminSharingAnalyticsPage = lazy(() => import('../pages/AdminSharingAnalyticsPage'))
const WebsiteAnalyticsPage = lazy(() => import('../pages/WebsiteAnalyticsPage'))
const QrAnalyticsPage = lazy(() => import('../pages/QrAnalyticsPage'))
const AdminLegalPage = lazy(() => import('../pages/AdminLegalPage'))
const AdminMetaTagsPage = lazy(() => import('../pages/AdminMetaTagsPage'))
const AdminMoodCategoriesPage = lazy(() => import('../pages/AdminMoodCategoriesPage'))
const AdminPatronCategoriesPage = lazy(() => import('../pages/AdminPatronCategoriesPage'))
const AdminSocialSharingPage = lazy(() => import('../pages/AdminSocialSharingPage'))
const AdminEDISettingsPage = lazy(() => import('../pages/AdminEDISettingsPage'))
const AdminLinkHealthPage = lazy(() => import('../pages/AdminLinkHealthPage'))
const ConsortiumManagementPage = lazy(() => import('../pages/ConsortiumManagementPage'))
const TreasurerDashboardPage = lazy(() => import('../pages/TreasurerDashboardPage'))
const BoardTreasurerDashboardPage = lazy(() => import('../pages/BoardTreasurerDashboardPage'))
const StrategicAnalyticsPage = lazy(() => import('../pages/StrategicAnalyticsPage'))
const AdminAudiobooksPage = lazy(() => import('../pages/AdminAudiobooksPage'))
const JourneyAnalyticsDashboard = lazy(() => import('../pages/JourneyAnalyticsDashboard'))
const PredictiveAnalyticsPage = lazy(() => import("../pages/staff/PredictiveAnalyticsPage"))
const AdminSettingsHubPage = lazy(() => import("../pages/AdminSettingsHubPage"))
const BoardHubPage = lazy(() => import("../pages/BoardHubPage"))
const LibraryHubPage = lazy(() => import("../pages/LibraryHubPage"))
const ReportHubPage = lazy(() => import("../pages/staff/ReportHubPage"))
const CollectionHubPage = lazy(() => import("../pages/CollectionHubPage"))
const CollectionAnalyticsPage = lazy(() => import("../pages/staff/CollectionAnalyticsPage"))
const CollectionDashboardPage = lazy(() => import("../pages/staff/CollectionDashboardPage"))
const FrontDeskHubPage = lazy(() => import("../pages/FrontDeskHubPage"))
const AdminSIP2SettingsPage = lazy(() => import('../pages/AdminSIP2SettingsPage'))
const AdminHomeDeliverySettingsPage = lazy(() => import('../pages/AdminHomeDeliverySettingsPage'))
const AdminHomepageQuotesPage = lazy(() => import("../pages/AdminHomepageQuotesPage"))
const AdminSearchEngineSettingsPage = lazy(() => import('../pages/AdminSearchEngineSettingsPage'))
const AdminZ3950SettingsPage = lazy(() => import("../pages/AdminZ3950SettingsPage"))
const AdminMigrationWizardPage = lazy(() => import('../pages/AdminMigrationWizardPage'))
const MigrationProjectPage = lazy(() => import('../pages/MigrationProjectPage'))
const ParentOnboardingDashboardPage = lazy(() => import('../pages/ParentOnboardingDashboardPage'))
const ParentOnboardingSessionPage = lazy(() => import('../pages/ParentOnboardingSessionPage'))
const ChildcarePage = lazy(() => import('../pages/ChildcarePage'))
const ParentHomeVisitsPage = lazy(() => import('../pages/ParentHomeVisitsPage'))
const ParentHomeVisitsTodayPage = lazy(() => import('../pages/ParentHomeVisitsTodayPage'))
const ParentConnectionGroupsPage = lazy(() => import('../pages/ParentConnectionGroupsPage'))
const ConnectionGroupsApprovalsPage = lazy(() => import('../pages/ConnectionGroupsApprovalsPage'))
const ParentResourcesPage = lazy(() => import('../pages/ParentResourcesPage'))
const StaffResourceFlagsPage = lazy(() => import('../pages/StaffResourceFlagsPage'))
const StaffTransitPage = lazy(() => import('../pages/StaffTransitPage'))
const AdminComputersPage = lazy(() => import('../pages/AdminComputersPage'))
const AdminSystemDashboardPage = lazy(() => import('../pages/AdminSystemDashboardPage'))
const AdminOutreachDashboardPage = lazy(() => import('../pages/AdminOutreachDashboardPage'))
const AdminCirculationPolicyDashboardPage = lazy(() => import('../pages/AdminCirculationPolicyDashboardPage'))
const AdminLibraryConfigDashboardPage = lazy(() => import('../pages/AdminLibraryConfigDashboardPage'))

const Auth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={["staff", "admin", "director", "legal", "bookmobile", "homebond", "board_member"]}>{children}</RequireAuth>
)

const AdminAuth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['admin', 'director']}>{children}</RequireAuth>
)

export default function StaffRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<Auth><StaffDashboardPage /></Auth>} />
      <Route path="circulation" element={<Auth><StaffCirculationPage /></Auth>} />
      <Route path="circulation/display" element={<RequireFeature feature="customer_display_enabled"><Auth><PatronDisplayPage /></Auth></RequireFeature>} />
      <Route path="checkout/streamlined" element={<Auth><StreamlinedCheckoutPage /></Auth>} />
      <Route path="holds/shelf" element={<Auth><StaffHoldShelfPage /></Auth>} />
      <Route path="cataloging" element={<Auth><StaffCatalogingPage /></Auth>} />
      <Route path="cataloging/lexile-import" element={<Auth><StaffLexileBulkImportPage /></Auth>} />
      <Route path="marc-macros" element={<Auth><StaffMarcMacrosPage /></Auth>} />
      <Route path="export-marc" element={<Auth><ExportMarcPage /></Auth>} />
      <Route path="manga-cataloging" element={<Auth><StaffMangaCatalogingPage /></Auth>} />
      <Route path="comic-cataloging" element={<Auth><StaffComicCatalogingPage /></Auth>} />
      <Route path="acquisition" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffAcquisitionPage /></Auth></RequireFeature>} />
      <Route path="acquisitions" element={<Navigate to="/staff/acquisition" replace />} />
      <Route path="inventory" element={<Auth><StaffInventoryPage /></Auth>} />
      <Route path="shelf-reading" element={<Auth><StaffShelfReadingPage /></Auth>} />
      <Route path="archival-collections" element={<Navigate to="/staff/admin/archival-collections" replace />} />
      <Route path="reports" element={<Auth><CirculationReportsPage /></Auth>} />
      <Route path="analytics" element={<Auth><StaffAnalyticsPage /></Auth>} />
      <Route path="analytics/cohorts" element={<Auth><CohortAnalysisPage /></Auth>} />
      <Route path="qr-scans" element={<Auth><QrAnalyticsPage /></Auth>} />
      <Route path="reading-review" element={<RequireFeature feature="gamification_enabled"><Auth><ReadingLogsReviewPage /></Auth></RequireFeature>} />
      <Route path="patrons" element={<Auth><StaffPatronsPage /></Auth>} />
      <Route path="card-applications" element={<Auth><StaffCardApplicationsPage /></Auth>} />
      <Route path="teacher-applications" element={<Auth><StaffTeacherApplicationsPage /></Auth>} />
      <Route path="training" element={<RequireFeature feature="training_modules_enabled"><Auth><StaffTrainingDashboard /></Auth></RequireFeature>} />
      <Route path="strategic" element={<RequireFeature feature="board_features_enabled"><Auth><StaffStrategicPage /></Auth></RequireFeature>} />
      <Route path="strategic/analytics" element={<Navigate to="/staff/admin/strategic/analytics" replace />} />
      <Route path="rfid" element={<Auth><StaffRFIDPage /></Auth>} />
      <Route path="rfid/simulator" element={<RequireAuth requiredRoles={['admin']}><RFIDSimulatorPage /></RequireAuth>} />
      <Route path="feature-flags" element={<Auth><StaffFeatureFlagsPage /></Auth>} />
      <Route path="library-visits" element={<RequireFeature feature="learning_platform_enabled"><Auth><StaffLibraryVisitsPage /></Auth></RequireFeature>} />
      <Route path="streaming" element={<RequireFeature feature="streaming_enabled"><Auth><StaffStreamingPage /></Auth></RequireFeature>} />
      <Route path="streaming/reports" element={<RequireFeature feature="streaming_enabled"><Auth><StreamingReportsPage /></Auth></RequireFeature>} />
      <Route path="downloads" element={<Auth><StaffDownloadMonitorPage /></Auth>} />
      <Route path="panic-alerts" element={<RequireFeature feature="emergency_services_enabled"><Auth><StaffPanicAlertsPage /></Auth></RequireFeature>} />
      <Route path="medical-emergency" element={<RequireFeature feature="emergency_services_enabled"><Auth><StaffMedicalEmergencyPage /></Auth></RequireFeature>} />
      <Route path="knowledge-base" element={<Auth><StaffKnowledgeBase /></Auth>} />
      <Route path="makerspace" element={<RequireFeature feature="makerspace_enabled"><Auth><StaffMakerspacePage /></Auth></RequireFeature>} />
      <Route path="lost-damaged" element={<Auth><StaffLostDamagedPage /></Auth>} />
      <Route path="picks" element={<Auth><StaffPicksPage /></Auth>} />
      <Route path="reading-lists" element={<Auth><AdminReadingListsPage /></Auth>} />
      <Route path="curated-shelves" element={<Auth><AdminCuratedShelvesPage /></Auth>} />
      <Route path="home-page" element={<Auth><AdminHomePage /></Auth>} />
      <Route path="rooms" element={<RequireFeature feature="meeting_rooms_enabled"><Auth><StaffRoomsPage /></Auth></RequireFeature>} />
      <Route path="patron-segmentation" element={<Auth><StaffPatronSegmentationPage /></Auth>} />
      <Route path="audit-logs" element={<Auth><StaffAuditLogPage /></Auth>} />
      <Route path="sip2" element={<RequireFeature feature="sip2_rfid_enabled"><Auth><StaffSIP2Page /></Auth></RequireFeature>} />
      <Route path="content-flags" element={<Auth><StaffContentFlagsPage /></Auth>} />
      <Route path="review-responses" element={<Auth><StaffReviewResponsesPage /></Auth>} />
      <Route path="event-reviews" element={<Auth><StaffEventReviewsPage /></Auth>} />
      <Route path="book-drop" element={<Auth><BookDropManagementPage /></Auth>} />
      <Route path="book-drop/fast-process" element={<Auth><FastBookDropProcessPage /></Auth>} />
      <Route path="book-drop/:tab" element={<Auth><BookDropManagementPage /></Auth>} />
      <Route path="reports/lost-damaged" element={<Auth><LostDamagedReportsPage /></Auth>} />
      <Route path="reports/makerspace" element={<RequireFeature feature="makerspace_enabled"><Auth><MakerspaceReportsPage /></Auth></RequireFeature>} />
      <Route path="reports/rooms" element={<RequireFeature feature="meeting_rooms_enabled"><Auth><RoomReservationReportsPage /></Auth></RequireFeature>} />
      <Route path="marketing" element={<RequireFeature feature="outreach_enabled"><Auth><MarketingCampaignsPage /></Auth></RequireFeature>} />
      {/* marketing-hub now serves both AI and non-AI surfaces; the page hides the Create/History tabs when ai_tools_enabled is off. */}
      <Route path="marketing-hub" element={<RequireFeature feature="marketing_enabled"><Auth><MarketingHubPage /></Auth></RequireFeature>} />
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
      <Route path="local-authorities" element={<Auth><StaffLocalAuthoritiesPage /></Auth>} />
      <Route path="audit-reversal" element={<Auth><StaffAuditReversalPage /></Auth>} />
      <Route path="releases" element={<Auth><ReleasesManagementPage /></Auth>} />
      <Route path="shift-swap" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><ShiftSwapBoard /></Auth></RequireFeature>} />
      <Route path="fair-scheduling" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingDashboardPage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/generate" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingGeneratePage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/explanations" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingExplanationsPage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/call-outs" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingCallOutsPage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/fatigue" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingFatiguePage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/payroll" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingPayrollPage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/profiles" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingProfilesPage /></Auth></RequireFeature>} />
      <Route path="fair-scheduling/preferences" element={<RequireFeature feature="staff_scheduling_enabled"><Auth><FairSchedulingPreferencesPage /></Auth></RequireFeature>} />
      <Route path="focus-time" element={<RequireFeature feature="staff_wellness_enabled"><Auth><StaffFocusTimePage /></Auth></RequireFeature>} />
      <Route path="computers" element={<RequireFeature feature="tech_services_enabled"><Auth><StaffComputersPage /></Auth></RequireFeature>} />
      <Route path="volunteers" element={<RequireFeature feature="volunteers_enabled"><Auth><StaffVolunteerManagementPage /></Auth></RequireFeature>} />
      <Route path="teen-volunteers" element={<RequireFeature feature="volunteers_enabled"><Auth><StaffTeenVolunteersPage /></Auth></RequireFeature>} />
      <Route path="transit" element={<Auth><StaffTransitPage /></Auth>} />
      <Route path="admin/computers" element={<Auth><AdminComputersPage /></Auth>} />
      <Route path="onboarding" element={<Auth><StaffOnboardingPage /></Auth>} />
      <Route path="workflows" element={<Auth><StaffWorkflowsPage /></Auth>} />
      <Route path="end-of-day" element={<Auth><EndOfDayPage /></Auth>} />
      <Route path="cash-drawer" element={<Auth><CashDrawerPage /></Auth>} />
      <Route path="audiobooks/review" element={<Auth><StaffAudiobookReviewPage /></Auth>} />
      <Route path="book-challenges" element={<RequireFeature feature="banned_books_tracking_enabled"><Auth><StaffBookChallengesPage /></Auth></RequireFeature>} />
      <Route path="end-of-shift" element={<Auth><EndOfShiftPage /></Auth>} />
      <Route path="found-items" element={<Auth><StaffFoundItemsPage /></Auth>} />
      <Route path="positivity" element={<RequireFeature feature="staff_wellness_enabled"><Auth><StaffPositivityHubPage /></Auth></RequireFeature>} />
      <Route path="events" element={<RequireFeature feature="events_enabled"><Auth><EventManagementPage /></Auth></RequireFeature>} />
      <Route path="program-partners" element={<RequireFeature feature="events_enabled"><Auth><StaffProgramPartnersPage /></Auth></RequireFeature>} />
      <Route path="events/:eventId/roster" element={<RequireFeature feature="events_enabled"><Auth><EventRosterPage /></Auth></RequireFeature>} />
      <Route path="attendance" element={<RequireFeature feature="events_enabled"><Auth><AttendanceTrackingPage /></Auth></RequireFeature>} />
      <Route path="interlibrary-loan" element={<RequireFeature feature="ill_enabled"><Auth><InterlibraryLoanPage /></Auth></RequireFeature>} />
      <Route path="program-planning" element={<RequireFeature feature="events_enabled"><Auth><ProgramPlanningPage /></Auth></RequireFeature>} />
      <Route path="purchase-requests" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffPurchaseRequestsPage /></Auth></RequireFeature>} />
      <Route path="selectors" element={<RequireFeature feature="acquisition_enabled"><Auth><SelectorDashboardPage /></Auth></RequireFeature>} />
      <Route path="donations" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffDonationsPage /></Auth></RequireFeature>} />
      <Route path="weeding" element={<Auth><StaffWeedingPage /></Auth>} />
      <Route path="repair-queue" element={<Auth><RepairQueuePage /></Auth>} />
      <Route path="processing" element={<RequireFeature feature="processing_queue_enabled"><Auth><StaffProcessingQueuePage /></Auth></RequireFeature>} />
      <Route path="fines" element={<RequireFeature feature="financial_reports_enabled"><Auth><StaffFineManagementPage /></Auth></RequireFeature>} />
      <Route path="fines/pending-waivers" element={<RequireFeature feature="financial_reports_enabled"><Auth><PendingFineWaiversPage /></Auth></RequireFeature>} />
      <Route path="inventory/scan" element={<Auth><MobileInventoryScanPage /></Auth>} />
      <Route path="inventory/mobile-audit" element={<Auth><MobileAuditPage /></Auth>} />
      <Route path="message-board" element={<Auth><StaffMessageBoardPage /></Auth>} />
      <Route path="print" element={<RequireFeature feature="printing_enabled"><Auth><StaffPrintManagementPage /></Auth></RequireFeature>} />
      <Route path="reports/unified" element={<Auth><UnifiedReportsPage /></Auth>} />
      <Route path="custom-reports" element={<Auth><CustomReportBuilderPage /></Auth>} />
      <Route path="reports/audit-log" element={<Auth><ReportAuditLogPage /></Auth>} />
      <Route path="reference-chat" element={<RequireFeature feature="ai_tools_enabled"><Auth><StaffReferenceChatPage /></Auth></RequireFeature>} />
      <Route path="support" element={<RequireFeature feature="ai_tools_enabled"><Auth><StaffSupportAgentPage /></Auth></RequireFeature>} />
      <Route path="support/triage" element={<Auth><StaffSupportTriagePage /></Auth>} />
      <Route path="support/tickets" element={<RequireFeature feature="ai_tools_enabled"><Auth><SupportTicketsPage /></Auth></RequireFeature>} />
      <Route path="support/ai-tickets" element={<RequireFeature feature="ai_tools_enabled"><Auth><AiSupportTicketsPage /></Auth></RequireFeature>} />
      <Route path="homepage" element={<Auth><StaffHomepageManagerPage /></Auth>} />

      {/* ─── Admin routes (moved from /admin/*) ─── */}
      <Route path="admin" element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="admin/dashboard" element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="admin/settings" element={<AdminAuth><AdminSettingsHubPage /></AdminAuth>} />
      <Route path="board-hub" element={<RequireFeature feature="board_features_enabled"><Auth><BoardHubPage /></Auth></RequireFeature>} />
      <Route path="library-hub" element={<Auth><LibraryHubPage /></Auth>} />
      <Route path="collection-hub" element={<RequireFeature feature="collection_management_enabled"><Auth><CollectionHubPage /></Auth></RequireFeature>} />

      <Route path="report-hub" element={<Auth><ReportHubPage /></Auth>} />

      <Route path="collection-analytics" element={<RequireFeature feature="collection_management_enabled"><Auth><CollectionAnalyticsPage /></Auth></RequireFeature>} />

      <Route path="collection-dashboard" element={<RequireFeature feature="collection_management_enabled"><Auth><CollectionDashboardPage /></Auth></RequireFeature>} />
      <Route path="front-desk-hub" element={<RequireFeature feature="front_desk_enabled"><Auth><FrontDeskHubPage /></Auth></RequireFeature>} />
      {/* marketing-nav folded into MarketingHubPage (Directory tab) 2026-05-18; redirect preserves old bookmarks. */}
      <Route path="marketing-nav" element={<Navigate to="/staff/marketing-hub" replace />} />
      <Route path="admin/system" element={<AdminAuth><AdminSystemDashboardPage /></AdminAuth>} />
      <Route path="admin/outreach" element={<Auth><AdminOutreachDashboardPage /></Auth>} />
      <Route path="admin/circulation-policy" element={<AdminAuth><AdminCirculationPolicyDashboardPage /></AdminAuth>} />
      <Route path="admin/library-config" element={<AdminAuth><AdminLibraryConfigDashboardPage /></AdminAuth>} />
      <Route path="admin/ai" element={<RequireFeature feature="ai_tools_enabled"><Auth><AdminAISettingsPage /></Auth></RequireFeature>} />
      <Route path="admin/ai/agents" element={<Navigate to="/staff/admin/ai#agents" replace />} />
      <Route path="admin/ai/training" element={<Navigate to="/staff/admin/ai#training" replace />} />
      <Route path="admin/integrations" element={<Auth><AdminIntegrationsPage /></Auth>} />
      <Route path="admin/about" element={<Auth><AdminAboutUsPage /></Auth>} />
      <Route path="admin/features" element={<Navigate to="/staff/admin/library-config#features" replace />} />
      <Route path="admin/personalization" element={<AdminAuth><AdminPersonalizationConfigPage /></AdminAuth>} />
      <Route path="admin/email-notifications" element={<Navigate to="/staff/admin/outreach#email-notifications" replace />} />
      <Route path="admin/financial-config" element={<Navigate to="/staff/admin/circulation-policy#financial" replace />} />
      <Route path="admin/site-settings" element={<Navigate to="/staff/admin/library-config#site-settings" replace />} />
      <Route path="admin/learning-paths" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLearningPathsPage /></Auth></RequireFeature>} />
      <Route path="admin/learning-paths/new" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLearningPathFormPage /></Auth></RequireFeature>} />
      <Route path="admin/sessions" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminSessionsPage /></Auth></RequireFeature>} />
      <Route path="admin/learning-paths/:id/edit" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLearningPathFormPage /></Auth></RequireFeature>} />
      <Route path="admin/courses" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCoursesPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/new" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseFormPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/:id/edit" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseFormPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/:courseId/lessons/:lessonId" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminLessonEditorPage /></Auth></RequireFeature>} />
      <Route path="admin/alternate-formats-request" element={<RequireFeature feature="learning_platform_enabled"><Auth><AlternateFormatsRequestPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/templates" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseTemplatesPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/import" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseBulkImportPage /></Auth></RequireFeature>} />
      <Route path="admin/courses/feedback" element={<RequireFeature feature="learning_platform_enabled"><Auth><AdminCourseFeedbackPage /></Auth></RequireFeature>} />
      <Route path="admin/strategic" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/users" element={<AdminAuth><AdminUsersPage /></AdminAuth>} />
      <Route path="admin/beta-invites" element={<AdminAuth><AdminBetaInvitesPage /></AdminAuth>} />
      <Route path="admin/events" element={<RequireFeature feature="events_enabled"><Auth><EventManagementPage /></Auth></RequireFeature>} />
      <Route path="admin/event-marketing" element={<Navigate to="/staff/admin/outreach#event-marketing" replace />} />
      <Route path="admin/board" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/board/public-comments" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardPublicCommentsAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/board/audit-log" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardAuditLogPage /></AdminAuth></RequireFeature>} />
      <Route path="board-demo" element={<RequireFeature feature="board_features_enabled"><Auth><BoardDemoPage /></Auth></RequireFeature>} />
      <Route path="admin/staff" element={<AdminAuth><StaffManagementPage /></AdminAuth>} />
      <Route path="admin/timesheets" element={<AdminAuth><StaffTimesheetEditorPage /></AdminAuth>} />
      <Route path="admin/pay-rates" element={<AdminAuth><StaffPayRatesPage /></AdminAuth>} />
      <Route path="admin/financial" element={<RequireFeature feature="board_features_enabled"><AdminAuth><FinancialReportsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/annual-reports" element={<RequireFeature feature="board_features_enabled"><RequireAuth requiredRoles={['admin', 'director', 'staff']}><AnnualReportsPage /></RequireAuth></RequireFeature>} />
      <Route path="admin/acquisition" element={<RequireFeature feature="acquisition_enabled"><Auth><AcquisitionManagementPage /></Auth></RequireFeature>} />
      <Route path="admin/rationale-backfill" element={<AdminAuth><AdminRationaleBackfillPage /></AdminAuth>} />
      <Route path="admin/collection-memory" element={<AdminAuth><AdminCollectionMemoryPage /></AdminAuth>} />
      <Route path="admin/databases" element={<Auth><AdminDatabasesPage /></Auth>} />
      <Route path="admin/migration" element={<RequireFeature feature="migration_enabled"><AdminAuth><AdminMigrationWizardPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/migration-project" element={<RequireFeature feature="migration_enabled"><AdminAuth><MigrationProjectPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/reading-programs" element={<RequireFeature feature="reading_programs_enabled"><Auth><AdminReadingProgramsPage /></Auth></RequireFeature>} />
      <Route path="admin/school-impact" element={<AdminAuth><SchoolImpactReportingPage /></AdminAuth>} />
      <Route path="admin/community-outcomes" element={<RequireFeature feature="community_outcomes_enabled"><Auth><CommunityOutcomesDashboardPage /></Auth></RequireFeature>} />
      <Route path="admin/partnership-tiers" element={<AdminAuth><PartnershipTierManagementPage /></AdminAuth>} />
      <Route path="admin/reading-ambassadors" element={<AdminAuth><ReadingAmbassadorPage /></AdminAuth>} />
      <Route path="admin/reading-bundles" element={<AdminAuth><ReadingBundleDistributionPage /></AdminAuth>} />
      <Route path="admin/analytics" element={<Auth><AnalyticsDashboardPage /></Auth>} />
      <Route path="admin/analytics/sharing" element={<Auth><AdminSharingAnalyticsPage /></Auth>} />
      <Route path="admin/website-analytics" element={<AdminAuth><WebsiteAnalyticsPage /></AdminAuth>} />
      <Route path="admin/analytics/journeys" element={<RequireFeature feature="outreach_enabled"><Auth><JourneyAnalyticsDashboard /></Auth></RequireFeature>} />
      <Route path="admin/analytics/predictive" element={<Auth><PredictiveAnalyticsPage /></Auth>} />
      <Route path="admin/legal" element={<RequireFeature feature="legal_services_enabled"><Auth><AdminLegalPage /></Auth></RequireFeature>} />
      <Route path="admin/compliance" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminComplianceDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/unified-compliance" element={<Navigate to="/staff/admin/compliance#audit" replace />} />
      <Route path="admin/cipa" element={<Navigate to="/staff/admin/compliance#cipa" replace />} />
      <Route path="admin/state-compliance" element={<Navigate to="/staff/admin/compliance#state" replace />} />
      <Route path="admin/law-enforcement" element={<Navigate to="/staff/admin/compliance#law-enforcement" replace />} />
      <Route path="admin/ban-tracker" element={<Navigate to="/staff/admin/compliance#ban-tracker" replace />} />
      <Route path="admin/public-records" element={<Navigate to="/staff/admin/compliance#public-records" replace />} />
      <Route path="admin/sms" element={<Navigate to="/staff/admin/outreach#sms" replace />} />
      <Route path="admin/meta-tags" element={<AdminAuth><AdminMetaTagsPage /></AdminAuth>} />
      <Route path="admin/mood-categories" element={<AdminAuth><AdminMoodCategoriesPage /></AdminAuth>} />
      <Route path="admin/patron-categories" element={<AdminAuth><AdminPatronCategoriesPage /></AdminAuth>} />
      <Route path="admin/social-sharing" element={<AdminAuth><AdminSocialSharingPage /></AdminAuth>} />
      <Route path="admin/edi" element={<RequireFeature feature="acquisition_enabled"><AdminAuth><AdminEDISettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/recommendations" element={<Navigate to="/staff/admin/ai#recommendations" replace />} />
      <Route path="admin/semantic-search" element={<Navigate to="/staff/admin/ai#search" replace />} />
      <Route path="admin/system-limits" element={<Navigate to="/staff/admin/circulation-policy#limits" replace />} />
      <Route path="admin/material-costs" element={<Navigate to="/staff/admin/circulation-policy#material-costs" replace />} />
      <Route path="admin/patron-settings" element={<Navigate to="/staff/admin/circulation-policy#patron-settings" replace />} />
      <Route path="admin/staff-settings" element={<Navigate to="/staff/admin/circulation-policy#staff-settings" replace />} />
      <Route path="admin/circulation-rules" element={<Navigate to="/staff/admin/circulation-policy#circulation-rules" replace />} />
      <Route path="admin/api-status" element={<Navigate to="/staff/admin/system#api-status" replace />} />
      <Route path="admin/system-health" element={<Navigate to="/staff/admin/system#health" replace />} />
      <Route path="admin/monitoring" element={<Navigate to="/staff/admin/system#monitoring" replace />} />
      <Route path="admin/cache" element={<Navigate to="/staff/admin/system#cache" replace />} />
      <Route path="admin/link-health" element={<AdminAuth><AdminLinkHealthPage /></AdminAuth>} />
      <Route path="admin/consortium" element={<RequireFeature feature="outreach_enabled"><AdminAuth><ConsortiumManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/treasurer" element={<RequireFeature feature="financial_reports_enabled"><RequireAuth requiredRoles={['admin', 'staff']}><TreasurerDashboardPage /></RequireAuth></RequireFeature>} />
      <Route path="admin/board-treasurer" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardTreasurerDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/strategic/analytics" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAnalyticsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/audiobooks" element={<RequireFeature feature="streaming_enabled"><AdminAuth><AdminAudiobooksPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/serials" element={<RequireFeature feature="serials_enabled"><Auth><SerialsDashboardPage /></Auth></RequireFeature>} />
      <Route path="admin/serials/titles" element={<RequireFeature feature="serials_enabled"><Auth><SerialTitlesPage /></Auth></RequireFeature>} />
      <Route path="admin/serials/issues" element={<RequireFeature feature="serials_enabled"><Auth><SerialIssuesPage /></Auth></RequireFeature>} />
      <Route path="admin/archival-collections" element={<RequireFeature feature="collection_management_enabled"><Auth><StaffArchivalCollectionsPage /></Auth></RequireFeature>} />
      <Route path="admin/releases" element={<RequireFeature feature="acquisition_enabled"><Auth><ReleasesManagementPage /></Auth></RequireFeature>} />
      <Route path="admin/attendance" element={<RequireFeature feature="events_enabled"><Auth><AttendanceTrackingPage /></Auth></RequireFeature>} />
      <Route path="admin/scheduler" element={<Navigate to="/staff/admin/system#scheduler" replace />} />
      <Route path="admin/security" element={<Navigate to="/staff/admin/system#security" replace />} />
      <Route path="admin/sip2" element={<RequireFeature feature="sip2_rfid_enabled"><AdminAuth><AdminSIP2SettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/z3950" element={<AdminAuth><AdminZ3950SettingsPage /></AdminAuth>} />
      <Route path="admin/home-delivery-settings" element={<RequireFeature feature="home_delivery_enabled"><AdminAuth><AdminHomeDeliverySettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="admin/homepage-quotes" element={<AdminAuth><AdminHomepageQuotesPage /></AdminAuth>} />
      <Route path="admin/email-marketing" element={<Navigate to="/staff/admin/outreach#email-marketing" replace />} />
      <Route path="admin/virus-scan" element={<Navigate to="/staff/admin/system#virus-scan" replace />} />
      <Route path="admin/search-engine" element={<AdminAuth><AdminSearchEngineSettingsPage /></AdminAuth>} />
      <Route path="admin/storage" element={<Navigate to="/staff/admin/system#storage" replace />} />
      <Route path="admin/amas" element={<RequireFeature feature="ama_enabled"><Auth><StaffAmasPage /></Auth></RequireFeature>} />
      <Route path="admin/book-clubs" element={<RequireFeature feature="book_clubs_enabled"><Auth><StaffBookClubsPage /></Auth></RequireFeature>} />
      <Route path="storytime" element={<RequireFeature feature="storytime_enabled"><Auth><StaffStorytimePage /></Auth></RequireFeature>} />

      {/* Parent Onboarding */}
      <Route path="parent-onboarding" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentOnboardingDashboardPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/sessions/:id" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentOnboardingSessionPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/childcare" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ChildcarePage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/home-visits" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentHomeVisitsPage /></Auth></RequireFeature>} />
      {/* Today's route view. Gated on the day-plan flag (not just parent_onboarding) -- if a library turns it off, the page disappears entirely. */}
      <Route path="parent-onboarding/home-visits/today" element={<RequireFeature feature="home_visit_day_plan_enabled"><Auth><ParentHomeVisitsTodayPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/connection-groups" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentConnectionGroupsPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/connection-groups/approvals" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ConnectionGroupsApprovalsPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/resources" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><ParentResourcesPage /></Auth></RequireFeature>} />
      <Route path="parent-onboarding/resource-flags" element={<RequireFeature feature="parent_onboarding_enabled"><Auth><StaffResourceFlagsPage /></Auth></RequireFeature>} />

      {/* Catch-all 404 for staff routes */}
      <Route path="*" element={<Suspense fallback={null}><NotFoundPage /></Suspense>} />
    </Routes>
  )
}
