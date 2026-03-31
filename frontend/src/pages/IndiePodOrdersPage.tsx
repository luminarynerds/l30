/**
 * Indie POD Orders Page
 * Patron-facing page showing their print-on-demand order history
 */
import { useQuery } from '@tanstack/react-query'
import {
  Package,
  Truck,
  Loader2,
  ExternalLink,
  AlertCircle,
  CheckCircle,
  Clock,
  Printer,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { getMyPodOrders, type PodOrderResponse, type PodOrderStatus } from '@/api/pod-api'
import { StaffLayout } from '../components/staff/StaffLayout'

function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const STATUS_CONFIG: Record<PodOrderStatus, { labelKey: string; fallback: string; color: string; icon: React.ReactNode }> = {
  pending: {
    labelKey: 'pod.statusPending',
    fallback: 'Pending',
    color: 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-400',
    icon: <Clock className="w-3 h-3" />,
  },
  submitted: {
    labelKey: 'pod.statusSubmitted',
    fallback: 'Submitted',
    color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300',
    icon: <Package className="w-3 h-3" />,
  },
  printing: {
    labelKey: 'pod.statusPrinting',
    fallback: 'Printing',
    color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200',
    icon: <Printer className="w-3 h-3 motion-safe:animate-spin" />,
  },
  shipped: {
    labelKey: 'pod.statusShipped',
    fallback: 'Shipped',
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
    icon: <Truck className="w-3 h-3" />,
  },
  delivered: {
    labelKey: 'pod.statusDelivered',
    fallback: 'Delivered',
    color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
    icon: <CheckCircle className="w-3 h-3" />,
  },
  cancelled: {
    labelKey: 'pod.statusCancelled',
    fallback: 'Cancelled',
    color: 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-400',
    icon: <XCircle className="w-3 h-3" />,
  },
  failed: {
    labelKey: 'pod.statusFailed',
    fallback: 'Failed',
    color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
    icon: <AlertCircle className="w-3 h-3" />,
  },
}

function OrderCard({ order }: { order: PodOrderResponse }): React.ReactElement {
  const { t } = useTranslation()
  const status = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('pod.orderNumber', 'Order')} #{order.id}
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
            {t('pod.ebookId', 'Ebook')} #{order.ebook_id} &middot; {formatDate(order.created_at)}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${status.color}`}>
          {status.icon}
          {t(status.labelKey, status.fallback)}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        <span>{t('pod.price', 'Price')}: {formatCents(order.list_price_cents)}</span>
        {order.shipping_cost_cents != null && (
          <span>{t('pod.shipping', 'Shipping')}: {formatCents(order.shipping_cost_cents)}</span>
        )}
        {order.shipped_at && (
          <span>{t('pod.shippedOn', 'Shipped')}: {formatDate(order.shipped_at)}</span>
        )}
      </div>

      {order.tracking_url && (
        <a
          href={order.tracking_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-lsc-blue hover:underline dark:text-lsc-blue-light"
        >
          <Truck className="w-4 h-4" />
          {t('pod.trackPackage', 'Track Package')}
          {order.tracking_number && <span className="text-lsc-dark/50 dark:text-lsc-cream/50">({order.tracking_number})</span>}
          <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  )
}

export default function IndiePodOrdersPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()

  const ordersQuery = useQuery({
    queryKey: ['pod-orders'],
    queryFn: getMyPodOrders,
    enabled: !!user,
  })

  return (
    <StaffLayout title="Print-on-Demand Orders">
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Package className="w-6 h-6" />
          {t('pod.ordersTitle', 'Print Orders')}
        </h1>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          {t('pod.ordersSubtitle', 'Track your print-on-demand book orders')}
        </p>
      </div>

      {ordersQuery.isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
        </div>
      )}

      {ordersQuery.isError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {t('pod.ordersLoadError', 'Failed to load your orders')}
        </div>
      )}

      {ordersQuery.data && ordersQuery.data.length === 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
          <Package className="w-10 h-10 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {t('pod.noOrders', 'No print orders yet. Browse the catalog to order a printed copy of your favorite indie books.')}
          </p>
        </div>
      )}

      {ordersQuery.data && ordersQuery.data.length > 0 && (
        <div className="space-y-4">
          {ordersQuery.data.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  </StaffLayout>
  )
}
