import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { AlertTriangle, Loader2, PrinterIcon, Trash2, CheckCircle2, Clock } from "lucide-react"
import toast from "react-hot-toast"
import { fetchApi } from "@/lib/api-client"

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
}

const getUrgencyColor = (daysUntilExpiry: number | null): string => {
  if (daysUntilExpiry === null) return "text-earth-600 dark:text-earth-400"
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

export default function StaffHoldShelfPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [pullList, setPullList] = useState<PullListResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [capacityStatus, setCapacityStatus] = useState<CapacityStatus | null>(null)
  const [processingHoldId, setProcessingHoldId] = useState<number | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  useEffect(() => {
    if (isAuthenticated && token && user && user.role !== "PATRON") {
      loadPullList()
    }
  }, [isAuthenticated, token, user])

  const loadPullList = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const url = selectedLocation
        ? `/api/v1/circulation/holds/pull-list?location=${encodeURIComponent(selectedLocation)}`
        : "/api/v1/circulation/holds/pull-list"

      const response = await fetchApi(url, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setPullList(response)

      // Load capacity status using the selected location
      if (selectedLocation) {
        try {
          const capacityResponse = await fetchApi(
            `/api/v1/circulation/holds/shelf-capacity?location=${encodeURIComponent(selectedLocation)}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          setCapacityStatus(capacityResponse)
        } catch {
          // Shelf capacity endpoint may not support location param yet
          setCapacityStatus(null)
        }
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load pull list")
    } finally {
      setIsLoading(false)
    }
  }

  const handleMarkNotPickedUp = async (holdId: number) => {
    if (!token) return
    setProcessingHoldId(holdId)
    try {
      const response = await fetchApi<Response>(
        `/api/v1/circulation/holds/${holdId}/mark-not-picked-up`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      toast.success("Hold marked as not picked up")
      if (response.next_hold_promoted) {
        toast.success(`Queue advanced to: ${response.next_hold.patron_name}`)
      }
      await loadPullList()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to mark hold")
    } finally {
      setProcessingHoldId(null)
    }
  }

  const handlePrintLabels = (items: PullListItem[]) => {
    // Generate printable labels with patron initials
    const labelContent = items
      .map(item => `${item.patron_initials} | ${item.item_title}`)
      .join("\n")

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
                width: 200px;
                text-align: center;
              }
              .initials {
                font-size: 24px;
                font-weight: bold;
                color: #2563eb;
              }
              .title {
                font-size: 12px;
                margin-top: 5px;
                word-wrap: break-word;
              }
            </style>
          </head>
          <body>
            <h2>Hold Shelf Labels</h2>
            ${items
              .map(
                item => `
              <div class="label">
                <div class="initials">${(item.patron_initials || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] || c))}</div>
                <div class="title">${(item.item_title || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] || c))}</div>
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
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-earth-50 dark:bg-earth-900">
      <StaffSidebar />

      <div className="flex-1 overflow-auto">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Hold Shelf Management</h1>
            <p className="mt-2 text-earth-600 dark:text-earth-400">Manage ready holds and pickup deadlines efficiently</p>
          </div>

          {/* Capacity Warning */}
          {capacityStatus && capacityStatus.is_over_warning && (
            <div className="mb-6 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-900 dark:text-amber-200">Hold Shelf Capacity Warning</h3>
                <p className="text-sm text-amber-800 dark:text-amber-300 mt-1">
                  {capacityStatus.branch_name} is at {capacityStatus.capacity_percentage}% capacity
                  ({capacityStatus.ready_holds_count} of {capacityStatus.capacity_limit} items)
                </p>
              </div>
            </div>
          )}

          {/* Pull List Stats */}
          {pullList && (
            <div className="mb-6 grid grid-cols-4 gap-4">
              <div className="rounded-lg bg-white dark:bg-earth-800 p-4 border border-earth-200 dark:border-earth-700">
                <div className="text-sm text-earth-600 dark:text-earth-400">Total Items</div>
                <div className="text-2xl font-bold mt-1">{pullList.total_items}</div>
              </div>
              <div className="rounded-lg bg-white dark:bg-earth-800 p-4 border border-earth-200 dark:border-earth-700">
                <div className="text-sm text-earth-600 dark:text-earth-400">Locations</div>
                <div className="text-2xl font-bold mt-1">{pullList.locations.length}</div>
              </div>
              <div className="rounded-lg bg-white dark:bg-earth-800 p-4 border border-earth-200 dark:border-earth-700">
                <div className="text-sm text-earth-600 dark:text-earth-400">Expiring Today</div>
                <div className="text-2xl font-bold mt-1">
                  {pullList.locations.reduce(
                    (sum, loc) =>
                      sum +
                      loc.items.filter(item => item.days_until_expiry === 0).length,
                    0
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-white dark:bg-earth-800 p-4 border border-earth-200 dark:border-earth-700">
                <div className="text-sm text-earth-600 dark:text-earth-400">Critical (≤1 day)</div>
                <div className="text-2xl font-bold mt-1 text-red-600">
                  {pullList.locations.reduce(
                    (sum, loc) =>
                      sum +
                      loc.items.filter(
                        item => item.days_until_expiry !== null && item.days_until_expiry <= 1
                      ).length,
                    0
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Location Filter */}
          {pullList && pullList.locations.length > 1 && (
            <div className="mb-6 flex gap-2 flex-wrap">
              <button
                onClick={() => {
                  setSelectedLocation(null)
                  setPullList(null)
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedLocation === null
                    ? "bg-blue-600 text-white"
                    : "bg-white dark:bg-earth-800 text-earth-700 dark:text-earth-200 border border-earth-200 dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                }`}
              >
                All Locations
              </button>
              {pullList.locations.map(loc => (
                <button
                  key={loc.location}
                  onClick={() => {
                    setSelectedLocation(loc.location)
                    setPullList(null)
                  }}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    selectedLocation === loc.location
                      ? "bg-blue-600 text-white"
                      : "bg-white dark:bg-earth-800 text-earth-700 dark:text-earth-200 border border-earth-200 dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                  }`}
                >
                  {loc.location} ({loc.item_count})
                </button>
              ))}
            </div>
          )}

          {/* Pull List Display */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 motion-safe:animate-spin text-earth-500 dark:text-earth-400" />
            </div>
          ) : pullList ? (
            <div className="space-y-6">
              {pullList.locations.map(locationGroup => (
                <div key={locationGroup.location} className="rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden bg-white dark:bg-earth-800">
                  {/* Location Header */}
                  <div className="bg-earth-50 dark:bg-earth-900 px-6 py-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-earth-900 dark:text-earth-50">{locationGroup.location}</h3>
                      <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">{locationGroup.item_count} items ready for pickup</p>
                    </div>
                    <button
                      onClick={() => handlePrintLabels(locationGroup.items)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <PrinterIcon className="h-4 w-4" />
                      Print Labels
                    </button>
                  </div>

                  {/* Items Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900">
                          <th className="px-6 py-3 text-left text-xs font-semibold text-earth-700 dark:text-earth-200">Patron</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-earth-700 dark:text-earth-200">Item Title</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-earth-700 dark:text-earth-200">Call #</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-earth-700 dark:text-earth-200">Expires</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-earth-700 dark:text-earth-200">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {locationGroup.items.map(item => (
                          <tr key={item.hold_id} className="border-b border-earth-200 dark:border-earth-700 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
                                  <span className="text-sm font-bold text-blue-700 dark:text-blue-300">{item.patron_initials}</span>
                                </div>
                                <div className="text-sm">
                                  <div className="font-medium text-earth-900 dark:text-earth-50">{item.patron_name}</div>
                                  <div className="text-earth-600 dark:text-earth-400">{item.patron_library_card}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm font-medium text-earth-900 dark:text-earth-50">{item.item_title}</div>
                              {item.item_author && (
                                <div className="text-sm text-earth-600 dark:text-earth-400">{item.item_author}</div>
                              )}
                            </td>
                            <td className="px-6 py-4 text-sm text-earth-600 dark:text-earth-400">{item.call_number || "-"}</td>
                            <td className="px-6 py-4">
                              <div className={`flex items-center gap-2 text-sm font-medium ${getUrgencyColor(item.days_until_expiry)}`}>
                                <Clock className="h-4 w-4" />
                                {getUrgencyLabel(item.days_until_expiry)}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <button
                                onClick={() => handleMarkNotPickedUp(item.hold_id)}
                                disabled={processingHoldId === item.hold_id}
                                className="flex items-center gap-2 px-3 py-2 text-sm bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                              >
                                {processingHoldId === item.hold_id ? (
                                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                                Not Picked Up
                              </button>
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
            <div className="rounded-lg border border-earth-200 dark:border-earth-700 p-12 text-center">
              <CheckCircle2 className="h-12 w-12 text-earth-300 mx-auto mb-4" />
              <p className="text-earth-600 dark:text-earth-400 font-medium">No ready holds at this time</p>
              <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">All patrons have picked up their items</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
