import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  AlertCircle, Loader2, Clock, Users, Search, Eye,
  CheckCircle, XCircle, Filter, RefreshCw, MessageSquare,
  MapPin, Calendar, User, FileText, ChevronDown, ChevronUp,
  Play, AlertTriangle, History, TrendingUp
} from "lucide-react"
import toast from "react-hot-toast"
import {
  listClaims,
  startClaimReview,
  startClaimSearch,
  resolveClaim,
  getPatronClaimsHistory,
  getOverdueDisputes,
  ClaimsReturnedDispute,
  ClaimDisputeStatus,
  PatronClaimsHistory,
} from "../api/staff-api"

type TabId = "active" | "resolved" | "overdue" | "statistics"

// Status display helpers
function getClaimStatusColor(status: ClaimDisputeStatus): string {
  switch (status) {
    case "filed": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "under_review": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
    case "searching": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
    case "resolved_approved": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "resolved_denied": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    case "resolved_found": return "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400"
    default: return "bg-earth-100 text-earth-800"
  }
}

function getStatusLabel(status: ClaimDisputeStatus): string {
  switch (status) {
    case "filed": return "Pending Review"
    case "under_review": return "Under Review"
    case "searching": return "Searching"
    case "resolved_approved": return "Approved"
    case "resolved_denied": return "Denied"
    case "resolved_found": return "Item Found"
    default: return status
  }
}

function formatDate(dateString: string | null): string {
  if (!dateString) return "-"
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  })
}

function formatDateTime(dateString: string | null): string {
  if (!dateString) return "-"
  return new Date(dateString).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  })
}

function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "-"
  return `$${amount.toFixed(2)}`
}

