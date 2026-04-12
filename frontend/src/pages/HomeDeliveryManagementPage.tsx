import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  listApplications,
  listEnrollments,
  listVolunteers,
  listDeliveries,
  listRoutes,
  getHomeDeliverySummary,
  reviewApplication,
  createEnrollment,
  updateVolunteerStatus,
  createDelivery,
  createRoute,
  updateDeliveryStatus,
  updateEnrollment,
  getReadingPreferences,
  HomeDeliveryApplication,
  HomeDeliveryEnrollment,
  DeliveryVolunteer,
  Delivery,
  DeliveryRoute,
  HomeDeliveryReportSummary,
  HomeDeliveryApplicationStatus,
  DeliveryStatus,
  ReadingPreferenceProfile,
} from '../api/homeDeliveryApi';
import {
  Home,
  Users,
  Truck,
  ClipboardList,
  MapPin,
  BarChart3,
  Clock,
  Loader2,
  Plus,
  Search,
  Package,
  Star,
  Calendar,
  Phone,
  UserCheck,
  Heart,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'

type Tab = 'dashboard' | 'applications' | 'enrollments' | 'volunteers' | 'deliveries' | 'routes' | 'preferences' | 'reports';

export default function HomeDeliveryManagementPage() {
  const { t } = useTranslation()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { user: _user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [loading, setLoading] = useState(true);

  // Dashboard data
  const [summary, setSummary] = useState<HomeDeliveryReportSummary | null>(null);

  // Applications data
  const [applications, setApplications] = useState<HomeDeliveryApplication[]>([]);
  const [appFilter, setAppFilter] = useState<HomeDeliveryApplicationStatus | ''>('');

  // Enrollments data
  const [enrollments, setEnrollments] = useState<HomeDeliveryEnrollment[]>([]);

  // Volunteers data
  const [volunteers, setVolunteers] = useState<DeliveryVolunteer[]>([]);

  // Deliveries data
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryStatus | ''>('');

  // Routes data
  const [routes, setRoutes] = useState<DeliveryRoute[]>([]);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Patron preferences
  const [selectedEnrollmentForPrefs, setSelectedEnrollmentForPrefs] = useState<HomeDeliveryEnrollment | null>(null);
  const [readingPrefs, setReadingPrefs] = useState<ReadingPreferenceProfile | null>(null);
  const [prefsLoading, setPrefsLoading] = useState(false);
  const [editingContactInfo, setEditingContactInfo] = useState(false);
  const [editPhone, setEditPhone] = useState('');
  const [editInstructions, setEditInstructions] = useState('');

  // Modals
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<HomeDeliveryApplication | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [denialReason, setDenialReason] = useState('');

  const [showCreateDeliveryModal, setShowCreateDeliveryModal] = useState(false);
  const [newDeliveryEnrollmentId, setNewDeliveryEnrollmentId] = useState<number | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState('');

  const [showCreateRouteModal, setShowCreateRouteModal] = useState(false);
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteDate, setNewRouteDate] = useState('');
  const [newRouteVolunteerId, setNewRouteVolunteerId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, appsRes, enrollRes, volRes, delRes, routeRes] = await Promise.allSettled([
        getHomeDeliverySummary(),
        listApplications({ limit: 100 }),
        listEnrollments({ limit: 100 }),
        listVolunteers({ limit: 100 }),
        listDeliveries({ limit: 100 }),
        listRoutes({ limit: 100 }),
      ]);

      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value);
      else Sentry.captureException(summaryRes.reason instanceof Error ? summaryRes.reason : new Error(String(summaryRes.reason)));

      if (appsRes.status === 'fulfilled') setApplications(appsRes.value.applications);
      if (enrollRes.status === 'fulfilled') setEnrollments(enrollRes.value.enrollments);
      if (volRes.status === 'fulfilled') setVolunteers(volRes.value.volunteers);
      if (delRes.status === 'fulfilled') setDeliveries(delRes.value.deliveries);
      if (routeRes.status === 'fulfilled') setRoutes(routeRes.value.routes);

      const failures = [summaryRes, appsRes, enrollRes, volRes, delRes, routeRes].filter(r => r.status === 'rejected');
      if (failures.length > 0) {
        toast.error(t('homeDeliveryManagement.failedToLoadHomeDelivery'));
      }
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReviewApplication = async (status: HomeDeliveryApplicationStatus) => {
    if (!selectedApplication) return;

    try {
      await reviewApplication(selectedApplication.id, clean({
        status,
        ...(reviewNotes ? { review_notes: reviewNotes } : {}),
        denial_reason: status === 'denied' ? denialReason : undefined,
      }));

      toast.success(t('toast.homeDeliveryManagement.applicationStatus', { status: status }));

      // If approved, automatically create enrollment
      if (status === 'approved') {
        await createEnrollment({ application_id: selectedApplication.id });
        toast.success(t('toast.homeDeliveryManagement.enrollmentCreated'));
      }

      setShowReviewModal(false);
      setSelectedApplication(null);
      setReviewNotes('');
      setDenialReason('');
      loadData();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('homeDeliveryManagement.failedToReviewApplication'));
    }
  };

  const handleApproveVolunteer = async (volunteer: DeliveryVolunteer) => {
    try {
      await updateVolunteerStatus(volunteer.id, clean({
        status: 'active',
        background_check_completed: true,
        background_check_date: new Date().toISOString().split('T')[0],
        training_completed: true,
        training_date: new Date().toISOString().split('T')[0],
      }));
      toast.success(t('toast.homeDeliveryManagement.volunteerApproved'));
      loadData();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('homeDeliveryManagement.failedToApproveVolunteer'));
    }
  };

  const handleCreateDelivery = async () => {
    if (!newDeliveryEnrollmentId || !newDeliveryDate) {
      toast.error(t('homeDeliveryManagement.pleaseSelectAPatronAnd'));
      return;
    }

    try {
      await createDelivery({
        enrollment_id: newDeliveryEnrollmentId,
        scheduled_date: newDeliveryDate,
      });
      toast.success(t('toast.homeDeliveryManagement.deliveryScheduled'));
      setShowCreateDeliveryModal(false);
      setNewDeliveryEnrollmentId(null);
      setNewDeliveryDate('');
      loadData();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('homeDeliveryManagement.failedToCreateDelivery'));
    }
  };

  const handleCreateRoute = async () => {
    if (!newRouteName || !newRouteDate) {
      toast.error(t('homeDeliveryManagement.pleaseEnterRouteNameAnd'));
      return;
    }

    try {
      await createRoute({
        name: newRouteName,
        date: newRouteDate,
        ...(newRouteVolunteerId ? { volunteer_id: newRouteVolunteerId } : {}),
      });
      toast.success(t('toast.homeDeliveryManagement.routeCreated'));
      setShowCreateRouteModal(false);
      setNewRouteName('');
      setNewRouteDate('');
      setNewRouteVolunteerId(null);
      loadData();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('homeDeliveryManagement.failedToCreateRoute'));
    }
  };

  const handleLoadPreferences = async (enrollment: HomeDeliveryEnrollment) => {
    setSelectedEnrollmentForPrefs(enrollment);
    setEditPhone(enrollment.contact_phone || '');
    setEditInstructions(enrollment.delivery_instructions || '');
    setPrefsLoading(true);
    try {
      const prefs = await getReadingPreferences(enrollment.id);
      setReadingPrefs(prefs);
    } catch {
      setReadingPrefs(null);
    } finally {
      setPrefsLoading(false);
    }
  };

  const handleSaveContactInfo = async () => {
    if (!selectedEnrollmentForPrefs) return;
    try {
      await updateEnrollment(selectedEnrollmentForPrefs.id, {
        contact_phone: editPhone,
        delivery_instructions: editInstructions,
      });
      toast.success(t('toast.homeDeliveryManagement.contactInfoUpdated'));
      setEditingContactInfo(false);
      loadData();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('homeDeliveryManagement.failedToUpdateContactInfo'));
    }
  };

  const handleUpdateDeliveryStatus = async (delivery: Delivery, status: DeliveryStatus) => {
    try {
      await updateDeliveryStatus(delivery.id, { status });
      toast.success(t('toast.homeDeliveryManagement.deliveryMarkedAsReplace', { replace: status.replace('_', ' ') }));
      loadData();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('homeDeliveryManagement.failedToUpdateDeliveryStatus'));
    }
  };

  const filteredApplications = applications.filter((app) => {
    if (appFilter && app.status !== appFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        app.patron_name?.toLowerCase().includes(query) ||
        app.patron_library_card?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const filteredDeliveries = deliveries.filter((del) => {
    if (deliveryFilter && del.status !== deliveryFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        del.patron_name?.toLowerCase().includes(query) ||
        del.patron_library_card?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: BarChart3 },
    { id: 'applications' as Tab, label: 'Applications', icon: ClipboardList, badge: summary?.pending_applications },
    { id: 'enrollments' as Tab, label: 'Enrollments', icon: Users },
    { id: 'volunteers' as Tab, label: 'Volunteers', icon: Heart },
    { id: 'deliveries' as Tab, label: 'Deliveries', icon: Truck },
    { id: 'routes' as Tab, label: 'Routes', icon: MapPin },
    { id: 'preferences' as Tab, label: 'Patron Prefs', icon: BookOpen },
    { id: 'reports' as Tab, label: 'Reports', icon: BarChart3 },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
      case 'delivered':
      case 'completed':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'pending':
      case 'pending_approval':
      case 'scheduled':
      case 'draft':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
      case 'denied':
      case 'terminated':
      case 'cancelled':
      case 'delivery_failed':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      case 'paused':
      case 'under_review':
      case 'items_selected':
      case 'packed':
      case 'in_progress':
        return 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light';
      case 'out_for_delivery':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin motion-reduce:animate-none text-amber-600" />
      </div>
    );
  }

  return (

    <StaffLayout title="Home Delivery Service" subtitle={t('homeDeliveryManagement.managePatronApplicationsVolunteersAnd')}>    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center gap-3">
              <Home className="w-8 h-8 text-amber-600" />
              <div></div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-b-2 border-amber-600'
                    : 'text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.badge ? (
                  <span className="ml-1 px-2 py-0.5 text-xs bg-red-500 text-white rounded-full">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (summary ? (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Active Patrons</p>
                    <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">{summary.active_enrolled_patrons}</p>
                  </div>
                  <Users className="w-10 h-10 text-amber-500" />
                </div>
              </div>

              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Pending Applications</p>
                    <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">{summary.pending_applications}</p>
                  </div>
                  <ClipboardList className="w-10 h-10 text-yellow-500" />
                </div>
              </div>

              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Active Volunteers</p>
                    <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">{summary.active_volunteers}</p>
                  </div>
                  <Heart className="w-10 h-10 text-red-500" />
                </div>
              </div>

              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Deliveries This Month</p>
                    <p className="text-3xl font-bold text-earth-900 dark:text-earth-50">{summary.total_deliveries_this_month}</p>
                  </div>
                  <Truck className="w-10 h-10 text-green-500" />
                </div>
              </div>
            </div>

            {/* Secondary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center gap-3">
                  <Package className="w-8 h-8 text-earth-600" />
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{t('homeDeliveryManagement.itemsDeliveredThisMonth')}</p>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-50">{summary.total_items_delivered_this_month}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center gap-3">
                  <Star className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">Average Rating</p>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-50">
                      {summary.average_delivery_rating?.toFixed(1) || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-purple-500" />
                  <div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{t('homeDeliveryManagement.volunteerHoursThisMonth')}</p>
                    <p className="text-2xl font-bold text-earth-900 dark:text-earth-50">{summary.total_volunteer_hours_this_month.toFixed(1)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setActiveTab('applications')}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
                >
                  <ClipboardList className="w-4 h-4" />
                  Review Applications
                </button>
                <button
                  onClick={() => setShowCreateDeliveryModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  <Plus className="w-4 h-4" />
                  Schedule Delivery
                </button>
                <button
                  onClick={() => setShowCreateRouteModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
                >
                  <MapPin className="w-4 h-4" />
                  Create Route
                </button>
              </div>
            </div>

            {/* Links to dedicated pages */}
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Dedicated Management Pages</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link
                  to="/staff/home-delivery/deliveries"
                  className="flex items-center justify-between p-4 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Truck className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="font-medium text-earth-900 dark:text-earth-50">Delivery Management</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">{t('homeDeliveryManagement.dayScheduleRoutesTracking')}</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-earth-600 dark:text-earth-300" />
                </Link>
                <Link
                  to="/staff/home-delivery/volunteers"
                  className="flex items-center justify-between p-4 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Heart className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="font-medium text-earth-900 dark:text-earth-50">Volunteer Coordination</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">Roster, schedules, hours</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-earth-600 dark:text-earth-300" />
                </Link>
                <Link
                  to="/staff/home-delivery/reports"
                  className="flex items-center justify-between p-4 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <BarChart3 className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="font-medium text-earth-900 dark:text-earth-50">Reports & Analytics</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">Stats, satisfaction, exports</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-earth-600 dark:text-earth-300" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-8 text-center">
              <BarChart3 className="w-12 h-12 text-earth-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-2">Dashboard Unavailable</h3>
              <p className="text-earth-600 dark:text-earth-300 mb-4">Summary data could not be loaded. Other tabs are still available.</p>
              <button onClick={loadData} className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700">
                Retry
              </button>
            </div>
          </div>
        ))}

        {/* Applications Tab */}
        {activeTab === 'applications' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-600 dark:text-earth-300" />
                  <input
                    type="text"
                    placeholder={t('placeholder.homeDeliveryManagement.searchPatrons')}
                    aria-label={t('aria.homeDeliveryManagement.searchPatrons')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <select
                  value={appFilter}
                  onChange={(e) => setAppFilter(e.target.value as HomeDeliveryApplicationStatus | '')}
                  className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="denied">Denied</option>
                  <option value="waitlisted">Waitlisted</option>
                </select>
              </div>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-earth-200 dark:divide-earth-700">
                <thead className="bg-earth-50 dark:bg-earth-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Patron</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Submitted</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Frequency</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-earth-900 dark:text-earth-50">{app.patron_name}</p>
                          <p className="text-sm text-earth-600 dark:text-earth-300">{app.patron_library_card}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(app.status)}`}>
                          {app.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300">
                        {new Date(app.submitted_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300 capitalize">
                        {app.preferred_frequency.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-4">
                        {app.status === 'pending' && (
                          <button
                            onClick={() => {
                              setSelectedApplication(app);
                              setShowReviewModal(true);
                            }}
                            className="text-amber-600 hover:text-amber-800 dark:text-amber-300 font-medium text-sm"
                          >
                            Review
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredApplications.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-earth-600 dark:text-earth-300">
                        No applications found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Enrollments Tab */}
        {activeTab === 'enrollments' && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-600 dark:text-earth-300" />
                <input
                  type="text"
                  placeholder={t('placeholder.homeDeliveryManagement.searchPatrons')}
                  aria-label={t('aria.homeDeliveryManagement.searchPatrons')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {enrollments.map((enrollment) => (
                <div key={enrollment.id} className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-earth-900 dark:text-earth-50">{enrollment.patron_name}</h3>
                      <p className="text-sm text-earth-600 dark:text-earth-300">{enrollment.patron_library_card}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(enrollment.status)}`}>
                      {enrollment.status}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                      <Calendar className="w-4 h-4" />
                      <span className="capitalize">{enrollment.delivery_frequency.replace('_', ' ')} delivery</span>
                    </div>
                    <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                      <Phone className="w-4 h-4" />
                      <span>{enrollment.contact_phone}</span>
                    </div>
                    {enrollment.assigned_volunteer_name && (
                      <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                        <UserCheck className="w-4 h-4" />
                        <span>{enrollment.assigned_volunteer_name}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                      <Truck className="w-4 h-4" />
                      <span>{enrollment.total_deliveries} total deliveries</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t flex justify-between items-center">
                    <span className="text-xs text-earth-600 dark:text-earth-300">
                      Next: {enrollment.next_scheduled_delivery || 'Not scheduled'}
                    </span>
                    <button
                      onClick={() => {
                        setNewDeliveryEnrollmentId(enrollment.id);
                        setShowCreateDeliveryModal(true);
                      }}
                      className="text-amber-600 hover:text-amber-800 dark:text-amber-300 text-sm font-medium"
                    >
                      Schedule Delivery
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Volunteers Tab */}
        {activeTab === 'volunteers' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-earth-200 dark:divide-earth-700">
                <thead className="bg-earth-50 dark:bg-earth-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Volunteer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Recognition</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Deliveries</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Hours</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                  {volunteers.map((volunteer) => (
                    <tr key={volunteer.id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-earth-900 dark:text-earth-50">{volunteer.user_name}</p>
                          <p className="text-sm text-earth-600 dark:text-earth-300">{volunteer.user_email}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(volunteer.status)}`}>
                          {volunteer.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="capitalize text-sm">{volunteer.recognition_level}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300">{volunteer.total_deliveries}</td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300">{volunteer.total_volunteer_hours.toFixed(1)}</td>
                      <td className="px-6 py-4">
                        {volunteer.status === 'pending_approval' && (
                          <button
                            onClick={() => handleApproveVolunteer(volunteer)}
                            className="text-green-600 hover:text-green-800 dark:text-green-300 font-medium text-sm"
                          >
                            Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Deliveries Tab */}
        {activeTab === 'deliveries' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-600 dark:text-earth-300" />
                  <input
                    type="text"
                    placeholder={t('placeholder.homeDeliveryManagement.searchPatrons')}
                    aria-label={t('aria.homeDeliveryManagement.searchPatrons')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <select
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value as DeliveryStatus | '')}
                  className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">All Statuses</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="items_selected">Items Selected</option>
                  <option value="packed">Packed</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>
              <button
                onClick={() => setShowCreateDeliveryModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
              >
                <Plus className="w-4 h-4" />
                Schedule Delivery
              </button>
            </div>

            <div className="bg-white dark:bg-earth-800 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-earth-200 dark:divide-earth-700">
                <thead className="bg-earth-50 dark:bg-earth-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Patron</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Scheduled</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Items</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Route</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                  {filteredDeliveries.map((delivery) => (
                    <tr key={delivery.id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-earth-900 dark:text-earth-50">{delivery.patron_name}</p>
                          <p className="text-sm text-earth-600 dark:text-earth-300">{delivery.patron_library_card}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(delivery.status)}`}>
                          {delivery.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300">
                        {new Date(delivery.scheduled_date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300">{delivery.items_count}</td>
                      <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-300">{delivery.route_name || '-'}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {delivery.status === 'scheduled' && (
                            <button
                              onClick={() => handleUpdateDeliveryStatus(delivery, 'items_selected')}
                              className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:text-lsc-orange-light text-sm"
                            >
                              Select Items
                            </button>
                          )}
                          {delivery.status === 'items_selected' && (
                            <button
                              onClick={() => handleUpdateDeliveryStatus(delivery, 'packed')}
                              className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:text-lsc-orange-light text-sm"
                            >
                              Pack
                            </button>
                          )}
                          {delivery.status === 'packed' && (
                            <button
                              onClick={() => handleUpdateDeliveryStatus(delivery, 'out_for_delivery')}
                              className="text-purple-600 hover:text-purple-800 dark:text-purple-300 text-sm"
                            >
                              Dispatch
                            </button>
                          )}
                          {delivery.status === 'out_for_delivery' && (
                            <button
                              onClick={() => handleUpdateDeliveryStatus(delivery, 'delivered')}
                              className="text-green-600 hover:text-green-800 dark:text-green-300 text-sm"
                            >
                              Mark Delivered
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredDeliveries.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-earth-600 dark:text-earth-300">
                        No deliveries found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Routes Tab */}
        {activeTab === 'routes' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setShowCreateRouteModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
              >
                <Plus className="w-4 h-4" />
                Create Route
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {routes.map((route) => (
                <div key={route.id} className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-earth-900 dark:text-earth-50">{route.name}</h3>
                      <p className="text-sm text-earth-600 dark:text-earth-300">{new Date(route.date).toLocaleDateString()}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(route.status)}`}>
                      {route.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    {route.volunteer_name && (
                      <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                        <UserCheck className="w-4 h-4" />
                        <span>{route.volunteer_name}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                      <Truck className="w-4 h-4" />
                      <span>
                        {route.completed_stops}/{route.total_stops} stops completed
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                      <Package className="w-4 h-4" />
                      <span>{route.total_items} total items</span>
                    </div>
                    {route.estimated_duration_minutes && (
                      <div className="flex items-center gap-2 text-earth-600 dark:text-earth-300">
                        <Clock className="w-4 h-4" />
                        <span>{route.estimated_duration_minutes} min estimated</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Patron Preferences Tab */}
        {activeTab === 'preferences' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-4">
              <h3 className="text-lg font-semibold mb-2">{t('homeDeliveryManagement.patronReadingPreferencesAmpContact')}</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                Select an enrolled patron to view and manage their reading preferences and delivery contact information.
              </p>
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-earth-700 dark:text-earth-200">Select Patron:</label>
                <select
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const enrollment = enrollments.find((en) => en.id === id);
                    if (enrollment) handleLoadPreferences(enrollment);
                  }}
                  className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Select patron --</option>
                  {enrollments.filter((en) => en.status === 'active').map((en) => (
                    <option key={en.id} value={en.id}>{en.patron_name}</option>
                  ))}
                </select>
              </div>
            </div>

            {selectedEnrollmentForPrefs && (
              <div className="grid md:grid-cols-2 gap-4">
                {/* Contact information */}
                <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-earth-900 dark:text-earth-50">{t('homeDeliveryManagement.contactAmpDeliveryInfo')}</h4>
                    {!editingContactInfo ? (
                      <button
                        onClick={() => setEditingContactInfo(true)}
                        className="text-sm text-amber-600 hover:text-amber-800 dark:text-amber-300"
                      >
                        Edit
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveContactInfo}
                          className="text-sm text-green-600 hover:text-green-800 dark:text-green-300 font-medium"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingContactInfo(false)}
                          className="text-sm text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs text-earth-600 dark:text-earth-300 mb-1">Phone Number</label>
                      {editingContactInfo ? (
                        <input
                          type="tel"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      ) : (
                        <p className="text-earth-900 dark:text-earth-50">{selectedEnrollmentForPrefs.contact_phone || '—'}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs text-earth-600 dark:text-earth-300 mb-1">Delivery Instructions</label>
                      {editingContactInfo ? (
                        <textarea
                          value={editInstructions}
                          onChange={(e) => setEditInstructions(e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                          placeholder={t('placeholder.homeDeliveryManagement.egLeaveAtBack')}
                        />
                      ) : (
                        <p className="text-earth-700 dark:text-earth-200 text-sm">{selectedEnrollmentForPrefs.delivery_instructions || 'None specified'}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs text-earth-600 dark:text-earth-300 mb-1">Delivery Frequency</label>
                      <p className="text-earth-900 dark:text-earth-50 capitalize">{selectedEnrollmentForPrefs.delivery_frequency.replace('_', ' ')}</p>
                    </div>
                    {selectedEnrollmentForPrefs.alternate_contact_name && (
                      <div>
                        <label className="block text-xs text-earth-600 dark:text-earth-300 mb-1">Emergency / Alternate Contact</label>
                        <p className="text-earth-900 dark:text-earth-50">{selectedEnrollmentForPrefs.alternate_contact_name}</p>
                        <p className="text-sm text-earth-600 dark:text-earth-300">{selectedEnrollmentForPrefs.alternate_contact_phone}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Reading preferences */}
                <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
                  <h4 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Reading Preferences</h4>
                  {prefsLoading ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-5 h-5 motion-safe:animate-spin text-amber-600" />
                    </div>
                  ) : readingPrefs ? (
                    <div className="space-y-3 text-sm">
                      {readingPrefs.preferred_genres.length > 0 && (
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Preferred Genres</p>
                          <div className="flex flex-wrap gap-1">
                            {readingPrefs.preferred_genres.map((g) => (
                              <span key={g} className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 rounded text-xs">{g}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {readingPrefs.excluded_genres.length > 0 && (
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Excluded Genres</p>
                          <div className="flex flex-wrap gap-1">
                            {readingPrefs.excluded_genres.map((g) => (
                              <span key={g} className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 rounded text-xs">{g}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {readingPrefs.favorite_authors.length > 0 && (
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Favorite Authors</p>
                          <p className="text-earth-700 dark:text-earth-200">{readingPrefs.favorite_authors.join(', ')}</p>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Format Preferences</p>
                          <p className="text-earth-700 dark:text-earth-200">{readingPrefs.format_preferences.join(', ') || '—'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Content Rating</p>
                          <p className="text-earth-700 dark:text-earth-200 capitalize">{readingPrefs.content_rating}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {readingPrefs.prefers_large_print && (
                          <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light rounded text-xs">Large Print</span>
                        )}
                        {readingPrefs.prefers_audiobooks && (
                          <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light rounded text-xs">Audiobooks</span>
                        )}
                        {readingPrefs.prefers_short_books && (
                          <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light rounded text-xs">Short Books</span>
                        )}
                      </div>
                      {readingPrefs.current_series.length > 0 && (
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Current Series</p>
                          {readingPrefs.current_series.map((s, i) => (
                            <div key={i} className="text-xs text-earth-700 dark:text-earth-200">
                              <span className="font-medium">{s.series_name}</span>
                              {s.last_read_book && <span className="text-earth-600 dark:text-earth-300"> — last read: {s.last_read_book}</span>}
                              {s.next_book && <span className="text-green-700 dark:text-green-300"> → next: {s.next_book}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                      {readingPrefs.notes && (
                        <div>
                          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Notes</p>
                          <p className="text-earth-700 dark:text-earth-200 italic">{readingPrefs.notes}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-earth-600 dark:text-earth-300">{t('homeDeliveryManagement.noReadingPreferencesSetFor')}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">{t('homeDeliveryManagement.homeDeliveryServiceReports')}</h3>
            <p className="text-earth-600 dark:text-earth-300 mb-4">
              View detailed analytics, satisfaction metrics, and data exports on the dedicated reports page.
            </p>
            <Link
              to="/staff/home-delivery/reports"
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
            >
              <BarChart3 className="w-4 h-4" />
              Open Full Reports Dashboard
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Review Application Modal */}
      {showReviewModal && selectedApplication && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">Review Application</h2>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-300">Patron</p>
                  <p className="font-medium">{selectedApplication.patron_name}</p>
                </div>

                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-300">Reason for Service</p>
                  <p className="text-earth-700 dark:text-earth-200">{selectedApplication.reason}</p>
                </div>

                <div>
                  <p className="text-sm text-earth-600 dark:text-earth-300">Delivery Address</p>
                  <p className="text-earth-700 dark:text-earth-200">{selectedApplication.delivery_address}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Review Notes</label>
                  <textarea
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder={t('placeholder.staff.optionalNotes')}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">{t('homeDeliveryManagement.denialReasonIfDenying')}</label>
                  <textarea
                    value={denialReason}
                    onChange={(e) => setDenialReason(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder={t('placeholder.homeDeliveryManagement.requiredIfDenying')}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-100"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleReviewApplication('denied')}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Deny
                </button>
                <button
                  onClick={() => handleReviewApplication('approved')}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Approve & Enroll
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Delivery Modal */}
      {showCreateDeliveryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">Schedule Delivery</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Patron</label>
                  <select
                    value={newDeliveryEnrollmentId || ''}
                    onChange={(e) => setNewDeliveryEnrollmentId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">Select patron...</option>
                    {enrollments
                      .filter((e) => e.status === 'active')
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.patron_name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={newDeliveryDate}
                    onChange={(e) => setNewDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowCreateDeliveryModal(false)}
                  className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateDelivery}
                  className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
                >
                  Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Route Modal */}
      {showCreateRouteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">Create Route</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Route Name</label>
                  <input
                    type="text"
                    value={newRouteName}
                    onChange={(e) => setNewRouteName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder={t('placeholder.homeDeliveryManagement.egNorthSideRoute')}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Date</label>
                  <input
                    type="date"
                    value={newRouteDate}
                    onChange={(e) => setNewRouteDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Assigned Volunteer (optional)</label>
                  <select
                    value={newRouteVolunteerId || ''}
                    onChange={(e) => setNewRouteVolunteerId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">No volunteer assigned</option>
                    {volunteers
                      .filter((v) => v.status === 'active')
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.user_name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowCreateRouteModal(false)}
                  className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateRoute}
                  className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
                >
                  Create Route
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  </StaffLayout>
  );
}
