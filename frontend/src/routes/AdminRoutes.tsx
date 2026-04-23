import { lazy } from 'react'
const AdminComplianceDashboardPage = lazy(() => import("../pages/AdminComplianceDashboardPage"))
import { Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'

const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const AdminAISettingsPage = lazy(() => import('../pages/AdminAISettingsPage'))
const AdminAboutUsPage = lazy(() => import('../pages/AdminAboutUsPage'))
const AdminPersonalizationConfigPage = lazy(() => import('../pages/AdminPersonalizationConfigPage'))
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage'))
const EventManagementPage = lazy(() => import('../pages/EventManagementPage'))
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
const AdminMetaTagsPage = lazy(() => import('../pages/AdminMetaTagsPage'))
const AdminSocialSharingPage = lazy(() => import('../pages/AdminSocialSharingPage'))
const AdminEDISettingsPage = lazy(() => import('../pages/AdminEDISettingsPage'))
const AdminLinkHealthPage = lazy(() => import('../pages/AdminLinkHealthPage'))
const ConsortiumManagementPage = lazy(() => import('../pages/ConsortiumManagementPage'))
const TreasurerDashboardPage = lazy(() => import('../pages/TreasurerDashboardPage'))
const BoardTreasurerDashboardPage = lazy(() => import('../pages/BoardTreasurerDashboardPage'))
const StrategicAnalyticsPage = lazy(() => import('../pages/StrategicAnalyticsPage'))
const AdminAudiobooksPage = lazy(() => import('../pages/AdminAudiobooksPage'))
const ReleasesManagementPage = lazy(() => import('../pages/ReleasesManagementPage'))
const JourneyAnalyticsDashboard = lazy(() => import('../pages/JourneyAnalyticsDashboard'))
const AttendanceTrackingPage = lazy(() => import('../pages/AttendanceTrackingPage'))
const AdminSettingsHubPage = lazy(() => import("../pages/AdminSettingsHubPage"))
const AdminSIP2SettingsPage = lazy(() => import('../pages/AdminSIP2SettingsPage'))
const AdminHomeDeliverySettingsPage = lazy(() => import('../pages/AdminHomeDeliverySettingsPage'))
const AdminSearchEngineSettingsPage = lazy(() => import('../pages/AdminSearchEngineSettingsPage'))
const AdminZ3950SettingsPage = lazy(() => import("../pages/AdminZ3950SettingsPage"))
const AdminMigrationWizardPage = lazy(() => import('../pages/AdminMigrationWizardPage'))
const MigrationProjectPage = lazy(() => import('../pages/MigrationProjectPage'))
const AdminExternalResourcesPage = lazy(() => import("../pages/AdminExternalResourcesPage"))
const AdminSystemDashboardPage = lazy(() => import('../pages/AdminSystemDashboardPage'))
const AdminOutreachDashboardPage = lazy(() => import('../pages/AdminOutreachDashboardPage'))
const AdminCirculationPolicyDashboardPage = lazy(() => import('../pages/AdminCirculationPolicyDashboardPage'))
const AdminLibraryConfigDashboardPage = lazy(() => import('../pages/AdminLibraryConfigDashboardPage'))
const AdminDataExportPage = lazy(() => import("../pages/AdminDataExportPage"))

const AdminAuth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['admin']}>{children}</RequireAuth>
)

const StaffAuth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['staff', 'admin']}>{children}</RequireAuth>
)

