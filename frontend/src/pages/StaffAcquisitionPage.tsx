import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { Loader2, DollarSign, Users, ShoppingCart, Package, Plus, Edit, Trash2, X, Check, Search, Calendar, Edit2, FileDown, Mail, CheckCircle, XCircle, Send, Truck } from "lucide-react"
import toast from "react-hot-toast"
import EditPurchaseOrderModal from "../components/acquisition/EditPurchaseOrderModal"
import RejectPOModal from "../components/acquisition/RejectPOModal"
import ReceiveItemsModal from "../components/acquisition/ReceiveItemsModal"
import AcquisitionReleasesTab from "../components/acquisition/AcquisitionReleasesTab"
import WorkflowNextStep from "../components/WorkflowNextStep"
import { API_BASE as API_ROOT } from '@/api/types'
import { useTranslation } from '@/i18n'

const API_BASE = `${API_ROOT}/acquisition`
const RELEASES_API = `${API_BASE}/releases`

interface Fund { id: number; code: string; name: string; fiscal_year: number; allocated_amount: number; encumbered_amount: number; spent_amount: number; available_amount: number; status: string }
interface Vendor { id: number; name: string; contact_name: string | null; email: string | null; phone: string | null; is_active: boolean }
interface SelectionItem { id: number; title: string; author: string | null; isbn: string | null; cover_url: string | null; priority: string; source: string }
interface PurchaseOrder { id: number; po_number: string; vendor_name: string | null; fund_name: string | null; status: string; total_amount: number; total_items: number }
interface PurchaseOrderItem { id: number; title: string; author: string | null; isbn: string | null; quantity: number; unit_price: number; notes: string | null }
interface PurchaseOrderDetail { id: number; po_number: string; vendor_id: number | null; vendor_name: string | null; fund_id: number | null; fund_name: string | null; status: string; total_amount: number; total_items: number; notes: string | null; items: PurchaseOrderItem[]; created_by_id: number }
interface ExternalSearchResult { source: string; source_id: string; title: string; author: string | null; isbn: string | null; cover_url: string | null }

const TABS = [
  { id: "funds", label: "Funds", icon: DollarSign },
  { id: "vendors", label: "Vendors", icon: Users },
  { id: "selection", label: "Selection", icon: Search },
  { id: "orders", label: "Orders", icon: Package },
  { id: "releases", label: "Releases", icon: Calendar },
]

