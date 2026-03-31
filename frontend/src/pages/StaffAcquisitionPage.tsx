import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { Loader2, DollarSign, Users, ShoppingCart, Package, Plus, Edit, Trash2, X, Check, Search, Calendar, Edit2, FileDown, Mail, CheckCircle, XCircle, Send, Truck, FileText, Copy, Save, LayoutDashboard } from "lucide-react"
import toast from "react-hot-toast"
import EditPurchaseOrderModal from "../components/acquisition/EditPurchaseOrderModal"
import RejectPOModal from "../components/acquisition/RejectPOModal"
import ReceiveItemsModal from "../components/acquisition/ReceiveItemsModal"
import AcquisitionReleasesTab from "../components/acquisition/AcquisitionReleasesTab"
import SelectionEnrichment from "../components/acquisition/SelectionEnrichment"
import BudgetIntelligence from "../components/acquisition/BudgetIntelligence"
import VendorComparison from "../components/acquisition/VendorComparison"
import TemplateSuggestions from "../components/acquisition/TemplateSuggestions"
import AcquisitionDashboard from "../components/acquisition/AcquisitionDashboard"
import AcquisitionErrorBoundary from "../components/acquisition/AcquisitionErrorBoundary"
import WorkflowNextStep from "../components/WorkflowNextStep"
import { API_BASE as API_ROOT } from '@/api/types'
import { useTranslation } from '@/i18n'
import {
  type OrderTemplate,
  type TemplateItem,
  type OrderTemplateCreate,
  type OrderTemplateUpdate,
  getOrderTemplates,
  createOrderTemplate,
  updateOrderTemplate,
  deleteOrderTemplate,
  createPOFromTemplate,
  savePOAsTemplate,
} from '@/api/order-templates-api'

const API_BASE = `${API_ROOT}/acquisition`
const RELEASES_API = `${API_BASE}/releases`

interface Fund { id: number; code: string; name: string; fiscal_year: number; allocated_amount: number; encumbered_amount: number; spent_amount: number; available_amount: number; status: string }
interface Vendor { id: number; name: string; contact_name: string | null; email: string | null; phone: string | null; is_active: boolean }
interface SelectionItem { id: number; title: string; author: string | null; isbn: string | null; cover_url: string | null; priority: string; source: string; status?: string; estimated_price?: number; notes?: string }
interface PurchaseOrder { id: number; po_number: string; vendor_name: string | null; fund_name: string | null; status: string; total_amount: number; total_items: number }
interface PurchaseOrderItem { id: number; title: string; author: string | null; isbn: string | null; quantity: number; unit_price: number; notes: string | null }
interface PurchaseOrderDetail { id: number; po_number: string; vendor_id: number | null; vendor_name: string | null; fund_id: number | null; fund_name: string | null; status: string; total_amount: number; total_items: number; notes: string | null; items: PurchaseOrderItem[]; created_by_id: number }
interface ExternalSearchResult { source: string; source_id: string; title: string; author: string | null; isbn: string | null; cover_url: string | null }

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "funds", label: "Funds", icon: DollarSign },
  { id: "vendors", label: "Vendors", icon: Users },
  { id: "selection", label: "Selection", icon: Search },
  { id: "orders", label: "Orders", icon: Package },
  { id: "templates", label: "Templates", icon: FileText },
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
    let detail = err.detail || "Request failed"
    if (Array.isArray(detail)) {
      detail = detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join("; ")
    } else if (typeof detail === "object") {
      detail = JSON.stringify(detail)
    }
    throw new Error(String(detail))
  }
  return res.json()
}

const formatMoney = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n)

