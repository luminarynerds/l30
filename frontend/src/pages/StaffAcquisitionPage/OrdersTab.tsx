/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import { Plus, Edit2, FileDown, Mail, CheckCircle, XCircle, Send, Truck, Package, Save } from "lucide-react"
import toast from "react-hot-toast"
import EditPurchaseOrderModal from "../../components/acquisition/EditPurchaseOrderModal"
import RejectPOModal from "../../components/acquisition/RejectPOModal"
import ReceiveItemsModal from "../../components/acquisition/ReceiveItemsModal"
import { useTranslation} from "@/i18n"
import { type Fund, type Vendor, type PurchaseOrder, type PurchaseOrderDetail, apiFetch, formatMoney, API_BASE } from "./types"
import { getAccessToken } from "@/utils/tokenStore"

interface OrdersTabProps {
  token: string
  funds: Fund[]
  vendors: Vendor[]
  orders: PurchaseOrder[]
  user: { role: string } | null
  loadData: () => void
  onSaveAsTemplate: (poId: number) => void
}

export default function OrdersTab({ token, funds, vendors, orders, user, loadData, onSaveAsTemplate }: OrdersTabProps) {
  const { t } = useTranslation()
  const [selectedPO, setSelectedPO] = useState<PurchaseOrderDetail | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showReceiveModal, setShowReceiveModal] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")

  const handleCreateNewPO = async () => {
    if (!token) return
    try {
      const newPO = await apiFetch<PurchaseOrder>(token, '/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          vendor_id: null,
          fund_id: null,
          notes: ''
        })
      })
      
      const detail = await apiFetch<PurchaseOrderDetail>(token, `/purchase-orders/${newPO.id}`)
      setSelectedPO(detail)
      setShowEditModal(true)
      toast.success(t('staffAcquisition.newPurchaseOrderCreated'))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToCreateOrder'))
    }
  }

  const handleEditPO = async (po: PurchaseOrder) => {
    if (!token) return
    try {
      const detail = await apiFetch<PurchaseOrderDetail>(token, `/purchase-orders/${po.id}`)
      setSelectedPO(detail)
      setShowEditModal(true)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToEditOrder'))
    }
  }

  const handlePrintPO = async (poId: number) => {
    if (!token) return
    try {
      // Binary download — fetchApi can't handle blob responses, use raw fetch with manual Bearer header
      const authToken = getAccessToken()
      // eslint-disable-next-line no-restricted-syntax -- PO PDF binary download
      const res = await fetch(`${API_BASE}/purchase-orders/${poId}/pdf`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      })
      if (!res.ok) throw new Error("Failed to download PDF")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `PO_${poId}.pdf`
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success(t('toast.ordersTab.pdfDownloaded'))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToDownloadPdf'))
    }
  }

  const handleEmailVendor = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/email-vendor`, { method: "POST" })
      toast.success(t('staffAcquisition.poEmailedToVendor'))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToEmailVendor'))
    }
  }

  const handleApprovePO = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/approve`, { method: "PATCH" })
      toast.success(t('toast.ordersTab.purchaseOrderApproved'))
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToApproveOrder'))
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
      toast.success(t('toast.ordersTab.purchaseOrderRejected'))
      setShowRejectModal(false)
      setSelectedPO(null)
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToRejectOrder'))
    }
  }

  const handleSubmitForApproval = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/submit-for-approval`, { method: "PATCH" })
      toast.success(t('staffAcquisition.purchaseOrderSubmittedForApproval'))
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToSubmitOrderFor'))
    }
  }

  const handleSubmitToVendor = async (poId: number) => {
    if (!token) return
    try {
      await apiFetch(token, `/purchase-orders/${poId}/submit`, { method: "PATCH" })
      toast.success(t('staffAcquisition.purchaseOrderSubmittedToVendor'))
      loadData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToSubmitToVendor'))
    }
  }

  const handleOpenReceive = async (po: PurchaseOrder) => {
    if (!token) return
    try {
      const detail = await apiFetch<PurchaseOrderDetail>(token, `/purchase-orders/${po.id}`)
      setSelectedPO(detail)
      setShowReceiveModal(true)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.ordersTab.failedToLoadOrderDetails'))
    }
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center"><h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Purchase Orders</h2><button onClick={handleCreateNewPO} className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />New Order</button></div>
        {user?.role === "admin" || user?.role === "super_admin" ? (
          <div className="flex gap-2 mb-4">
            <button onClick={() => setStatusFilter("all")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "all" ? "bg-lsc-rose text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>All</button>
            <button onClick={() => setStatusFilter("pending_approval")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "pending_approval" ? "bg-lsc-rose text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>Pending Approval</button>
            <button onClick={() => setStatusFilter("approved")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "approved" ? "bg-lsc-rose text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>Approved</button>
            <button onClick={() => setStatusFilter("draft")} className={`px-3 py-1.5 rounded-xl text-sm font-medium ${statusFilter === "draft" ? "bg-lsc-rose text-white" : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"}`}>Draft</button>
          </div>
        ) : null}
        {orders.length === 0 ? <p className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">{t('staffAcquisition.noPurchaseOrdersYet')}</p> : <div className="overflow-x-auto"><table className="w-full"><thead className="bg-lsc-cream dark:bg-lsc-brown/50"><tr><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">PO #</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Vendor</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Fund</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Status</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Items</th><th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Total</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-lsc-border dark:divide-earth-700">{orders.filter(o => statusFilter === "all" || o.status === statusFilter).map((order) => (<tr key={order.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown"><td className="px-4 py-3 font-mono text-sm text-lsc-dark dark:text-lsc-cream">{order.po_number}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{order.vendor_name}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{order.fund_name}</td><td className="px-4 py-3"><span className="px-2 py-0.5 text-xs font-medium rounded bg-earth-100 dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70">{order.status.replace(/_/g, " ")}</span></td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{order.total_items}</td><td className="px-4 py-3 text-right font-semibold text-lsc-dark dark:text-lsc-cream">{formatMoney(order.total_amount)}</td><td className="px-4 py-3"><div className="flex items-center gap-2">{order.status === "draft" && (<button onClick={() => handleEditPO(order)} className="p-1.5 text-lsc-rose hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded" title="Edit" aria-label={`Edit order ${order.po_number}`}><Edit2 aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "draft" && order.total_items > 0 && (<button onClick={() => handleSubmitForApproval(order.id)} className="p-1.5 text-lsc-rose dark:text-lsc-rose-light hover:bg-earth-50 dark:hover:bg-earth-800/20 rounded" title="Submit for Approval" aria-label={`Submit order ${order.po_number} for approval`}><Send aria-hidden="true" className="w-4 h-4" /></button>)}<button onClick={() => handlePrintPO(order.id)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded" title="Print PDF" aria-label={`Print PDF for order ${order.po_number}`}><FileDown aria-hidden="true" className="w-4 h-4" /></button>{order.total_items > 0 && (<button onClick={() => onSaveAsTemplate(order.id)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded" title="Save as Template" aria-label={`Save order ${order.po_number} as template`}><Save aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "approved" && order.vendor_name && (<button onClick={() => handleEmailVendor(order.id)} className="p-1.5 text-lsc-rose dark:text-lsc-rose-light hover:bg-earth-50 dark:hover:bg-earth-800/20 rounded" title="Email to Vendor" aria-label={`Email order ${order.po_number} to vendor`}><Mail aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "approved" && order.total_items > 0 && (<button onClick={() => handleSubmitToVendor(order.id)} className="p-1.5 text-lsc-rose hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded" title="Submit to Vendor" aria-label={`Submit order ${order.po_number} to vendor`}><Truck aria-hidden="true" className="w-4 h-4" /></button>)}{(order.status === "submitted" || order.status === "partially_received") && (<button onClick={() => handleOpenReceive(order)} className="p-1.5 text-status-success-600 hover:bg-status-success-50 dark:hover:bg-status-success-900/20 rounded" title="Receive Items" aria-label={`Receive items for order ${order.po_number}`}><Package aria-hidden="true" className="w-4 h-4" /></button>)}{order.status === "pending_approval" && (user?.role === "admin" || user?.role === "super_admin") && (<><button onClick={() => handleApprovePO(order.id)} className="p-1.5 text-status-success-600 hover:bg-status-success-50 dark:hover:bg-status-success-900/20 rounded" title="Approve" aria-label={`Approve order ${order.po_number}`}><CheckCircle aria-hidden="true" className="w-4 h-4" /></button><button onClick={() => handleRejectPO(order)} className="p-1.5 text-status-danger-600 hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 rounded" title="Reject" aria-label={`Reject order ${order.po_number}`}><XCircle aria-hidden="true" className="w-4 h-4" /></button></>)}</div></td></tr>))}</tbody></table></div>}
      </div>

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
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    </>
  )
}
