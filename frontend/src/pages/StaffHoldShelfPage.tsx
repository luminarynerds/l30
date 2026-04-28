import { DestructiveActionDialog } from "@/components/dialogs/DestructiveActionDialog"
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
import {
  AlertTriangle,
  Loader2,
  PrinterIcon,
  Trash2,
  CheckCircle2,
  Clock,
  QrCode,
  RotateCcw,
  MapPin,
  UserX,
  Navigation,
  ScanLine,
  LayoutGrid,
} from "lucide-react"
import toast from "react-hot-toast"
import { fetchApi } from "@/lib/api-client"
import { useTranslation} from '@/i18n'

interface PullListItem {
  hold_id: number
  item_id: number
  item_title: string
  item_author: string | null
  call_number: string | null
  shelf_location: string | null
  barcode: string | null
  patron_name: string
  patron_initials: string
  patron_library_card: string | null
  hold_expires_at: string | null
  hold_created_at: string
  days_until_expiry: number | null
  shelf_slot: string | null
  patron_on_way: boolean
  qr_pickup_code: string | null
  no_show_count: number
}

interface LocationGroup {
  location: string
  items: PullListItem[]
  item_count: number
}

interface PullListResponse {
  locations: LocationGroup[]
  total_items: number
  generated_at: string
}

interface CapacityStatus {
  branch_id: number
  branch_name: string
  ready_holds_count: number
  capacity_limit: number
  capacity_percentage: number
  is_at_capacity: boolean
  is_over_warning: boolean
  warning_threshold_percentage: number
  available_slots: number
  expiring_today_count: number
  expiring_tomorrow_count: number
}

interface ExpiringHold {
  hold_id: number
  item_id: number
  item_title: string
  item_author: string | null
  patron_name: string
  patron_initials: string
  shelf_slot: string | null
  expires_at: string | null
  hours_until_expiry: number | null
  patron_on_way: boolean
  patron_library_card: string | null
}

interface ExpiringHoldsResponse {
  holds: ExpiringHold[]
  total_expiring: number
  generated_at: string
}

// Type for mark-not-picked-up response
interface MarkNotPickedUpResponse {
  hold_id: number
  status: string
  no_show_count: number
  next_hold_promoted: boolean
  next_hold?: { hold_id: number; patron_name: string; shelf_slot: string | null }
}

const esc = (str: string): string =>
  (str || "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c] || c
  )

const getUrgencyColor = (daysUntilExpiry: number | null): string => {
  if (daysUntilExpiry === null) return "text-lsc-dark/70 dark:text-lsc-cream/70"
  if (daysUntilExpiry <= 0) return "text-red-600"
  if (daysUntilExpiry === 1) return "text-orange-600"
  if (daysUntilExpiry <= 3) return "text-yellow-600"
  return "text-green-600"
}

const getUrgencyLabel = (daysUntilExpiry: number | null): string => {
  if (daysUntilExpiry === null) return "Unknown"
  if (daysUntilExpiry < 0) return "Expired"
  if (daysUntilExpiry === 0) return "Today"
  if (daysUntilExpiry === 1) return "Tomorrow"
  return `${daysUntilExpiry} days`
}

type ViewMode = "pull-list" | "expiring"