async function apiFetch<T>(token: string, endpoint: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = endpoint.startsWith(`${API_BASE}/releases`) ? "" : API_BASE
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

export default function StaffAcquisitionPage(): React.ReactElement {
  const { t } = useTranslation()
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
  const [selectedPO, setSelectedPO] = useState<PurchaseOrderDetail | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showReceiveModal, setShowReceiveModal] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")
  const [showConvertModal, setShowConvertModal] = useState(false)
  const [convertVendorId, setConvertVendorId] = useState<number>(0)
  const [convertFundId, setConvertFundId] = useState<number>(0)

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
        // Releases tab needs vendors & funds for PO creation
        const [vendorsData, fundsData] = await Promise.all([
          apiFetch<{ items: Vendor[] }>(token, "/vendors"),
          apiFetch<{ items: Fund[] }>(token, "/funds"),
        ])
        setVendors(vendorsData.items)
        setFunds(fundsData.items)
      }
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsLoading(false)
    }
  }, [token, activeTab])

  useEffect(() => {
    if (token && isAuthenticated && user?.role !== "PATRON") loadData()
  }, [token, isAuthenticated, user, activeTab, loadData])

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
      toast.error(t('staffAcquisition.selectItemsAndEnsureVendors'))
      return
    }
    setConvertVendorId(vendors[0]?.id || 0)
    setConvertFundId(funds[0]?.id || 0)
    setShowConvertModal(true)
  }

  const handleConfirmConvertToPO = async () => {
    if (!token || convertVendorId === 0 || convertFundId === 0) {
      toast.error(t('staffAcquisition.pleaseSelectAVendorAnd'))
      return
    }
    try {
      await apiFetch(token, "/selection-list/convert-to-po", { method: "POST", body: JSON.stringify({ selection_item_ids: selectedItems, vendor_id: convertVendorId, fund_id: convertFundId }) })
      toast.success("Purchase order created")
      setSelectedItems([])
      setShowConvertModal(false)
      setActiveTab("orders")
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleCreatePOFromReleases = async (selectedIds: string[], vendorId: number, fundId: number) => {
    if (!token) return
    try {
      const data = await apiFetch<{ po_number: string; items_added: number }>(
        token,
        RELEASES_API + "/librarian/create-po",
        { method: "POST", body: JSON.stringify({ tracker_book_ids: selectedIds, vendor_id: vendorId, fund_id: fundId }) }
      )
      toast.success(`PO ${data.po_number} created with ${data.items_added} items`)
      loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create purchase order")
      throw err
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
      toast.success(t('staffAcquisition.newPurchaseOrderCreated'))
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
      toast.success(t('staffAcquisition.poEmailedToVendor'))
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
      toast.success(t('staffAcquisition.purchaseOrderSubmittedForApproval'))
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit order for approval")
    }
  }

  const handleSubmitToVendor = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/submit`, { method: "PATCH" })
      toast.success(t('staffAcquisition.purchaseOrderSubmittedToVendor'))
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

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <StaffLayout title="Acquisitions" subtitle={t('staffAcquisition.manageFundsVendorsAndPurchase')}>
          <WorkflowNextStep
            currentStage="Acquisition"
            nextStage="Cataloging"
            hint="Received items? Catalog them next."
            nextPath="/staff/cataloging"
          />
          <div className="flex gap-2 border-b border-brand-border dark:border-earth-700 overflow-x-auto">
            {TABS.map((tab) => (<button key={tab.id} onClick={() => setActiveTab(tab.id)} className={"flex items-center gap-2 px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap " + (activeTab === tab.id ? "border-earth-600 text-brand-accent" : "border-transparent text-brand-dark/70 dark:text-brand-cream/70")}><tab.icon aria-hidden="true" className="w-4 h-4" />{tab.label}</button>))}
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
            {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div> : activeTab === "funds" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Budget Funds</h2><button onClick={() => { setEditingFund(null); setFundForm({ code: "", name: "", fiscal_year: 2026, allocated_amount: 0 }); setShowFundForm(true) }} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Fund</button></div>
                {funds.length === 0 ? <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">No funds yet</p> : <div className="grid gap-4">{funds.map((fund) => (<div key={fund.id} className="border border-brand-border dark:border-earth-700 rounded-xl p-4"><div className="flex justify-between items-start"><div><div className="flex items-center gap-2"><span className="font-mono text-sm text-brand-dark/70 dark:text-brand-cream/70">{fund.code}</span><span className="px-2 py-0.5 text-xs font-medium rounded bg-green-100 dark:bg-green-900/30 text-green-700">{fund.status}</span></div><h3 className="font-semibold text-brand-dark dark:text-brand-cream">{fund.name}</h3><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">FY {fund.fiscal_year}</p></div><button onClick={() => { setEditingFund(fund); setFundForm({ code: fund.code, name: fund.name, fiscal_year: fund.fiscal_year, allocated_amount: fund.allocated_amount }); setShowFundForm(true) }} className="p-2 text-brand-dark/70 hover:text-brand-accent rounded-xl" aria-label={`Edit fund ${fund.name}`}><Edit aria-hidden="true" className="w-4 h-4" /></button></div><div className="mt-4 grid grid-cols-4 gap-4 text-sm"><div><p className="text-brand-dark/70 dark:text-brand-cream/70">Allocated</p><p className="font-semibold text-brand-dark dark:text-brand-cream">{formatMoney(fund.allocated_amount)}</p></div><div><p className="text-brand-dark/70 dark:text-brand-cream/70">Encumbered</p><p className="font-semibold text-brand-accent">{formatMoney(fund.encumbered_amount)}</p></div><div><p className="text-brand-dark/70 dark:text-brand-cream/70">Spent</p><p className="font-semibold text-brand-accent">{formatMoney(fund.spent_amount)}</p></div><div><p className="text-brand-dark/70 dark:text-brand-cream/70">Available</p><p className="font-semibold text-brand-accent dark:text-brand-accent-light">{formatMoney(fund.available_amount)}</p></div></div><div className="mt-3 h-2 bg-brand-cream rounded-full overflow-hidden"><div className="h-full flex"><div className="bg-brand-accent/30" style={{ width: (fund.allocated_amount > 0 ? (fund.spent_amount / fund.allocated_amount) * 100 : 0) + "%" }} /><div className="bg-brand-accent" style={{ width: (fund.allocated_amount > 0 ? (fund.encumbered_amount / fund.allocated_amount) * 100 : 0) + "%" }} /></div></div></div>))}</div>}
              </div>
            ) : activeTab === "vendors" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Vendors</h2><button onClick={() => { setEditingVendor(null); setVendorForm({ name: "", contact_name: "", email: "", phone: "" }); setShowVendorForm(true) }} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Vendor</button></div>
                {vendors.length === 0 ? <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">No vendors yet</p> : <div className="grid gap-4 md:grid-cols-2">{vendors.map((vendor) => (<div key={vendor.id} className="border border-brand-border dark:border-earth-700 rounded-xl p-4"><div className="flex justify-between items-start"><div><h3 className="font-semibold text-brand-dark dark:text-brand-cream">{vendor.name}</h3>{vendor.contact_name && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{vendor.contact_name}</p>}{vendor.email && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{vendor.email}</p>}{vendor.phone && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{vendor.phone}</p>}</div><button onClick={() => { setEditingVendor(vendor); setVendorForm({ name: vendor.name, contact_name: vendor.contact_name || "", email: vendor.email || "", phone: vendor.phone || "" }); setShowVendorForm(true) }} className="p-2 text-brand-dark/70 hover:text-brand-accent rounded-xl" aria-label={`Edit vendor ${vendor.name}`}><Edit aria-hidden="true" className="w-4 h-4" /></button></div></div>))}</div>}
              </div>
            ) : activeTab === "selection" ? (
              <div className="space-y-6">
                <div className="space-y-4"><h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Search Open Library</h2><div className="flex gap-2"><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleExternalSearch()} placeholder={t('staffAcquisition.searchByTitleAuthorOr')} aria-label={t('staffAcquisition.searchByTitleAuthorOr2')} className="flex-1 px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /><button onClick={handleExternalSearch} disabled={isSearching} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent text-white rounded-xl font-medium flex items-center gap-2">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}Search</button></div>{searchResults.length > 0 && <div className="border border-brand-border dark:border-earth-700 rounded-xl divide-y divide-brand-border dark:divide-earth-700 max-h-64 overflow-y-auto">{searchResults.map((result, idx) => (<div key={idx} className="p-3 flex items-center gap-4 hover:bg-brand-cream dark:hover:bg-brand-surface/30">{result.cover_url && <img src={result.cover_url} alt={`Cover of ${result.title}`} className="w-10 h-14 object-cover rounded" />}<div className="flex-1 min-w-0"><p className="font-medium text-brand-dark dark:text-brand-cream truncate">{result.title}</p><p className="text-sm text-brand-dark/70 truncate">{result.author}</p></div><button onClick={() => handleAddToSelection(result)} className="px-3 py-1 bg-brand-accent hover:bg-brand-accent/90 text-white text-sm rounded-xl flex items-center gap-1"><Plus aria-hidden="true" className="w-3 h-3" />Add</button></div>))}</div>}</div>
                <div className="space-y-4"><div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Selection List ({selectionItems.length})</h2>{selectedItems.length > 0 && <button onClick={handleConvertToPO} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"><ShoppingCart aria-hidden="true" className="w-4 h-4" />Create PO ({selectedItems.length})</button>}</div>{selectionItems.length === 0 ? <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">{t('staffAcquisition.noItemsInSelectionList')}</p> : <div className="border border-brand-border dark:border-earth-700 rounded-xl divide-y divide-brand-border dark:divide-earth-700">{selectionItems.map((item) => (<div key={item.id} className="p-3 flex items-center gap-4"><input type="checkbox" checked={selectedItems.includes(item.id)} onChange={(e) => setSelectedItems(e.target.checked ? [...selectedItems, item.id] : selectedItems.filter((i) => i !== item.id))} className="w-4 h-4 rounded border-brand-border text-brand-accent" />{item.cover_url && <img src={item.cover_url} alt={`Cover of ${item.title}`} className="w-10 h-14 object-cover rounded" />}<div className="flex-1 min-w-0"><p className="font-medium text-brand-dark dark:text-brand-cream truncate">{item.title}</p><p className="text-sm text-brand-dark/70 truncate">{item.author}</p><div className="flex gap-2 mt-1"><span className="text-xs px-2 py-0.5 bg-brand-cream rounded">{item.priority}</span><span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{item.source}</span></div></div><button onClick={() => handleRemoveSelection(item.id)} className="p-2 text-brand-dark/70 hover:text-red-600 rounded-xl" aria-label={`Remove ${item.title} from selection`}><Trash2 aria-hidden="true" className="w-4 h-4" /></button></div>))}</div>}</div>
              </div>
            ) : activeTab === "orders" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Purchase Orders</h2><button onClick={handleCreateNewPO} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />New Order</button></div>
                {user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" ? (
                  <div className="flex gap-2 mb-4">
                    <button onClick={() => setStatusFilter("all")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "all" ? "bg-brand-accent text-white" : "bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream/80"}`}>All</button>
                    <button onClick={() => setStatusFilter("pending_approval")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "pending_approval" ? "bg-brand-accent text-white" : "bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream/80"}`}>Pending Approval</button>
                    <button onClick={() => setStatusFilter("approved")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "approved" ? "bg-brand-accent text-white" : "bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream/80"}`}>Approved</button>
                    <button onClick={() => setStatusFilter("draft")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "draft" ? "bg-brand-accent text-white" : "bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream/80"}`}>Draft</button>
                  </div>
                ) : null}
                {orders.length === 0 ? <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">{t('staffAcquisition.noPurchaseOrdersYet')}</p> : <div className="overflow-x-auto"><table className="w-full"><thead className="bg-brand-cream dark:bg-brand-surface/50"><tr><th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">PO #</th><th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Vendor</th><th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Fund</th><th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Status</th><th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Items</th><th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Total</th><th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-brand-border dark:divide-earth-700">{orders.filter(o => statusFilter === "all" || o.status === statusFilter).map((order) => (<tr key={order.id} className="hover:bg-brand-cream dark:hover:bg-brand-surface"><td className="px-4 py-3 font-mono text-sm text-brand-dark dark:text-brand-cream">{order.po_number}</td><td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/80">{order.vendor_name}</td><td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/80">{order.fund_name}</td><td className="px-4 py-3"><span className="px-2 py-0.5 text-xs font-medium rounded bg-earth-100 dark:bg-brand-surface text-earth-700 dark:text-earth-300">{order.status.replace(/_/g, " ")}</span></td><td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/80">{order.total_items}</td><td className="px-4 py-3 text-right font-semibold text-brand-dark dark:text-brand-cream">{formatMoney(order.total_amount)}</td><td className="px-4 py-3"><div className="flex items-center gap-2">{order.status === "draft" && (<button onClick={() => handleEditPO(order)} className="p-1.5 text-brand-accent hover:bg-brand-cream dark:hover:bg-brand-dark/20 rounded" title="Edit" aria-label={`Edit order ${order.po_number}`}><Edit2 aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "draft" && order.total_items > 0 && (<button onClick={() => handleSubmitForApproval(order.id)} className="p-1.5 text-brand-accent dark:text-brand-accent-light hover:bg-earth-50 dark:hover:bg-earth-800/20 rounded" title="Submit for Approval" aria-label={`Submit order ${order.po_number} for approval`}><Send aria-hidden="true" className="w-4 h-4" /></button>)}<button onClick={() => handlePrintPO(order.id)} className="p-1.5 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded" title="Print PDF" aria-label={`Print PDF for order ${order.po_number}`}><FileDown aria-hidden="true" className="w-4 h-4" /></button>{order.status === "approved" && order.vendor_name && (<button onClick={() => handleEmailVendor(order.id)} className="p-1.5 text-brand-accent dark:text-brand-accent-light hover:bg-earth-50 dark:hover:bg-earth-800/20 rounded" title="Email to Vendor" aria-label={`Email order ${order.po_number} to vendor`}><Mail aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "approved" && order.total_items > 0 && (<button onClick={() => handleSubmitToVendor(order.id)} className="p-1.5 text-brand-accent hover:bg-brand-cream dark:hover:bg-brand-surface/50 rounded" title="Submit to Vendor" aria-label={`Submit order ${order.po_number} to vendor`}><Truck aria-hidden="true" className="w-4 h-4" /></button>)}{(order.status === "submitted" || order.status === "partially_received") && (<button onClick={() => handleOpenReceive(order)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Receive Items" aria-label={`Receive items for order ${order.po_number}`}><Package aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "pending_approval" && (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (<><button onClick={() => handleApprovePO(order.id)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Approve" aria-label={`Approve order ${order.po_number}`}><CheckCircle aria-hidden="true" className="w-4 h-4" /></button><button onClick={() => handleRejectPO(order)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" title="Reject" aria-label={`Reject order ${order.po_number}`}><XCircle aria-hidden="true" className="w-4 h-4" /></button></>)}</div></td></tr>))}</tbody></table></div>}
              </div>
            ) : activeTab === "releases" ? (
              <AcquisitionReleasesTab
                token={token || ""}
                vendors={vendors.map(v => ({ id: v.id, name: v.name }))}
                funds={funds.map(f => ({ id: f.id, name: f.name, available_amount: f.available_amount }))}
                onCreatePO={handleCreatePOFromReleases}
                onSwitchToOrders={() => { setActiveTab("orders"); loadData() }}
                formatMoney={formatMoney}
              />
            ) : null}
      </div>

      {showFundForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">{editingFund ? "Edit Fund" : "Add Fund"}</h2><button onClick={() => setShowFundForm(false)} className="p-2 text-brand-dark/70 hover:text-brand-dark/70 rounded-xl" aria-label="Close fund form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSaveFund} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Code *</label><input type="text" value={fundForm.code} onChange={(e) => setFundForm({ ...fundForm, code: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Name *</label><input type="text" value={fundForm.name} onChange={(e) => setFundForm({ ...fundForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required /></div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Fiscal Year</label><input type="number" value={fundForm.fiscal_year} onChange={(e) => setFundForm({ ...fundForm, fiscal_year: parseInt(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Allocated</label><input type="number" step="0.01" value={fundForm.allocated_amount} onChange={(e) => setFundForm({ ...fundForm, allocated_amount: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div></div><div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700"><button type="button" onClick={() => setShowFundForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button></div></form></div></div>}

      {showVendorForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">{editingVendor ? "Edit Vendor" : "Add Vendor"}</h2><button onClick={() => setShowVendorForm(false)} className="p-2 text-brand-dark/70 hover:text-brand-dark/70 rounded-xl" aria-label="Close vendor form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSaveVendor} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Name *</label><input type="text" value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Contact</label><input type="text" value={vendorForm.contact_name} onChange={(e) => setVendorForm({ ...vendorForm, contact_name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Email</label><input type="email" value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Phone</label><input type="tel" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div><div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700"><button type="button" onClick={() => setShowVendorForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button></div></form></div></div>}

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
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Create Purchase Order</h2>
              <button onClick={() => setShowConvertModal(false)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark rounded-xl" aria-label="Close"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Creating PO from {selectedItems.length} selection item(s)
              </p>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Vendor *</label>
                <select
                  value={convertVendorId}
                  onChange={(e) => setConvertVendorId(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                >
                  <option value={0}>Select vendor...</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Fund *</label>
                <select
                  value={convertFundId}
                  onChange={(e) => setConvertFundId(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                >
                  <option value={0}>Select fund...</option>
                  {funds.map(f => <option key={f.id} value={f.id}>{f.name} (Available: {formatMoney(f.available_amount)})</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                <button type="button" onClick={() => setShowConvertModal(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium">Cancel</button>
                <button onClick={handleConfirmConvertToPO} disabled={convertVendorId === 0 || convertFundId === 0} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"><ShoppingCart aria-hidden="true" className="w-4 h-4" />Create PO</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  )
}