/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  X, MapPin, Truck, Package, Clock, Route, ChevronUp, ChevronDown,
  Loader2, Save, ArrowDownUp, TrendingDown,
} from 'lucide-react';
import type { Delivery } from '../../api/homeDeliveryApi';
import { getRoute, optimizeRoute, reorderRouteStops, updateRoute } from '../../api/homeDeliveryApi';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
import { formatDate } from './delivery-data';
import { ModalBackdrop } from '@/components/ui/ModalBackdrop';

interface RouteDetailModalProps {
  routeId: number;
  onClose: () => void;
  onRouteUpdated?: () => void;
}

interface OptimizeComparison {
  prevDistance: number | undefined;
  prevDuration: number | undefined;
  newDistance: number | undefined;
  newDuration: number | undefined;
}

export function RouteDetailModal({ routeId, onClose, onRouteUpdated }: RouteDetailModalProps) {
  const queryClient = useQueryClient();
  const [manualOrder, setManualOrder] = useState<number[] | null>(null);
  const [comparison, setComparison] = useState<OptimizeComparison | null>(null);
  const orderDirty = manualOrder !== null;

  const { data: route, isLoading, error } = useQuery({
    queryKey: ['route-detail', routeId],
    queryFn: () => getRoute(routeId),
  });

  const optimizeMutation = useMutation({
    mutationFn: () => optimizeRoute(routeId),
    onMutate: () => {
      // Capture pre-optimize values
      if (route) {
        setComparison({
          prevDistance: route.estimated_distance_miles,
          prevDuration: route.estimated_duration_minutes,
          newDistance: undefined,
          newDuration: undefined,
        });
      }
    },
    onSuccess: (updated) => {
      setComparison((prev): OptimizeComparison | null => prev ? {
        ...prev,
        newDistance: updated.estimated_distance_miles,
        newDuration: updated.estimated_duration_minutes,
      } : null);
      setManualOrder(null);
      queryClient.setQueryData(['route-detail', routeId], updated);
      queryClient.invalidateQueries({ queryKey: ['routes'] });
      onRouteUpdated?.();
      toast.success('Route optimized');
    },
    onError: () => {
      setComparison(null);
      toast.error('Failed to optimize route');
    },
  });

  const saveOrderMutation = useMutation({
    mutationFn: (order: number[]) => reorderRouteStops(routeId, order),
    onSuccess: (updated) => {
      setManualOrder(null);
      queryClient.setQueryData(['route-detail', routeId], updated);
      queryClient.invalidateQueries({ queryKey: ['routes'] });
      onRouteUpdated?.();
      toast.success('Stop order saved');
    },
    onError: () => toast.error('Failed to save order'),
  });

  const getOrderedDeliveries = useCallback((): Delivery[] => {
    if (!route?.deliveries) return [];
    const order = manualOrder ?? route.optimized_order;
    if (!order?.length) {
      return [...route.deliveries].sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));
    }
    const idMap = new Map(route.deliveries.map((d) => [d.id, d]));
    const ordered: Delivery[] = [];
    for (const id of order) {
      const d = idMap.get(id);
      if (d) ordered.push(d);
    }
    // Include any deliveries not in the order list
    for (const d of route.deliveries) {
      if (!order.includes(d.id)) ordered.push(d);
    }
    return ordered;
  }, [route, manualOrder]);

  const moveStop = (index: number, direction: 'up' | 'down') => {
    const ordered = getOrderedDeliveries();
    const ids = ordered.map((d) => d.id);
    const swapIdx = direction === 'up' ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= ids.length) return;
    const tmp = ids[index]!; ids[index] = ids[swapIdx]!; ids[swapIdx] = tmp;
    setManualOrder(ids);
  };

  const isDraft = route?.status === 'draft';
  const orderedDeliveries = getOrderedDeliveries();

  return (
    <ModalBackdrop onClose={onClose} title="Route Details">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">Route Details</h2>
            <button onClick={onClose} className="text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream">
              <X className="w-5 h-5" />
            </button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" />
            </div>
          ) : error ? (
            <p className="text-status-danger-600 dark:text-status-danger-400 text-sm py-8 text-center">Failed to load route details.</p>
          ) : route ? (
            <div className="space-y-5">
              {/* Route info */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-lsc-cream">{route.name}</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{formatDate(route.date)}</p>
                  {route.volunteer_name && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Volunteer: {route.volunteer_name}</p>
                  )}
                </div>
                <DeliveryStatusBadge status={route.status} />
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard icon={<MapPin className="w-4 h-4" />} label="Distance" value={route.estimated_distance_miles != null ? `${route.estimated_distance_miles} mi` : '--'} />
                <StatCard icon={<Clock className="w-4 h-4" />} label="Duration" value={route.estimated_duration_minutes != null ? `${route.estimated_duration_minutes} min` : '--'} />
                <StatCard icon={<Truck className="w-4 h-4" />} label="Stops" value={`${route.completed_stops}/${route.total_stops}`} />
                <StatCard icon={<Package className="w-4 h-4" />} label="Items" value={String(route.total_items)} />
              </div>

              {/* Optimization comparison */}
              {comparison?.newDistance != null && (
                <ComparisonBanner comparison={comparison} />
              )}

              {/* Draft actions */}
              {isDraft && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => optimizeMutation.mutate()}
                    disabled={optimizeMutation.isPending || route.total_stops < 2}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg disabled:opacity-50"
                  >
                    {optimizeMutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Route className="w-4 h-4" />}
                    Optimize Route
                  </button>
                  {orderDirty && (
                    <button
                      onClick={() => saveOrderMutation.mutate(manualOrder!)}
                      disabled={saveOrderMutation.isPending}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-status-success-600 hover:bg-status-success-700 text-white rounded-lg disabled:opacity-50"
                    >
                      {saveOrderMutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Save className="w-4 h-4" />}
                      Save Order
                    </button>
                  )}
                </div>
              )}

              {/* Stop list */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ArrowDownUp className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                    Stops ({orderedDeliveries.length})
                  </h4>
                </div>
                {orderedDeliveries.length === 0 ? (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">No stops assigned to this route.</p>
                ) : (
                  <ol className="space-y-2">
                    {orderedDeliveries.map((delivery, idx) => (
                      <li
                        key={delivery.id}
                        className="flex items-center gap-3 p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg"
                      >
                        <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-lsc-rose/20 text-lsc-rose text-xs font-bold">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate">
                            {delivery.patron_name}
                          </p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate">
                            {delivery.delivery_address}
                          </p>
                          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                            {delivery.items_count} item{delivery.items_count !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <DeliveryStatusBadge status={delivery.status} />
                        {isDraft && (
                          <div className="flex flex-col gap-0.5">
                            <button
                              onClick={() => moveStop(idx, 'up')}
                              disabled={idx === 0}
                              className="p-0.5 text-lsc-dark/50 hover:text-lsc-dark dark:text-lsc-cream/50 dark:hover:text-lsc-cream disabled:opacity-25"
                              aria-label="Move up"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => moveStop(idx, 'down')}
                              disabled={idx === orderedDeliveries.length - 1}
                              className="p-0.5 text-lsc-dark/50 hover:text-lsc-dark dark:text-lsc-cream/50 dark:hover:text-lsc-cream disabled:opacity-25"
                              aria-label="Move down"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {route.notes && (
                <div>
                  <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Notes</p>
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">{route.notes}</p>
                </div>
              )}
            </div>
          ) : null}

          <div className="flex justify-end mt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalBackdrop>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="p-3 bg-lsc-cream dark:bg-earth-700/50 rounded-lg text-center">
      <div className="flex items-center justify-center gap-1 text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">{value}</p>
    </div>
  );
}

function ComparisonBanner({ comparison }: { comparison: OptimizeComparison }) {
  const distSaved = (comparison.prevDistance ?? 0) - (comparison.newDistance ?? 0);
  const timeSaved = (comparison.prevDuration ?? 0) - (comparison.newDuration ?? 0);
  const hasImprovement = distSaved > 0 || timeSaved > 0;

  return (
    <div className={`p-3 rounded-lg border text-sm ${hasImprovement
      ? 'bg-status-success-50 dark:bg-status-success-900/20 border-status-success-200 dark:border-status-success-800'
      : 'bg-lsc-cream dark:bg-earth-700/50 border-lsc-border dark:border-earth-700'
    }`}>
      <div className="flex items-center gap-2 mb-2">
        <TrendingDown className={`w-4 h-4 ${hasImprovement ? 'text-status-success-600 dark:text-status-success-400' : 'text-lsc-dark/60 dark:text-lsc-cream/60'}`} />
        <span className={`font-medium ${hasImprovement ? 'text-status-success-700 dark:text-status-success-400' : 'text-lsc-dark dark:text-lsc-cream'}`}>
          {hasImprovement ? 'Route improved' : 'Route optimized (no change)'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div>
          <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Distance: </span>
          <span className="text-lsc-dark dark:text-lsc-cream">
            {comparison.prevDistance ?? '--'} → {comparison.newDistance ?? '--'} mi
          </span>
          {distSaved > 0 && (
            <span className="ml-1 text-status-success-600 dark:text-status-success-400 font-medium">({distSaved.toFixed(1)} mi saved)</span>
          )}
        </div>
        <div>
          <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Duration: </span>
          <span className="text-lsc-dark dark:text-lsc-cream">
            {comparison.prevDuration ?? '--'} → {comparison.newDuration ?? '--'} min
          </span>
          {timeSaved > 0 && (
            <span className="ml-1 text-status-success-600 dark:text-status-success-400 font-medium">({timeSaved} min saved)</span>
          )}
        </div>
      </div>
    </div>
  );
}
