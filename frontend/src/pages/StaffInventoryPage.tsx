import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { Loader2, Package, Clipboard, Search, Plus, Trash2, X, Check, QrCode, Clock } from "lucide-react"
import toast from "react-hot-toast"
import { getItemCopyLifecycle, LifecycleTimeline as LifecycleTimelineType } from "../api/api"
import { LifecycleTimeline } from "../components/LifecycleTimeline"
import WorkflowNextStep from "../components/WorkflowNextStep"
import { API_BASE as API_ROOT } from '@/api/types'
import { useTranslation } from '@/i18n'

const API_BASE = `${API_ROOT}/inventory`

interface ItemCopy { id: number; barcode: string; copy_number: number; condition: string; catalog_title: string | null; catalog_author: string | null; location: string | null; replacement_cost: number | null; is_available: boolean }
interface Audit { id: number; name: string; location_filter: string | null; started_at: string; completed_at: string | null; items_expected: number; items_found: number; items_missing: number; items_misplaced: number }

const TABS = [
  { id: "copies", label: "Item Copies", icon: Package },
  { id: "audits", label: "Audits", icon: Clipboard },
]

const CONDITIONS = ["new", "good", "fair", "poor", "damaged", "withdrawn"]
const CONDITION_COLORS: Record<string, string> = {
  new: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
  good: "bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light",
  fair: "bg-brand-cream dark:bg-brand-accent/20 text-brand-accent dark:text-brand-accent-light",
  poor: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300",
  damaged: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  withdrawn: "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200",
}

async function apiFetch<T>(token: string, endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(API_BASE + endpoint, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...options.headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }))
    throw new Error(err.detail || "Request failed")
  }
  return res.json()
}

