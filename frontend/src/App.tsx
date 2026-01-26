import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './contexts/AuthContext'
import { PreferencesProvider } from './contexts/PreferencesContext'
import { OrganizationFeaturesProvider } from './contexts/OrganizationFeaturesContext'
import { AccessibilityProvider } from './features/accessibility'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import ScrollToTop from './components/ScrollToTop'
import HomePage from './pages/HomePage'
import CatalogPage from './pages/CatalogPage'
import CatalogItemPage from './pages/CatalogItemPage'
import EventsPage from './pages/EventsPage'
import ReadingProgramsPage from './pages/ReadingProgramsPage'
import ReadingLogsPage from './pages/ReadingLogsPage'
import AdminReadingProgramsPage from './pages/AdminReadingProgramsPage'
import DigitalResourcesPage from './pages/DigitalResourcesPage'
import AIToolsPage from './pages/AIToolsPage'
import AccountPage from './pages/AccountPage'
import BusinessResourcesPage from './pages/BusinessResourcesPage'
import LegalResourcesPage from './pages/LegalResourcesPage'
import CommunityResourcesPage from './pages/CommunityResourcesPage'
import AboutUsPage from './pages/AboutUsPage'
import AccessibilityPage from './pages/AccessibilityPage'
import TechSupportPage from './pages/TechSupportPage'
import MakerspacePage from './pages/MakerspacePage'
import ContactPage from './pages/ContactPage'
import FAQPage from './pages/FAQPage'
import PrivacyPage from './pages/PrivacyPage'
import NotFoundPage from './pages/NotFoundPage'
// Auth pages
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import VerifyEmailPage from './pages/VerifyEmailPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
// Learning pages
import LearnPage from './pages/LearnPage'
import LearnCatalogPage from './pages/LearnCatalogPage'
import CourseDetailPage from './pages/CourseDetailPage'
import LessonViewerPage from './pages/LessonViewerPage'
import LearningSettingsPage from './pages/LearningSettingsPage'
import AchievementsPage from './pages/AchievementsPage'
import LearningAnalyticsPage from './pages/LearningAnalyticsPage'
import LabsPage from './pages/LabsPage'
import AISaidWhatLab from './pages/labs/AISaidWhatLab'
import WhoWroteThisLab from './pages/labs/WhoWroteThisLab'
import FixThisPromptLab from './pages/labs/FixThisPromptLab'
import RealOrFakeLab from './pages/labs/RealOrFakeLab'
// Staff pages
import StaffDashboardPage from './pages/StaffDashboardPage'
import StaffCirculationPage from './pages/StaffCirculationPage'
import StaffCatalogingPage from "./pages/StaffCatalogingPage"
import StaffAcquisitionPage from "./pages/StaffAcquisitionPage"
import StaffInventoryPage from "./pages/StaffInventoryPage"
import CirculationReportsPage from "./pages/CirculationReportsPage"
import ReadToReducePage from "./pages/ReadToReducePage"
import ReadingLogsReviewPage from "./pages/ReadingLogsReview"
import StaffPatronsPage from './pages/StaffPatronsPage'
import StaffTrainingDashboard from './pages/StaffTrainingDashboard'
import StaffStrategicPage from './pages/StaffStrategicPage'
// Board pages
import BoardMembersPage from "./pages/board/BoardMembersPage"
import BoardMeetingsPage from "./pages/board/BoardMeetingsPage"
import MeetingDetailPage from "./pages/board/MeetingDetailPage"
import BoardDocumentsPage from "./pages/board/BoardDocumentsPage"
import BoardMinutesPage from "./pages/board/BoardMinutesPage"
import AdminAISettingsPage from "./pages/AdminAISettingsPage"
import AdminAboutUsPage from "./pages/AdminAboutUsPage"
import AdminOrganizationFeaturesPage from "./pages/AdminOrganizationFeaturesPage"
import AdminUsersPage from "./pages/AdminUsersPage"
import EventManagementPage from "./pages/EventManagementPage"
import LearningPathsPage from "./pages/LearningPathsPage"
import LearningPathDetailPage from "./pages/LearningPathDetailPage"
import AdminLearningPathsPage from "./pages/AdminLearningPathsPage"
import AdminLearningPathFormPage from "./pages/AdminLearningPathFormPage"
import StrategicPlanPage from "./pages/StrategicPlanPage"
import StrategicAdminPage from "./pages/StrategicAdminPage"
// Public pages
import AboutPage from "./pages/AboutPage"
import OurStoryPage from "./pages/OurStoryPage"
import ReleaseRadarPage from "./pages/ReleaseRadarPage"
// Admin management pages
import BoardManagementPage from "./pages/BoardManagementPage"
import StaffManagementPage from "./pages/StaffManagementPage"
import FinancialReportsPage from "./pages/FinancialReportsPage"
import AcquisitionManagementPage from "./pages/AcquisitionManagementPage"
// Indie Author pages
import IndieCatalogPage from "./pages/IndieCatalogPage"
import IndieAuthorRegisterPage from "./pages/IndieAuthorRegisterPage"
import IndieAuthorDashboardPage from "./pages/IndieAuthorDashboardPage"
import IndieBookFormPage from "./pages/IndieBookFormPage"
import StaffIndieReviewPage from "./pages/StaffIndieReviewPage"
// New pages for missing UI components
import AnalyticsDashboardPage from "./pages/AnalyticsDashboardPage"
import InventoryManagementPage from "./pages/InventoryManagementPage"
import AnnouncementsPage from "./pages/AnnouncementsPage"
import KnowledgeBasePage from "./pages/KnowledgeBasePage"
import AcquisitionFundsPage from "./pages/AcquisitionFundsPage"
import AcquisitionVendorsPage from "./pages/AcquisitionVendorsPage"
import SelectionListPage from "./pages/SelectionListPage"
import TrainingCohortsPage from "./pages/TrainingCohortsPage"
import ReadingGamificationPage from "./pages/ReadingGamificationPage"
import CertificateVerificationPage from "./pages/CertificateVerificationPage"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App(): React.ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OrganizationFeaturesProvider>
          <AccessibilityProvider>
            <PreferencesProvider>
              <ErrorBoundary>
                <BrowserRouter>
                  <ScrollToTop />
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
                    <Route path="programs" element={<ReadingProgramsPage />} />
                    <Route path="reading-logs" element={<ReadingLogsPage />} />
                    <Route path="releases" element={<ReleaseRadarPage />} />
                    <Route path="digital" element={<DigitalResourcesPage />} />
                    <Route path="ai" element={<AIToolsPage />} />
                    <Route path="accessibility" element={<AccessibilityPage />} />
                    <Route path="account" element={<AccountPage />} />
                    <Route path="business" element={<BusinessResourcesPage />} />
                    <Route path="legal" element={<LegalResourcesPage />} />
                    <Route path="community" element={<CommunityResourcesPage />} />
                    <Route path="about" element={<AboutUsPage />} />
                    <Route path="tech" element={<TechSupportPage />} />
                    <Route path="makerspace" element={<MakerspacePage />} />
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
                    {/* Staff routes */}
                    <Route path="staff" element={<StaffDashboardPage />} />
                    <Route path="staff/circulation" element={<StaffCirculationPage />} />
                    <Route path="staff/cataloging" element={<StaffCatalogingPage />} />
                    <Route path="staff/acquisition" element={<StaffAcquisitionPage />} />
                    <Route path="staff/inventory" element={<StaffInventoryPage />} />
                    <Route path="staff/reports" element={<CirculationReportsPage />} />
                    <Route path="read-to-reduce" element={<ReadToReducePage />} />
                    <Route path="staff/reading-review" element={<ReadingLogsReviewPage />} />
                    <Route path="admin/reading-programs" element={<AdminReadingProgramsPage />} />
                    <Route path="staff/patrons" element={<StaffPatronsPage />} />
                    <Route path="staff/training" element={<StaffTrainingDashboard />} />
                    <Route path="staff/strategic" element={<StaffStrategicPage />} />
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
                    <Route path="admin/strategic" element={<StrategicAdminPage />} />
                    <Route path="admin/users" element={<AdminUsersPage />} />
                    <Route path="admin/events" element={<EventManagementPage />} />
                    <Route path="strategic-plan" element={<StrategicPlanPage />} />
                    <Route path="admin/board" element={<BoardManagementPage />} />
                    <Route path="admin/staff" element={<StaffManagementPage />} />
                    <Route path="admin/financial" element={<FinancialReportsPage />} />
                    <Route path="admin/acquisition" element={<AcquisitionManagementPage />} />
                    {/* Indie Author routes */}
                    <Route path="indie" element={<IndieCatalogPage />} />
                    <Route path="indie/author/register" element={<IndieAuthorRegisterPage />} />
                    <Route path="indie/dashboard" element={<IndieAuthorDashboardPage />} />
                    <Route path="indie/book/new" element={<IndieBookFormPage />} />
                    <Route path="indie/book/edit/:id" element={<IndieBookFormPage />} />
                    <Route path="staff/indie-review" element={<StaffIndieReviewPage />} />
                    {/* New routes for missing UI components */}
                    <Route path="admin/analytics" element={<AnalyticsDashboardPage />} />
                    <Route path="staff/inventory-management" element={<InventoryManagementPage />} />
                    <Route path="announcements" element={<AnnouncementsPage />} />
                    <Route path="help" element={<KnowledgeBasePage />} />
                    <Route path="knowledge-base" element={<KnowledgeBasePage />} />
                    <Route path="staff/funds" element={<AcquisitionFundsPage />} />
                    <Route path="staff/vendors" element={<AcquisitionVendorsPage />} />
                    <Route path="staff/selection-list" element={<SelectionListPage />} />
                    <Route path="staff/cohorts" element={<TrainingCohortsPage />} />
                    <Route path="reading-challenge" element={<ReadingGamificationPage />} />
                    <Route path="certificates" element={<CertificateVerificationPage />} />
                    <Route path="certificates/verify" element={<CertificateVerificationPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                  </Routes>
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
            </PreferencesProvider>
          </AccessibilityProvider>
        </OrganizationFeaturesProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
