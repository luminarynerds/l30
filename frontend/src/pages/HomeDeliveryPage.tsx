import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { StaffLayout } from '../components/staff/StaffLayout';
import {
  Truck,
  Calendar,
  MapPin,
  Package,
  Clock,
  Plus,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  ChevronRight,
  X,
  Eye,
  Settings,
  Route,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  listDeliveries,
  createDelivery,
  updateDeliveryStatus,
  updateDelivery,
  listRoutes,
  createRoute,
  assignDeliveriesToRoute,
  optimizeRoute,
  updateRouteStatus,
  getRoute,
  listEnrollments,
  listVolunteers,
  DeliveryStatus,
  RouteStatus,
  Delivery,
  DeliveryRoute,
} from '../api/homeDeliveryApi';
import { useTranslation } from '@/i18n'

type Tab = 'schedule' | 'deliveries' | 'routes';

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  items_selected: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light',
  packed: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400',
  out_for_delivery: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  delivery_failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  picked_up: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400',
  cancelled: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
  draft: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
  planned: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  in_progress: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
};

function getStatusColor(status: string): string {
  const { t } = useTranslation()
  return STATUS_COLORS[status] ?? 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300';
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function DeliveryStatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
      {label}
    </span>
  );
}

function DeliveryProgressBar({ status }: { status: DeliveryStatus }) {
  const steps: DeliveryStatus[] = [
    'scheduled',
    'items_selected',
    'packed',
    'out_for_delivery',
    'delivered',
  ];
  const currentIndex = steps.indexOf(status);
  return (
    <div className="flex items-center gap-1 w-full">
      {steps.map((step, idx) => (
        <div key={step} className="flex items-center flex-1">
          <div
            className={`h-2 flex-1 rounded-full transition-colors ${
              idx <= currentIndex
                ? 'bg-brand-accent'
                : 'bg-brand-border dark:bg-earth-700'
            }`}
          />
          {idx < steps.length - 1 && (
            <div className={`w-2 h-2 rounded-full mx-0.5 ${idx < currentIndex ? 'bg-brand-accent' : 'bg-brand-border dark:bg-earth-700'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function HomeDeliveryDeliveryPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('schedule');
  const [searchQuery, setSearchQuery] = useState('');
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<DeliveryStatus | ''>('');
  const [routeStatusFilter, setRouteStatusFilter] = useState<RouteStatus | ''>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Modal states
  const [showCreateDeliveryModal, setShowCreateDeliveryModal] = useState(false);
  const [showCreateRouteModal, setShowCreateRouteModal] = useState(false);
  const [showDeliveryDetailModal, setShowDeliveryDetailModal] = useState(false);
  const [showRouteDetailModal, setShowRouteDetailModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<DeliveryRoute | null>(null);

  // Create delivery form
  const [newDeliveryEnrollmentId, setNewDeliveryEnrollmentId] = useState<number | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState('');
  const [newDeliveryTimeStart, setNewDeliveryTimeStart] = useState('');
  const [newDeliveryTimeEnd, setNewDeliveryTimeEnd] = useState('');
  const [newDeliveryRouteId, setNewDeliveryRouteId] = useState<number | null>(null);
  const [newDeliveryNotes, setNewDeliveryNotes] = useState('');

  // Create route form
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteDate, setNewRouteDate] = useState('');
  const [newRouteVolunteerId, setNewRouteVolunteerId] = useState<number | null>(null);
  const [newRoutePlannedStart, setNewRoutePlannedStart] = useState('');
  const [newRoutePlannedEnd, setNewRoutePlannedEnd] = useState('');
  const [newRouteNotes, setNewRouteNotes] = useState('');

  // Assign to route
  const [selectedDeliveryIds, setSelectedDeliveryIds] = useState<number[]>([]);

  // Queries
  const { data: deliveriesData, isLoading: deliveriesLoading, refetch: refetchDeliveries } = useQuery({
    queryKey: ['home-delivery-deliveries', deliveryStatusFilter, searchQuery],
    queryFn: () => listDeliveries({
      ...(deliveryStatusFilter ? { status: deliveryStatusFilter } : {}),
      ...(searchQuery ? { search: searchQuery } : {}),
      limit: 200,
    }),
    enabled: !!token,
  });

  const { data: routesData, isLoading: routesLoading, refetch: refetchRoutes } = useQuery({
    queryKey: ['home-delivery-routes', routeStatusFilter],
    queryFn: () => listRoutes({
      ...(routeStatusFilter ? { status: routeStatusFilter } : {}),
      limit: 100,
    }),
    enabled: !!token,
  });

  const { data: enrollmentsData } = useQuery({
    queryKey: ['home-delivery-enrollments-active'],
    queryFn: () => listEnrollments({ status: 'active', limit: 200 }),
    enabled: !!token,
  });

  const { data: volunteersData } = useQuery({
    queryKey: ['home-delivery-volunteers-active'],
    queryFn: () => listVolunteers({ status: 'active', limit: 100 }),
    enabled: !!token,
  });

  // Deliveries scheduled for selected date
  const todayDeliveries = deliveriesData?.deliveries?.filter(
    (d) => d.scheduled_date === selectedDate
  ) ?? [];

  // Mutations
  const createDeliveryMutation = useMutation({
    mutationFn: () => createDelivery({
      enrollment_id: newDeliveryEnrollmentId!,
      scheduled_date: newDeliveryDate,
      ...(newDeliveryTimeStart ? { scheduled_time_start: newDeliveryTimeStart } : {}),
      ...(newDeliveryTimeEnd ? { scheduled_time_end: newDeliveryTimeEnd } : {}),
      ...(newDeliveryRouteId ? { route_id: newDeliveryRouteId } : {}),
      ...(newDeliveryNotes ? { staff_notes: newDeliveryNotes } : {}),
    }),
    onSuccess: () => {
      toast.success('Delivery scheduled successfully');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-deliveries'] });
      setShowCreateDeliveryModal(false);
      setNewDeliveryEnrollmentId(null);
      setNewDeliveryDate('');
      setNewDeliveryTimeStart('');
      setNewDeliveryTimeEnd('');
      setNewDeliveryRouteId(null);
      setNewDeliveryNotes('');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateDeliveryStatusMutation = useMutation({
    mutationFn: ({ id, status, failureReason }: { id: number; status: DeliveryStatus; failureReason?: string }) =>
      updateDeliveryStatus(id, { status, ...(failureReason ? { failure_reason: failureReason } : {}) }),
    onSuccess: () => {
      toast.success('Delivery status updated');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-deliveries'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createRouteMutation = useMutation({
    mutationFn: () => createRoute({
      name: newRouteName,
      date: newRouteDate,
      ...(newRouteVolunteerId ? { volunteer_id: newRouteVolunteerId } : {}),
      ...(newRoutePlannedStart ? { planned_start_time: newRoutePlannedStart } : {}),
      ...(newRoutePlannedEnd ? { planned_end_time: newRoutePlannedEnd } : {}),
      ...(newRouteNotes ? { notes: newRouteNotes } : {}),
    }),
    onSuccess: () => {
      toast.success('Route created');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-routes'] });
      setShowCreateRouteModal(false);
      setNewRouteName('');
      setNewRouteDate('');
      setNewRouteVolunteerId(null);
      setNewRoutePlannedStart('');
      setNewRoutePlannedEnd('');
      setNewRouteNotes('');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const optimizeRouteMutation = useMutation({
    mutationFn: (routeId: number) => optimizeRoute(routeId),
    onSuccess: () => {
      toast.success('Route optimized');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-routes'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateRouteStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: RouteStatus }) =>
      updateRouteStatus(id, { status }),
    onSuccess: () => {
      toast.success('Route status updated');
      queryClient.invalidateQueries({ queryKey: ['home-delivery-routes'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const assignDeliveriesMutation = useMutation({
    mutationFn: ({ routeId, deliveryIds }: { routeId: number; deliveryIds: number[] }) =>
      assignDeliveriesToRoute(routeId, deliveryIds),
    onSuccess: () => {
      toast.success(t('homeDelivery.deliveriesAssignedToRoute'));
      queryClient.invalidateQueries({ queryKey: ['home-delivery-deliveries'] });
      queryClient.invalidateQueries({ queryKey: ['home-delivery-routes'] });
      setSelectedDeliveryIds([]);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleAdvanceStatus = (delivery: Delivery) => {
    const nextStatusMap: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
      scheduled: 'items_selected',
      items_selected: 'packed',
      packed: 'out_for_delivery',
      out_for_delivery: 'delivered',
    };
    const nextStatus = nextStatusMap[delivery.status];
    if (nextStatus) {
      updateDeliveryStatusMutation.mutate({ id: delivery.id, status: nextStatus });
    }
  };

  const toggleDeliverySelection = (id: number) => {
    setSelectedDeliveryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
    { id: 'schedule', label: 'Day Schedule', icon: <Calendar className="w-4 h-4" /> },
    { id: 'deliveries', label: 'All Deliveries', icon: <Truck className="w-4 h-4" /> },
    { id: 'routes', label: 'Routes', icon: <Route className="w-4 h-4" /> },
  ];

  return (
    <StaffLayout title="Home Delivery">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
                <Truck className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Delivery Management
                </h1>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  Schedule, track, and manage home deliveries
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { refetchDeliveries(); refetchRoutes(); }}
                className="flex items-center gap-2 px-3 py-2 text-sm bg-brand-cream dark:bg-earth-800 hover:bg-brand-border dark:hover:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowCreateDeliveryModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm font-medium"
              >
                <Plus className="w-4 h-4" /> Schedule Delivery
              </button>
            </div>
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

          {/* Day Schedule Tab */}
          {activeTab === 'schedule' && (
            <div className="space-y-6">
              {/* Date picker */}
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-brand-dark dark:text-brand-cream">Viewing date:</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {todayDeliveries.length} deliveries scheduled
                </span>
              </div>

              {/* Stats for the day */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total', count: todayDeliveries.length, color: 'text-brand-dark dark:text-brand-cream', bg: 'bg-brand-white dark:bg-earth-800' },
                  { label: 'Scheduled', count: todayDeliveries.filter((d) => d.status === 'scheduled').length, color: 'text-yellow-700 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
                  { label: 'Out for Delivery', count: todayDeliveries.filter((d) => d.status === 'out_for_delivery').length, color: 'text-purple-700 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20' },
                  { label: 'Delivered', count: todayDeliveries.filter((d) => d.status === 'delivered').length, color: 'text-green-700 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20' },
                ].map((stat) => (
                  <div key={stat.label} className={`${stat.bg} rounded-xl p-4 border border-brand-border dark:border-earth-700`}>
                    <p className={`text-2xl font-bold ${stat.color}`}>{stat.count}</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Delivery list for selected date */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    Deliveries for {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </h3>
                </div>
                {deliveriesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : todayDeliveries.length === 0 ? (
                  <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                    <Truck className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>{t('homeDelivery.noDeliveriesScheduledForThis')}</p>
                    <button
                      onClick={() => { setNewDeliveryDate(selectedDate); setShowCreateDeliveryModal(true); }}
                      className="mt-3 text-brand-accent hover:text-brand-accent/80 text-sm font-medium"
                    >
                      Schedule a delivery for this date
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-brand-border dark:divide-earth-700">
                    {todayDeliveries.map((delivery) => (
                      <div key={delivery.id} className="p-4 hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-brand-dark dark:text-brand-cream">{delivery.patron_name}</p>
                              <DeliveryStatusBadge status={delivery.status} />
                            </div>
                            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-2 truncate">{delivery.delivery_address}</p>
                            {(delivery.scheduled_time_start || delivery.scheduled_time_end) && (
                              <div className="flex items-center gap-1 text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-2">
                                <Clock className="w-3 h-3" />
                                <span>
                                  {delivery.scheduled_time_start && delivery.scheduled_time_end
                                    ? `${delivery.scheduled_time_start} – ${delivery.scheduled_time_end}`
                                    : delivery.scheduled_time_start || delivery.scheduled_time_end}
                                </span>
                              </div>
                            )}
                            {delivery.status !== 'delivered' && delivery.status !== 'delivery_failed' && delivery.status !== 'cancelled' && (
                              <div className="mt-2">
                                <DeliveryProgressBar status={delivery.status} />
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="flex items-center gap-1 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                              <Package className="w-3 h-3" />
                              <span>{delivery.items_count}</span>
                            </div>
                            {delivery.route_name && (
                              <div className="flex items-center gap-1 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                                <MapPin className="w-3 h-3" />
                                <span>{delivery.route_name}</span>
                              </div>
                            )}
                            <button
                              onClick={() => { setSelectedDelivery(delivery); setShowDeliveryDetailModal(true); }}
                              className="p-1.5 text-brand-dark/50 dark:text-brand-cream/50 hover:text-brand-accent rounded"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {!['delivered', 'delivery_failed', 'cancelled', 'picked_up'].includes(delivery.status) && (
                              <button
                                onClick={() => handleAdvanceStatus(delivery)}
                                disabled={updateDeliveryStatusMutation.isPending}
                                className="flex items-center gap-1 px-2 py-1 text-xs bg-brand-accent hover:bg-brand-accent/90 text-white rounded font-medium"
                              >
                                <ChevronRight className="w-3 h-3" />
                                Advance
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* All Deliveries Tab */}
          {activeTab === 'deliveries' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/40 dark:text-brand-cream/40" />
                    <input
                      type="text"
                      placeholder="Search patron..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label={t('homeDelivery.searchDeliveriesByPatron')}
                      className="pl-10 pr-4 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent text-brand-dark dark:text-brand-cream text-sm"
                    />
                  </div>
                  <select
                    value={deliveryStatusFilter}
                    onChange={(e) => setDeliveryStatusFilter(e.target.value as DeliveryStatus | '')}
                    aria-label={t('homeDelivery.filterByDeliveryStatus')}
                    className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    <option value="">All Statuses</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="items_selected">Items Selected</option>
                    <option value="packed">Packed</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="delivery_failed">Failed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  {selectedDeliveryIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {selectedDeliveryIds.length} selected
                      </span>
                      <select
                        onChange={(e) => {
                          const routeId = Number(e.target.value);
                          if (routeId) {
                            assignDeliveriesMutation.mutate({ routeId, deliveryIds: selectedDeliveryIds });
                            e.target.value = '';
                          }
                        }}
                        className="px-3 py-1.5 text-sm bg-brand-accent text-white rounded-lg"
                      >
                        <option value="">Assign to Route...</option>
                        {routesData?.routes?.filter((r) => ['draft', 'planned'].includes(r.status)).map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                {deliveriesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : deliveriesData?.deliveries && deliveriesData.deliveries.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-brand-dark/70 dark:text-brand-cream/80 border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3">
                            <span className="sr-only">Select</span>
                          </th>
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Date</th>
                          <th className="px-4 py-3 font-medium">Time</th>
                          <th className="px-4 py-3 font-medium">Items</th>
                          <th className="px-4 py-3 font-medium">Route</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {deliveriesData.deliveries.map((delivery) => (
                          <tr
                            key={delivery.id}
                            className={`hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors ${
                              selectedDeliveryIds.includes(delivery.id) ? 'bg-brand-accent/5' : ''
                            }`}
                          >
                            <td className="px-4 py-3">
                              {!delivery.route_id && ['scheduled', 'items_selected'].includes(delivery.status) && (
                                <input
                                  type="checkbox"
                                  checked={selectedDeliveryIds.includes(delivery.id)}
                                  onChange={() => toggleDeliverySelection(delivery.id)}
                                  className="w-4 h-4 text-brand-accent rounded border-brand-border"
                                  aria-label={`Select delivery for ${delivery.patron_name}`}
                                />
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-brand-dark dark:text-brand-cream">{delivery.patron_name}</p>
                                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">{delivery.patron_library_card}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <DeliveryStatusBadge status={delivery.status} />
                            </td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">
                              {formatDate(delivery.scheduled_date)}
                            </td>
                            <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/70">
                              {delivery.scheduled_time_start
                                ? `${delivery.scheduled_time_start}${delivery.scheduled_time_end ? ` – ${delivery.scheduled_time_end}` : ''}`
                                : '—'}
                            </td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">
                              {delivery.items_count ?? 0}
                            </td>
                            <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/70">
                              {delivery.route_name ?? '—'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => { setSelectedDelivery(delivery); setShowDeliveryDetailModal(true); }}
                                  className="p-1.5 text-brand-dark/50 dark:text-brand-cream/50 hover:text-brand-accent rounded"
                                  title="View details"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {delivery.status === 'scheduled' && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'items_selected' })}
                                    className="px-2 py-1 text-xs bg-brand-accent hover:bg-brand-accent/90 text-white rounded"
                                  >
                                    Select Items
                                  </button>
                                )}
                                {delivery.status === 'items_selected' && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'packed' })}
                                    className="px-2 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded"
                                  >
                                    Pack
                                  </button>
                                )}
                                {delivery.status === 'packed' && (
                                  <button
                                    onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'out_for_delivery' })}
                                    className="px-2 py-1 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded"
                                  >
                                    Dispatch
                                  </button>
                                )}
                                {delivery.status === 'out_for_delivery' && (
                                  <>
                                    <button
                                      onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'delivered' })}
                                      className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                                    >
                                      Delivered
                                    </button>
                                    <button
                                      onClick={() => {
                                        const reason = prompt('Enter failure reason:');
                                        if (reason !== null) {
                                          updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'delivery_failed', failureReason: reason });
                                        }
                                      }}
                                      className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded"
                                    >
                                      Failed
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                    <Truck className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No deliveries found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Routes Tab */}
          {activeTab === 'routes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <select
                  value={routeStatusFilter}
                  onChange={(e) => setRouteStatusFilter(e.target.value as RouteStatus | '')}
                  aria-label={t('homeDelivery.filterRoutesByStatus')}
                  className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                >
                  <option value="">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button
                  onClick={() => setShowCreateRouteModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm font-medium"
                >
                  <Plus className="w-4 h-4" /> Create Route
                </button>
              </div>

              {routesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : routesData?.routes && routesData.routes.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {routesData.routes.map((route) => (
                    <div
                      key={route.id}
                      className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{route.name}</h3>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{formatDate(route.date)}</p>
                        </div>
                        <DeliveryStatusBadge status={route.status} />
                      </div>

                      <div className="space-y-2 text-sm mb-4">
                        {route.volunteer_name && (
                          <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70">
                            <span className="font-medium">Volunteer:</span>
                            <span>{route.volunteer_name}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-brand-dark/70 dark:text-brand-cream/70">
                          <div className="flex items-center gap-1">
                            <Truck className="w-4 h-4" />
                            <span>{route.completed_stops}/{route.total_stops} stops</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Package className="w-4 h-4" />
                            <span>{route.total_items} items</span>
                          </div>
                        </div>
                        {route.estimated_duration_minutes && (
                          <div className="flex items-center gap-2 text-brand-dark/60 dark:text-brand-cream/70">
                            <Clock className="w-4 h-4" />
                            <span>~{route.estimated_duration_minutes} min</span>
                          </div>
                        )}
                        {route.planned_start_time && (
                          <div className="flex items-center gap-2 text-brand-dark/60 dark:text-brand-cream/70">
                            <Clock className="w-4 h-4" />
                            <span>
                              {route.planned_start_time}
                              {route.planned_end_time && ` – ${route.planned_end_time}`}
                            </span>
                          </div>
                        )}
                        {route.total_stops > 0 && (
                          <div className="w-full bg-brand-border dark:bg-earth-700 rounded-full h-1.5">
                            <div
                              className="bg-brand-accent h-1.5 rounded-full"
                              style={{ width: `${Math.round((route.completed_stops / route.total_stops) * 100)}%` }}
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-brand-border dark:border-earth-700">
                        <button
                          onClick={() => { setSelectedRoute(route); setShowRouteDetailModal(true); }}
                          className="flex items-center gap-1 px-2 py-1 text-xs border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded hover:bg-brand-cream dark:hover:bg-earth-700"
                        >
                          <Eye className="w-3 h-3" /> View
                        </button>
                        {route.status === 'draft' && (
                          <>
                            <button
                              onClick={() => optimizeRouteMutation.mutate(route.id)}
                              disabled={optimizeRouteMutation.isPending}
                              className="px-2 py-1 text-xs bg-brand-accent hover:bg-brand-accent/90 text-white rounded"
                            >
                              Optimize
                            </button>
                            <button
                              onClick={() => updateRouteStatusMutation.mutate({ id: route.id, status: 'planned' })}
                              className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                            >
                              Finalize
                            </button>
                          </>
                        )}
                        {route.status === 'planned' && (
                          <button
                            onClick={() => updateRouteStatusMutation.mutate({ id: route.id, status: 'in_progress' })}
                            className="px-2 py-1 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded"
                          >
                            Start
                          </button>
                        )}
                        {route.status === 'in_progress' && (
                          <button
                            onClick={() => updateRouteStatusMutation.mutate({ id: route.id, status: 'completed' })}
                            className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                  <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No routes found</p>
                  <button
                    onClick={() => setShowCreateRouteModal(true)}
                    className="mt-3 text-brand-accent hover:text-brand-accent/80 text-sm font-medium"
                  >
                    Create your first route
                  </button>
                </div>
              )}
            </div>
          )}
        {/* end content */}

      {/* Schedule Delivery Modal */}
      {showCreateDeliveryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">Schedule Delivery</h2>
                <button onClick={() => setShowCreateDeliveryModal(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Patron <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={newDeliveryEnrollmentId ?? ''}
                    onChange={(e) => setNewDeliveryEnrollmentId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    <option value="">Select patron...</option>
                    {enrollmentsData?.enrollments?.filter((e) => e.status === 'active').map((e) => (
                      <option key={e.id} value={e.id}>{e.patron_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Delivery Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newDeliveryDate}
                    onChange={(e) => setNewDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Time Start</label>
                    <input
                      type="time"
                      value={newDeliveryTimeStart}
                      onChange={(e) => setNewDeliveryTimeStart(e.target.value)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Time End</label>
                    <input
                      type="time"
                      value={newDeliveryTimeEnd}
                      onChange={(e) => setNewDeliveryTimeEnd(e.target.value)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">{t('homeDelivery.assignToRouteOptional')}</label>
                  <select
                    value={newDeliveryRouteId ?? ''}
                    onChange={(e) => setNewDeliveryRouteId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    <option value="">No route</option>
                    {routesData?.routes?.filter((r) => ['draft', 'planned'].includes(r.status)).map((r) => (
                      <option key={r.id} value={r.id}>{r.name} ({r.date})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Staff Notes</label>
                  <textarea
                    value={newDeliveryNotes}
                    onChange={(e) => setNewDeliveryNotes(e.target.value)}
                    rows={2}
                    placeholder={t('homeDelivery.internalNotesForStaff')}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowCreateDeliveryModal(false)}
                  className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!newDeliveryEnrollmentId || !newDeliveryDate) {
                      toast.error(t('homeDelivery.pleaseSelectAPatronAnd'));
                      return;
                    }
                    createDeliveryMutation.mutate();
                  }}
                  disabled={createDeliveryMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium"
                >
                  {createDeliveryMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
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
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">Create Delivery Route</h2>
                <button onClick={() => setShowCreateRouteModal(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Route Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newRouteName}
                    onChange={(e) => setNewRouteName(e.target.value)}
                    placeholder="e.g., North District Route"
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newRouteDate}
                    onChange={(e) => setNewRouteDate(e.target.value)}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Assigned Volunteer</label>
                  <select
                    value={newRouteVolunteerId ?? ''}
                    onChange={(e) => setNewRouteVolunteerId(Number(e.target.value) || null)}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    <option value="">Unassigned</option>
                    {volunteersData?.volunteers?.filter((v) => v.status === 'active').map((v) => (
                      <option key={v.id} value={v.id}>{v.user_name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Planned Start</label>
                    <input
                      type="time"
                      value={newRoutePlannedStart}
                      onChange={(e) => setNewRoutePlannedStart(e.target.value)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Planned End</label>
                    <input
                      type="time"
                      value={newRoutePlannedEnd}
                      onChange={(e) => setNewRoutePlannedEnd(e.target.value)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Notes</label>
                  <textarea
                    value={newRouteNotes}
                    onChange={(e) => setNewRouteNotes(e.target.value)}
                    rows={2}
                    placeholder={t('homeDelivery.routeNotesOrSpecialInstructions')}
                    className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowCreateRouteModal(false)}
                  className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!newRouteName || !newRouteDate) {
                      toast.error(t('homeDelivery.pleaseEnterARouteName'));
                      return;
                    }
                    createRouteMutation.mutate();
                  }}
                  disabled={createRouteMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium"
                >
                  {createRouteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Route
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Detail Modal */}
      {showDeliveryDetailModal && selectedDelivery && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream">Delivery Details</h2>
                <button onClick={() => setShowDeliveryDetailModal(false)} className="text-brand-dark/50 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-brand-dark dark:text-brand-cream">{selectedDelivery.patron_name}</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{selectedDelivery.patron_library_card}</p>
                  </div>
                  <DeliveryStatusBadge status={selectedDelivery.status} />
                </div>

                <div className="p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 mt-0.5 text-brand-accent flex-shrink-0" />
                    <span className="text-brand-dark dark:text-brand-cream">{selectedDelivery.delivery_address}</span>
                  </div>
                  {selectedDelivery.delivery_instructions && (
                    <div className="text-brand-dark/70 dark:text-brand-cream/70 italic ml-6">
                      {selectedDelivery.delivery_instructions}
                    </div>
                  )}
                  <div className="flex items-center gap-2 ml-0">
                    <Calendar className="w-4 h-4 text-brand-dark/60 dark:text-brand-cream/70" />
                    <span className="text-brand-dark/80 dark:text-brand-cream/80">{formatDate(selectedDelivery.scheduled_date)}</span>
                  </div>
                  {selectedDelivery.scheduled_time_start && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-brand-dark/60 dark:text-brand-cream/70" />
                      <span className="text-brand-dark/80 dark:text-brand-cream/80">
                        {selectedDelivery.scheduled_time_start}
                        {selectedDelivery.scheduled_time_end && ` – ${selectedDelivery.scheduled_time_end}`}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-brand-dark/60 dark:text-brand-cream/70" />
                    <span className="text-brand-dark/80 dark:text-brand-cream/80">{selectedDelivery.items_count} items</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">Delivery Progress</p>
                  <DeliveryProgressBar status={selectedDelivery.status} />
                </div>

                {selectedDelivery.staff_notes && (
                  <div>
                    <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">Staff Notes</p>
                    <p className="text-sm text-brand-dark dark:text-brand-cream">{selectedDelivery.staff_notes}</p>
                  </div>
                )}
                {selectedDelivery.patron_notes && (
                  <div>
                    <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">Patron Notes</p>
                    <p className="text-sm text-brand-dark dark:text-brand-cream">{selectedDelivery.patron_notes}</p>
                  </div>
                )}
                {selectedDelivery.failure_reason && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Failure Reason</p>
                    <p className="text-sm text-red-800 dark:text-red-300">{selectedDelivery.failure_reason}</p>
                  </div>
                )}
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setShowDeliveryDetailModal(false)}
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
