import { lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'
import { lazyWithRetry } from '../utils/lazyWithRetry'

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
const AdminIndieFinancialsPage = lazy(() => import('../pages/AdminIndieFinancialsPage'))
const AdminIndieAnalyticsPage = lazy(() => import('../pages/AdminIndieAnalyticsPage'))
const AdminIndieAuditPage = lazy(() => import("../pages/AdminIndieAuditPage"))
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
const SelectorDashboardPage = lazy(() => import('../pages/SelectorDashboardPage'))
const StaffWeedingPage = lazy(() => import('../pages/StaffWeedingPage'))
const StaffProcessingQueuePage = lazy(() => import("../pages/StaffProcessingQueuePage"))
const StaffFineManagementPage = lazy(() => import("../pages/StaffFineManagementPage"))
const MobileInventoryScanPage = lazy(() => import('../pages/MobileInventoryScanPage'))
const StaffMessageBoardPage = lazy(() => import('../pages/StaffMessageBoardPage'))
const StaffPrintManagementPage = lazy(() => import('../pages/StaffPrintManagementPage'))

const Auth = ({ children }: { children: React.ReactElement }) => (
  <RequireAuth requiredRoles={['STAFF', 'ADMIN']}>{children}</RequireAuth>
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
      <Route path="inventory" element={<Auth><StaffInventoryPage /></Auth>} />
      <Route path="reports" element={<Auth><CirculationReportsPage /></Auth>} />
      <Route path="analytics" element={<Auth><StaffAnalyticsPage /></Auth>} />
      <Route path="reading-review" element={<Auth><ReadingLogsReviewPage /></Auth>} />
      <Route path="patrons" element={<Auth><StaffPatronsPage /></Auth>} />
      <Route path="card-applications" element={<Auth><StaffCardApplicationsPage /></Auth>} />
      <Route path="training" element={<RequireFeature feature="training_modules_enabled"><Auth><StaffTrainingDashboard /></Auth></RequireFeature>} />
      <Route path="strategic" element={<RequireFeature feature="board_features_enabled"><Auth><StaffStrategicPage /></Auth></RequireFeature>} />
      <Route path="rfid" element={<Auth><StaffRFIDPage /></Auth>} />
      <Route path="rfid/simulator" element={<RequireAuth requiredRoles={['ADMIN']}><RFIDSimulatorPage /></RequireAuth>} />
      <Route path="feature-flags" element={<Auth><StaffFeatureFlagsPage /></Auth>} />
      <Route path="streaming" element={<Auth><StaffStreamingPage /></Auth>} />
      <Route path="streaming/reports" element={<Auth><StreamingReportsPage /></Auth>} />
      <Route path="panic-alerts" element={<Auth><StaffPanicAlertsPage /></Auth>} />
      <Route path="medical-emergency" element={<Auth><StaffMedicalEmergencyPage /></Auth>} />
      <Route path="knowledge-base" element={<Auth><StaffKnowledgeBase /></Auth>} />
      <Route path="indie-review" element={<RequireFeature feature="indie_platform_enabled"><Auth><StaffIndieReviewPage /></Auth></RequireFeature>} />
      <Route path="indie-settings" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieSettingsPage /></Auth></RequireFeature>} />
      <Route path="indie-authors" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieAuthorsPage /></Auth></RequireFeature>} />
      <Route path="indie-content" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieContentPage /></Auth></RequireFeature>} />
      <Route path="indie-financials" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieFinancialsPage /></Auth></RequireFeature>} />
      <Route path="indie-analytics" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieAnalyticsPage /></Auth></RequireFeature>} />
      <Route path="indie-audit" element={<RequireFeature feature="indie_platform_enabled"><Auth><AdminIndieAuditPage /></Auth></RequireFeature>} />
      <Route path="makerspace" element={<RequireFeature feature="makerspace_enabled"><Auth><StaffMakerspacePage /></Auth></RequireFeature>} />
      <Route path="lost-damaged" element={<Auth><StaffLostDamagedPage /></Auth>} />
      <Route path="picks" element={<Auth><StaffPicksPage /></Auth>} />
      <Route path="rooms" element={<RequireFeature feature="meeting_rooms_enabled"><Auth><StaffRoomsPage /></Auth></RequireFeature>} />
      <Route path="patron-segmentation" element={<Auth><StaffPatronSegmentationPage /></Auth>} />
      <Route path="audit-logs" element={<Auth><StaffAuditLogPage /></Auth>} />
      <Route path="sip2" element={<Auth><StaffSIP2Page /></Auth>} />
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
      <Route path="shift-swap" element={<Auth><ShiftSwapBoard /></Auth>} />
      <Route path="workflows" element={<Auth><StaffWorkflowsPage /></Auth>} />
      <Route path="end-of-day" element={<Auth><EndOfDayPage /></Auth>} />
      <Route path="cash-drawer" element={<Auth><CashDrawerPage /></Auth>} />
      <Route path="audiobooks/review" element={<Auth><StaffAudiobookReviewPage /></Auth>} />
      <Route path="book-challenges" element={<RequireFeature feature="banned_books_tracking_enabled"><Auth><StaffBookChallengesPage /></Auth></RequireFeature>} />
      <Route path="end-of-shift" element={<Auth><EndOfShiftPage /></Auth>} />
      <Route path="positivity" element={<Auth><StaffPositivityHubPage /></Auth>} />
      <Route path="attendance" element={<RequireFeature feature="events_enabled"><Auth><AttendanceTrackingPage /></Auth></RequireFeature>} />
      <Route path="interlibrary-loan" element={<RequireFeature feature="ill_enabled"><Auth><InterlibraryLoanPage /></Auth></RequireFeature>} />
      <Route path="program-planning" element={<RequireFeature feature="events_enabled"><Auth><ProgramPlanningPage /></Auth></RequireFeature>} />
      <Route path="purchase-requests" element={<RequireFeature feature="acquisition_enabled"><Auth><StaffPurchaseRequestsPage /></Auth></RequireFeature>} />
      <Route path="selectors" element={<RequireFeature feature="acquisition_enabled"><Auth><SelectorDashboardPage /></Auth></RequireFeature>} />
      <Route path="weeding" element={<Auth><StaffWeedingPage /></Auth>} />
      <Route path="processing" element={<RequireFeature feature="processing_queue_enabled"><Auth><StaffProcessingQueuePage /></Auth></RequireFeature>} />
      <Route path="fines" element={<Auth><StaffFineManagementPage /></Auth>} />
      <Route path="inventory/scan" element={<Auth><MobileInventoryScanPage /></Auth>} />
      <Route path="message-board" element={<Auth><StaffMessageBoardPage /></Auth>} />
      <Route path="print" element={<Auth><StaffPrintManagementPage /></Auth>} />
    </Routes>
  )
}