export default function AdminRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="dashboard" element={<AdminAuth><AdminDashboardPage /></AdminAuth>} />
      <Route path="settings" element={<AdminAuth><AdminSettingsHubPage /></AdminAuth>} />
      <Route path="system" element={<AdminAuth><AdminSystemDashboardPage /></AdminAuth>} />
      <Route path="outreach" element={<StaffAuth><AdminOutreachDashboardPage /></StaffAuth>} />
      <Route path="circulation-policy" element={<AdminAuth><AdminCirculationPolicyDashboardPage /></AdminAuth>} />
      <Route path="library-config" element={<AdminAuth><AdminLibraryConfigDashboardPage /></AdminAuth>} />
      <Route path="ai" element={<RequireFeature feature="ai_tools_enabled"><StaffAuth><AdminAISettingsPage /></StaffAuth></RequireFeature>} />
      <Route path="ai/agents" element={<Navigate to="/staff/admin/ai#agents" replace />} />
      <Route path="ai/training" element={<Navigate to="/staff/admin/ai#training" replace />} />
      <Route path="about" element={<StaffAuth><AdminAboutUsPage /></StaffAuth>} />
      <Route path="features" element={<Navigate to="/staff/admin/library-config#features" replace />} />
      <Route path="personalization" element={<AdminAuth><AdminPersonalizationConfigPage /></AdminAuth>} />
      <Route path="email-notifications" element={<Navigate to="/staff/admin/outreach#email" replace />} />
      <Route path="financial-config" element={<Navigate to="/staff/admin/circulation-policy#financial" replace />} />
      <Route path="site-settings" element={<Navigate to="/staff/admin/library-config#site-settings" replace />} />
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
      <Route path="external-resources" element={<RequireFeature feature="learning_platform_enabled"><StaffAuth><AdminExternalResourcesPage /></StaffAuth></RequireFeature>} />
      <Route path="strategic" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="users" element={<AdminAuth><AdminUsersPage /></AdminAuth>} />
      <Route path="events" element={<RequireFeature feature="events_enabled"><StaffAuth><EventManagementPage /></StaffAuth></RequireFeature>} />
      <Route path="event-marketing" element={<Navigate to="/staff/admin/outreach#event-marketing" replace />} />
      <Route path="board" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="board/public-comments" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardPublicCommentsAdminPage /></AdminAuth></RequireFeature>} />
      <Route path="staff" element={<AdminAuth><StaffManagementPage /></AdminAuth>} />
      <Route path="financial" element={<RequireFeature feature="board_features_enabled"><AdminAuth><FinancialReportsPage /></AdminAuth></RequireFeature>} />
      <Route path="annual-reports" element={<RequireFeature feature="board_features_enabled"><RequireAuth requiredRoles={['admin', 'director', 'staff']}><AnnualReportsPage /></RequireAuth></RequireFeature>} />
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
      <Route path="compliance" element={<RequireFeature feature="compliance_enabled"><AdminAuth><AdminComplianceDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="unified-compliance" element={<Navigate to="/staff/admin/compliance#audit" replace />} />
      <Route path="cipa" element={<Navigate to="/staff/admin/compliance#cipa" replace />} />
      <Route path="state-compliance" element={<Navigate to="/staff/admin/compliance#state" replace />} />
      <Route path="law-enforcement" element={<Navigate to="/staff/admin/compliance#law-enforcement" replace />} />
      <Route path="ban-tracker" element={<Navigate to="/staff/admin/compliance#ban-tracker" replace />} />
      <Route path="public-records" element={<Navigate to="/staff/admin/compliance#public-records" replace />} />
      <Route path="sms" element={<Navigate to="/staff/admin/outreach#sms" replace />} />
      <Route path="meta-tags" element={<AdminAuth><AdminMetaTagsPage /></AdminAuth>} />
      <Route path="social-sharing" element={<AdminAuth><AdminSocialSharingPage /></AdminAuth>} />
      <Route path="edi" element={<AdminAuth><AdminEDISettingsPage /></AdminAuth>} />
      <Route path="system-limits" element={<Navigate to="/staff/admin/circulation-policy#limits" replace />} />
      <Route path="material-costs" element={<Navigate to="/staff/admin/circulation-policy#material-costs" replace />} />
      <Route path="community-resources" element={<Navigate to="/staff/admin/library-config#community-resources" replace />} />
      <Route path="api-status" element={<Navigate to="/staff/admin/system#api-status" replace />} />
      <Route path="system-health" element={<Navigate to="/staff/admin/system#health" replace />} />
      <Route path="monitoring" element={<Navigate to="/staff/admin/system#monitoring" replace />} />
      <Route path="cache" element={<Navigate to="/staff/admin/system#cache" replace />} />
      <Route path="link-health" element={<AdminAuth><AdminLinkHealthPage /></AdminAuth>} />
      <Route path="consortium" element={<RequireFeature feature="outreach_enabled"><AdminAuth><ConsortiumManagementPage /></AdminAuth></RequireFeature>} />
      <Route path="treasurer" element={<RequireAuth requiredRoles={['admin', 'staff']}><TreasurerDashboardPage /></RequireAuth>} />
      <Route path="board-treasurer" element={<RequireFeature feature="board_features_enabled"><AdminAuth><BoardTreasurerDashboardPage /></AdminAuth></RequireFeature>} />
      <Route path="strategic/analytics" element={<RequireFeature feature="board_features_enabled"><AdminAuth><StrategicAnalyticsPage /></AdminAuth></RequireFeature>} />
      <Route path="audiobooks" element={<AdminAuth><AdminAudiobooksPage /></AdminAuth>} />
      <Route path="releases" element={<RequireFeature feature="acquisition_enabled"><StaffAuth><ReleasesManagementPage /></StaffAuth></RequireFeature>} />
      <Route path="attendance" element={<RequireFeature feature="events_enabled"><StaffAuth><AttendanceTrackingPage /></StaffAuth></RequireFeature>} />
      <Route path="scheduler" element={<Navigate to="/staff/admin/system#scheduler" replace />} />
      <Route path="security" element={<Navigate to="/staff/admin/system#security" replace />} />
      <Route path="sip2" element={<AdminAuth><AdminSIP2SettingsPage /></AdminAuth>} />
      <Route path="z3950" element={<AdminAuth><AdminZ3950SettingsPage /></AdminAuth>} />
      <Route path="home-delivery-settings" element={<RequireFeature feature="home_delivery_enabled"><AdminAuth><AdminHomeDeliverySettingsPage /></AdminAuth></RequireFeature>} />
      <Route path="email-marketing" element={<Navigate to="/staff/admin/outreach#email-marketing" replace />} />
      <Route path="virus-scan" element={<Navigate to="/staff/admin/system#virus-scan" replace />} />
      <Route path="search-engine" element={<AdminAuth><AdminSearchEngineSettingsPage /></AdminAuth>} />
      <Route path="storage" element={<Navigate to="/staff/admin/system#storage" replace />} />
      <Route path="data-export" element={<AdminAuth><AdminDataExportPage /></AdminAuth>} />
    </Routes>
  )
}
