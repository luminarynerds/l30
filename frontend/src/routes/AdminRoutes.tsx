import { lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'

const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const AdminAISettingsPage = lazy(() => import('../pages/AdminAISettingsPage'))
const AdminLibraryAgentsPage = lazy(() => import('../pages/AdminLibraryAgentsPage'))
const AdminAboutUsPage = lazy(() => import('../pages/AdminAboutUsPage'))
const AdminOrganizationFeaturesPage = lazy(() => import('../pages/AdminOrganizationFeaturesPage'))
const AdminPersonalizationConfigPage = lazy(() => import('../pages/AdminPersonalizationConfigPage'))
const AdminEmailNotificationConfigPage = lazy(() => import('../pages/AdminEmailNotificationConfigPage'))
const AdminFinancialConfigPage = lazy(() => import('../pages/AdminFinancialConfigPage'))
const AdminSiteSettingsPage = lazy(() => import('../pages/AdminSiteSettingsPage'))
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage'))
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
// OverDrive contract cancelled - imports preserved but commented out
// const AdminOverDriveSettingsPage = lazy(() => import('../pages/AdminOverDriveSettingsPage'))
// const AdminOverDriveWebhooksPage = lazy(() => import('../pages/AdminOverDriveWebhooksPage'))
const AdminEDISettingsPage = lazy(() => import('../pages/AdminEDISettingsPage'))
const AdminRecommendationsPage = lazy(() => import('../pages/AdminRecommendationsPage'))
const AdminSemanticSearchPage = lazy(() => import('../pages/AdminSemanticSearchPage'))
const AdminSystemLimitsPage = lazy(() => import('../pages/AdminSystemLimitsPage'))
const AdminAPIStatusPage = lazy(() => import('../pages/AdminAPIStatusPage'))
const AdminSystemHealthPage = lazy(() => import('../pages/AdminSystemHealthPage'))
const AdminMonitoringPage = lazy(() => import('../pages/AdminMonitoringPage'))
const AdminCacheMetricsPage = lazy(() => import('../pages/AdminCacheMetricsPage'))
const AdminLinkHealthPage = lazy(() => import('../pages/AdminLinkHealthPage'))
const AdminSeedLibraryPage = lazy(() => import('../pages/AdminSeedLibraryPage'))
const AdminCannabisPage = lazy(() => import('../pages/AdminCannabisPage'))
const ConsortiumManagementPage = lazy(() => import('../pages/ConsortiumManagementPage'))
const TreasurerDashboardPage = lazy(() => import('../pages/TreasurerDashboardPage'))
const BoardTreasurerDashboardPage = lazy(() => import('../pages/BoardTreasurerDashboardPage'))
const StrategicAnalyticsPage = lazy(() => import('../pages/StrategicAnalyticsPage'))
const AdminAudiobooksPage = lazy(() => import('../pages/AdminAudiobooksPage'))
const ReleasesManagementPage = lazy(() => import('../pages/ReleasesManagementPage'))
const JourneyAnalyticsDashboard = lazy(() => import('../pages/JourneyAnalyticsDashboard'))
const AttendanceTrackingPage = lazy(() => import('../pages/AttendanceTrackingPage'))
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

const AdminAuth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['ADMIN']}>{children}</RequireAuth>
)

const StaffAuth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['STAFF', 'ADMIN']}>{children}</RequireAuth>
)

