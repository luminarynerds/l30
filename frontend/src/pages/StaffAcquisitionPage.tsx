import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { Loader2, DollarSign, Users, ShoppingCart, Package, Plus, Edit, Trash2, X, Check, Search, Calendar, TrendingUp, RefreshCw, Edit2, FileDown, Mail, CheckCircle, XCircle, Send, Truck } from "lucide-react"
import toast from "react-hot-toast"
import EditPurchaseOrderModal from "../components/acquisition/EditPurchaseOrderModal"
import RejectPOModal from "../components/acquisition/RejectPOModal"
import ReceiveItemsModal from "../components/acquisition/ReceiveItemsModal"
import WorkflowNextStep from "../components/WorkflowNextStep"

const API_BASE = "/api/v1/acquisition"
const RELEASES_API = "/api/v1/releases"

interface Fund { id: number; code: string; name: string; fiscal_year: number; allocated_amount: number; encumbered_amount: number; spent_amount: number; available_amount: number; status: string }
interface Vendor { id: number; name: string; contact_name: string | null; email: string | null; phone: string | null; is_active: boolean }
interface SelectionItem { id: number; title: string; author: string | null; isbn: string | null; cover_url: string | null; priority: string; source: string }
interface PurchaseOrder { id: number; po_number: string; vendor_name: string | null; fund_name: string | null; status: string; total_amount: number; total_items: number }
interface PurchaseOrderItem { id: number; title: string; author: string | null; isbn: string | null; quantity: number; unit_price: number; notes: string | null }
interface PurchaseOrderDetail { id: number; po_number: string; vendor_id: number | null; vendor_name: string | null; fund_id: number | null; fund_name: string | null; status: string; total_amount: number; total_items: number; notes: string | null; items: PurchaseOrderItem[]; created_by_id: number }
interface ExternalSearchResult { source: string; source_id: string; title: string; author: string | null; isbn: string | null; cover_url: string | null }
interface ReleaseBook { id: string; title: string; subtitle?: string; author_id: string; author_name: string; release_date: string | null; is_date_exact: boolean; isbn_13: string | null; age_rating: string; cover_url: string | null; list_price: number | null; status: string }
interface LibrarianRelease { book: ReleaseBook; author_name: string; library_status: string; demand_score: number; catalog_item_id: number | null }

const TABS = [
  { id: "funds", label: "Funds", icon: DollarSign },
  { id: "vendors", label: "Vendors", icon: Users },
  { id: "selection", label: "Selection", icon: Search },
  { id: "orders", label: "Orders", icon: Package },
  { id: "releases", label: "Releases", icon: Calendar },
]

async function apiFetch<T>(token: string, endpoint: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = endpoint.startsWith("/api/v1/releases") ? "" : API_BASE
  const res = await fetch(baseUrl + endpoint, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...options.headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }))
    throw new Error(err.detail || "Request failed")
  }
  return res.json()
}