export default function StaffAcquisitionPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("dashboard")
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

  // Template state
  const [templates, setTemplates] = useState<OrderTemplate[]>([])
  const [showTemplateForm, setShowTemplateForm] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<OrderTemplate | null>(null)
  const [templateForm, setTemplateForm] = useState<{ name: string; description: string; vendor_id: number | null; fund_id: number | null; is_shared: boolean; template_items: TemplateItem[] }>({ name: "", description: "", vendor_id: null, fund_id: null, is_shared: false, template_items: [] })
  const [showCreatePOFromTemplate, setShowCreatePOFromTemplate] = useState(false)
  const [selectedTemplateForPO, setSelectedTemplateForPO] = useState<OrderTemplate | null>(null)
  const [templatePOVendorId, setTemplatePOVendorId] = useState<number | null>(null)
  const [templatePOFundId, setTemplatePOFundId] = useState<number | null>(null)
  const [showSaveAsTemplate, setShowSaveAsTemplate] = useState(false)
  const [saveTemplatePOId, setSaveTemplatePOId] = useState<number>(0)
  const [saveTemplateForm, setSaveTemplateForm] = useState({ name: "", description: "", is_shared: false })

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
      if (activeTab === "dashboard") {
        // Dashboard fetches its own data
      } else if (activeTab === "funds") {
        const data = await apiFetch<{ items: Fund[] }>(token, "/funds")
        setFunds(data.items)
      } else if (activeTab === "vendors") {
        const data = await apiFetch<{ items: Vendor[] }>(token, "/vendors")
        setVendors(data.items)
      } else if (activeTab === "selection") {
        const data = await apiFetch<{ items: SelectionItem[] }>(token, "/selection-list")
        setSelectionItems(data.items)
      } else if (activeTab === "orders") {
        const [ordersData, vendorsData, fundsData] = await Promise.all([
          apiFetch<{ items: PurchaseOrder[] }>(token, "/purchase-orders"),
          apiFetch<{ items: Vendor[] }>(token, "/vendors"),
          apiFetch<{ items: Fund[] }>(token, "/funds"),
        ])
        setOrders(ordersData.items)
        setVendors(vendorsData.items)
        setFunds(fundsData.items)
      } else if (activeTab === "templates") {
        const [templatesData, vendorsData, fundsData] = await Promise.all([
          getOrderTemplates(),
          apiFetch<{ items: Vendor[] }>(token, "/vendors"),
          apiFetch<{ items: Fund[] }>(token, "/funds"),
        ])
        setTemplates(templatesData)
        setVendors(vendorsData.items)
        setFunds(fundsData.items)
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
      toast.error(_err instanceof Error ? _err.message : "Unable to load data. Please try again.")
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
      total_items: 0,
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

  // ============ Template Handlers ============

  const openCreateTemplate = () => {
    setEditingTemplate(null)
    setTemplateForm({ name: "", description: "", vendor_id: null, fund_id: null, is_shared: false, template_items: [] })
    setShowTemplateForm(true)
  }

  const openEditTemplate = (tmpl: OrderTemplate) => {
    setEditingTemplate(tmpl)
    setTemplateForm({
      name: tmpl.name,
      description: tmpl.description || "",
      vendor_id: tmpl.vendor_id || null,
      fund_id: tmpl.fund_id || null,
      is_shared: tmpl.is_shared,
      template_items: tmpl.template_items.map(i => ({ ...i })),
    })
    setShowTemplateForm(true)
  }

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        name: templateForm.name,
        description: templateForm.description || undefined,
        vendor_id: templateForm.vendor_id,
        fund_id: templateForm.fund_id,
        is_shared: templateForm.is_shared,
        template_items: templateForm.template_items,
      }
      if (editingTemplate) {
        await updateOrderTemplate(editingTemplate.id, payload as OrderTemplateUpdate)
        toast.success("Template updated")
      } else {
        await createOrderTemplate(payload as OrderTemplateCreate)
        toast.success("Template created")
      }
      setShowTemplateForm(false)
      setEditingTemplate(null)
      loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save template")
    }
  }

  const handleDeleteTemplate = async (id: number) => {
    if (!confirm("Delete this template?")) return
    try {
      await deleteOrderTemplate(id)
      toast.success("Template deleted")
      loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete template")
    }
  }

  const openCreatePOFromTemplate = (tmpl: OrderTemplate) => {
    setSelectedTemplateForPO(tmpl)
    setTemplatePOVendorId(tmpl.vendor_id || (vendors.length > 0 ? vendors[0]?.id ?? null : null))
    setTemplatePOFundId(tmpl.fund_id || (funds.length > 0 ? funds[0]?.id ?? null : null))
    setShowCreatePOFromTemplate(true)
  }

  const handleConfirmCreatePOFromTemplate = async () => {
    if (!selectedTemplateForPO) return
    try {
      const result = await createPOFromTemplate(selectedTemplateForPO.id, {
        vendor_id: templatePOVendorId,
        fund_id: templatePOFundId,
      })
      toast.success(`PO ${result.po_number} created with ${result.items_added} items`)
      setShowCreatePOFromTemplate(false)
      setSelectedTemplateForPO(null)
      setActiveTab("orders")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create PO from template")
    }
  }

  const openSaveAsTemplate = (poId: number) => {
    setSaveTemplatePOId(poId)
    setSaveTemplateForm({ name: "", description: "", is_shared: false })
    setShowSaveAsTemplate(true)
  }

  const handleConfirmSaveAsTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await savePOAsTemplate(saveTemplatePOId, saveTemplateForm)
      toast.success("Saved as template")
      setShowSaveAsTemplate(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save as template")
    }
  }

  const addTemplateItem = () => {
    setTemplateForm(prev => ({
      ...prev,
      template_items: [...prev.template_items, { title: "", author: "", isbn: "", quantity: 1, unit_price: 0 }],
    }))
  }

  const removeTemplateItem = (index: number) => {
    setTemplateForm(prev => ({
      ...prev,
      template_items: prev.template_items.filter((_, i) => i !== index),
    }))
  }

  const updateTemplateItem = (index: number, field: keyof TemplateItem, value: string | number) => {
    setTemplateForm(prev => ({
      ...prev,
      template_items: prev.template_items.map((item, i) => i === index ? { ...item, [field]: value } : item),
    }))
  }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <StaffLayout title="Acquisitions" subtitle={t('staffAcquisition.manageFundsVendorsAndPurchase')}>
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
            {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" /></div> : activeTab === "dashboard" ? (
              <AcquisitionErrorBoundary fallbackMessage="Failed to load dashboard">
                <AcquisitionDashboard
                  token={token || ""}
                  formatMoney={formatMoney}
                  onNavigateTab={(tab: string) => setActiveTab(tab)}
                />
              </AcquisitionErrorBoundary>
            ) : activeTab === "funds" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Budget Funds</h2><button onClick={() => { setEditingFund(null); setFundForm({ code: "", name: "", fiscal_year: 2026, allocated_amount: 0 }); setShowFundForm(true) }} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Fund</button></div>
                {funds.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No funds yet</p> : <div className="grid gap-4">{funds.map((fund) => (<div key={fund.id} className="border border-lsc-border dark:border-earth-700 rounded-xl p-4"><div className="flex justify-between items-start"><div><div className="flex items-center gap-2"><span className="font-mono text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{fund.code}</span><span className="px-2 py-0.5 text-xs font-medium rounded bg-green-100 dark:bg-green-900/30 text-green-700">{fund.status}</span></div><h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{fund.name}</h3><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">FY {fund.fiscal_year}</p></div><button onClick={() => { setEditingFund(fund); setFundForm({ code: fund.code, name: fund.name, fiscal_year: fund.fiscal_year, allocated_amount: fund.allocated_amount }); setShowFundForm(true) }} className="p-2 text-lsc-dark/70 hover:text-lsc-orange rounded-xl" aria-label={`Edit fund ${fund.name}`}><Edit aria-hidden="true" className="w-4 h-4" /></button></div><div className="mt-4 grid grid-cols-4 gap-4 text-sm"><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Allocated</p><p className="font-semibold text-lsc-dark dark:text-lsc-cream">{formatMoney(fund.allocated_amount)}</p></div><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Encumbered</p><p className="font-semibold text-lsc-orange">{formatMoney(fund.encumbered_amount)}</p></div><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Spent</p><p className="font-semibold text-lsc-orange">{formatMoney(fund.spent_amount)}</p></div><div><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Available</p><p className="font-semibold text-lsc-orange dark:text-lsc-orange-light">{formatMoney(fund.available_amount)}</p></div></div><div className="mt-3 h-2 bg-lsc-cream rounded-full overflow-hidden" role="progressbar" aria-label={`Budget usage for ${fund.name}`} aria-valuenow={fund.allocated_amount > 0 ? Math.round(((fund.spent_amount + fund.encumbered_amount) / fund.allocated_amount) * 100) : 0} aria-valuemin={0} aria-valuemax={100}><div className="h-full flex"><div className="bg-lsc-orange/30" style={{ width: (fund.allocated_amount > 0 ? (fund.spent_amount / fund.allocated_amount) * 100 : 0) + "%" }} /><div className="bg-lsc-orange" style={{ width: (fund.allocated_amount > 0 ? (fund.encumbered_amount / fund.allocated_amount) * 100 : 0) + "%" }} /></div></div></div>))}</div>}
                <AcquisitionErrorBoundary fallbackMessage="Failed to load budget intelligence">
                  <BudgetIntelligence token={token || ""} formatMoney={formatMoney} />
                </AcquisitionErrorBoundary>
              </div>
            ) : activeTab === "vendors" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Vendors</h2><button onClick={() => { setEditingVendor(null); setVendorForm({ name: "", contact_name: "", email: "", phone: "" }); setShowVendorForm(true) }} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Vendor</button></div>
                {vendors.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No vendors yet</p> : <div className="grid gap-4 md:grid-cols-2">{vendors.map((vendor) => (<div key={vendor.id} className="border border-lsc-border dark:border-earth-700 rounded-xl p-4"><div className="flex justify-between items-start"><div><h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{vendor.name}</h3>{vendor.contact_name && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{vendor.contact_name}</p>}{vendor.email && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{vendor.email}</p>}{vendor.phone && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{vendor.phone}</p>}</div><button onClick={() => { setEditingVendor(vendor); setVendorForm({ name: vendor.name, contact_name: vendor.contact_name || "", email: vendor.email || "", phone: vendor.phone || "" }); setShowVendorForm(true) }} className="p-2 text-lsc-dark/70 hover:text-lsc-orange rounded-xl" aria-label={`Edit vendor ${vendor.name}`}><Edit aria-hidden="true" className="w-4 h-4" /></button></div></div>))}</div>}
                <AcquisitionErrorBoundary fallbackMessage="Failed to load vendor performance">
                  <VendorComparison token={token || ""} vendors={vendors} formatMoney={formatMoney} />
                </AcquisitionErrorBoundary>
              </div>
            ) : activeTab === "selection" ? (
              <div className="space-y-6">
                <div className="space-y-4"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Search Open Library</h2><div className="flex gap-2"><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleExternalSearch()} placeholder={t('staffAcquisition.searchByTitleAuthorOr')} aria-label={t('staffAcquisition.searchByTitleAuthorOr2')} className="flex-1 px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /><button onClick={handleExternalSearch} disabled={isSearching} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-xl font-medium flex items-center gap-2">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}Search</button></div>{searchResults.length > 0 && <div className="border border-lsc-border dark:border-earth-700 rounded-xl divide-y divide-lsc-border dark:divide-earth-700 max-h-64 overflow-y-auto">{searchResults.map((result, idx) => (<div key={idx} className="p-3 flex items-center gap-4 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30">{result.cover_url && <img src={result.cover_url} alt={`Cover of ${result.title}`} className="w-10 h-14 object-cover rounded" />}<div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{result.title}</p><p className="text-sm text-lsc-dark/70 truncate">{result.author}</p></div><button onClick={() => handleAddToSelection(result)} className="px-3 py-1 bg-lsc-orange hover:bg-lsc-orange/90 text-white text-sm rounded-xl flex items-center gap-1"><Plus aria-hidden="true" className="w-3 h-3" />Add</button></div>))}</div>}</div>
                <AcquisitionErrorBoundary fallbackMessage="Failed to load enrichment tools">
                  <SelectionEnrichment token={token || ""} items={selectionItems} onRefresh={loadData} />
                </AcquisitionErrorBoundary>
                <div className="space-y-4"><div className="flex justify-between items-center"><h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Selection List ({selectionItems.length})</h2>{selectedItems.length > 0 && <button onClick={handleConvertToPO} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><ShoppingCart aria-hidden="true" className="w-4 h-4" />Create PO ({selectedItems.length})</button>}</div>{selectionItems.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">{t('staffAcquisition.noItemsInSelectionList')}</p> : <div className="border border-lsc-border dark:border-earth-700 rounded-xl divide-y divide-lsc-border dark:divide-earth-700">{selectionItems.map((item) => (<div key={item.id} className="p-3 flex items-center gap-4"><input type="checkbox" checked={selectedItems.includes(item.id)} onChange={(e) => setSelectedItems(e.target.checked ? [...selectedItems, item.id] : selectedItems.filter((i) => i !== item.id))} className="w-4 h-4 rounded border-lsc-border text-lsc-orange" />{item.cover_url && <img src={item.cover_url} alt={`Cover of ${item.title}`} className="w-10 h-14 object-cover rounded" />}<div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p><p className="text-sm text-lsc-dark/70 truncate">{item.author}</p><div className="flex gap-2 mt-1"><span className="text-xs px-2 py-0.5 bg-lsc-cream rounded">{item.priority}</span><span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{item.source}</span></div></div><button onClick={() => handleRemoveSelection(item.id)} className="p-2 text-lsc-dark/70 hover:text-red-600 rounded-xl" aria-label={`Remove ${item.title} from selection`}><Trash2 aria-hidden="true" className="w-4 h-4" /></button></div>))}</div>}</div>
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
                {orders.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">{t('staffAcquisition.noPurchaseOrdersYet')}</p> : <div className="overflow-x-auto"><table className="w-full"><thead className="bg-lsc-cream dark:bg-lsc-brown/50"><tr><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">PO #</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Vendor</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Fund</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Status</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Items</th><th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Total</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-lsc-border dark:divide-earth-700">{orders.filter(o => statusFilter === "all" || o.status === statusFilter).map((order) => (<tr key={order.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown"><td className="px-4 py-3 font-mono text-sm text-lsc-dark dark:text-lsc-cream">{order.po_number}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{order.vendor_name}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{order.fund_name}</td><td className="px-4 py-3"><span className="px-2 py-0.5 text-xs font-medium rounded bg-earth-100 dark:bg-lsc-brown text-earth-700 dark:text-earth-300">{order.status.replace(/_/g, " ")}</span></td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{order.total_items}</td><td className="px-4 py-3 text-right font-semibold text-lsc-dark dark:text-lsc-cream">{formatMoney(order.total_amount)}</td><td className="px-4 py-3"><div className="flex items-center gap-2">{order.status === "draft" && (<button onClick={() => handleEditPO(order)} className="p-1.5 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded" title="Edit" aria-label={`Edit order ${order.po_number}`}><Edit2 aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "draft" && order.total_items > 0 && (<button onClick={() => handleSubmitForApproval(order.id)} className="p-1.5 text-lsc-orange dark:text-lsc-orange-light hover:bg-earth-50 dark:hover:bg-earth-800/20 rounded" title="Submit for Approval" aria-label={`Submit order ${order.po_number} for approval`}><Send aria-hidden="true" className="w-4 h-4" /></button>)}<button onClick={() => handlePrintPO(order.id)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded" title="Print PDF" aria-label={`Print PDF for order ${order.po_number}`}><FileDown aria-hidden="true" className="w-4 h-4" /></button>{order.total_items > 0 && (<button onClick={() => openSaveAsTemplate(order.id)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded" title="Save as Template" aria-label={`Save order ${order.po_number} as template`}><Save aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "approved" && order.vendor_name && (<button onClick={() => handleEmailVendor(order.id)} className="p-1.5 text-lsc-orange dark:text-lsc-orange-light hover:bg-earth-50 dark:hover:bg-earth-800/20 rounded" title="Email to Vendor" aria-label={`Email order ${order.po_number} to vendor`}><Mail aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "approved" && order.total_items > 0 && (<button onClick={() => handleSubmitToVendor(order.id)} className="p-1.5 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded" title="Submit to Vendor" aria-label={`Submit order ${order.po_number} to vendor`}><Truck aria-hidden="true" className="w-4 h-4" /></button>)}{(order.status === "submitted" || order.status === "partially_received") && (<button onClick={() => handleOpenReceive(order)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Receive Items" aria-label={`Receive items for order ${order.po_number}`}><Package aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "pending_approval" && (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (<><button onClick={() => handleApprovePO(order.id)} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Approve" aria-label={`Approve order ${order.po_number}`}><CheckCircle aria-hidden="true" className="w-4 h-4" /></button><button onClick={() => handleRejectPO(order)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" title="Reject" aria-label={`Reject order ${order.po_number}`}><XCircle aria-hidden="true" className="w-4 h-4" /></button></>)}</div></td></tr>))}</tbody></table></div>}
              </div>
            ) : activeTab === "templates" ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Order Templates</h2>
                  <button onClick={openCreateTemplate} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Create Template</button>
                </div>
                <AcquisitionErrorBoundary fallbackMessage="Failed to load template suggestions">
                  <TemplateSuggestions token={token || ""} onTemplateCreated={loadData} />
                </AcquisitionErrorBoundary>
                {templates.length === 0 ? (
                  <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">No templates yet. Create one to speed up recurring orders.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Name</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Vendor</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Fund</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Items</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Shared</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {templates.map((tmpl) => (
                          <tr key={tmpl.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{tmpl.name}</p>
                                {tmpl.description && <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">{tmpl.description}</p>}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{tmpl.vendor_name || "—"}</td>
                            <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{tmpl.fund_name || "—"}</td>
                            <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80">{tmpl.item_count}</td>
                            <td className="px-4 py-3">{tmpl.is_shared ? <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 rounded font-medium">Yes</span> : <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 rounded font-medium">No</span>}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <button onClick={() => openCreatePOFromTemplate(tmpl)} className="p-1.5 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded" title="Create PO from Template" aria-label={`Create PO from template ${tmpl.name}`}><Copy aria-hidden="true" className="w-4 h-4" /></button>
                                <button onClick={() => openEditTemplate(tmpl)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded" title="Edit" aria-label={`Edit template ${tmpl.name}`}><Edit2 aria-hidden="true" className="w-4 h-4" /></button>
                                <button onClick={() => handleDeleteTemplate(tmpl.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" title="Delete" aria-label={`Delete template ${tmpl.name}`}><Trash2 aria-hidden="true" className="w-4 h-4" /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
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

      {showFundForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingFund ? "Edit Fund" : "Add Fund"}</h2><button onClick={() => setShowFundForm(false)} className="p-2 text-lsc-dark/70 hover:text-lsc-dark/70 rounded-xl" aria-label="Close fund form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSaveFund} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Code *</label><input type="text" value={fundForm.code} onChange={(e) => setFundForm({ ...fundForm, code: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Name *</label><input type="text" value={fundForm.name} onChange={(e) => setFundForm({ ...fundForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Fiscal Year</label><input type="number" value={fundForm.fiscal_year} onChange={(e) => setFundForm({ ...fundForm, fiscal_year: parseInt(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Allocated</label><input type="number" step="0.01" value={fundForm.allocated_amount} onChange={(e) => setFundForm({ ...fundForm, allocated_amount: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div></div><div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700"><button type="button" onClick={() => setShowFundForm(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button></div></form></div></div>}

      {showVendorForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingVendor ? "Edit Vendor" : "Add Vendor"}</h2><button onClick={() => setShowVendorForm(false)} className="p-2 text-lsc-dark/70 hover:text-lsc-dark/70 rounded-xl" aria-label="Close vendor form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSaveVendor} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Name *</label><input type="text" value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Contact</label><input type="text" value={vendorForm.contact_name} onChange={(e) => setVendorForm({ ...vendorForm, contact_name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Email</label><input type="email" value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Phone</label><input type="tel" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700"><button type="button" onClick={() => setShowVendorForm(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button></div></form></div></div>}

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
          po={selectedPO as any}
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
              <button onClick={() => setShowConvertModal(false)} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark rounded-xl" aria-label="Close"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Creating PO from {selectedItems.length} selection item(s)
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

      {/* Create/Edit Template Modal */}
      {showTemplateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingTemplate ? "Edit Template" : "Create Template"}</h2>
              <button onClick={() => setShowTemplateForm(false)} className="p-2 text-lsc-dark/70 hover:text-lsc-dark rounded-xl" aria-label="Close template form"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveTemplate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Name *</label>
                <input type="text" value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Description</label>
                <input type="text" value={templateForm.description} onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Default Vendor</label>
                  <select value={templateForm.vendor_id ?? ""} onChange={(e) => setTemplateForm({ ...templateForm, vendor_id: e.target.value ? parseInt(e.target.value) : null })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                    <option value="">None</option>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Default Fund</label>
                  <select value={templateForm.fund_id ?? ""} onChange={(e) => setTemplateForm({ ...templateForm, fund_id: e.target.value ? parseInt(e.target.value) : null })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                    <option value="">None</option>
                    {funds.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="template-shared" checked={templateForm.is_shared} onChange={(e) => setTemplateForm({ ...templateForm, is_shared: e.target.checked })} className="w-4 h-4 rounded border-lsc-border text-lsc-orange" />
                <label htmlFor="template-shared" className="text-sm font-medium text-lsc-dark dark:text-earth-300">Shared with all staff</label>
              </div>

              {/* Line Items Editor */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300">Line Items</label>
                  <button type="button" onClick={addTemplateItem} className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-3 h-3" />Add Row</button>
                </div>
                {templateForm.template_items.length === 0 ? (
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 py-2">No line items yet. Click "Add Row" to start.</p>
                ) : (
                  <div className="overflow-x-auto border border-lsc-border dark:border-earth-700 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80">Title</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80">Author</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80">ISBN</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 w-20">Qty</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 w-24">Price</th>
                          <th className="px-3 py-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {templateForm.template_items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-2 py-1"><input type="text" value={item.title} onChange={(e) => updateTemplateItem(idx, "title", e.target.value)} className="w-full px-2 py-1 rounded border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm" placeholder="Title" /></td>
                            <td className="px-2 py-1"><input type="text" value={item.author || ""} onChange={(e) => updateTemplateItem(idx, "author", e.target.value)} className="w-full px-2 py-1 rounded border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm" placeholder="Author" /></td>
                            <td className="px-2 py-1"><input type="text" value={item.isbn || ""} onChange={(e) => updateTemplateItem(idx, "isbn", e.target.value)} className="w-full px-2 py-1 rounded border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm" placeholder="ISBN" /></td>
                            <td className="px-2 py-1"><input type="number" min={1} value={item.quantity} onChange={(e) => updateTemplateItem(idx, "quantity", parseInt(e.target.value) || 1)} className="w-full px-2 py-1 rounded border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm" /></td>
                            <td className="px-2 py-1"><input type="number" min={0} step="0.01" value={item.unit_price ?? 0} onChange={(e) => updateTemplateItem(idx, "unit_price", parseFloat(e.target.value) || 0)} className="w-full px-2 py-1 rounded border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm" /></td>
                            <td className="px-2 py-1"><button type="button" onClick={() => removeTemplateItem(idx)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" aria-label="Remove row"><Trash2 aria-hidden="true" className="w-3.5 h-3.5" /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button type="button" onClick={() => setShowTemplateForm(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create PO from Template Modal */}
      {showCreatePOFromTemplate && selectedTemplateForPO && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Create PO from Template</h2>
              <button onClick={() => setShowCreatePOFromTemplate(false)} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark rounded-xl" aria-label="Close"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Creating PO from template "<span className="font-medium">{selectedTemplateForPO.name}</span>" ({selectedTemplateForPO.item_count} items)
              </p>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Vendor (override)</label>
                <select value={templatePOVendorId ?? ""} onChange={(e) => setTemplatePOVendorId(e.target.value ? parseInt(e.target.value) : null)} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                  <option value="">Use template default</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Fund (override)</label>
                <select value={templatePOFundId ?? ""} onChange={(e) => setTemplatePOFundId(e.target.value ? parseInt(e.target.value) : null)} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                  <option value="">Use template default</option>
                  {funds.map(f => <option key={f.id} value={f.id}>{f.name} (Available: {formatMoney(f.available_amount)})</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button type="button" onClick={() => setShowCreatePOFromTemplate(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button>
                <button onClick={handleConfirmCreatePOFromTemplate} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Copy aria-hidden="true" className="w-4 h-4" />Create PO</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save PO as Template Modal */}
      {showSaveAsTemplate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Save as Template</h2>
              <button onClick={() => setShowSaveAsTemplate(false)} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark rounded-xl" aria-label="Close"><X aria-hidden="true" className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleConfirmSaveAsTemplate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Template Name *</label>
                <input type="text" value={saveTemplateForm.name} onChange={(e) => setSaveTemplateForm({ ...saveTemplateForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-earth-300 mb-1">Description</label>
                <input type="text" value={saveTemplateForm.description} onChange={(e) => setSaveTemplateForm({ ...saveTemplateForm, description: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="save-template-shared" checked={saveTemplateForm.is_shared} onChange={(e) => setSaveTemplateForm({ ...saveTemplateForm, is_shared: e.target.checked })} className="w-4 h-4 rounded border-lsc-border text-lsc-orange" />
                <label htmlFor="save-template-shared" className="text-sm font-medium text-lsc-dark dark:text-earth-300">Shared with all staff</label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button type="button" onClick={() => setShowSaveAsTemplate(false)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2"><Save aria-hidden="true" className="w-4 h-4" />Save Template</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffLayout>
  )
}