export default function StaffHoldShelfPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [pullList, setPullList] = useState<PullListResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [capacityStatus, setCapacityStatus] = useState<CapacityStatus | null>(null)
  const [processingHoldId, setProcessingHoldId] = useState<number | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("pull-list")
  const [expiringHolds, setExpiringHolds] = useState<ExpiringHoldsResponse | null>(null)
  const [batchAssigning, setBatchAssigning] = useState(false)
  const [pendingNotPickedUp, setPendingNotPickedUp] = useState<number | null>(null)
  const [pendingRequeue, setPendingRequeue] = useState<number | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || user.role === "patron")) {
      toast.error(t('toast.acquisitionManagement.staffAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate, t])

  useEffect(() => {
    if (isAuthenticated && token && user && user.role !== "patron") {
      loadPullList()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, token, user])

  const loadPullList = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const url = selectedLocation
        ? `/circulation/holds/pull-list?location=${encodeURIComponent(selectedLocation)}`
        : "/circulation/holds/pull-list"

      const response = await fetchApi(url, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setPullList(response)

      // Load capacity status using the selected location
      if (selectedLocation) {
        try {
          const capacityResponse = await fetchApi(
            `/circulation/holds/shelf-capacity?location=${encodeURIComponent(selectedLocation)}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          setCapacityStatus(capacityResponse)
        } catch {
          setCapacityStatus(null)
        }
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.staffHoldShelf.failedToLoadPullList'))
    } finally {
      setIsLoading(false)
    }
  }

  const loadExpiringHolds = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetchApi<ExpiringHoldsResponse>(
        "/circulation/holds/expiring?hours=48",
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setExpiringHolds(response)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.staffHoldShelf.failedToLoadExpiringHolds'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode)
    if (mode === "expiring") {
      loadExpiringHolds()
    } else {
      loadPullList()
    }
  }

  const handleMarkNotPickedUp = async (holdId: number) => {
    if (!token) return
    setProcessingHoldId(holdId)
    try {
      const response = await fetchApi<MarkNotPickedUpResponse>(
        `/circulation/holds/${holdId}/mark-not-picked-up`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      toast.success(t('staffHoldShelf.holdMarkedAsNotPicked'))
      if (response.next_hold_promoted) {
        toast.success(t('toast.staffHoldShelf.queueAdvancedToPatronname', { patronname: response.next_hold?.patron_name }))
      }
      await loadPullList()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.staffHoldShelf.failedToMarkHold'))
    } finally {
      setProcessingHoldId(null)
    }
  }

  const handleRequeue = async (holdId: number) => {
    if (!token) return
    setProcessingHoldId(holdId)
    try {
      const response = await fetchApi<{ message: string }>(
        `/circulation/holds/${holdId}/requeue`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      toast.success(response.message)
      if (viewMode === "expiring") {
        await loadExpiringHolds()
      } else {
        await loadPullList()
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.staffHoldShelf.failedToRequeueHold'))
    } finally {
      setProcessingHoldId(null)
    }
  }

  const handleBatchAssignSlots = async () => {
    if (!token) return
    setBatchAssigning(true)
    try {
      // Use branch_id=1 as default; in production this would use the selected branch
      const response = await fetchApi<{ assigned_count: number }>(
        "/circulation/holds/batch-assign-slots?branch_id=1",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      toast.success(t('toast.staffHoldShelf.assignedShelfSlotsToAssignedcount', { assignedcount: response.assigned_count }))
      await loadPullList()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.staffHoldShelf.failedToBatchAssignSlots'))
    } finally {
      setBatchAssigning(false)
    }
  }

  const handlePrintSlip = async (holdId: number) => {
    if (!token) return
    try {
      const slip = await fetchApi<{
        hold_id: number
        item_title: string
        item_author: string | null
        call_number: string | null
        patron_initials: string
        patron_name: string
        shelf_slot: string | null
        expires_at: string | null
        qr_pickup_code: string | null
        barcode: string | null
        pickup_location: string | null
      }>(`/circulation/holds/${holdId}/slip`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      const printWindow = window.open("", "", "width=400,height=600")
      if (printWindow) {
        const expiresFormatted = slip.expires_at
          ? new Date(slip.expires_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "N/A"

        const qrUrl = "" // QR generation removed: patron codes must not be sent to third-party servers

        printWindow.document.write(`
          <html>
            <head>
              <title>Hold Shelf Slip</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 8px; width: 280px; }
                .slip { border: 2px solid #2C1810; padding: 10px; }
                .initials { font-size: 36pt; font-weight: bold; text-align: center; color: #2C1810; padding: 8px 0; border-bottom: 2px solid #5C4F3D; margin-bottom: 8px; letter-spacing: 4px; }
                .slot { font-size: 20pt; font-weight: bold; color: #2E7D32; text-align: center; padding: 6px; background: #E8F5E9; border-radius: 4px; margin-bottom: 8px; }
                .title { font-weight: bold; font-size: 10pt; word-wrap: break-word; }
                .author { font-size: 9pt; color: #666; }
                .details { font-size: 8pt; color: #888; margin-top: 4px; }
                .patron { font-size: 9pt; margin: 4px 0; }
                .expiry { background: #FFF9E6; border: 1px solid #E89B44; padding: 6px; margin: 8px 0; text-align: center; border-radius: 4px; }
                .expiry-label { font-size: 8pt; color: #666; }
                .expiry-date { font-size: 11pt; font-weight: bold; color: #C41E3A; }
                .qr { text-align: center; margin: 8px 0 4px; padding-top: 8px; border-top: 1px dashed #ccc; }
                .qr img { width: 100px; height: 100px; }
                .qr-label { font-size: 7pt; color: #999; margin-top: 4px; }
                .location { font-size: 8pt; color: #666; text-align: center; margin-top: 4px; }
              </style>
            </head>
            <body>
              <div class="slip">
                <div class="initials">${esc(slip.patron_initials)}</div>
                ${slip.shelf_slot ? `<div class="slot">${esc(slip.shelf_slot)}</div>` : ""}
                <div style="margin: 8px 0; padding: 6px 0; border-bottom: 1px dashed #ccc;">
                  <div class="title">${esc(slip.item_title)}</div>
                  ${slip.item_author ? `<div class="author">${esc(slip.item_author)}</div>` : ""}
                  <div class="details">
                    ${slip.call_number ? `Call#: ${esc(slip.call_number)}` : ""}
                    ${slip.barcode ? ` | ${esc(slip.barcode)}` : ""}
                  </div>
                </div>
                <div class="patron"><strong>${esc(slip.patron_name)}</strong></div>
                <div class="expiry">
                  <div class="expiry-label">PICK UP BY</div>
                  <div class="expiry-date">${esc(expiresFormatted)}</div>
                </div>
                ${
                  qrUrl
                    ? `<div class="qr">
                    <img src="${qrUrl}" alt="Pickup QR" />
                    <div class="qr-label">Scan for self-pickup</div>
                  </div>`
                    : ""
                }
                ${slip.pickup_location ? `<div class="location">${esc(slip.pickup_location)}</div>` : ""}
              </div>
            </body>
          </html>
        `)
        printWindow.document.close()
        printWindow.print()
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.staffHoldShelf.failedToPrintSlip'))
    }
  }

  const handlePrintLabels = (items: PullListItem[]) => {
    const printWindow = window.open("", "", "width=800,height=600")
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Hold Shelf Labels</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .label {
                display: inline-block;
                border: 1px solid #ccc;
                padding: 10px;
                margin: 5px;
                width: 220px;
                text-align: center;
              }
              .initials {
                font-size: 24px;
                font-weight: bold;
                color: #2563eb;
              }
              .slot {
                font-size: 16px;
                font-weight: bold;
                color: #2E7D32;
                background: #E8F5E9;
                padding: 2px 8px;
                border-radius: 4px;
                display: inline-block;
                margin-top: 4px;
              }
              .title {
                font-size: 11px;
                margin-top: 5px;
                word-wrap: break-word;
              }
              .on-way {
                font-size: 10px;
                color: #1565C0;
                font-weight: bold;
              }
            </style>
          </head>
          <body>
            <h2>Hold Shelf Labels</h2>
            ${items
              .map(
                (item) => `
              <div class="label">
                <div class="initials">${esc(item.patron_initials)}</div>
                ${item.shelf_slot ? `<div class="slot">${esc(item.shelf_slot)}</div>` : ""}
                <div class="title">${esc(item.item_title)}</div>
                ${item.patron_on_way ? '<div class="on-way">ON WAY</div>' : ""}
              </div>
            `
              )
              .join("")}
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  const onWayCount = pullList
    ? pullList.locations.reduce(
        (sum, loc) => sum + loc.items.filter((i) => i.patron_on_way).length,
        0
      )
    : 0

  const noShowCount = pullList
    ? pullList.locations.reduce(
        (sum, loc) => sum + loc.items.filter((i) => i.no_show_count > 0).length,
        0
      )
    : 0

  return (
    <AdminShell title="Smart Hold Shelf">
        <div className="p-8">
          <div className="mb-8 flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Smart Hold Shelf
              </h1>
              <p className="mt-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                Automated shelf management with slot assignment, QR pickup, and expiry tracking
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleBatchAssignSlots}
                disabled={batchAssigning}
                className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
              >
                {batchAssigning ? (
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                ) : (
                  <LayoutGrid className="h-4 w-4" />
                )}
                Assign All Slots
              </button>
            </div>
          </div>

          {/* View Mode Tabs */}
          <div className="mb-6 flex gap-2 border-b border-lsc-border dark:border-earth-700">
            <button
              onClick={() => handleViewModeChange("pull-list")}
              className={`px-4 py-2 -mb-px font-medium transition-colors ${
                viewMode === "pull-list"
                  ? "border-b-2 border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
                  : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900"
              }`}
            >
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Hold Shelf
              </span>
            </button>
            <button
              onClick={() => handleViewModeChange("expiring")}
              className={`px-4 py-2 -mb-px font-medium transition-colors ${
                viewMode === "expiring"
                  ? "border-b-2 border-red-600 text-red-600"
                  : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900"
              }`}
            >
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Expiring Soon
              </span>
            </button>
          </div>

          {/* Capacity Warning */}
          {capacityStatus && capacityStatus.is_over_warning && (
            <div className="mb-6 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <h3 className="font-serif font-semibold text-amber-900 dark:text-amber-200">
                  Hold Shelf Capacity Warning
                </h3>
                <p className="text-sm text-amber-800 dark:text-amber-300 mt-1">
                  {capacityStatus.branch_name} is at {capacityStatus.capacity_percentage}% capacity
                  ({capacityStatus.ready_holds_count} of {capacityStatus.capacity_limit} items).
                  {capacityStatus.expiring_today_count > 0 &&
                    ` ${capacityStatus.expiring_today_count} expire today.`}
                  {capacityStatus.expiring_tomorrow_count > 0 &&
                    ` ${capacityStatus.expiring_tomorrow_count} expire tomorrow.`}
                </p>
              </div>
            </div>
          )}

          {/* Stats Bar */}
          {viewMode === "pull-list" && pullList && (
            <div className="mb-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="rounded-lg bg-lsc-white dark:bg-earth-800 p-4 border border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Items</div>
                <div className="text-2xl font-bold mt-1">{pullList.total_items}</div>
              </div>
              <div className="rounded-lg bg-lsc-white dark:bg-earth-800 p-4 border border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Locations</div>
                <div className="text-2xl font-bold mt-1">{pullList.locations.length}</div>
              </div>
              <div className="rounded-lg bg-lsc-white dark:bg-earth-800 p-4 border border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Expiring Today</div>
                <div className="text-2xl font-bold mt-1 text-red-600">
                  {pullList.locations.reduce(
                    (sum, loc) =>
                      sum + loc.items.filter((item) => item.days_until_expiry === 0).length,
                    0
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-lsc-white dark:bg-earth-800 p-4 border border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Critical (&le;1 day)</div>
                <div className="text-2xl font-bold mt-1 text-red-600">
                  {pullList.locations.reduce(
                    (sum, loc) =>
                      sum +
                      loc.items.filter(
                        (item) => item.days_until_expiry !== null && item.days_until_expiry <= 1
                      ).length,
                    0
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-lsc-white dark:bg-earth-800 p-4 border border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-1">
                  <Navigation className="h-3 w-3" /> On Way
                </div>
                <div className="text-2xl font-bold mt-1 text-lsc-orange dark:text-lsc-orange-light">{onWayCount}</div>
              </div>
              <div className="rounded-lg bg-lsc-white dark:bg-earth-800 p-4 border border-lsc-border dark:border-earth-700">
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-1">
                  <UserX className="h-3 w-3" /> No-Shows
                </div>
                <div className="text-2xl font-bold mt-1 text-orange-600">{noShowCount}</div>
              </div>
            </div>
          )}

          {/* Location Filter */}
          {viewMode === "pull-list" && pullList && pullList.locations.length > 1 && (
            <div className="mb-6 flex gap-2 flex-wrap">
              <button
                onClick={() => {
                  setSelectedLocation(null)
                  setPullList(null)
                  loadPullList()
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedLocation === null
                    ? "bg-lsc-orange text-white"
                    : "bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                }`}
              >
                All Locations
              </button>
              {pullList.locations.map((loc) => (
                <button
                  key={loc.location}
                  onClick={() => {
                    setSelectedLocation(loc.location)
                    setPullList(null)
                    loadPullList()
                  }}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    selectedLocation === loc.location
                      ? "bg-lsc-orange text-white"
                      : "bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                  }`}
                >
                  {loc.location} ({loc.item_count})
                </button>
              ))}
            </div>
          )}

          {/* Main Content */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
            </div>
          ) : viewMode === "expiring" && expiringHolds ? (
            /* Expiring Holds View */
            <div className="rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden bg-lsc-white dark:bg-earth-800">
              <div className="bg-red-50 dark:bg-red-900/20 px-6 py-4 border-b border-lsc-border dark:border-earth-700">
                <h3 className="font-serif font-semibold text-red-900 dark:text-red-200">
                  Holds Expiring in 48 Hours ({expiringHolds.total_expiring})
                </h3>
                <p className="text-sm text-red-800 dark:text-red-300 mt-1">
                  Sorted by expiration time - most urgent first
                </p>
              </div>
              {expiringHolds.holds.length === 0 ? (
                <div className="p-12 text-center">
                  <CheckCircle2 className="h-12 w-12 text-green-400 mx-auto mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                    No holds expiring in the next 48 hours
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900">
                        <th className="px-6 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                          Slot
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                          Patron
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                          Item
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                          Expires In
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {expiringHolds.holds.map((hold) => (
                        <tr
                          key={hold.hold_id}
                          className="border-b border-lsc-border dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                        >
                          <td className="px-6 py-4">
                            {hold.shelf_slot ? (
                              <span className="inline-block bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-2 py-1 rounded font-mono font-bold text-sm">
                                {hold.shelf_slot}
                              </span>
                            ) : (
                              <span className="text-earth-600 text-sm">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-earth-100 dark:bg-earth-800/30">
                                <span className="text-sm font-bold text-lsc-orange dark:text-lsc-orange-light">
                                  {hold.patron_initials}
                                </span>
                              </div>
                              <div className="text-sm">
                                <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                                  {hold.patron_name}
                                </div>
                                <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                  {hold.patron_library_card}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                              {hold.item_title}
                            </div>
                            {hold.item_author && (
                              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                {hold.item_author}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`font-bold text-sm ${
                                hold.hours_until_expiry !== null && hold.hours_until_expiry <= 6
                                  ? "text-red-600"
                                  : hold.hours_until_expiry !== null &&
                                      hold.hours_until_expiry <= 24
                                    ? "text-orange-600"
                                    : "text-yellow-600"
                              }`}
                            >
                              {hold.hours_until_expiry !== null
                                ? hold.hours_until_expiry <= 1
                                  ? "< 1 hr"
                                  : `${Math.round(hold.hours_until_expiry)} hrs`
                                : "Unknown"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {hold.patron_on_way && (
                              <span className="inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light text-sm font-medium">
                                <Navigation className="h-3 w-3" /> On Way
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleRequeue(hold.hold_id)}
                                disabled={processingHoldId === hold.hold_id}
                                className="flex items-center gap-1 px-2 py-1 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 rounded hover:bg-amber-100 transition-colors disabled:opacity-50"
                                title={t('staffHoldShelf.reQueueToEndOf')}
                              >
                                <RotateCcw className="h-3 w-3" />
                                Re-queue
                              </button>
                              <button
                                onClick={() => handleMarkNotPickedUp(hold.hold_id)}
                                disabled={processingHoldId === hold.hold_id}
                                className="flex items-center gap-1 px-2 py-1 text-xs bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                                title={t('staffHoldShelf.expireAndAdvanceQueue')}
                              >
                                <Trash2 className="h-3 w-3" />
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : pullList ? (
            /* Pull List View */
            <div className="space-y-6">
              {pullList.locations.map((locationGroup) => (
                <div
                  key={locationGroup.location}
                  className="rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden bg-lsc-white dark:bg-earth-800"
                >
                  {/* Location Header */}
                  <div className="bg-earth-50 dark:bg-earth-900 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
                    <div>
                      <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                        {locationGroup.location}
                      </h3>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        {locationGroup.item_count} items ready for pickup
                      </p>
                    </div>
                    <button
                      onClick={() => handlePrintLabels(locationGroup.items)}
                      className="flex items-center gap-2 px-4 py-2 bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light rounded-lg hover:bg-earth-100 transition-colors"
                    >
                      <PrinterIcon className="h-4 w-4" />
                      Print Labels
                    </button>
                  </div>

                  {/* Items Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900">
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Slot
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Patron
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Item Title
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Call #
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Expires
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {locationGroup.items.map((item) => (
                          <tr
                            key={item.hold_id}
                            className="border-b border-lsc-border dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                          >
                            <td className="px-4 py-4">
                              {item.shelf_slot ? (
                                <span className="inline-block bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-2 py-1 rounded font-mono font-bold text-sm">
                                  {item.shelf_slot}
                                </span>
                              ) : (
                                <span className="text-earth-600 text-sm">-</span>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-earth-100 dark:bg-earth-800/30">
                                  <span className="text-sm font-bold text-lsc-orange dark:text-lsc-orange-light">
                                    {item.patron_initials}
                                  </span>
                                </div>
                                <div className="text-sm">
                                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                                    {item.patron_name}
                                  </div>
                                  <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                    {item.patron_library_card}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                {item.item_title}
                              </div>
                              {item.item_author && (
                                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  {item.item_author}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {item.call_number || "-"}
                            </td>
                            <td className="px-4 py-4">
                              <div
                                className={`flex items-center gap-1 text-sm font-medium ${getUrgencyColor(item.days_until_expiry)}`}
                              >
                                <Clock className="h-3 w-3" />
                                {getUrgencyLabel(item.days_until_expiry)}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex flex-col gap-1">
                                {item.patron_on_way && (
                                  <span className="inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light text-xs font-medium">
                                    <Navigation className="h-3 w-3" /> On Way
                                  </span>
                                )}
                                {item.no_show_count > 0 && (
                                  <span className="inline-flex items-center gap-1 text-orange-600 text-xs font-medium">
                                    <UserX className="h-3 w-3" /> {item.no_show_count} no-show
                                    {item.no_show_count > 1 ? "s" : ""}
                                  </span>
                                )}
                                {item.qr_pickup_code && (
                                  <span className="inline-flex items-center gap-1 text-green-600 text-xs">
                                    <QrCode className="h-3 w-3" /> QR
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handlePrintSlip(item.hold_id)}
                                  className="flex items-center gap-1 px-2 py-1 text-xs bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light rounded hover:bg-earth-100 transition-colors"
                                  title={t('staffHoldShelf.printShelfSlipWithQr')}
                                >
                                  <ScanLine className="h-3 w-3" />
                                  Slip
                                </button>
                                <button
                                  onClick={() => handleRequeue(item.hold_id)}
                                  disabled={processingHoldId === item.hold_id}
                                  className="flex items-center gap-1 px-2 py-1 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 rounded hover:bg-amber-100 transition-colors disabled:opacity-50"
                                  title={t('staffHoldShelf.reQueueToEndOf2')}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => handleMarkNotPickedUp(item.hold_id)}
                                  disabled={processingHoldId === item.hold_id}
                                  className="flex items-center gap-1 px-2 py-1 text-xs bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                                  title={t('staffHoldShelf.markNotPickedUp')}
                                >
                                  {processingHoldId === item.hold_id ? (
                                    <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
                                  ) : (
                                    <Trash2 className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-12 text-center">
              <CheckCircle2 className="h-12 w-12 text-earth-300 mx-auto mb-4" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                No ready holds at this time
              </p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                All patrons have picked up their items
              </p>
            </div>
          )}
      </div>
      {/* Confirmation: Mark Not Picked Up */}
      <DestructiveActionDialog
        isOpen={pendingNotPickedUp !== null}
        title="Mark as Not Picked Up"
        message="This hold will be marked as not picked up. The item will be returned to the shelf and the next patron in the queue will be notified."
        onConfirm={() => {
          if (pendingNotPickedUp !== null) {
            handleMarkNotPickedUp(pendingNotPickedUp)
            setPendingNotPickedUp(null)
          }
        }}
        onCancel={() => setPendingNotPickedUp(null)}
      />

      {/* Confirmation: Re-queue Hold */}
      <DestructiveActionDialog
        isOpen={pendingRequeue !== null}
        title="Re-queue Hold"
        message="This will move the hold to the end of the queue. The patron will need to wait for the item again."
        onConfirm={() => {
          if (pendingRequeue !== null) {
            handleRequeue(pendingRequeue)
            setPendingRequeue(null)
          }
        }}
        onCancel={() => setPendingRequeue(null)}
      />

    </AdminShell>
  )
}
