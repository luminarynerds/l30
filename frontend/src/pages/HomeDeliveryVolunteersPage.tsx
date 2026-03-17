import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { StaffLayout } from '../components/staff/StaffLayout';
import {
  Users,
  Heart,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  X,
  Eye,
  Shield,
  Truck,
  Star,
  Award,
  Phone,
  AlertTriangle,
  Settings,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  listVolunteers,
  getVolunteer,
  updateVolunteerStatus,
  updateVolunteer,
  getVolunteerHours,
  logVolunteerHours,
  verifyVolunteerHours,
  getVolunteerSchedule,
  createScheduleEntry,
  deleteScheduleEntry,
  listRoutes,
  DeliveryVolunteer,
  VolunteerStatus,
  VolunteerHourLog,
  VolunteerSchedule,
} from '../api/homeDeliveryApi';
import { useTranslation } from '@/i18n'

type Tab = 'roster' | 'availability' | 'hours';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const RECOGNITION_COLORS: Record<string, string> = {
  bronze: 'text-amber-700 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30',
  silver: 'text-earth-700 bg-earth-100 dark:text-earth-300 dark:bg-earth-800',
  gold: 'text-yellow-700 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/30',
  platinum: 'text-brand-accent bg-earth-100 dark:text-brand-accent-light dark:bg-earth-800/30',
  champion: 'text-purple-700 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/30',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  inactive: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
  on_leave: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  pending_approval: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light',
  terminated: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

function formatDate(d: string): string {
  const { t } = useTranslation()
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function VolunteerStatusBadge({ status }: { status: VolunteerStatus }) {
  const label = status.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[status] ?? 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100'}`}>
      {label}
    </span>
  );
}

function RecognitionBadge({ level }: { level: string }) {
  if (!level || level === 'none') return null;
  const colorClass = RECOGNITION_COLORS[level.toLowerCase()] ?? RECOGNITION_COLORS.bronze;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
      <Award className="w-3 h-3" />
      {level.charAt(0).toUpperCase() + level.slice(1)}
    </span>
  );
}

export default function HomeDeliveryVolunteersPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('roster');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VolunteerStatus | ''>('');
  const [availableOnDate, setAvailableOnDate] = useState('');

  // Detail / modal states
  const [selectedVolunteer, setSelectedVolunteer] = useState<DeliveryVolunteer | null>(null);
  const [showVolunteerDetail, setShowVolunteerDetail] = useState(false);
  const [showHoursModal, setShowHoursModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // Hours log form
  const [hoursVolunteerId, setHoursVolunteerId] = useState<number | null>(null);
  const [hoursDate, setHoursDate] = useState('');
  const [hoursCount, setHoursCount] = useState('');
  const [hoursActivityType, setHoursActivityType] = useState('delivery');
  const [hoursNotes, setHoursNotes] = useState('');

  // Status update form
  const [statusVolunteerId, setStatusVolunteerId] = useState<number | null>(null);
  const [newStatus, setNewStatus] = useState<VolunteerStatus>('active');
  const [bgCheckCompleted, setBgCheckCompleted] = useState(false);
  const [bgCheckDate, setBgCheckDate] = useState('');
  const [bgCheckExpiry, setBgCheckExpiry] = useState('');
  const [trainingCompleted, setTrainingCompleted] = useState(false);
  const [trainingDate, setTrainingDate] = useState('');

  // Schedule entry form
  const [scheduleVolunteerId, setScheduleVolunteerId] = useState<number | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleIsAvailable, setScheduleIsAvailable] = useState(true);
  const [scheduleStartTime, setScheduleStartTime] = useState('');
  const [scheduleEndTime, setScheduleEndTime] = useState('');
  const [scheduleMaxDeliveries, setScheduleMaxDeliveries] = useState('');

  // Queries
  const { data: volunteersData, isLoading: volunteersLoading, refetch } = useQuery({
    queryKey: ['home-delivery-volunteers', statusFilter, searchQuery, availableOnDate],
    queryFn: () => listVolunteers({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(searchQuery ? { search: searchQuery } : {}),
      ...(availableOnDate ? { available_on: availableOnDate } : {}),
      limit: 100,
    }),
    enabled: !!token,
  });

  const { data: volunteerDetail } = useQuery({
    queryKey: ['home-delivery-volunteer-detail', selectedVolunteer?.id],
    queryFn: () => getVolunteer(selectedVolunteer!.id),
    enabled: !!selectedVolunteer?.id && showVolunteerDetail,
  });

  const { data: hoursData } = useQuery({
    queryKey: ['home-delivery-volunteer-hours', hoursVolunteerId],
    queryFn: () => getVolunteerHours(hoursVolunteerId!),
    enabled: !!hoursVolunteerId,
  });

  const { data: scheduleData } = useQuery({
    queryKey: ['home-delivery-volunteer-schedule', scheduleVolunteerId],
    queryFn: () => getVolunteerSchedule(scheduleVolunteerId!, {
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    }),
    enabled: !!scheduleVolunteerId,
  });

  // Mutations
  const updateStatusMutation = useMutation({
    mutationFn: () => updateVolunteerStatus(statusVolunteerId!, {
      status: newStatus,
      ...(bgCheckCompleted ? { background_check_completed: true } : {}),
      ...(bgCheckDate ? { background_check_date: bgCheckDate } : {}),
      ...(bgCheckExpiry ? { background_check_expiry: bgCheckExpiry } : {}),
      ...(trainingCompleted ? { training_completed: true } : {}),
      ...(trainingDate ? { training_date: trainingDate } : {}),
    }),
    onSuccess: () => {
      toast.success('Volunteer status updated');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-volunteers'] });
      setShowStatusModal(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const logHoursMutation = useMutation({
    mutationFn: () => logVolunteerHours(hoursVolunteerId!, {
      date: hoursDate,
      hours: parseFloat(hoursCount),
      activity_type: hoursActivityType,
      ...(hoursNotes ? { notes: hoursNotes } : {}),
    }),
    onSuccess: () => {
      toast.success('Hours logged successfully');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-volunteer-hours', hoursVolunteerId] });
      setHoursDate('');
      setHoursCount('');
      setHoursNotes('');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const verifyHoursMutation = useMutation({
    mutationFn: (logId: number) => verifyVolunteerHours(logId),
    onSuccess: () => {
      toast.success('Hours verified');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-volunteer-hours'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createScheduleMutation = useMutation({
    mutationFn: () => createScheduleEntry(scheduleVolunteerId!, {
      date: scheduleDate,
      is_available: scheduleIsAvailable,
      ...(scheduleStartTime ? { start_time: scheduleStartTime } : {}),
      ...(scheduleEndTime ? { end_time: scheduleEndTime } : {}),
      ...(scheduleMaxDeliveries ? { max_deliveries: parseInt(scheduleMaxDeliveries) } : {}),
    }),
    onSuccess: () => {
      toast.success('Schedule entry created');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-volunteer-schedule'] });
      setScheduleDate('');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: ({ volunteerId, date }: { volunteerId: number; date: string }) =>
      deleteScheduleEntry(volunteerId, date),
    onSuccess: () => {
      toast.success('Schedule entry removed');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-volunteer-schedule'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openHoursModal = (volunteer: DeliveryVolunteer) => {
    setHoursVolunteerId(volunteer.id);
    setShowHoursModal(true);
  };

  const openStatusModal = (volunteer: DeliveryVolunteer) => {
    setStatusVolunteerId(volunteer.id);
    setNewStatus(volunteer.status);
    setBgCheckCompleted(volunteer.background_check_completed);
    setBgCheckDate(volunteer.background_check_date ?? '');
    setBgCheckExpiry(volunteer.background_check_expiry ?? '');
    setTrainingCompleted(volunteer.training_completed);
    setTrainingDate(volunteer.training_date ?? '');
    setShowStatusModal(true);
  };

  const openScheduleModal = (volunteer: DeliveryVolunteer) => {
    setScheduleVolunteerId(volunteer.id);
    setShowScheduleModal(true);
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    );
  }

  if (!user || user.role === 'PATRON') return <></>;

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'roster', label: 'Volunteer Roster', icon: <Users className="w-4 h-4" /> },
    { id: 'availability', label: 'Availability', icon: <Calendar className="w-4 h-4" /> },
    { id: 'hours', label: 'Hours Log', icon: <Clock className="w-4 h-4" /> },
  ];

  const volunteers = volunteersData?.volunteers ?? [];

  return (
    <StaffLayout title="Home Delivery Volunteers">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
                <Heart className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Volunteer Coordination
                </h1>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  Manage volunteers, schedules, and hours
                </p>
              </div>
            </div>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-brand-cream dark:bg-earth-800 hover:bg-brand-border dark:hover:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Volunteers',
                count: volunteersData?.total ?? 0,
                color: 'text-brand-dark dark:text-brand-cream',
                icon: <Users className="w-6 h-6 text-brand-accent" />,
              },
              {
                label: 'Active',
                count: volunteers.filter((v) => v.status === 'active').length,
                color: 'text-green-700 dark:text-green-400',
                icon: <CheckCircle className="w-6 h-6 text-green-500" />,
              },
              {
                label: 'Pending Approval',
                count: volunteers.filter((v) => v.status === 'pending_approval').length,
                color: 'text-brand-accent dark:text-brand-accent-light',
                icon: <AlertTriangle className="w-6 h-6 text-earth-500" />,
              },
              {
                label: 'On Leave',
                count: volunteers.filter((v) => v.status === 'on_leave').length,
                color: 'text-yellow-700 dark:text-yellow-400',
                icon: <Clock className="w-6 h-6 text-yellow-500" />,
              },
            ].map((stat) => (
              <div key={stat.label} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  {stat.icon}
                  <div>
                    <p className={`text-2xl font-bold ${stat.color}`}>{stat.count}</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{stat.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="border-b border-brand-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-brand-accent text-brand-accent dark:text-brand-accent-light'
                      : 'border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream'
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Volunteer Roster Tab */}
          {activeTab === 'roster' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative flex-1 min-w-48">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/40 dark:text-brand-cream/40" />
                  <input
                    type="text"
                    placeholder="Search volunteers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search volunteers"
                    className="w-full pl-10 pr-4 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as VolunteerStatus | '')}
                  aria-label={t('homeDeliveryVolunteers.filterVolunteersByStatus')}
                  className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="pending_approval">Pending Approval</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>

              {volunteersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : volunteers.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {volunteers.map((volunteer) => (
                    <div
                      key={volunteer.id}
                      className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{volunteer.user_name}</h3>
                          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{volunteer.user_email}</p>
                        </div>
                        <VolunteerStatusBadge status={volunteer.status} />
                      </div>

                      <div className="space-y-2 text-sm mb-3">
                        <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{volunteer.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70">
                          <Truck className="w-3.5 h-3.5" />
                          <span>{volunteer.total_deliveries} deliveries</span>
                        </div>
                        <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{volunteer.total_volunteer_hours}h total</span>
                        </div>
                        {volunteer.available_days.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {volunteer.available_days.map((day) => (
                              <span
                                key={day}
                                className="px-1.5 py-0.5 bg-brand-cream dark:bg-earth-700 text-xs rounded text-brand-dark/70 dark:text-brand-cream/70"
                              >
                                {day.slice(0, 3)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mb-3">
                        <RecognitionBadge level={volunteer.recognition_level} />
                        {volunteer.background_check_completed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            <Shield className="w-3 h-3" /> BG Check
                          </span>
                        )}
                        {volunteer.training_completed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-earth-100 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light">
                            <CheckCircle className="w-3 h-3" /> Trained
                          </span>
                        )}
                      </div>

                      {volunteer.status === 'pending_approval' && (
                        <div className="p-2 mb-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded text-xs text-yellow-800 dark:text-yellow-300">
                          Awaiting background check and approval
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-brand-border dark:border-earth-700">
                        <button
                          onClick={() => { setSelectedVolunteer(volunteer); setShowVolunteerDetail(true); }}
                          className="flex items-center gap-1 px-2 py-1 text-xs border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded hover:bg-brand-cream dark:hover:bg-earth-700"
                        >
                          <Eye className="w-3 h-3" /> View
                        </button>
                        <button
                          onClick={() => openStatusModal(volunteer)}
                          className="flex items-center gap-1 px-2 py-1 text-xs border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded hover:bg-brand-cream dark:hover:bg-earth-700"
                        >
                          <Settings className="w-3 h-3" /> Status
                        </button>
                        <button
                          onClick={() => openScheduleModal(volunteer)}
                          className="flex items-center gap-1 px-2 py-1 text-xs border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded hover:bg-brand-cream dark:hover:bg-earth-700"
                        >
                          <Calendar className="w-3 h-3" /> Schedule
                        </button>
                        <button
                          onClick={() => openHoursModal(volunteer)}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-brand-accent hover:bg-brand-accent/90 text-white rounded"
                        >
                          <Clock className="w-3 h-3" /> Hours
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No volunteers found</p>
                </div>
              )}
            </div>
          )}

          {/* Availability Tab */}
          {activeTab === 'availability' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Find available on date:
                  </label>
                  <input
                    type="date"
                    value={availableOnDate}
                    onChange={(e) => setAvailableOnDate(e.target.value)}
                    className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
                {availableOnDate && (
                  <button
                    onClick={() => setAvailableOnDate('')}
                    className="mt-6 px-3 py-2 text-sm text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream"
                  >
                    Clear filter
                  </button>
                )}
              </div>

              {/* Weekly availability grid */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{t('homeDeliveryVolunteers.volunteerAvailabilityByDay')}</h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{t('homeDeliveryVolunteers.basedOnEachVolunteerS')}</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                        <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Volunteer</th>
                        {DAYS_OF_WEEK.map((day) => (
                          <th key={day} className="px-2 py-3 font-medium text-center text-brand-dark/70 dark:text-brand-cream/70">
                            {day.slice(0, 3)}
                          </th>
                        ))}
                        <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Time Window</th>
                        <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Max/Week</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                      {volunteers
                        .filter((v) => v.status === 'active')
                        .map((volunteer) => (
                          <tr key={volunteer.id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30">
                            <td className="px-4 py-2">
                              <div>
                                <p className="font-medium text-brand-dark dark:text-brand-cream">{volunteer.user_name}</p>
                                {volunteer.assigned_patrons_count !== undefined && (
                                  <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                                    {volunteer.assigned_patrons_count} patron{volunteer.assigned_patrons_count !== 1 ? 's' : ''}
                                  </p>
                                )}
                              </div>
                            </td>
                            {DAYS_OF_WEEK.map((day) => (
                              <td key={day} className="px-2 py-2 text-center">
                                {volunteer.available_days.includes(day) ? (
                                  <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-brand-border dark:text-earth-700 mx-auto" />
                                )}
                              </td>
                            ))}
                            <td className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70">
                              {volunteer.available_time_start && volunteer.available_time_end
                                ? `${volunteer.available_time_start} – ${volunteer.available_time_end}`
                                : volunteer.available_time_start || '—'}
                            </td>
                            <td className="px-4 py-2 text-center text-brand-dark/70 dark:text-brand-cream/70">
                              {volunteer.max_deliveries_per_week}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {volunteers.filter((v) => v.status === 'active').length === 0 && (
                    <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/80">
                      No active volunteers
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Hours Log Tab */}
          {activeTab === 'hours' && (
            <div className="space-y-4">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Log Volunteer Hours</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Volunteer</label>
                    <select
                      value={hoursVolunteerId ?? ''}
                      onChange={(e) => setHoursVolunteerId(Number(e.target.value) || null)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    >
                      <option value="">Select volunteer...</option>
                      {volunteers.filter((v) => v.status === 'active').map((v) => (
                        <option key={v.id} value={v.id}>{v.user_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Date</label>
                    <input
                      type="date"
                      value={hoursDate}
                      onChange={(e) => setHoursDate(e.target.value)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Hours</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="24"
                      value={hoursCount}
                      onChange={(e) => setHoursCount(e.target.value)}
                      placeholder="e.g. 2.5"
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Activity Type</label>
                    <select
                      value={hoursActivityType}
                      onChange={(e) => setHoursActivityType(e.target.value)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    >
                      <option value="delivery">Delivery</option>
                      <option value="packing">Packing</option>
                      <option value="training">Training</option>
                      <option value="item_selection">Item Selection</option>
                      <option value="admin">Admin</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="mt-3">
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Notes</label>
                  <input
                    type="text"
                    value={hoursNotes}
                    onChange={(e) => setHoursNotes(e.target.value)}
                    placeholder="Optional notes..."
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => {
                      if (!hoursVolunteerId || !hoursDate || !hoursCount) {
                        toast.error(t('homeDeliveryVolunteers.pleaseFillInAllRequired'));
                        return;
                      }
                      logHoursMutation.mutate();
                    }}
                    disabled={logHoursMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm font-medium"
                  >
                    {logHoursMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    <Plus className="w-4 h-4" />
                    Log Hours
                  </button>
                </div>
              </div>

              {/* Hours breakdown by volunteer */}
              {hoursVolunteerId && hoursData && (
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                  <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                        Hours for {volunteers.find((v) => v.id === hoursVolunteerId)?.user_name}
                      </h3>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        Total: <span className="font-bold text-brand-accent">{hoursData.total_hours}h</span>
                      </p>
                    </div>
                  </div>
                  {hoursData.logs.length === 0 ? (
                    <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/80">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>{t('homeDeliveryVolunteers.noHoursLoggedYet')}</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                            <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Date</th>
                            <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Hours</th>
                            <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Activity</th>
                            <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Notes</th>
                            <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Verified</th>
                            <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                          {hoursData.logs.map((log) => (
                            <tr key={log.id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30">
                              <td className="px-4 py-2 text-brand-dark dark:text-brand-cream">{formatDate(log.date)}</td>
                              <td className="px-4 py-2 font-medium text-brand-dark dark:text-brand-cream">{log.hours}h</td>
                              <td className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 capitalize">
                                {log.activity_type.replace(/_/g, ' ')}
                              </td>
                              <td className="px-4 py-2 text-brand-dark/60 dark:text-brand-cream/70">{log.notes ?? '—'}</td>
                              <td className="px-4 py-2">
                                {log.verified ? (
                                  <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 text-xs">
                                    <CheckCircle className="w-3.5 h-3.5" /> Verified
                                  </span>
                                ) : (
                                  <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">Unverified</span>
                                )}
                              </td>
                              <td className="px-4 py-2">
                                {!log.verified && (
                                  <button
                                    onClick={() => verifyHoursMutation.mutate(log.id)}
                                    disabled={verifyHoursMutation.isPending}
                                    className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                                  >
                                    Verify
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* All volunteers hours summary */}
              {!hoursVolunteerId && (
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                  <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Volunteer Hours Summary</h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{t('homeDeliveryVolunteers.selectAVolunteerAboveTo')}</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Volunteer</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Status</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Total Hours</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Total Deliveries</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Recognition</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {volunteers.map((volunteer) => (
                          <tr key={volunteer.id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30">
                            <td className="px-4 py-3">
                              <p className="font-medium text-brand-dark dark:text-brand-cream">{volunteer.user_name}</p>
                            </td>
                            <td className="px-4 py-3">
                              <VolunteerStatusBadge status={volunteer.status} />
                            </td>
                            <td className="px-4 py-3 font-medium text-brand-dark dark:text-brand-cream">
                              {volunteer.total_volunteer_hours}h
                            </td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">
                              {volunteer.total_deliveries}
                            </td>
                            <td className="px-4 py-3">
                              <RecognitionBadge level={volunteer.recognition_level} />
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => { setHoursVolunteerId(volunteer.id); }}
                                className="px-2 py-1 text-xs bg-brand-accent hover:bg-brand-accent/90 text-white rounded"
                              >
                                View Hours
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {volunteers.length === 0 && (
                      <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/80">No volunteers found</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        {/* end content */}

      {/* Volunteer Detail Modal */}
      {showVolunteerDetail && selectedVolunteer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">Volunteer Profile</h2>
                <button onClick={() => setShowVolunteerDetail(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">{selectedVolunteer.user_name}</h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{selectedVolunteer.user_email}</p>
                  </div>
                  <VolunteerStatusBadge status={selectedVolunteer.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-1">Phone</p>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{selectedVolunteer.phone}</p>
                  </div>
                  <div className="p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-1">Total Hours</p>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{selectedVolunteer.total_volunteer_hours}h</p>
                  </div>
                  <div className="p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-1">Total Deliveries</p>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{selectedVolunteer.total_deliveries}</p>
                  </div>
                  <div className="p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-1">Max Deliveries/Week</p>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{selectedVolunteer.max_deliveries_per_week}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {selectedVolunteer.background_check_completed ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-sm text-brand-dark dark:text-brand-cream">
                      Background check
                      {selectedVolunteer.background_check_date && ` (${formatDate(selectedVolunteer.background_check_date)})`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedVolunteer.training_completed ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-sm text-brand-dark dark:text-brand-cream">
                      Training completed
                      {selectedVolunteer.training_date && ` (${formatDate(selectedVolunteer.training_date)})`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedVolunteer.has_vehicle ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-sm text-brand-dark dark:text-brand-cream">
                      Has vehicle {selectedVolunteer.vehicle_type ? `(${selectedVolunteer.vehicle_type})` : ''}
                    </span>
                  </div>
                </div>

                {selectedVolunteer.available_days.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">Available Days</p>
                    <div className="flex flex-wrap gap-2">
                      {DAYS_OF_WEEK.map((day) => (
                        <span
                          key={day}
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            selectedVolunteer.available_days.includes(day)
                              ? 'bg-brand-accent text-white'
                              : 'bg-brand-cream dark:bg-earth-700 text-brand-dark/40 dark:text-brand-cream/70'
                          }`}
                        >
                          {day.slice(0, 3)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedVolunteer.emergency_contact_name && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Emergency Contact</p>
                    <p className="text-sm text-red-800 dark:text-red-300">
                      {selectedVolunteer.emergency_contact_name}: {selectedVolunteer.emergency_contact_phone}
                    </p>
                  </div>
                )}

                {selectedVolunteer.achievements.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">Achievements</p>
                    <div className="space-y-1">
                      {selectedVolunteer.achievements.map((ach, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          <Star className="w-3.5 h-3.5 text-yellow-500" />
                          <span>{ach.name}</span>
                          <span className="text-xs">({formatDate(ach.date)})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setShowVolunteerDetail(false)}
                  className="px-4 py-2 bg-brand-cream dark:bg-earth-700 hover:bg-brand-border dark:hover:bg-earth-600 text-brand-dark dark:text-brand-cream rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">Update Volunteer Status</h2>
                <button onClick={() => setShowStatusModal(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as VolunteerStatus)}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="on_leave">On Leave</option>
                    <option value="pending_approval">Pending Approval</option>
                    <option value="terminated">Terminated</option>
                  </select>
                </div>

                <div className="space-y-3 p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">Background Check</p>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={bgCheckCompleted}
                      onChange={(e) => setBgCheckCompleted(e.target.checked)}
                      className="rounded border-brand-border text-brand-accent"
                    />
                    <span className="text-sm text-brand-dark dark:text-brand-cream">Completed</span>
                  </label>
                  {bgCheckCompleted && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">Check Date</label>
                        <input
                          type="date"
                          value={bgCheckDate}
                          onChange={(e) => setBgCheckDate(e.target.value)}
                          className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">Expires</label>
                        <input
                          type="date"
                          value={bgCheckExpiry}
                          onChange={(e) => setBgCheckExpiry(e.target.value)}
                          className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3 p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">Training</p>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={trainingCompleted}
                      onChange={(e) => setTrainingCompleted(e.target.checked)}
                      className="rounded border-brand-border text-brand-accent"
                    />
                    <span className="text-sm text-brand-dark dark:text-brand-cream">Training Completed</span>
                  </label>
                  {trainingCompleted && (
                    <div>
                      <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">Training Date</label>
                      <input
                        type="date"
                        value={trainingDate}
                        onChange={(e) => setTrainingDate(e.target.value)}
                        className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setShowStatusModal(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80">
                  Cancel
                </button>
                <button
                  onClick={() => updateStatusMutation.mutate()}
                  disabled={updateStatusMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium"
                >
                  {updateStatusMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && scheduleVolunteerId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">Manage Schedule</h2>
                <button onClick={() => setShowScheduleModal(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Add schedule entry */}
              <div className="mb-4 p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg space-y-3">
                <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream">Add Schedule Entry</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">Date</label>
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={scheduleIsAvailable}
                        onChange={(e) => setScheduleIsAvailable(e.target.checked)}
                        className="rounded border-brand-border text-brand-accent"
                      />
                      <span className="text-sm text-brand-dark dark:text-brand-cream">Available</span>
                    </label>
                  </div>
                </div>
                {scheduleIsAvailable && (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">Start Time</label>
                      <input
                        type="time"
                        value={scheduleStartTime}
                        onChange={(e) => setScheduleStartTime(e.target.value)}
                        className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">End Time</label>
                      <input
                        type="time"
                        value={scheduleEndTime}
                        onChange={(e) => setScheduleEndTime(e.target.value)}
                        className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">Max Deliveries</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={scheduleMaxDeliveries}
                        onChange={(e) => setScheduleMaxDeliveries(e.target.value)}
                        className="w-full px-2 py-1.5 bg-brand-white dark:bg-earth-600 border border-brand-border dark:border-earth-500 rounded text-sm text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  </div>
                )}
                <button
                  onClick={() => {
                    if (!scheduleDate) { toast.error(t('homeDeliveryVolunteers.pleaseSelectADate')); return; }
                    createScheduleMutation.mutate();
                  }}
                  disabled={createScheduleMutation.isPending}
                  className="flex items-center gap-2 px-3 py-1.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded text-sm font-medium"
                >
                  {createScheduleMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <Plus className="w-3.5 h-3.5" />
                  Add Entry
                </button>
              </div>

              {/* Existing schedule */}
              {scheduleData && scheduleData.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream">Next 30 Days</h4>
                  {scheduleData.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between p-2 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                      <div>
                        <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                          {formatDate(entry.date)}
                        </span>
                        {entry.is_available ? (
                          <span className="ml-2 text-xs text-green-600 dark:text-green-400">
                            Available
                            {entry.start_time && ` (${entry.start_time}${entry.end_time ? ` – ${entry.end_time}` : ''})`}
                          </span>
                        ) : (
                          <span className="ml-2 text-xs text-red-600 dark:text-red-400">Unavailable</span>
                        )}
                      </div>
                      <button
                        onClick={() => deleteScheduleMutation.mutate({ volunteerId: scheduleVolunteerId, date: entry.date })}
                        className="p-1 text-brand-dark/40 dark:text-brand-cream/40 hover:text-red-500 rounded"
                        title="Remove entry"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-brand-dark/70 dark:text-brand-cream/80 py-4">
                  No schedule entries for the next 30 days
                </p>
              )}

              <div className="flex justify-end mt-4">
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 bg-brand-cream dark:bg-earth-700 hover:bg-brand-border dark:hover:bg-earth-600 text-brand-dark dark:text-brand-cream rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hours Log Modal (when opened from volunteer card) */}
      {showHoursModal && hoursVolunteerId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">
                  Hours for {volunteers.find((v) => v.id === hoursVolunteerId)?.user_name}
                </h2>
                <button onClick={() => setShowHoursModal(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {hoursData ? (
                <div>
                  <div className="p-3 bg-brand-accent/10 rounded-lg mb-4">
                    <p className="text-center">
                      <span className="text-3xl font-bold text-brand-accent">{hoursData.total_hours}</span>
                      <span className="text-brand-dark/70 dark:text-brand-cream/70 ml-2">total hours</span>
                    </p>
                  </div>
                  {hoursData.logs.length === 0 ? (
                    <p className="text-center text-brand-dark/70 dark:text-brand-cream/70 py-4">{t('homeDeliveryVolunteers.noHoursLoggedYet2')}</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {hoursData.logs.map((log) => (
                        <div key={log.id} className="flex items-center justify-between p-2 bg-brand-cream dark:bg-earth-700/50 rounded-lg text-sm">
                          <div>
                            <span className="font-medium text-brand-dark dark:text-brand-cream">{formatDate(log.date)}</span>
                            <span className="ml-2 text-brand-dark/60 dark:text-brand-cream/70 capitalize">{log.activity_type.replace(/_/g, ' ')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-brand-dark dark:text-brand-cream">{log.hours}h</span>
                            {log.verified ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : (
                              <button
                                onClick={() => verifyHoursMutation.mutate(log.id)}
                                className="px-2 py-0.5 text-xs bg-green-600 text-white rounded"
                              >
                                Verify
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                </div>
              )}

              <div className="flex justify-end mt-4">
                <button
                  onClick={() => setShowHoursModal(false)}
                  className="px-4 py-2 bg-brand-cream dark:bg-earth-700 hover:bg-brand-border dark:hover:bg-earth-600 text-brand-dark dark:text-brand-cream rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}