const formatMoney = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n)
const formatDate = (d: string | null, isExact: boolean) => {
  if (!d) return "TBA"
  const date = new Date(d)
  if (!isExact) return date.getFullYear().toString()
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const getStatusBadge = (status: string) => {
  const styles: Record<string, string> = {
    new: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    owned: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    on_order: "bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light",
  }
  return styles[status] || "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200"
}

export default function StaffAcquisitionPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("funds")
  const [isLoading, setIsLoading] = useState(false)
  const [funds, setFunds] = useState<Fund[]>([])
  const [showFundForm, setShowFundForm] = useState(false)
  const [editingFund, setEditingFund] = useState<Fund | null>(null)
  const [fundForm, setFundForm] = useState({ code: "", name: "", fiscal_year: 2026, allocated_amount: 0 })
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [showVendorForm, setShowVendorForm] = useState(false)
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null)
  const [vendorForm, setVendorForm] = useState({ name: "", contact_name: "", email: "", phone: "" })
  const [selectionItems, setSelectionItems] = useState<SelectionItem[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<ExternalSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedItems, setSelectedItems] = useState<number[]>([])
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  // Release tracker state
  const [releases, setReleases] = useState<LibrarianRelease[]>([])
  const [selectedReleases, setSelectedReleases] = useState<string[]>([])
  const [releaseFilter, setReleaseFilter] = useState<string>("")
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedPO, setSelectedPO] = useState<PurchaseOrderDetail | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showReceiveModal, setShowReceiveModal] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")
  const [showConvertModal, setShowConvertModal] = useState(false)
  const [convertVendorId, setConvertVendorId] = useState<number>(0)
  const [convertFundId, setConvertFundId] = useState<number>(0)
  const [convertSource, setConvertSource] = useState<'selection' | 'releases'>('selection')

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const loadData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      if (activeTab === "funds") {
        const data = await apiFetch<{ items: Fund[] }>(token, "/funds")
        setFunds(data.items)
      } else if (activeTab === "vendors") {
        const data = await apiFetch<{ items: Vendor[] }>(token, "/vendors")
        setVendors(data.items)
      } else if (activeTab === "selection") {
        const data = await apiFetch<{ items: SelectionItem[] }>(token, "/selection-list")
        setSelectionItems(data.items)
      } else if (activeTab === "orders") {
        const data = await apiFetch<{ items: PurchaseOrder[] }>(token, "/purchase-orders")
        setOrders(data.items)
      } else if (activeTab === "releases") {
        const params = new URLSearchParams()
        if (releaseFilter) params.set("library_status", releaseFilter)
        const data = await apiFetch<{ items: LibrarianRelease[] }>(token, RELEASES_API + "/librarian/releases?" + params.toString())
        setReleases(data.items)
      }
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsLoading(false)
    }
  }, [token, activeTab, releaseFilter])

  useEffect(() => {
    if (token && isAuthenticated && user?.role !== "PATRON") loadData()
  }, [token, isAuthenticated, user, activeTab, releaseFilter, loadData])

  const handleSaveFund = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      if (editingFund) {
        await apiFetch(token, "/funds/" + editingFund.id, { method: "PATCH", body: JSON.stringify(fundForm) })
        toast.success("Fund updated")
      } else {
        await apiFetch(token, "/funds", { method: "POST", body: JSON.stringify(fundForm) })
        toast.success("Fund created")
      }
      setShowFundForm(false)
      setEditingFund(null)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleSaveVendor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      if (editingVendor) {
        await apiFetch(token, "/vendors/" + editingVendor.id, { method: "PATCH", body: JSON.stringify(vendorForm) })
        toast.success("Vendor updated")
      } else {
        await apiFetch(token, "/vendors", { method: "POST", body: JSON.stringify(vendorForm) })
        toast.success("Vendor created")
      }
      setShowVendorForm(false)
      setEditingVendor(null)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleExternalSearch = async () => {
    if (!token || !searchQuery.trim()) return
    setIsSearching(true)
    try {
      const data = await apiFetch<{ results: ExternalSearchResult[] }>(token, "/external-search?q=" + encodeURIComponent(searchQuery) + "&source=open_library")
      setSearchResults(data.results)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Search failed")
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddToSelection = async (item: ExternalSearchResult) => {
    if (!token) return
    try {
      await apiFetch(token, "/selection-list", { method: "POST", body: JSON.stringify({ title: item.title, author: item.author, isbn: item.isbn, cover_url: item.cover_url, source: item.source, source_id: item.source_id }) })
      toast.success("Added")
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleRemoveSelection = async (id: number) => {
    if (!token) return
    try {
      await apiFetch(token, "/selection-list/" + id, { method: "DELETE" })
      toast.success("Removed")
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleConvertToPO = () => {
    if (!token || selectedItems.length === 0 || vendors.length === 0 || funds.length === 0) {
      toast.error("Select items and ensure vendors/funds exist")
      return
    }
    setConvertVendorId(vendors[0]?.id || 0)
    setConvertFundId(funds[0]?.id || 0)
    setConvertSource('selection')
    setShowConvertModal(true)
  }

  const handleCreatePOFromReleases = () => {
    if (!token || selectedReleases.length === 0 || vendors.length === 0 || funds.length === 0) {
      toast.error("Select releases and ensure vendors/funds exist")
      return
    }
    setConvertVendorId(vendors[0]?.id || 0)
    setConvertFundId(funds[0]?.id || 0)
    setConvertSource('releases')
    setShowConvertModal(true)
  }

  const handleConfirmConvertToPO = async () => {
    if (!token || convertVendorId === 0 || convertFundId === 0) {
      toast.error("Please select a vendor and fund")
      return
    }
    try {
      if (convertSource === 'selection') {
        await apiFetch(token, "/selection-list/convert-to-po", { method: "POST", body: JSON.stringify({ selection_item_ids: selectedItems, vendor_id: convertVendorId, fund_id: convertFundId }) })
        toast.success("Purchase order created")
        setSelectedItems([])
      } else {
        const data = await apiFetch<{ po_number: string; items_added: number }>(
          token,
          RELEASES_API + "/librarian/create-po",
          { method: "POST", body: JSON.stringify({ tracker_book_ids: selectedReleases, vendor_id: convertVendorId, fund_id: convertFundId }) }
        )
        toast.success(`PO ${data.po_number} created with ${data.items_added} items`)
        setSelectedReleases([])
      }
      setShowConvertModal(false)
      setActiveTab("orders")
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleRefreshAllReleases = async () => {
    if (!token) return
    setIsRefreshing(true)
    try {
      const data = await apiFetch<{ books_added: number; books_updated: number }>(
        token,
        RELEASES_API + "/librarian/refresh-all",
        { method: "POST", body: JSON.stringify({ force: false }) }
      )
      toast.success(`Refreshed: ${data.books_added} added, ${data.books_updated} updated`)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleCreateNewPO = async () => {
    if (!token) return
    try {
      // Create blank PO
      const newPO = await apiFetch<PurchaseOrder>(token, '/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          vendor_id: null,
          fund_id: null,
          notes: ''
        })
      })
      
      // Fetch full details and open edit modal
      const detail = await apiFetch<PurchaseOrderDetail>(token, `/purchase-orders/${newPO.id}`)
      setSelectedPO(detail)
      setShowEditModal(true)
      toast.success('New purchase order created')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create order")
    }
  }

  const handleEditPO = async (po: PurchaseOrder) => {
    if (!token) return
    try {
      const detail = await apiFetch<PurchaseOrderDetail>(token, `/purchase-orders/${po.id}`)
      setSelectedPO(detail)
      setShowEditModal(true)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to edit order")
    }
  }

  const handlePrintPO = async (poId: number) => {
    if (!token) return
    try {
      const res = await fetch(`${API_BASE}/purchase-orders/${poId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error("Failed to download PDF")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `PO_${poId}.pdf`
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success("PDF downloaded")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to download PDF")
    }
  }

  const handleEmailVendor = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/email-vendor`, { method: "POST" })
      toast.success("PO emailed to vendor")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to email vendor")
    }
  }

  const handleApprovePO = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/approve`, { method: "PATCH" })
      toast.success("Purchase order approved")
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to approve order")
    }
  }

  const handleRejectPO = (po: PurchaseOrder) => {
    const detail: PurchaseOrderDetail = {
      id: po.id,
      po_number: po.po_number,
      vendor_id: null,
      vendor_name: po.vendor_name,
      fund_id: null,
      fund_name: po.fund_name,
      status: po.status,
      total_amount: po.total_amount,
      notes: null,
      items: [],
      created_by_id: 0
    }
    setSelectedPO(detail)
    setShowRejectModal(true)
  }

  const handleConfirmReject = async (notes: string) => {
    if (!token || !selectedPO) return
    try {
      await apiFetch(token, `/purchase-orders/${selectedPO.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejection_notes: notes }),
      })
      toast.success("Purchase order rejected")
      setShowRejectModal(false)
      setSelectedPO(null)
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reject order")
    }
  }

  const handleSubmitForApproval = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/submit-for-approval`, { method: "PATCH" })
      toast.success("Purchase order submitted for approval")
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit order for approval")
    }
  }

  const handleSubmitToVendor = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/submit`, { method: "PATCH" })
      toast.success("Purchase order submitted to vendor")
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit to vendor")
    }
  }

  const handleOpenReceive = async (po: PurchaseOrder) => {
    if (!token) return
    try {
      const detail = await apiFetch<PurchaseOrderDetail>(token, `/purchase-orders/${po.id}`)
      setSelectedPO(detail)
      setShowReceiveModal(true)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load order details")
    }
  }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="acquisition" />
        <section className="flex-1 min-w-0 space-y-6">
          <div><h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Acquisitions</h1><p className="text-lsc-dark/70 dark:text-lsc-cream/80">Manage funds, vendors, and purchase orders</p></div>
          <WorkflowNextStep
            currentStage="Acquisition"
            nextStage="Cataloging"
            hint="Received items? Catalog them next."
            nextPath="/staff/cataloging"
          />
          <div className="flex gap-2 border-b border-lsc-border dark:border-earth-700 overflow-x-auto">
            {TABS.map((tab) => (<button key={tab.id} onClick={() => setActiveTab(tab.id)} className={"flex items-center gap-2 px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap " + (activeTab === tab.id ? "border-earth-600 text-lsc-orange" : "border-transparent text-lsc-dark/70 dark:text-lsc-cream/70")}><tab.icon aria-hidden="true" className="w-4 h-4" />{tab.label}</button>))}
          </div>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
            {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" /></div> : activeTab === "funds" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Budget Funds</h2><button onClick={() => { setEditingFund(null); setFundForm({ code: "", name: "", fiscal_year: 2026, allocated_amount: 0 }); setShowFundForm(true) }} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Fund</button></div>
                {funds.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No funds yet</p> : <div className="grid gap-4">{funds.map((fund) => (<div key={fund.id} className="border border-lsc-border dark:border-earth-700 rounded-xl p-4"><div className="flex justify-between items-start"><div><div className="flex items-center gap-2"><span className="font-mono text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{fund.code}</span><span className="px-2 py-0.5 text-xs font-medium rounded bg-green-100 dark:bg-green-900/30 text-green-700">{fund.status}</span></div><h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{fund.name}</h3><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">FY {fund.fiscal_year}</p></div><button onClick={() => { setEditingFund(fund); setFundForm({ code: fund.code, name: fund.name, fiscal_year: fund.fiscal_year, allocated_amount: fund.allocated_amount }); setShowFundForm(true) }} className="p-2 text-lsc-dark/70 hover:text-lsc-orange rounded-xl" aria-label={`Edit fund ${fund.name}`}><Edit aria-hidden="true" className="w-4 h-4" /></button></div><div className="mt-4 grid grid-cols-4 gap-4 text-sm"><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Allocated</p><p className="font-semibold text-lsc-dark dark:text-lsc-cream">{formatMoney(fund.allocated_amount)}</p></div><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Encumbered</p><p className="font-semibold text-lsc-orange">{formatMoney(fund.encumbered_amount)}</p></div><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Spent</p><p className="font-semibold text-lsc-orange">{formatMoney(fund.spent_amount)}</p></div><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Available</p><p className="font-semibold text-blue-600">{formatMoney(fund.available_amount)}</p></div></div><div className="mt-3 h-2 bg-lsc-cream rounded-full overflow-hidden"><div className="h-full flex"><div className="bg-lsc-cream0" style={{ width: (fund.allocated_amount > 0 ? (fund.spent_amount / fund.allocated_amount) * 100 : 0) + "%" }} /><div className="bg-lsc-orange" style={{ width: (fund.allocated_amount > 0 ? (fund.encumbered_amount / fund.allocated_amount) * 100 : 0) + "%" }} /></div></div></div>))}</div>}
              </div>
            ) : activeTab === "vendors" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Vendors</h2><button onClick={() => { setEditingVendor(null); setVendorForm({ name: "", contact_name: "", email: "", phone: "" }); setShowVendorForm(true) }} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Vendor</button></div>
                {vendors.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No vendors yet</p> : <div className="grid gap-4 md:grid-cols-2">{vendors.map((vendor) => (<div key={vendor.id} className="border border-lsc-border dark:border-earth-700 rounded-xl p-4"><div className="flex justify-between items-start"><div><h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{vendor.name}</h3>{vendor.contact_name && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{vendor.contact_name}</p>}{vendor.email && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{vendor.email}</p>}{vendor.phone && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{vendor.phone}</p>}</div><button onClick={() => { setEditingVendor(vendor); setVendorForm({ name: vendor.name, contact_name: vendor.contact_name || "", email: vendor.email || "", phone: vendor.phone || "" }); setShowVendorForm(true) }} className="p-2 text-lsc-dark/70 hover:text-lsc-orange rounded-xl" aria-label={`Edit vendor ${vendor.name}`}><Edit aria-hidden="true" className="w-4 h-4" /></button></div></div>))}</div>}
              </div>
            ) : activeTab === "selection" ? (
              <div className="space-y-6">
                <div className="space-y-4"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Search Open Library</h2><div className="flex gap-2"><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleExternalSearch()} placeholder="Search by title, author, or ISBN..." aria-label="Search by title, author, or ISBN" className="flex-1 px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /><button onClick={handleExternalSearch} disabled={isSearching} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-xl font-medium flex items-center gap-2">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}Search</button></div>{searchResults.length > 0 && <div className="border border-lsc-border dark:border-earth-700 rounded-xl divide-y divide-lsc-border dark:divide-earth-700 max-h-64 overflow-y-auto">{searchResults.map((result, idx) => (<div key={idx} className="p-3 flex items-center gap-4 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30">{result.cover_url && <img src={result.cover_url} alt={`Cover of ${result.title}`} className="w-10 h-14 object-cover rounded" />}<div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{result.title}</p><p className="text-sm text-lsc-dark/70 truncate">{result.author}</p></div><button onClick={() => handleAddToSelection(result)} className="px-3 py-1 bg-lsc-orange hover:bg-lsc-orange/90 text-white text-sm rounded-xl flex items-center gap-1"><Plus aria-hidden="true" className="w-3 h-3" />Add</button></div>))}</div>}</div>
                <div className="space-y-4"><div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Selection List ({selectionItems.length})</h2>{selectedItems.length > 0 && <button onClick={handleConvertToPO} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><ShoppingCart aria-hidden="true" className="w-4 h-4" />Create PO ({selectedItems.length})</button>}</div>{selectionItems.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No items in selection list</p> : <div className="border border-lsc-border dark:border-earth-700 rounded-xl divide-y divide-lsc-border dark:divide-earth-700">{selectionItems.map((item) => (<div key={item.id} className="p-3 flex items-center gap-4"><input type="checkbox" checked={selectedItems.includes(item.id)} onChange={(e) => setSelectedItems(e.target.checked ? [...selectedItems, item.id] : selectedItems.filter((i) => i !== item.id))} className="w-4 h-4 rounded border-lsc-border text-lsc-orange" />{item.cover_url && <img src={item.cover_url} alt={`Cover of ${item.title}`} className="w-10 h-14 object-cover rounded" />}<div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p><p className="text-sm text-lsc-dark/70 truncate">{item.author}</p><div className="flex gap-2 mt-1"><span className="text-xs px-2 py-0.5 bg-lsc-cream rounded">{item.priority}</span><span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{item.source}</span></div></div><button onClick={() => handleRemoveSelection(item.id)} className="p-2 text-lsc-dark/70 hover:text-red-600 rounded-xl" aria-label={`Remove ${item.title} from selection`}><Trash2 aria-hidden="true" className="w-4 h-4" /></button></div>))}</div>}</div>
              </div>
            ) : activeTab === "orders" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Purchase Orders</h2><button onClick={handleCreateNewPO} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />New Order</button></div>
                {user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" ? (
                  <div className="flex gap-2 mb-4">
                    <button onClick={() => setStatusFilter("all")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "all" ? "bg-lsc-orange text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>All</button>
                    <button onClick={() => setStatusFilter("pending_approval")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "pending_approval" ? "bg-lsc-orange text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>Pending Approval</button>
                    <button onClick={() => setStatusFilter("approved")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "approved" ? "bg-lsc-orange text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>Approved</button>
                    <button onClick={() => setStatusFilter("draft")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "draft" ? "bg-lsc-orange text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>Draft</button>
                  </div>
                ) : null}
                {orders.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No purchase orders yet</p> : <div className="overflow-x-auto"><table className="w-full"><thead className="bg-lsc-cream dark:bg-lsc-brown/50"><tr><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">PO #</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Vendor</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Fund</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Status</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Items</th><th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Total</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-lsc-border dark:divide-earth-700">{orders.filter(o => statusFilter === "all" || o.status === statusFilter).map((order) => (<tr key={order.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown"><td className="px-4 py-3 font-mono text-sm text-lsc-dark dark:text-lsc-cream">{order.po_number}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{order.vendor_name}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{order.fund_name}</td><td className="px-4 py-3"><span className="px-2 py-0.5 text-xs font-medium rounded bg-earth-100 dark:bg-lsc-brown text-earth-700 dark:text-lsc-border">{order.status.replace(/_/g, " ")}</span></td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{order.total_items}</td><td className="px-4 py-3 text-right font-semibold text-lsc-dark dark:text-lsc-cream">{formatMoney(order.total_amount)}</td><td className="px-4 py-3"><div className="flex items-center gap-2">{order.status === "draft" && (<button onClick={() => handleEditPO(order)} className="p-1.5 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded" title="Edit" aria-label={`Edit order ${order.po_number}`}><Edit2 aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "draft" && order.total_items > 0 && (<button onClick={() => handleSubmitForApproval(order.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded" title="Submit for Approval" aria-label={`Submit order ${order.po_number} for approval`}><Send aria-hidden="true" className="w-4 h-4" /></button>)}<button onClick={() => handlePrintPO(order.id)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded" title="Print PDF" aria-label={`Print PDF for order ${order.po_number}`}><FileDown aria-hidden="true" className="w-4 h-4" /></button>{order.status === "approved" && order.vendor_name && (<button onClick={() => handleEmailVendor(order.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded" title="Email to Vendor" aria-label={`Email order ${order.po_number} to vendor`}><Mail aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "approved" && order.total_items > 0 && (<button onClick={() => handleSubmitToVendor(order.id)} className="p-1.5 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded" title="Submit to Vendor" aria-label={`Submit order ${order.po_number} to vendor`}><Truck aria-hidden="true" className="w-4 h-4" /></button>)}{(order.status === "submitted" || order.status === "partially_received") && (<button onClick={() => handleOpenReceive(order)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Receive Items" aria-label={`Receive items for order ${order.po_number}`}><Package aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "pending_approval" && (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (<><button onClick={() => handleApprovePO(order.id)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Approve" aria-label={`Approve order ${order.po_number}`}><CheckCircle aria-hidden="true" className="w-4 h-4" /></button><button onClick={() => handleRejectPO(order)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" title="Reject" aria-label={`Reject order ${order.po_number}`}><XCircle aria-hidden="true" className="w-4 h-4" /></button></>)}</div></td></tr>))}</tbody></table></div>}
              </div>
            ) : activeTab === "releases" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Upcoming Releases</h2>
                  <div className="flex gap-2">
                    <select value={releaseFilter} onChange={(e) => setReleaseFilter(e.target.value)} aria-label="Filter by release status" className="px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm">
                      <option value="">All Status</option>
                      <option value="new">New (Not in Library)</option>
                      <option value="owned">Already Owned</option>
                      <option value="on_order">On Order</option>
                    </select>
                    <button onClick={handleRefreshAllReleases} disabled={isRefreshing} className="flex items-center gap-2 px-3 py-2 bg-lsc-cream hover:bg-lsc-cream dark:bg-lsc-brown dark:hover:bg-lsc-brown/90 text-lsc-dark dark:text-lsc-border rounded-xl text-sm font-medium">
                      <RefreshCw aria-hidden="true" className={"w-4 h-4 " + (isRefreshing ? "motion-safe:animate-spin" : "")} />Refresh
                    </button>
                    {selectedReleases.length > 0 && (
                      <button onClick={handleCreatePOFromReleases} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium">
                        <ShoppingCart aria-hidden="true" className="w-4 h-4" />Create PO ({selectedReleases.length})
                      </button>
                    )}
                  </div>
                </div>
                {releases.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-dark/70 mb-4" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No upcoming releases found</p>
                    <p className="text-sm text-lsc-dark/70 mt-1">Follow authors to track their upcoming books</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                        <tr>
                          <th className="w-10 px-4 py-3"></th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Release</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Title / Author</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">ISBN</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Age</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Status</th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Demand</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {releases.map((release) => (
                          <tr key={release.book.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/30">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedReleases.includes(release.book.id)}
                                onChange={(e) => setSelectedReleases(e.target.checked ? [...selectedReleases, release.book.id] : selectedReleases.filter((id) => id !== release.book.id))}
                                disabled={release.library_status !== "new"}
                                className="w-4 h-4 rounded border-lsc-border text-lsc-orange disabled:opacity-50"
                              />
                            </td>
                            <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 whitespace-nowrap">
                              {formatDate(release.book.release_date, release.book.is_date_exact)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {release.book.cover_url && <img src={release.book.cover_url} alt={`Cover of ${release.book.title}`} className="w-8 h-12 object-cover rounded shadow-sm" />}
                                <div className="min-w-0">
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">{release.book.title}</p>
                                  <p className="text-sm text-lsc-dark/70 truncate">{release.author_name}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-lsc-dark/70 dark:text-lsc-cream/80">{release.book.isbn_13 || "-"}</td>
                            <td className="px-4 py-3">
                              <span className={"px-2 py-0.5 text-xs font-medium rounded capitalize " + (release.book.age_rating === "child" ? "bg-green-100 text-green-700" : release.book.age_rating === "teen" ? "bg-blue-100 text-blue-700" : "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200")}>
                                {release.book.age_rating}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={"px-2 py-0.5 text-xs font-medium rounded " + getStatusBadge(release.library_status)}>
                                {release.library_status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {release.demand_score > 0 ? (
                                <span className="inline-flex items-center gap-1 text-sm font-medium text-lsc-orange">
                                  <TrendingUp aria-hidden="true" className="w-3 h-3" />{release.demand_score}
                                </span>
                              ) : (
                                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                              {release.book.list_price ? formatMoney(release.book.list_price) : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {showFundForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingFund ? "Edit Fund" : "Add Fund"}</h2><button onClick={() => setShowFundForm(false)} className="p-2 text-lsc-dark/70 hover:text-lsc-dark/70 rounded-xl" aria-label="Close fund form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSaveFund} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Code *</label><input type="text" value={fundForm.code} onChange={(e) => setFundForm({ ...fundForm, code: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Name *</label><input type="text" value={fundForm.name} onChange={(e) => setFundForm({ ...fundForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Fiscal Year</label><input type="number" value={fundForm.fiscal_year} onChange={(e) => setFundForm({ ...fundForm, fiscal_year: parseInt(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Allocated</label><input type="number" step="0.01" value={fundForm.allocated_amount} onChange={(e) => setFundForm({ ...fundForm, allocated_amount: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div></div><div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700"><button type="button" onClick={() => setShowFundForm(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button></div></form></div></div>}

      {showVendorForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingVendor ? "Edit Vendor" : "Add Vendor"}</h2><button onClick={() => setShowVendorForm(false)} className="p-2 text-lsc-dark/70 hover:text-lsc-dark/70 rounded-xl" aria-label="Close vendor form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSaveVendor} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Name *</label><input type="text" value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Contact</label><input type="text" value={vendorForm.contact_name} onChange={(e) => setVendorForm({ ...vendorForm, contact_name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Email</label><input type="email" value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-border mb-1">Phone</label><input type="tel" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700"><button type="button" onClick={() => setShowVendorForm(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button></div></form></div></div>}

      {showEditModal && selectedPO && (
        <EditPurchaseOrderModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false)
            setSelectedPO(null)
          }}
          purchaseOrder={selectedPO}
          funds={funds}
          vendors={vendors}
          token={token || ""}
          onUpdate={() => {
            loadData()
            setShowEditModal(false)
            setSelectedPO(null)
          }}
        />
      )}

      {showRejectModal && selectedPO && (
        <RejectPOModal
          isOpen={showRejectModal}
          onClose={() => {
            setShowRejectModal(false)
            setSelectedPO(null)
          }}
          onConfirm={handleConfirmReject}
          poNumber={selectedPO.po_number}
        />
      )}

      {showReceiveModal && selectedPO && (
        <ReceiveItemsModal
          po={selectedPO}
          token={token || ""}
          onClose={() => {
            setShowReceiveModal(false)
            setSelectedPO(null)
          }}
          onSuccess={() => {
            setShowReceiveModal(false)
            setSelectedPO(null)
            loadData()
          }}
        />
      )}

      {showConvertModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Create Purchase Order</h2>
              <button onClick={() => setShowConvertModal(false)} className="p-2 text-lsc-dark/70 hover:text-lsc-dark rounded-xl" aria-label="Close"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Creating PO from {convertSource === 'selection' ? `${selectedItems.length} selection item(s)` : `${selectedReleases.length} release(s)`}
              </p>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Vendor *</label>
                <select
                  value={convertVendorId}
                  onChange={(e) => setConvertVendorId(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                >
                  <option value={0}>Select vendor...</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Fund *</label>
                <select
                  value={convertFundId}
                  onChange={(e) => setConvertFundId(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                >
                  <option value={0}>Select fund...</option>
                  {funds.map(f => <option key={f.id} value={f.id}>{f.name} (Available: {formatMoney(f.available_amount)})</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button type="button" onClick={() => setShowConvertModal(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button>
                <button onClick={handleConfirmConvertToPO} disabled={convertVendorId === 0 || convertFundId === 0} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"><ShoppingCart aria-hidden="true" className="w-4 h-4" />Create PO</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