export default function StaffInventoryPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("copies")
  const [isLoading, setIsLoading] = useState(false)
  
  const [copies, setCopies] = useState<ItemCopy[]>([])
  const [conditionFilter, setConditionFilter] = useState("")
  const [locationFilter, setLocationFilter] = useState("")
  const [showCopyForm, setShowCopyForm] = useState(false)
  const [copyForm, setCopyForm] = useState({ catalog_item_id: 0, barcode: "", location: "", condition: "good", replacement_cost: 0 })
  
  const [audits, setAudits] = useState<Audit[]>([])
  const [showAuditForm, setShowAuditForm] = useState(false)
  const [auditForm, setAuditForm] = useState({ name: "", description: "", location_filter: "" })
  const [activeAudit, setActiveAudit] = useState<Audit | null>(null)
  const [scanBarcode, setScanBarcode] = useState("")
  const [scanLocation, setScanLocation] = useState("")

  const [selectedCopyId, setSelectedCopyId] = useState<number | null>(null)
  const [lifecycleData, setLifecycleData] = useState<LifecycleTimelineType | null>(null)
  const [loadingLifecycle, setLoadingLifecycle] = useState(false)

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
      if (activeTab === "copies") {
        let endpoint = "/copies?"
        if (conditionFilter) endpoint += "condition=" + conditionFilter + "&"
        if (locationFilter) endpoint += "location=" + encodeURIComponent(locationFilter) + "&"
        const data = await apiFetch<{ items: ItemCopy[] }>(token, endpoint)
        setCopies(data.items)
      } else if (activeTab === "audits") {
        const data = await apiFetch<{ items: Audit[] }>(token, "/audits")
        setAudits(data.items)
      }
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsLoading(false)
    }
  }, [token, activeTab, conditionFilter, locationFilter])

  useEffect(() => {
    if (token && isAuthenticated && user?.role !== "PATRON") loadData()
  }, [token, isAuthenticated, user, activeTab, loadData])

  const handleCreateCopy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      await apiFetch(token, "/copies", { method: "POST", body: JSON.stringify(copyForm) })
      toast.success("Copy created")
      setShowCopyForm(false)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleWithdraw = async (copyId: number) => {
    if (!token) return
    const reason = prompt("Reason for withdrawal:")
    if (!reason) return
    try {
      await apiFetch(token, "/copies/" + copyId + "/withdraw", { method: "POST", body: JSON.stringify({ reason }) })
      toast.success("Item withdrawn")
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleCreateAudit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    try {
      const audit = await apiFetch<Audit>(token, "/audits", { method: "POST", body: JSON.stringify(auditForm) })
      toast.success("Audit started")
      setShowAuditForm(false)
      setActiveAudit(audit)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleScan = async () => {
    if (!token || !activeAudit || !scanBarcode.trim()) return
    try {
      await apiFetch(token, "/audits/" + activeAudit.id + "/scan", {
        method: "POST",
        body: JSON.stringify({ barcode: scanBarcode, found_at_location: scanLocation || null }),
      })
      toast.success("Item scanned")
      setScanBarcode("")
      const updated = await apiFetch<Audit>(token, "/audits/" + activeAudit.id)
      setActiveAudit(updated)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Scan failed")
    }
  }

  const handleCompleteAudit = async () => {
    if (!token || !activeAudit) return
    try {
      await apiFetch(token, "/audits/" + activeAudit.id + "/complete", { method: "POST" })
      toast.success("Audit completed")
      setActiveAudit(null)
      loadData()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    }
  }

  const handleViewLifecycle = async (copyId: number) => {
    if (!token) return
    setSelectedCopyId(copyId)
    setLoadingLifecycle(true)
    try {
      const data = await getItemCopyLifecycle(token, copyId)
      setLifecycleData(data)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load lifecycle")
      setSelectedCopyId(null)
    } finally {
      setLoadingLifecycle(false)
    }
  }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <StaffLayout title="Inventory">
          <div className="flex items-center justify-between flex-wrap gap-4"><div><h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">Inventory</h1><p className="text-brand-dark/70 dark:text-brand-cream/70">{t('staffInventory.managePhysicalCopiesAndRun')}</p></div><button onClick={() => navigate("/staff/inventory/scan")} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium text-sm"><QrCode aria-hidden="true" className="w-4 h-4" />Mobile Scan</button></div>
          
          <WorkflowNextStep
            currentStage="Inventory"
            nextStage="Smart Weeding"
            hint="Items to review? Run a weeding analysis."
            nextPath="/staff/weeding"
            prevStage="Cataloging"
            prevPath="/staff/cataloging"
          />

          <div className="flex gap-2 border-b border-brand-border dark:border-earth-700">
            {TABS.map((tab) => (<button key={tab.id} onClick={() => setActiveTab(tab.id)} className={"flex items-center gap-2 px-4 py-2 font-medium border-b-2 transition-colors " + (activeTab === tab.id ? "border-earth-600 text-brand-accent" : "border-transparent text-brand-dark/70 dark:text-brand-cream/70")}><tab.icon className="w-4 h-4" />{tab.label}</button>))}
          </div>

          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
            {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div> : activeTab === "copies" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-4 items-center justify-between">
                  <div className="flex gap-2">
                    <select value={conditionFilter} onChange={(e) => { setConditionFilter(e.target.value); }} className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm">
                      <option value="">All Conditions</option>
                      {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input type="text" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="Filter by location..." aria-label="Filter by location" className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm w-48" />
                    <button onClick={loadData} className="px-3 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm flex items-center gap-1" aria-label="Search inventory"><Search aria-hidden="true" className="w-4 h-4" /></button>
                  </div>
                  <button onClick={() => setShowCopyForm(true)} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium text-sm"><Plus aria-hidden="true" className="w-4 h-4" />Add Copy</button>
                </div>
                
                {copies.length === 0 ? <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">No copies found</p> : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-brand-cream dark:bg-brand-surface/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Barcode</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Title</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Copy #</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Condition</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Location</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {copies.map((copy) => (
                          <tr key={copy.id} className="hover:bg-brand-cream dark:hover:bg-brand-surface">
                            <td className="px-4 py-3 font-mono text-sm text-brand-dark dark:text-brand-cream">{copy.barcode}</td>
                            <td className="px-4 py-3"><p className="font-medium text-brand-dark dark:text-brand-cream truncate max-w-xs">{copy.catalog_title || "-"}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{copy.catalog_author}</p></td>
                            <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/80">{copy.copy_number}</td>
                            <td className="px-4 py-3"><span className={"px-2 py-0.5 text-xs font-medium rounded " + (CONDITION_COLORS[copy.condition] || "")}>{copy.condition}</span></td>
                            <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/70 text-sm">{copy.location || "-"}</td>
                            <td className="px-4 py-3 text-right flex gap-2 justify-end">
                              <button onClick={() => handleViewLifecycle(copy.id)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent rounded-xl" title="View Lifecycle" aria-label={`View lifecycle for ${copy.barcode}`}><Clock aria-hidden="true" className="w-4 h-4" /></button>
                              {copy.condition !== "withdrawn" && <button onClick={() => handleWithdraw(copy.id)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-red-600 rounded-xl" title="Withdraw" aria-label={`Withdraw copy ${copy.barcode}`}><Trash2 aria-hidden="true" className="w-4 h-4" /></button>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : activeTab === "audits" ? (
              <div className="space-y-4">
                {activeAudit ? (
                  <div className="space-y-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">{activeAudit.name}</h2>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Location: {activeAudit.location_filter || "All"}</p>
                      </div>
                      <button onClick={handleCompleteAudit} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"><Check aria-hidden="true" className="w-4 h-4" />Complete Audit</button>
                    </div>
                    
                    <div className="grid grid-cols-4 gap-4">
                      <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4 text-center"><p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{activeAudit.items_expected}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Expected</p></div>
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 text-center"><p className="text-2xl font-bold text-green-600">{activeAudit.items_found}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Found</p></div>
                      <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 text-center"><p className="text-2xl font-bold text-red-600">{activeAudit.items_expected - activeAudit.items_found}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Missing</p></div>
                      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-xl p-4 text-center"><p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">{activeAudit.items_misplaced}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Misplaced</p></div>
                    </div>
                    
                    <div className="border border-brand-border dark:border-earth-700 rounded-xl p-4 space-y-4">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2"><QrCode aria-hidden="true" className="w-5 h-5" />Scan Item</h3>
                      <div className="flex gap-2">
                        <input type="text" value={scanBarcode} onChange={(e) => setScanBarcode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleScan()} placeholder={t('staffInventory.scanOrEnterBarcode')} className="flex-1 px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono" autoFocus />
                        <input type="text" value={scanLocation} onChange={(e) => setScanLocation(e.target.value)} placeholder="Found at location..." className="w-48 px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" />
                        <button onClick={handleScan} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium">Scan</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-center">
                      <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Inventory Audits</h2>
                      <button onClick={() => setShowAuditForm(true)} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />New Audit</button>
                    </div>
                    {audits.length === 0 ? <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">No audits yet</p> : (
                      <div className="grid gap-4">
                        {audits.map((audit) => (
                          <div key={audit.id} className="border border-brand-border dark:border-earth-700 rounded-xl p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{audit.name}</h3>
                                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{audit.location_filter ? "Location: " + audit.location_filter : "Full inventory"}</p>
                                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{new Date(audit.started_at).toLocaleDateString()}</p>
                              </div>
                              {audit.completed_at ? (
                                <span className="px-2 py-1 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">Completed</span>
                              ) : (
                                <button onClick={() => setActiveAudit(audit)} className="px-3 py-1 bg-brand-accent hover:bg-brand-accent/90 text-white text-sm rounded-xl">Resume</button>
                              )}
                            </div>
                            <div className="mt-3 grid grid-cols-4 gap-2 text-sm">
                              <div><span className="text-brand-dark/70 dark:text-brand-cream/70">Expected:</span> <span className="font-medium text-brand-dark dark:text-brand-cream">{audit.items_expected}</span></div>
                              <div><span className="text-brand-dark/70 dark:text-brand-cream/70">Found:</span> <span className="font-medium text-green-600 dark:text-green-400">{audit.items_found}</span></div>
                              <div><span className="text-brand-dark/70 dark:text-brand-cream/70">Missing:</span> <span className="font-medium text-red-600 dark:text-red-400">{audit.items_missing}</span></div>
                              <div><span className="text-brand-dark/70 dark:text-brand-cream/70">Misplaced:</span> <span className="font-medium text-brand-accent dark:text-brand-accent-light">{audit.items_misplaced}</span></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : null}
          </div>

      {showCopyForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Add Item Copy</h2><button onClick={() => setShowCopyForm(false)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream rounded-xl" aria-label={t('staffInventory.closeAddCopyForm')}><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleCreateCopy} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Catalog Item ID *</label><input type="number" value={copyForm.catalog_item_id || ""} onChange={(e) => setCopyForm({ ...copyForm, catalog_item_id: parseInt(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">{t('staffInventory.barcodeAutoGeneratedIfEmpty')}</label><input type="text" value={copyForm.barcode} onChange={(e) => setCopyForm({ ...copyForm, barcode: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono" /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Location</label><input type="text" value={copyForm.location} onChange={(e) => setCopyForm({ ...copyForm, location: e.target.value })} placeholder="e.g., Adult Fiction A-3" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Condition</label><select value={copyForm.condition} onChange={(e) => setCopyForm({ ...copyForm, condition: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream">{CONDITIONS.slice(0, 5).map((c) => <option key={c} value={c}>{c}</option>)}</select></div><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Replacement Cost</label><input type="number" step="0.01" value={copyForm.replacement_cost || ""} onChange={(e) => setCopyForm({ ...copyForm, replacement_cost: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div></div><div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700"><button type="button" onClick={() => setShowCopyForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2"><Check aria-hidden="true" className="w-4 h-4" />Create</button></div></form></div></div>}

      {showAuditForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md"><div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Start Inventory Audit</h2><button onClick={() => setShowAuditForm(false)} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream rounded-xl" aria-label="Close audit form"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleCreateAudit} className="p-6 space-y-4"><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Audit Name *</label><input type="text" value={auditForm.name} onChange={(e) => setAuditForm({ ...auditForm, name: e.target.value })} placeholder="e.g., Q1 2026 Full Audit" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Description</label><textarea value={auditForm.description} onChange={(e) => setAuditForm({ ...auditForm, description: e.target.value })} rows={2} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none" /></div><div><label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Location Filter (optional)</label><input type="text" value={auditForm.location_filter} onChange={(e) => setAuditForm({ ...auditForm, location_filter: e.target.value })} placeholder={t('staffInventory.leaveEmptyForFullInventory')} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" /></div><div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700"><button type="button" onClick={() => setShowAuditForm(false)} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl font-medium">Cancel</button><button type="submit" className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2"><Clipboard aria-hidden="true" className="w-4 h-4" />Start Audit</button></div></form></div></div>}

      {selectedCopyId && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto"><div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-3xl my-8"><div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between"><div><h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">Item Lifecycle History</h2>{lifecycleData && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{lifecycleData.item_title} {lifecycleData.item_author && `by ${lifecycleData.item_author}`}</p>}<p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-0.5">Barcode: {lifecycleData?.item_copy_barcode}</p></div><button onClick={() => { setSelectedCopyId(null); setLifecycleData(null); }} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream rounded-xl" aria-label="Close lifecycle history"><X aria-hidden="true" className="w-5 h-5" /></button></div><div className="p-6 max-h-[70vh] overflow-y-auto">{loadingLifecycle ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div> : lifecycleData ? <LifecycleTimeline events={lifecycleData.events} /> : <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">{t('staffInventory.noLifecycleDataAvailable')}</p>}</div></div></div>}
    </StaffLayout>
  )
}