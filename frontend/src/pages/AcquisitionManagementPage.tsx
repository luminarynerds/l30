/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable @typescript-eslint/no-unused-expressions */
import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Plus, Edit2, Trash2, X, Loader2, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../components/ConfirmDialog'
import { API_BASE as API_ROOT } from '@/api/types'
import { useTranslation} from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface Vendor {
  id: number
  name: string
  email: string
  phone?: string
  address?: string
  status: 'active' | 'inactive'
}

interface PurchaseOrder {
  id: number
  po_number: string
  vendor_id: number
  vendor_name?: string
  total_amount: number
  status: 'draft' | 'pending' | 'approved' | 'received'
  order_date: string
}

interface AcquisitionFund {
  id: number
  name: string
  balance: number
  allocated: number
}

const API_BASE = `${API_ROOT}/acquisition`

export default function AcquisitionManagementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState<'vendors' | 'orders' | 'funds'>('vendors')
  const [isLoading, setIsLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Vendors
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [vendorSearch, setVendorSearch] = useState('')
  const [editingVendor, setEditingVendor] = useState<number | null>(null)
  const [vendorForm, setVendorForm] = useState<{ name: string; email: string; phone: string; address: string; status: 'active' | 'inactive' }>({ name: '', email: '', phone: '', address: '', status: 'active' })

  // Orders
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [editingOrder, setEditingOrder] = useState<number | null>(null)
  const [orderForm, setOrderForm] = useState<{ po_number: string; vendor_id: number; total_amount: number; status: 'draft' | 'pending' | 'approved' | 'received' }>({ po_number: '', vendor_id: 0, total_amount: 0, status: 'draft' })

  // Funds
  const [funds, setFunds] = useState<AcquisitionFund[]>([])
  const [editingFund, setEditingFund] = useState<number | null>(null)
  const [fundForm, setFundForm] = useState({ name: '', balance: 0, allocated: 0 })

  // Delete confirmations
  const [deleteVendorConfirm, setDeleteVendorConfirm] = useState<{ id: number; name: string } | null>(null)
  const [deleteOrderConfirm, setDeleteOrderConfirm] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
      toast.error(t('toast.acquisitionManagement.staffAccessRequired'))
      return
    }
    loadData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeTab])

  const loadData = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      if (activeTab === 'vendors') {
        const res = await fetch(`${API_BASE}/vendors?search=${vendorSearch}`, { headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) {
          const data = await res.json()
          setVendors(Array.isArray(data) ? data : data.items ?? [])
        }
      } else if (activeTab === 'orders') {
        const res = await fetch(`${API_BASE}/purchase-orders`, { headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) {
          const data = await res.json()
          setOrders(Array.isArray(data) ? data : data.items ?? [])
        }
      } else if (activeTab === 'funds') {
        const res = await fetch(`${API_BASE}/funds`, { headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) {
          const data = await res.json()
          setFunds(Array.isArray(data) ? data : data.items ?? [])
        }
      }
    } catch (_err) {
      toast.error(t('acquisitionManagement.failedToLoadData'))
    } finally {
      setIsLoading(false)
    }
  }

  // Vendor handlers
  const openVendorForm = (vendor?: Vendor) => {
    if (vendor) {
      setVendorForm({ name: vendor.name, email: vendor.email, phone: vendor.phone || '', address: vendor.address || '', status: vendor.status })
      setEditingVendor(vendor.id)
    } else {
      setVendorForm({ name: '', email: '', phone: '', address: '', status: 'active' })
      setEditingVendor(null)
    }
    setActiveTab('vendors')
    setShowForm(true)
  }

  const saveVendor = async () => {
    if (!token || !vendorForm.name || !vendorForm.email) return
    setIsSubmitting(true)
    try {
      const method = editingVendor ? 'PUT' : 'POST'
      const url = editingVendor ? `${API_BASE}/vendors/${editingVendor}` : `${API_BASE}/vendors`
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(vendorForm) })
      if (res.ok) {
        toast.success(editingVendor ? t('toast.acquisitionVendors.vendorUpdated') : t('toast.acquisitionManagement.vendorAdded'))
        setShowForm(false)
        loadData()
      }
    } catch (_err) {
      toast.error(t('acquisitionManagement.failedToSaveVendor'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteVendor = async (id: number) => {
    if (!token) return
    try {
      await fetch(`${API_BASE}/vendors/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      toast.success(t('toast.acquisitionManagement.vendorDeleted'))
      setDeleteVendorConfirm(null)
      loadData()
    } catch {
      toast.error(t('acquisitionManagement.failedToDeleteVendor'))
    }
  }

  // Order handlers
  const openOrderForm = (order?: PurchaseOrder) => {
    if (order) {
      setOrderForm({ po_number: order.po_number, vendor_id: order.vendor_id, total_amount: order.total_amount, status: order.status })
      setEditingOrder(order.id)
    } else {
      setOrderForm({ po_number: '', vendor_id: 0, total_amount: 0, status: 'draft' })
      setEditingOrder(null)
    }
    setActiveTab('orders')
    setShowForm(true)
  }

  const saveOrder = async () => {
    if (!token || !orderForm.po_number || orderForm.vendor_id === 0) return
    setIsSubmitting(true)
    try {
      const method = editingOrder ? 'PUT' : 'POST'
      const url = editingOrder ? `${API_BASE}/purchase-orders/${editingOrder}` : `${API_BASE}/purchase-orders`
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(orderForm) })
      if (res.ok) {
        toast.success(editingOrder ? t('toast.acquisitionManagement.orderUpdated') : t('toast.acquisitionManagement.orderCreated'))
        setShowForm(false)
        loadData()
      }
    } catch (_err) {
      toast.error(t('acquisitionManagement.failedToSaveOrder'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteOrder = async (id: number) => {
    if (!token) return
    try {
      await fetch(`${API_BASE}/purchase-orders/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      toast.success(t('toast.acquisitionManagement.orderDeleted'))
      setDeleteOrderConfirm(null)
      loadData()
    } catch {
      toast.error(t('acquisitionManagement.failedToDeleteOrder'))
    }
  }

  // Fund handlers
  const openFundForm = (fund?: AcquisitionFund) => {
    if (fund) {
      setFundForm({ name: fund.name, balance: fund.balance, allocated: fund.allocated })
      setEditingFund(fund.id)
    } else {
      setFundForm({ name: '', balance: 0, allocated: 0 })
      setEditingFund(null)
    }
    setActiveTab('funds')
    setShowForm(true)
  }

  const saveFund = async () => {
    if (!token || !fundForm.name) return
    setIsSubmitting(true)
    try {
      const method = editingFund ? 'PUT' : 'POST'
      const url = editingFund ? `${API_BASE}/funds/${editingFund}` : `${API_BASE}/funds`
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(fundForm) })
      if (res.ok) {
        toast.success(editingFund ? t('toast.acquisitionFunds.fundUpdated') : t('toast.acquisitionFunds.fundCreated'))
        setShowForm(false)
        loadData()
      }
    } catch (_err) {
      toast.error(t('acquisitionManagement.failedToSaveFund'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-lsc-dark dark:text-lsc-cream">Staff access required</p>
        </div>
      </div>
    )
  }

  return (

    <AdminShell title="Acquisition Management" subtitle={t('acquisitionManagement.manageVendorsPurchaseOrdersAnd')}>    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div></div>
          <button onClick={() => { setShowForm(true); }} className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl flex items-center gap-2 transition-colors">
            <Plus className="w-5 h-5" />
            Add New
          </button>
        </div>

        <div className="flex gap-2 mb-6 border-b border-lsc-border dark:border-earth-700">
          {(['vendors', 'orders', 'funds'] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === tab ? 'border-earth-600 text-lsc-rose' : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70'}`}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-lsc-rose motion-safe:animate-spin" />
          </div>
        ) : activeTab === 'vendors' ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700">
              <input type="text" placeholder={t('placeholder.acquisitionManagement.searchVendors')} value={vendorSearch} onChange={(e) => setVendorSearch(e.target.value)} aria-label={t('aria.acquisitionManagement.searchVendors')} className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full" aria-label={t('aria.acquisitionManagement.vendorsList')}>
                <thead className="bg-lsc-cream dark:bg-lsc-brown">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Phone</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {vendors.map((v) => (
                    <tr key={v.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50">
                      <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">{v.name}</td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{v.email}</td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{v.phone || '-'}</td>
                      <td className="px-4 py-3"><span className={`px-2 py-1 text-xs rounded ${v.status === 'active' ? 'bg-status-success-100 text-status-success-700' : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'}`}>{v.status}</span></td>
                      <td className="px-4 py-3 text-right flex gap-2 justify-end">
                        <button onClick={() => openVendorForm(v)} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose rounded-xl" aria-label={`Edit vendor ${v.name}`}>
                          <Edit2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button onClick={() => setDeleteVendorConfirm({ id: v.id, name: v.name })} className="p-2 text-status-danger-600 hover:text-status-danger-700 dark:text-status-danger-300 rounded-xl" aria-label={`Delete vendor ${v.name}`}>
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'orders' ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-lsc-cream dark:bg-lsc-brown">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">PO Number</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Vendor</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Amount</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Date</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50">
                      <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">{o.po_number}</td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{o.vendor_name || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">${o.total_amount.toLocaleString()}</td>
                      <td className="px-4 py-3"><span className="px-2 py-1 text-xs rounded bg-lsc-cream text-lsc-dark dark:text-lsc-cream">{o.status}</span></td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{new Date(o.order_date).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right flex gap-2 justify-end">
                        <button onClick={() => openOrderForm(o)} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose rounded-xl" aria-label={`Edit order ${o.po_number}`}>
                          <Edit2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button onClick={() => setDeleteOrderConfirm({ id: o.id, name: o.po_number })} className="p-2 text-status-danger-600 hover:text-status-danger-700 dark:text-status-danger-300 rounded-xl" aria-label={`Delete order ${o.po_number}`}>
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'funds' ? (
          <div className="grid gap-4">
            {funds.map((f) => (
              <div key={f.id} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{f.name}</h3>
                  <div className="flex gap-2">
                    <button onClick={() => openFundForm(f)} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose rounded-xl" aria-label={`Edit fund ${f.name}`}>
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Balance</p>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">${f.balance.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Allocated</p>
                    <p className="text-2xl font-bold text-lsc-rose">${f.allocated.toLocaleString()}</p>
                  </div>
                </div>
                <div className="mt-4 w-full bg-lsc-cream dark:bg-lsc-brown rounded-full h-2">
                  <div className="bg-lsc-rose rounded-full h-2" style={{ width: `${Math.min((f.allocated / (f.balance + f.allocated)) * 100, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {showForm && (
        <ModalBackdrop onClose={() => setShowForm(false)} title="Dialog">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
              <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                {activeTab === 'vendors' ? `${editingVendor ? 'Edit' : 'Add'} Vendor` : activeTab === 'orders' ? `${editingOrder ? 'Edit' : 'Create'} Order` : `${editingFund ? 'Edit' : 'Create'} Fund`}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full" aria-label={t('aria.authModals.close')}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); activeTab === 'vendors' ? saveVendor() : activeTab === 'orders' ? saveOrder() : saveFund(); }} className="p-6 space-y-4">
              {activeTab === 'vendors' && (
                <>
                  <input type="text" placeholder={t('placeholder.acquisitionManagement.name')} value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
                  <input type="email" placeholder={t('placeholder.acquisitionManagement.email')} value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
                  <input type="tel" placeholder={t('placeholder.acquisitionManagement.phone')} value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
                  <input type="text" placeholder={t('placeholder.acquisitionManagement.address')} value={vendorForm.address} onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
                  <select id="vendor-status-select" aria-label={t('aria.acquisitionManagement.vendorStatus')} value={vendorForm.status} onChange={(e) => setVendorForm({ ...vendorForm, status: e.target.value as 'active' | 'inactive' })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </>
              )}
              {activeTab === 'orders' && (
                <>
                  <input type="text" placeholder={t('placeholder.acquisitionManagement.poNumber')} value={orderForm.po_number} onChange={(e) => setOrderForm({ ...orderForm, po_number: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
                  <select id="order-vendor-select" aria-label={t('aria.acquisitionManagement.orderVendor')} value={orderForm.vendor_id} onChange={(e) => setOrderForm({ ...orderForm, vendor_id: parseInt(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                    <option value={0}>Select Vendor</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <input type="number" placeholder={t('placeholder.acquisitionManagement.totalAmount')} value={orderForm.total_amount || ''} onChange={(e) => setOrderForm({ ...orderForm, total_amount: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
                  <select id="order-status-select" aria-label={t('aria.acquisitionManagement.orderStatus')} value={orderForm.status} onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value as 'pending' | 'approved' | 'draft' | 'received' })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">
                    <option value="draft">Draft</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="received">Received</option>
                  </select>
                </>
              )}
              {activeTab === 'funds' && (
                <>
                  <input type="text" placeholder={t('placeholder.acquisitionManagement.fundName')} value={fundForm.name} onChange={(e) => setFundForm({ ...fundForm, name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required />
                  <input type="number" placeholder={t('placeholder.acquisitionManagement.balance')} value={fundForm.balance || ''} onChange={(e) => setFundForm({ ...fundForm, balance: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
                  <input type="number" placeholder={t('placeholder.acquisitionManagement.allocated')} value={fundForm.allocated || ''} onChange={(e) => setFundForm({ ...fundForm, allocated: parseFloat(e.target.value) })} className="w-full px-4 py-2 rounded-xl border border-lsc-border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
                </>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border">
                <button type="button" onClick={() => setShowForm(false)} disabled={isSubmitting} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl flex items-center gap-2 disabled:opacity-50">
                  {isSubmitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Check className="w-4 h-4" />}
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </ModalBackdrop>
      )}

      <ConfirmDialog
        isOpen={!!deleteVendorConfirm}
        title="Delete Vendor?"
        message={`Are you sure you want to delete "${deleteVendorConfirm?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => { if (deleteVendorConfirm) deleteVendor(deleteVendorConfirm.id) }}
        onCancel={() => setDeleteVendorConfirm(null)}
      />

      <ConfirmDialog
        isOpen={!!deleteOrderConfirm}
        title="Delete Order?"
        message={`Are you sure you want to delete order "${deleteOrderConfirm?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => { if (deleteOrderConfirm) deleteOrder(deleteOrderConfirm.id) }}
        onCancel={() => setDeleteOrderConfirm(null)}
      />
    </div>
  </AdminShell>
  )
}