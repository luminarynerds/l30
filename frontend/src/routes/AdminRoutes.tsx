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
const AdminOverDriveSettingsPage = lazy(() => import('../pages/AdminOverDriveSettingsPage'))
const AdminOverDriveWebhooksPage = lazy(() => import('../pages/AdminOverDriveWebhooksPage'))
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
      <Route path="ai" element={<StaffAuth><AdminAISettingsPage /></StaffAuth>} />
      <Route path="ai/agents" element={<StaffAuth><AdminLibraryAgentsPage /></StaffAuth>} />
      <Route path="about" element={<StaffAuth><AdminAboutUsPage /></StaffAuth>} />
      <Route path="features" element={<AdminAuth><AdminOrganizationFeaturesPage /></AdminAuth>} />
      <Route path="personalization" element={<AdminAuth><AdminPersonalizationConfigPage /></AdminAuth>} />
      <Route path="email-notifications" element={<RequireFeature feature="email_notifications_enabled"><AdminAuth><AdminEmailNotificationConfigPage /></AdminAuth></RequireFeature>} />
      <Route path="financial-config" element={<AdminAuth><AdminFinancialConfigPage /></AdminAuth>} />
      <Route path="site-settings" element={<AdminAuth><AdminSiteSettingsPage /></AdminAuth>} />
      <Route path="learning-paths" element={<StaffAuth><AdminLearningPathsPage /></StaffAuth>} />
      <Route path="learning-paths/new" element={<StaffAuth><AdminLearningPathFormPage /></StaffAuth>} />
      <Route path="learning-paths/:id/edit" element={<StaffAuth><AdminLearningPathFormPage /></StaffAuth>} />
      <Route path="courses" element={<StaffAuth><AdminCoursesPage /></StaffAuth>} />
      <Route path="courses/new" element={<StaffAuth><AdminCourseFormPage /></StaffAuth>} />
      <Route path="courses/:id/edit" element={<StaffAuth><AdminCourseFormPage /></StaffAuth>} />
      <Route path="courses/:courseId/lessons/:lessonId" element={<StaffAuth><AdminLessonEditorPage /></StaffAuth>} />
      <Route path="courses/templates" element={<StaffAuth><AdminCourseTemplatesPage /></StaffAuth>} />
      <Route path="courses/import" element={<StaffAuth><AdminCourseBulkImportPage /></StaffAuth>} />
      <Route path="courses/feedback" element={<StaffAuth><AdminCourseFeedbackPage /></StaffAuth>} />
      <Route path="strategic" element={<AdminAuth><StrategicAdminPage /></AdminAuth>} />
      <Route path="users" element={<AdminAuth><AdminUsersPage /></AdminAuth>} />
      <Route path="events" element={<StaffAuth><EventManagementPage /></StaffAuth>} />
      <Route path="event-marketing" element={<StaffAuth><EventMarketingDashboard /></StaffAuth>} />
      <Route path="board" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="board/public-comments" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardPublicCommentsAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="staff" element={<AdminAuth><StaffManagementPage /></AdminAuth>} />
      <Route path="financial" element={<AdminAuth><FinancialReportsPage /></AdminAuth>} />
      <Route path="annual-reports" element={<RequireAuth requiredRoles={['ADMIN', 'DIRECTOR', 'STAFF']}><AnnualReportsPage /></RequireAuth>} />
      <Route path="acquisition" element={<StaffAuth><AcquisitionManagementPage /></StaffAuth>} />
      <Route path="databases" element={<StaffAuth><AdminDatabasesPage /></StaffAuth>} />
      <Route path="reading-programs" element={<RequireFeature feature="reading_programs_enabled"><StaffAuth><AdminReadingProgramsPage /></StaffAuth></RequireFeature>} />
      <Route path="school-impact" element={<AdminAuth><SchoolImpactReportingPage /></AdminAuth>} />
      <Route path="partnership-tiers" element={<AdminAuth><PartnershipTierManagementPage /></AdminAuth>} />
      <Route path="reading-ambassadors" element={<AdminAuth><ReadingAmbassadorPage /></AdminAuth>} />
      <Route path="reading-bundles" element={<AdminAuth><ReadingBundleDistributionPage /></AdminAuth>} />
      <Route path="analytics" element={<StaffAuth><AnalyticsDashboardPage /></StaffAuth>} />
      <Route path="analytics/sharing" element={<StaffAuth><AdminSharingAnalyticsPage /></StaffAuth>} />
      <Route path="analytics/journeys" element={<StaffAuth><JourneyAnalyticsDashboard /></StaffAuth>} />
      <Route path="legal" element={<StaffAuth><AdminLegalPage /></StaffAuth>} />
      <Route path="unified-compliance" element={<AdminAuth><UnifiedComplianceAuditPage /></AdminAuth>} />
      <Route path="cipa" element={<AdminAuth><AdminCIPACompliancePage /></AdminAuth>} />
      <Route path="state-compliance" element={<AdminAuth><AdminStateCompliancePage /></AdminAuth>} />
      <Route path="law-enforcement" element={<AdminAuth><AdminLawEnforcementPage /></AdminAuth>} />
      <Route path="public-records" element={<AdminAuth><AdminPublicRecordsPage /></AdminAuth>} />
      <Route path="sms" element={<AdminAuth><AdminSMSSettingsPage /></AdminAuth>} />
      <Route path="meta-tags" element={<AdminAuth><AdminMetaTagsPage /></AdminAuth>} />
      <Route path="social-sharing" element={<AdminAuth><AdminSocialSharingPage /></AdminAuth>} />
      <Route path="overdrive" element={<AdminAuth><AdminOverDriveSettingsPage /></AdminAuth>} />
      <Route path="overdrive/webhooks" element={<AdminAuth><AdminOverDriveWebhooksPage /></AdminAuth>} />
      <Route path="edi" element={<AdminAuth><AdminEDISettingsPage /></AdminAuth>} />
      <Route path="recommendations" element={<StaffAuth><AdminRecommendationsPage /></StaffAuth>} />
      <Route path="semantic-search" element={<StaffAuth><AdminSemanticSearchPage /></StaffAuth>} />
      <Route path="system-limits" element={<AdminAuth><AdminSystemLimitsPage /></AdminAuth>} />
      <Route path="api-status" element={<AdminAuth><AdminAPIStatusPage /></AdminAuth>} />
      <Route path="system-health" element={<AdminAuth><AdminSystemHealthPage /></AdminAuth>} />
      <Route path="monitoring" element={<AdminAuth><AdminMonitoringPage /></AdminAuth>} />
      <Route path="cache" element={<AdminAuth><AdminCacheMetricsPage /></AdminAuth>} />
      <Route path="link-health" element={<AdminAuth><AdminLinkHealthPage /></AdminAuth>} />
      <Route path="seed-library" element={<RequireFeature feature="seed_library_enabled"><AdminAuth><AdminSeedLibraryPage /></AdminAuth></RequireFeature>} />
      <Route path="cannabis" element={<StaffAuth><AdminCannabisPage /></StaffAuth>} />
      <Route path="consortium" element={<AdminAuth><ConsortiumManagementPage /></AdminAuth>} />
      <Route path="treasurer" element={<RequireAuth requiredRoles={['ADMIN', 'STAFF']}><TreasurerDashboardPage /></RequireAuth>} />
      <Route path="board-treasurer" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardTreasurerDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="strategic/analytics" element={<AdminAuth><StrategicAnalyticsPage /></AdminAuth>} />
      <Route path="audiobooks" element={<AdminAuth><AdminAudiobooksPage /></AdminAuth>} />
      <Route path="releases" element={<StaffAuth><ReleasesManagementPage /></StaffAuth>} />
      <Route path="attendance" element={<StaffAuth><AttendanceTrackingPage /></StaffAuth>} />
    </Routes>
  )
}