// Claim Detail Modal Component
function ClaimDetailModal({
  claim,
  onClose,
  onStartReview,
  onStartSearch,
  onResolve,
  isLoading
}: {
  claim: ClaimsReturnedDispute
  onClose: () => void
  onStartReview: (notes: string) => void
  onStartSearch: (locations: string[], notes: string) => void
  onResolve: (approved: boolean, reason: string, itemFound?: boolean, creditAmount?: number) => void
  isLoading: boolean
}) {
  const [showResolveForm, setShowResolveForm] = useState(false)
  const [showSearchForm, setShowSearchForm] = useState(false)
  const [searchLocations, setSearchLocations] = useState("")
  const [searchNotes, setSearchNotes] = useState("")
  const [resolveApproved, setResolveApproved] = useState(true)
  const [resolveReason, setResolveReason] = useState("")
  const [itemFound, setItemFound] = useState(false)
  const [creditAmount, setCreditAmount] = useState("")

  const isResolved = claim.status === "resolved_approved" || claim.status === "resolved_denied" || claim.status === "resolved_found"
  const canStartReview = claim.status === "filed"
  const canStartSearch = claim.status === "under_review"
  const canResolve = !isResolved

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 p-6 border-b border-lsc-border dark:border-earth-700 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Claim #{claim.id}
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Filed {formatDateTime(claim.filed_at)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getClaimStatusColor(claim.status)}`}>
              {getStatusLabel(claim.status)}
            </span>
            <button onClick={onClose} className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg">
              <XCircle className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Item & Patron Info */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <FileText className="w-4 h-4" /> Item Information
              </h3>
              <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4 space-y-2">
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                  {claim.item_title || `Item #${claim.item_copy_id}`}
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Checkout ID: {claim.checkout_id}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <User className="w-4 h-4" /> Patron Information
              </h3>
              <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4 space-y-2">
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                  {claim.patron_name || `Patron #${claim.patron_id}`}
                </p>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Previous claims:
                  <span className={claim.patron_previous_claims_count >= 3 ? "text-red-600 dark:text-red-400 font-medium ml-1" : "ml-1"}>
                    {claim.patron_previous_claims_count}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Claim Details */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> Patron Statement
            </h3>
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">
                {claim.patron_statement}
              </p>
            </div>
          </div>

          {/* Return Details */}
          <div className="grid md:grid-cols-2 gap-6">
            {claim.claimed_return_date && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80 flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Claimed Return Date
                </h4>
                <p className="text-lsc-dark dark:text-lsc-cream">
                  {formatDate(claim.claimed_return_date)}
                </p>
              </div>
            )}
            {claim.claimed_return_location && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Claimed Return Location
                </h4>
                <p className="text-lsc-dark dark:text-lsc-cream">
                  {claim.claimed_return_location}
                </p>
              </div>
            )}
          </div>

          {/* Investigation Notes */}
          {claim.investigation_notes && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">
                Investigation Notes
              </h4>
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">
                  {claim.investigation_notes}
                </p>
              </div>
            </div>
          )}

          {/* Search Locations */}
          {claim.search_locations && claim.search_locations.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">
                Search Locations
              </h4>
              <div className="flex flex-wrap gap-2">
                {claim.search_locations.map((loc, i) => (
                  <span key={i} className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400 rounded-full text-sm">
                    {loc}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Resolution Info */}
          {isResolved && (
            <div className="space-y-4 border-t border-lsc-border dark:border-earth-700 pt-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Resolution</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Resolved</p>
                  <p className="text-lsc-dark dark:text-lsc-cream">{formatDateTime(claim.resolved_at)}</p>
                </div>
                {claim.reviewer_name && (
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Reviewed By</p>
                    <p className="text-lsc-dark dark:text-lsc-cream">{claim.reviewer_name}</p>
                  </div>
                )}
                {claim.credit_amount && (
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Credit Amount</p>
                    <p className="text-green-600 dark:text-green-400 font-medium">{formatCurrency(claim.credit_amount)}</p>
                  </div>
                )}
              </div>
              {claim.resolution_reason && (
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">Resolution Reason</p>
                  <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
                    <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">
                      {claim.resolution_reason}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          {canResolve && !showResolveForm && !showSearchForm && (
            <div className="flex flex-wrap gap-3 border-t border-lsc-border dark:border-earth-700 pt-4">
              {canStartReview && (
                <button
                  onClick={() => onStartReview("")}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  <Eye className="w-4 h-4" /> Start Review
                </button>
              )}
              {canStartSearch && (
                <button
                  onClick={() => setShowSearchForm(true)}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  <Search className="w-4 h-4" /> Start Search
                </button>
              )}
              <button
                onClick={() => setShowResolveForm(true)}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" /> Resolve Claim
              </button>
            </div>
          )}

          {/* Search Form */}
          {showSearchForm && (
            <div className="border-t border-lsc-border dark:border-earth-700 pt-4 space-y-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Start Search</h3>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Search Locations (comma-separated)
                </label>
                <input
                  type="text"
                  value={searchLocations}
                  onChange={(e) => setSearchLocations(e.target.value)}
                  placeholder="e.g., Main Stacks, Return Cart, Sorting Area"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Search Notes
                </label>
                <textarea
                  value={searchNotes}
                  onChange={(e) => setSearchNotes(e.target.value)}
                  rows={3}
                  placeholder="Notes about the search..."
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    const locations = searchLocations.split(",").map(l => l.trim()).filter(Boolean)
                    onStartSearch(locations, searchNotes)
                    setShowSearchForm(false)
                  }}
                  disabled={isLoading || !searchLocations.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  <Search className="w-4 h-4" /> Begin Search
                </button>
                <button
                  onClick={() => setShowSearchForm(false)}
                  className="px-4 py-2 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-earth-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Resolve Form */}
          {showResolveForm && (
            <div className="border-t border-lsc-border dark:border-earth-700 pt-4 space-y-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Resolve Claim</h3>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resolution"
                    checked={resolveApproved && !itemFound}
                    onChange={() => { setResolveApproved(true); setItemFound(false) }}
                    className="w-4 h-4 text-green-600"
                  />
                  <span className="text-lsc-dark dark:text-lsc-cream">Approve Claim</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resolution"
                    checked={!resolveApproved && !itemFound}
                    onChange={() => { setResolveApproved(false); setItemFound(false) }}
                    className="w-4 h-4 text-red-600"
                  />
                  <span className="text-lsc-dark dark:text-lsc-cream">Deny Claim</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resolution"
                    checked={itemFound}
                    onChange={() => { setItemFound(true); setResolveApproved(true) }}
                    className="w-4 h-4 text-teal-600"
                  />
                  <span className="text-lsc-dark dark:text-lsc-cream">Item Found</span>
                </label>
              </div>

              {resolveApproved && !itemFound && (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Credit Amount (optional)
                  </label>
                  <input
                    type="number"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    className="w-full max-w-xs px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Resolution Reason *
                </label>
                <textarea
                  value={resolveReason}
                  onChange={(e) => setResolveReason(e.target.value)}
                  rows={4}
                  placeholder="Explain the reason for this resolution..."
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    const credit = creditAmount ? parseFloat(creditAmount) : undefined
                    onResolve(resolveApproved, resolveReason, itemFound, credit)
                    setShowResolveForm(false)
                  }}
                  disabled={isLoading || !resolveReason.trim()}
                  className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors disabled:opacity-50 ${
                    itemFound ? "bg-teal-600 hover:bg-teal-700" :
                    resolveApproved ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {itemFound ? (
                    <><CheckCircle className="w-4 h-4" /> Mark Found</>
                  ) : resolveApproved ? (
                    <><CheckCircle className="w-4 h-4" /> Approve</>
                  ) : (
                    <><XCircle className="w-4 h-4" /> Deny</>
                  )}
                </button>
                <button
                  onClick={() => setShowResolveForm(false)}
                  className="px-4 py-2 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-earth-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Patron History Modal Component
function PatronHistoryModal({
  history,
  onClose
}: {
  history: PatronClaimsHistory
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-md w-full">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700 flex items-start justify-between">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Patron Claims History
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg">
            <XCircle className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Total Claims</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{history.total_claims}</p>
            </div>
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">This Year</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{history.claims_this_year}</p>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Approved</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{history.approved_claims}</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Denied</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{history.denied_claims}</p>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Pending</p>
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{history.pending_claims}</p>
            </div>
            <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Items Found</p>
              <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">{history.items_later_found}</p>
            </div>
          </div>

          <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Max Claims Allowed</span>
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">{history.max_claims_allowed}/year</span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Claims Remaining</span>
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                {Math.max(0, history.max_claims_allowed - history.claims_this_year)}
              </span>
            </div>
            {history.is_at_risk && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                <span className="text-red-700 dark:text-red-400 text-sm font-medium">
                  This patron is flagged as at-risk due to claim history
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function StaffClaimsReturnedPage(): React.ReactElement {
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("active")

  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [showUnresolvedOnly, setShowUnresolvedOnly] = useState(true)

  // Modal states
  const [selectedClaim, setSelectedClaim] = useState<ClaimsReturnedDispute | null>(null)
  const [selectedPatronId, setSelectedPatronId] = useState<number | null>(null)
  const [expandedClaimId, setExpandedClaimId] = useState<number | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, user, navigate])

  // Active claims query
  const { data: activeClaimsData, isLoading: activeLoading, refetch: refetchActive } = useQuery({
    queryKey: ["staff-claims-active", statusFilter, showUnresolvedOnly],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: 50, offset: 0 }
      return await listClaims(token, {
        ...(statusFilter && { status: statusFilter }),
        unresolved_only: showUnresolvedOnly,
        limit: 100,
      })
    },
    enabled: !!token && (activeTab === "active" || activeTab === "statistics"),
  })

  // Resolved claims query
  const { data: resolvedClaimsData, isLoading: resolvedLoading, refetch: refetchResolved } = useQuery({
    queryKey: ["staff-claims-resolved"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, limit: 50, offset: 0 }
      return await listClaims(token, {
        unresolved_only: false,
        limit: 100,
      })
    },
    enabled: !!token && activeTab === "resolved",
  })

  // Overdue disputes query
  const { data: overdueData, isLoading: overdueLoading, refetch: refetchOverdue } = useQuery({
    queryKey: ["staff-claims-overdue"],
    queryFn: async () => {
      if (!token) return { count: 0, items: [] }
      return await getOverdueDisputes(token)
    },
    enabled: !!token && (activeTab === "overdue" || activeTab === "statistics"),
  })

  // Patron history query
  const { data: patronHistory, isLoading: historyLoading } = useQuery({
    queryKey: ["patron-claims-history", selectedPatronId],
    queryFn: async () => {
      if (!token || !selectedPatronId) return null
      return await getPatronClaimsHistory(token, selectedPatronId)
    },
    enabled: !!token && !!selectedPatronId,
  })

  // Mutations
  const startReviewMutation = useMutation({
    mutationFn: async ({ disputeId, notes }: { disputeId: number; notes: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await startClaimReview(token, { dispute_id: disputeId, initial_notes: notes })
    },
    onSuccess: (result) => {
      toast.success(result.message || "Review started")
      queryClient.invalidateQueries({ queryKey: ["staff-claims-active"] })
      setSelectedClaim(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const startSearchMutation = useMutation({
    mutationFn: async ({ disputeId, locations, notes }: { disputeId: number; locations: string[]; notes: string }) => {
      if (!token) throw new Error("Not authenticated")
      return await startClaimSearch(token, { dispute_id: disputeId, search_locations: locations, search_notes: notes })
    },
    onSuccess: (result) => {
      toast.success(result.message || "Search started")
      queryClient.invalidateQueries({ queryKey: ["staff-claims-active"] })
      setSelectedClaim(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const resolveClaimMutation = useMutation({
    mutationFn: async ({
      disputeId,
      approved,
      reason,
      itemFound,
      creditAmount
    }: {
      disputeId: number
      approved: boolean
      reason: string
      itemFound?: boolean
      creditAmount?: number
    }) => {
      if (!token) throw new Error("Not authenticated")
      return await resolveClaim(token, {
        dispute_id: disputeId,
        approved,
        resolution_reason: reason,
        ...(itemFound !== undefined && { item_found: itemFound }),
        ...(creditAmount !== undefined && { credit_amount: creditAmount }),
      })
    },
    onSuccess: (result) => {
      toast.success(result.message || "Claim resolved")
      queryClient.invalidateQueries({ queryKey: ["staff-claims-active"] })
      queryClient.invalidateQueries({ queryKey: ["staff-claims-resolved"] })
      queryClient.invalidateQueries({ queryKey: ["staff-claims-overdue"] })
      setSelectedClaim(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleRefresh = () => {
    if (activeTab === "active") refetchActive()
    else if (activeTab === "resolved") refetchResolved()
    else if (activeTab === "overdue") refetchOverdue()
    else {
      refetchActive()
      refetchOverdue()
    }
  }

  // Calculate statistics
  const stats = {
    pending: activeClaimsData?.items.filter(c => c.status === "filed").length || 0,
    underReview: activeClaimsData?.items.filter(c => c.status === "under_review").length || 0,
    searching: activeClaimsData?.items.filter(c => c.status === "searching").length || 0,
    overdue: overdueData?.count || 0,
    totalActive: activeClaimsData?.items.length || 0,
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "active", label: "Active Claims", icon: <Clock className="w-4 h-4" />, count: stats.totalActive },
    { id: "resolved", label: "Resolved", icon: <CheckCircle className="w-4 h-4" /> },
    { id: "overdue", label: "Overdue", icon: <AlertTriangle className="w-4 h-4" />, count: stats.overdue },
    { id: "statistics", label: "Statistics", icon: <TrendingUp className="w-4 h-4" /> },
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") return <></>

  const currentClaims = activeTab === "active"
    ? activeClaimsData?.items
    : activeTab === "resolved"
    ? resolvedClaimsData?.items.filter(c => c.status === "resolved_approved" || c.status === "resolved_denied" || c.status === "resolved_found")
    : activeTab === "overdue"
    ? overdueData?.items
    : []

  const isLoading = activeTab === "active" ? activeLoading
    : activeTab === "resolved" ? resolvedLoading
    : activeTab === "overdue" ? overdueLoading
    : false

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="lost-damaged" />
        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <AlertCircle className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Claims Returned
                </h1>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Manage patron dispute resolution
                </p>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-200 dark:border-yellow-800">
              <div className="flex items-center gap-2 text-yellow-700 dark:text-yellow-400 mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Pending</span>
              </div>
              <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-300">{stats.pending}</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 mb-1">
                <Eye className="w-4 h-4" />
                <span className="text-sm">Under Review</span>
              </div>
              <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">{stats.underReview}</p>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 mb-1">
                <Search className="w-4 h-4" />
                <span className="text-sm">Searching</span>
              </div>
              <p className="text-2xl font-bold text-purple-800 dark:text-purple-300">{stats.searching}</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400 mb-1">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">Overdue</span>
              </div>
              <p className="text-2xl font-bold text-red-800 dark:text-red-300">{stats.overdue}</p>
            </div>
            <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-xl p-4 border border-lsc-border dark:border-earth-600">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-sm">Total Active</span>
              </div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.totalActive}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
                      : "border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={`px-2 py-0.5 text-xs rounded-full ${
                      activeTab === tab.id
                        ? "bg-lsc-orange text-white"
                        : "bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Active Claims Tab */}
          {activeTab === "active" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-4 items-center bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Filters:</span>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by claim status"
                  className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">All Statuses</option>
                  <option value="filed">Pending Review</option>
                  <option value="under_review">Under Review</option>
                  <option value="searching">Searching</option>
                </select>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnresolvedOnly}
                    onChange={(e) => setShowUnresolvedOnly(e.target.checked)}
                    className="w-4 h-4 rounded text-lsc-orange"
                  />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">Unresolved only</span>
                </label>
              </div>

              {/* Claims List */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : currentClaims && currentClaims.length > 0 ? (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {currentClaims.map((claim) => (
                      <div key={claim.id} className="p-4 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getClaimStatusColor(claim.status)}`}>
                                {getStatusLabel(claim.status)}
                              </span>
                              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                                Claim #{claim.id}
                              </span>
                            </div>
                            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                              {claim.item_title || `Item #${claim.item_copy_id}`}
                            </h3>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                              <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5" />
                                {claim.patron_name || `Patron #${claim.patron_id}`}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                Filed {formatDate(claim.filed_at)}
                              </span>
                              {claim.patron_previous_claims_count > 0 && (
                                <span className={`flex items-center gap-1 ${claim.patron_previous_claims_count >= 3 ? "text-red-600 dark:text-red-400" : ""}`}>
                                  <History className="w-3.5 h-3.5" />
                                  {claim.patron_previous_claims_count} previous claims
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setSelectedPatronId(claim.patron_id)}
                              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                              title="View Patron History"
                            >
                              <History className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setExpandedClaimId(expandedClaimId === claim.id ? null : claim.id)}
                              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                            >
                              {expandedClaimId === claim.id ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              onClick={() => setSelectedClaim(claim)}
                              className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Expanded Content */}
                        {expandedClaimId === claim.id && (
                          <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 space-y-3">
                            <div>
                              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">Patron Statement</p>
                              <p className="text-sm text-lsc-dark dark:text-lsc-cream bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
                                {claim.patron_statement}
                              </p>
                            </div>
                            {(claim.claimed_return_date || claim.claimed_return_location) && (
                              <div className="flex flex-wrap gap-4">
                                {claim.claimed_return_date && (
                                  <div>
                                    <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Return Date</p>
                                    <p className="text-sm text-lsc-dark dark:text-lsc-cream">{formatDate(claim.claimed_return_date)}</p>
                                  </div>
                                )}
                                {claim.claimed_return_location && (
                                  <div>
                                    <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Return Location</p>
                                    <p className="text-sm text-lsc-dark dark:text-lsc-cream">{claim.claimed_return_location}</p>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="flex gap-2 pt-2">
                              {claim.status === "filed" && (
                                <button
                                  onClick={() => startReviewMutation.mutate({ disputeId: claim.id, notes: "" })}
                                  disabled={startReviewMutation.isPending}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                  <Play className="w-3.5 h-3.5" /> Start Review
                                </button>
                              )}
                              <button
                                onClick={() => setSelectedClaim(claim)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" /> Full Details
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No claims found</p>
                  </div>
                )}
              </div>
              {activeClaimsData && (
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Showing {activeClaimsData.items.length} of {activeClaimsData.total} claims
                </div>
              )}
            </div>
          )}

          {/* Resolved Claims Tab */}
          {activeTab === "resolved" && (
            <div className="space-y-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {resolvedLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : currentClaims && currentClaims.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream/50 dark:bg-earth-700/50">
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          <th className="px-4 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Patron</th>
                          <th className="px-4 py-3 font-medium">Resolution</th>
                          <th className="px-4 py-3 font-medium">Credit</th>
                          <th className="px-4 py-3 font-medium">Resolved</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {currentClaims.map((claim) => (
                          <tr key={claim.id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">
                                {claim.item_title || `Item #${claim.item_copy_id}`}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {claim.patron_name || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getClaimStatusColor(claim.status)}`}>
                                {getStatusLabel(claim.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-green-600 dark:text-green-400">
                              {formatCurrency(claim.credit_amount)}
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDate(claim.resolved_at)}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => setSelectedClaim(claim)}
                                className="p-1.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No resolved claims found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Overdue Tab */}
          {activeTab === "overdue" && (
            <div className="space-y-4">
              <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
                <div className="flex items-center gap-2 text-red-800 dark:text-red-300">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-medium">
                    {overdueData?.count || 0} claims have exceeded the review period
                  </span>
                </div>
                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  These claims require immediate attention to maintain patron trust and meet service standards.
                </p>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {overdueLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
                  </div>
                ) : currentClaims && currentClaims.length > 0 ? (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {currentClaims.map((claim) => (
                      <div key={claim.id} className="p-4 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                Overdue
                              </span>
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getClaimStatusColor(claim.status)}`}>
                                {getStatusLabel(claim.status)}
                              </span>
                            </div>
                            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                              {claim.item_title || `Item #${claim.item_copy_id}`}
                            </h3>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                              <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5" />
                                {claim.patron_name || `Patron #${claim.patron_id}`}
                              </span>
                              <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                                <Calendar className="w-3.5 h-3.5" />
                                Filed {formatDate(claim.filed_at)}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => setSelectedClaim(claim)}
                            className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" /> Review Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/80">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-50 text-green-500" />
                    <p>No overdue claims - great job!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Statistics Tab */}
          {activeTab === "statistics" && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Status Breakdown */}
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Claims by Status</h3>
                  <div className="space-y-3">
                    {[
                      { status: "filed" as const, label: "Pending Review", color: "bg-yellow-500" },
                      { status: "under_review" as const, label: "Under Review", color: "bg-blue-500" },
                      { status: "searching" as const, label: "Search in Progress", color: "bg-purple-500" },
                    ].map(({ status, label, color }) => {
                      const count = activeClaimsData?.items.filter(c => c.status === status).length || 0
                      const total = activeClaimsData?.items.length || 1
                      const percentage = (count / total) * 100
                      return (
                        <div key={status}>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-lsc-dark dark:text-lsc-cream">{label}</span>
                            <span className="text-lsc-dark/70 dark:text-lsc-cream/80">{count}</span>
                          </div>
                          <div className="h-2 bg-lsc-cream dark:bg-earth-700 rounded-full overflow-hidden">
                            <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Quick Actions</h3>
                  <div className="space-y-3">
                    <button
                      onClick={() => setActiveTab("active")}
                      className="w-full flex items-center justify-between p-3 bg-lsc-cream/50 dark:bg-earth-700/50 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream">
                        <Clock className="w-4 h-4" /> Review Pending Claims
                      </span>
                      <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                        {stats.pending}
                      </span>
                    </button>
                    <button
                      onClick={() => setActiveTab("overdue")}
                      className="w-full flex items-center justify-between p-3 bg-lsc-cream/50 dark:bg-earth-700/50 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream">
                        <AlertTriangle className="w-4 h-4" /> Handle Overdue Claims
                      </span>
                      <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                        {stats.overdue}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setStatusFilter("searching")
                        setActiveTab("active")
                      }}
                      className="w-full flex items-center justify-between p-3 bg-lsc-cream/50 dark:bg-earth-700/50 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream">
                        <Search className="w-4 h-4" /> Check Search Progress
                      </span>
                      <span className="px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                        {stats.searching}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Process Guidelines */}
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5" /> Claims Process Guidelines
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium text-blue-700 dark:text-blue-400">1. Initial Review</h4>
                    <ul className="text-sm text-blue-600 dark:text-blue-400 space-y-1">
                      <li>Verify patron account standing</li>
                      <li>Check checkout history</li>
                      <li>Review patron statement</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium text-blue-700 dark:text-blue-400">2. Physical Search</h4>
                    <ul className="text-sm text-blue-600 dark:text-blue-400 space-y-1">
                      <li>Check claimed return location</li>
                      <li>Search sorting areas</li>
                      <li>Check shelving carts</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium text-blue-700 dark:text-blue-400">3. Resolution</h4>
                    <ul className="text-sm text-blue-600 dark:text-blue-400 space-y-1">
                      <li>Document findings thoroughly</li>
                      <li>Apply credits if approved</li>
                      <li>Notify patron of outcome</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Claim Detail Modal */}
      {selectedClaim && (
        <ClaimDetailModal
          claim={selectedClaim}
          onClose={() => setSelectedClaim(null)}
          onStartReview={(notes) => startReviewMutation.mutate({ disputeId: selectedClaim.id, notes })}
          onStartSearch={(locations, notes) => startSearchMutation.mutate({ disputeId: selectedClaim.id, locations, notes })}
          onResolve={(approved, reason, itemFound, creditAmount) =>
            resolveClaimMutation.mutate({
              disputeId: selectedClaim.id,
              approved,
              reason,
              ...(itemFound !== undefined && { itemFound }),
              ...(creditAmount !== undefined && { creditAmount })
            })
          }
          isLoading={startReviewMutation.isPending || startSearchMutation.isPending || resolveClaimMutation.isPending}
        />
      )}

      {/* Patron History Modal */}
      {selectedPatronId && patronHistory && (
        <PatronHistoryModal
          history={patronHistory}
          onClose={() => setSelectedPatronId(null)}
        />
      )}
      {selectedPatronId && historyLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-white" />
        </div>
      )}
    </div>
  )
}