export default function AdminRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="dashboard" element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="settings" element={<AdminAuth><AdminSettingsHubPage /></AdminAuth>} />
      <Route path="ai" element={<RequireFeature feature="ai_tools_enabled"><StaffAuth><AdminAISettingsPage /></StaffAuth></RequireFeature>} />
      <Route path="ai/agents" element={<RequireFeature feature="ai_tools_enabled"><StaffAuth><AdminLibraryAgentsPage /></StaffAuth></RequireFeature>} />
      <Route path="about" element={<StaffAuth><AdminAboutUsPage /></StaffAuth>} />
      <Route path="features" element={<AdminAuth><AdminOrganizationFeaturesPage /></AdminAuth>} />
      <Route path="personalization" element={<AdminAuth><AdminPersonalizationConfigPage /></AdminAuth>} />
      <Route path="email-notifications" element={<RequireFeature feature="email_notifications_enabled"><AdminAuth><AdminEmailNotificationConfigPage /></AdminAuth></RequireFeature>} />
      <Route path="financial-config" element={<AdminAuth><AdminFinancialConfigPage /></AdminAuth>} />
      <Route path="site-settings" element={<AdminAuth><AdminSiteSettingsPage /></AdminAuth>} />
      <Route path="learning-paths" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminLearningPathsPage /></StaffAuth></RequireFeature>} />
      <Route path="learning-paths/new" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminLearningPathFormPage /></StaffAuth></RequireFeature>} />
      <Route path="learning-paths/:id/edit" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminLearningPathFormPage /></StaffAuth></RequireFeature>} />
      <Route path="courses" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminCoursesPage /></StaffAuth></RequireFeature>} />
      <Route path="courses/new" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminCourseFormPage /></StaffAuth></RequireFeature>} />
      <Route path="courses/:id/edit" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminCourseFormPage /></StaffAuth></RequireFeature>} />
      <Route path="courses/:courseId/lessons/:lessonId" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminLessonEditorPage /></StaffAuth></RequireFeature>} />
      <Route path="courses/templates" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminCourseTemplatesPage /></StaffAuth></RequireFeature>} />
      <Route path="courses/import" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminCourseBulkImportPage /></StaffAuth></RequireFeature>} />
      <Route path="courses/feedback" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminCourseFeedbackPage /></StaffAuth></RequireFeature>} />
      <Route path="strategic" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="users" element={<AdminAuth><AdminUsersPage /></AdminAuth>} />
      <Route path="events" element={<RequireFeature feature="events_enabled"><StaffAuth><EventManagementPage /></StaffAuth></RequireFeature>} />
      <Route path="event-marketing" element={<RequireFeature feature="events_enabled"><StaffAuth><EventMarketingDashboard /></StaffAuth></RequireFeature>} />
      <Route path="board" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="board/public-comments" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardPublicCommentsAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="staff" element={<AdminAuth><StaffManagementPage /></AdminAuth>} />
      <Route path="financial" element={<RequireFeature feature="board_features_enabled"><AdminAuth><FinancialReportsPage /></AdminAuth></RequireFeature>} />
      <Route path="annual-reports" element={<RequireFeature feature="board_features_enabled"><RequireAuth requiredRoles={['ADMIN', 'DIRECTOR', 'STAFF']}><AnnualReportsPage /></RequireAuth></RequireFeature>} />
      <Route path="acquisition" element={<RequireFeature feature="acquisition_enabled"><StaffAuth><AcquisitionManagementPage /></StaffAuth></RequireFeature>} />
      <Route path="databases" element={<StaffAuth><AdminDatabasesPage /></StaffAuth>} />
      <Route path="migration" element={<RequireFeature feature="migration_enabled"><AdminAuth><AdminMigrationWizardPage /></AdminAuth></RequireFeature>} />
      <Route path="migration-project" element={<RequireFeature feature="migration_enabled"><AdminAuth><MigrationProjectPage /></AdminAuth></RequireFeature>} />
      <Route path="reading-programs" element={<RequireFeature feature="reading_programs_enabled"><StaffAuth><AdminReadingProgramsPage /></StaffAuth></RequireFeature>} />
      <Route path="school-impact" element={<AdminAuth><SchoolImpactReportingPage /></AdminAuth>} />
      <Route path="partnership-tiers" element={<AdminAuth><PartnershipTierManagementPage /></AdminAuth>} />
      <Route path="reading-ambassadors" element={<AdminAuth><ReadingAmbassadorPage /></AdminAuth>} />
      <Route path="reading-bundles" element={<AdminAuth><ReadingBundleDistributionPage /></AdminAuth>} />
      <Route path="analytics" element={<StaffAuth><AnalyticsDashboardPage /></StaffAuth>} />
      <Route path="analytics/sharing" element={<StaffAuth><AdminSharingAnalyticsPage /></StaffAuth>} />
      <Route path="analytics/journeys" element={<RequireFeature feature="outreach_enabled"><StaffAuth><JourneyAnalyticsDashboard /></StaffAuth></RequireFeature>} />
      <Route path="legal" element={<StaffAuth><AdminLegalPage /></StaffAuth>} />
      <Route path="unified-compliance" element={<AdminAuth><UnifiedComplianceAuditPage /></AdminAuth>} />
      <Route path="cipa" element={<AdminAuth><AdminCIPACompliancePage /></AdminAuth>} />
      <Route path="state-compliance" element={<AdminAuth><AdminStateCompliancePage /></AdminAuth>} />
      <Route path="law-enforcement" element={<AdminAuth><AdminLawEnforcementPage /></AdminAuth>} />
      <Route path="ban-tracker" element={<AdminAuth><AdminBanTrackerPage /></AdminAuth>} />
      <Route path="public-records" element={<AdminAuth><AdminPublicRecordsPage /></AdminAuth>} />
      <Route path="sms" element={<AdminAuth><AdminSMSSettingsPage /></AdminAuth>} />
      <Route path="meta-tags" element={<AdminAuth><AdminMetaTagsPage /></AdminAuth>} />
      <Route path="social-sharing" element={<AdminAuth><AdminSocialSharingPage /></AdminAuth>} />
      {/* OverDrive contract cancelled - routes preserved but hidden */}

      <Route path="edi" element={<AdminAuth><AdminEDISettingsPage /></AdminAuth>} />
      <Route path="recommendations" element={<StaffAuth><AdminRecommendationsPage /></StaffAuth>} />
      <Route path="semantic-search" element={<StaffAuth><AdminSemanticSearchPage /></StaffAuth>} />
      <Route path="system-limits" element={<AdminAuth><AdminSystemLimitsPage /></AdminAuth>} />
      <Route path="material-costs" element={<AdminAuth><AdminMaterialCostsPage /></AdminAuth>} />
      <Route path="api-status" element={<AdminAuth><AdminAPIStatusPage /></AdminAuth>} />
      <Route path="system-health" element={<AdminAuth><AdminSystemHealthPage /></AdminAuth>} />
      <Route path="monitoring" element={<AdminAuth><AdminMonitoringPage /></AdminAuth>} />
      <Route path="cache" element={<AdminAuth><AdminCacheMetricsPage /></AdminAuth>} />
      <Route path="link-health" element={<AdminAuth><AdminLinkHealthPage /></AdminAuth>} />
      <Route path="seed-library" element={<RequireFeature feature="seed_library_enabled"><AdminAuth><AdminSeedLibraryPage /></AdminAuth></RequireFeature>} />
      <Route path="cannabis" element={<StaffAuth><AdminCannabisPage /></StaffAuth>} />
      <Route path="consortium" element={<RequireFeature feature="outreach_enabled"><AdminAuth><ConsortiumManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="treasurer" element={<RequireAuth requiredRoles={['ADMIN', 'STAFF']}><TreasurerDashboardPage /></RequireAuth>} />
      <Route path="board-treasurer" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardTreasurerDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="strategic/analytics" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAnalyticsPage /></AdminAuth></RequireFeature>} />
      <Route path="audiobooks" element={<AdminAuth><AdminAudiobooksPage /></AdminAuth>} />
      <Route path="releases" element={<RequireFeature feature="acquisition_enabled"><StaffAuth><ReleasesManagementPage /></StaffAuth></RequireFeature>} />
      <Route path="attendance" element={<RequireFeature feature="events_enabled"><StaffAuth><AttendanceTrackingPage /></StaffAuth></RequireFeature>} />
      <Route path="scheduler" element={<AdminAuth><AdminSchedulerSettingsPage /></AdminAuth>} />
      <Route path="security" element={<AdminAuth><AdminSecuritySettingsPage /></AdminAuth>} />
      <Route path="sip2" element={<AdminAuth><AdminSIP2SettingsPage /></AdminAuth>} />
      <Route path="z3950" element={<AdminAuth><AdminZ3950SettingsPage /></AdminAuth>} />
      <Route path="home-delivery-settings" element={<RequireFeature feature="home_delivery_enabled"><AdminAuth><AdminHomeDeliverySettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="email-marketing" element={<AdminAuth><AdminMailchimpSettingsPage /></AdminAuth>} />
      <Route path="virus-scan" element={<AdminAuth><AdminVirusScanSettingsPage /></AdminAuth>} />
      <Route path="search-engine" element={<AdminAuth><AdminSearchEngineSettingsPage /></AdminAuth>} />
      <Route path="storage" element={<AdminAuth><AdminStorageSettingsPage /></AdminAuth>} />
    </Routes>
  )
}
