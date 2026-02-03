import React, { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  Shield,
  Building2,
  Users,
  Share2,
  DollarSign,
  Palette,
  Plus,
  Edit2,
  Trash2,
  Search,
  Loader2,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  AlertCircle,
  Play,
  Pause,
  ExternalLink,
  Settings,
  Globe,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../components/ConfirmDialog'
import {
  listConsortiums,
  getConsortium,
  createConsortium,
  updateConsortium,
  listMembers,
  getMember,
  addMember,
  updateMember,
  suspendMember,
  activateMember,
  getReciprocalSettings,
  updateReciprocalSettings,
  listBillingRecords,
  generateBilling,
  recordPayment,
  disputeBilling,
  getFinancialSummary,
  getWhiteLabel,
  updateWhiteLabel,
  updateConsortiumSettings,
  type Consortium,
  type ConsortiumCreate,
  type ConsortiumDetail,
  type ConsortiumMember,
  type ConsortiumMemberDetail,
  type ReciprocalBorrowingSettings,
  type ConsortiumBilling,
  type ConsortiumWhiteLabel,
  type ConsortiumSettings,
  type FinancialSummary,
  type ConsortiumMemberStatus,
  type BillingStatus,
} from '../services/consortium-api'

type TabType = 'consortiums' | 'members' | 'resources' | 'billing' | 'whitelabel'

// Status badge styles
const STATUS_STYLES: Record<ConsortiumMemberStatus, { bg: string; text: string }> = {
  PENDING: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  ACTIVE: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
  SUSPENDED: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  WITHDRAWN: { bg: 'bg-gray-100 dark:bg-gray-900/30', text: 'text-gray-700 dark:text-gray-400' },
  EXPELLED: { bg: 'bg-red-200 dark:bg-red-900/50', text: 'text-red-800 dark:text-red-300' },
}

const BILLING_STATUS_STYLES: Record<BillingStatus, { bg: string; text: string }> = {
  PENDING: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  INVOICED: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-400' },
  PAID: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
  OVERDUE: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  DISPUTED: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400' },
  CANCELLED: { bg: 'bg-gray-100 dark:bg-gray-900/30', text: 'text-gray-700 dark:text-gray-400' },
}

const MEMBER_TYPE_LABELS: Record<string, string> = {
  FULL: 'Full Member',
  ASSOCIATE: 'Associate',
  AFFILIATE: 'Affiliate',
  FOUNDING: 'Founding Member',
}

// ==================== Consortiums Tab Component ====================

function ConsortiumsTab({
  token,
  onSelectConsortium,
}: {
  token: string | null
  onSelectConsortium: (consortium: ConsortiumDetail) => void
}) {
  const [consortiums, setConsortiums] = useState<Consortium[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<ConsortiumCreate>({
    code: '',
    name: '',
    legal_name: '',
    email: '',
    phone: '',
    website: '',
    address_line1: '',
    city: '',
    state: '',
    zip_code: '',
  })

  const loadConsortiums = useCallback(async () => {
    try {
      setLoading(true)
      const data = await listConsortiums(false)
      setConsortiums(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load consortiums')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadConsortiums()
  }, [loadConsortiums])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    setIsSubmitting(true)
    try {
      if (editingId) {
        await updateConsortium(token, editingId, formData)
        toast.success('Consortium updated')
      } else {
        await createConsortium(token, formData)
        toast.success('Consortium created')
      }
      setShowForm(false)
      setEditingId(null)
      setFormData({ code: '', name: '' })
      loadConsortiums()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save consortium')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async (consortium: Consortium) => {
    setFormData({
      code: consortium.code,
      name: consortium.name,
      legal_name: consortium.legal_name || '',
      email: consortium.email || '',
      phone: consortium.phone || '',
      website: consortium.website || '',
      address_line1: consortium.address_line1 || '',
      city: consortium.city || '',
      state: consortium.state || '',
      zip_code: consortium.zip_code || '',
    })
    setEditingId(consortium.id)
    setShowForm(true)
  }

  const handleViewDetails = async (consortiumId: number) => {
    try {
      const details = await getConsortium(consortiumId)
      onSelectConsortium(details)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load consortium details')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
          Library Consortiums
        </h2>
        <button
          onClick={() => {
            setFormData({ code: '', name: '' })
            setEditingId(null)
            setShowForm(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
        >
          <Plus className="w-5 h-5" />
          New Consortium
        </button>
      </div>

      {consortiums.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
          <Building2 className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            No consortiums yet
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
            Create your first library consortium to enable shared resources between libraries.
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
          >
            Create Consortium
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {consortiums.map((consortium) => (
            <div
              key={consortium.id}
              className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    {consortium.name}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Code: {consortium.code}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    consortium.is_active
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : 'bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-400'
                  }`}
                >
                  {consortium.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              {consortium.city && consortium.state && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                  {consortium.city}, {consortium.state}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => handleViewDetails(consortium.id)}
                  className="flex-1 px-3 py-2 text-sm font-medium text-lsc-orange hover:bg-lsc-orange/10 rounded-lg transition-colors"
                >
                  View Details
                </button>
                <button
                  onClick={() => handleEdit(consortium)}
                  className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                  aria-label="Edit consortium"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-lsc-200 dark:border-earth-700">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {editingId ? 'Edit Consortium' : 'New Consortium'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-full"
              >
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Code *
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    disabled={!!editingId}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream disabled:opacity-50"
                    required
                    maxLength={20}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Legal Name
                </label>
                <input
                  type="text"
                  value={formData.legal_name || ''}
                  onChange={(e) => setFormData({ ...formData, legal_name: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Website
                </label>
                <input
                  type="url"
                  value={formData.website || ''}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  placeholder="https://"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={formData.address_line1 || ''}
                  onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.city || ''}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={formData.state || ''}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    maxLength={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    ZIP
                  </label>
                  <input
                    type="text"
                    value={formData.zip_code || ''}
                    onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-200 dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-xl font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ==================== Members Tab Component ====================

function MembersTab({
  token,
  selectedConsortium,
}: {
  token: string | null
  selectedConsortium: ConsortiumDetail | null
}) {
  const [members, setMembers] = useState<ConsortiumMember[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedMemberId, setExpandedMemberId] = useState<number | null>(null)
  const [memberDetails, setMemberDetails] = useState<ConsortiumMemberDetail | null>(null)
  const [actionConfirm, setActionConfirm] = useState<{
    memberId: number
    action: 'suspend' | 'activate'
    name: string
  } | null>(null)

  const loadMembers = useCallback(async () => {
    if (!selectedConsortium) return
    try {
      setLoading(true)
      const data = await listMembers(selectedConsortium.id, { active_only: false })
      setMembers(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load members')
    } finally {
      setLoading(false)
    }
  }, [selectedConsortium])

  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  const handleExpandMember = async (memberId: number) => {
    if (expandedMemberId === memberId) {
      setExpandedMemberId(null)
      setMemberDetails(null)
      return
    }
    try {
      const details = await getMember(memberId)
      setMemberDetails(details)
      setExpandedMemberId(memberId)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load member details')
    }
  }

  const handleMemberAction = async () => {
    if (!actionConfirm || !token) return
    try {
      if (actionConfirm.action === 'suspend') {
        await suspendMember(token, actionConfirm.memberId)
        toast.success('Member suspended')
      } else {
        await activateMember(token, actionConfirm.memberId)
        toast.success('Member activated')
      }
      setActionConfirm(null)
      loadMembers()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update member')
    }
  }

  if (!selectedConsortium) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
        <Users className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
          Select a consortium
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Go to the Consortiums tab and select a consortium to manage its members.
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Member Libraries
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {selectedConsortium.name} - {members.length} member(s)
          </p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors">
          <Plus className="w-5 h-5" />
          Add Member
        </button>
      </div>

      {members.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
          <Building2 className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            No members yet
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Add library systems as members of this consortium.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-lsc-cream/50 dark:bg-earth-700/50 border-b border-lsc-200 dark:border-earth-700">
                <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Library System
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Type
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Joined
                </th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <React.Fragment key={member.id}>
                  <tr
                    className="border-b border-lsc-200 dark:border-earth-700 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors cursor-pointer"
                    onClick={() => handleExpandMember(member.id)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-lsc-orange/10 rounded-lg flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-lsc-orange" />
                        </div>
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            Library System #{member.library_system_id}
                          </p>
                          {member.voting_member && (
                            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                              Voting Member (weight: {member.vote_weight})
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                        {MEMBER_TYPE_LABELS[member.member_type] || member.member_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[member.status].bg} ${STATUS_STYLES[member.status].text}`}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {new Date(member.joined_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {member.status === 'ACTIVE' ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setActionConfirm({
                                memberId: member.id,
                                action: 'suspend',
                                name: `Library System #${member.library_system_id}`,
                              })
                            }}
                            className="p-2 text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg transition-colors"
                            title="Suspend member"
                          >
                            <Pause className="w-4 h-4" />
                          </button>
                        ) : member.status === 'SUSPENDED' ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setActionConfirm({
                                memberId: member.id,
                                action: 'activate',
                                name: `Library System #${member.library_system_id}`,
                              })
                            }}
                            className="p-2 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                            title="Activate member"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        ) : null}
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                        >
                          {expandedMemberId === member.id ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedMemberId === member.id && memberDetails && (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 bg-lsc-cream/20 dark:bg-earth-700/20">
                        <div className="grid md:grid-cols-3 gap-6">
                          <div>
                            <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                              Membership Details
                            </h4>
                            <dl className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">Annual Fee:</dt>
                                <dd className="text-lsc-dark dark:text-lsc-cream">
                                  {member.annual_fee ? `$${member.annual_fee}` : 'N/A'}
                                </dd>
                              </div>
                              <div className="flex justify-between">
                                <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">Fee Paid Through:</dt>
                                <dd className="text-lsc-dark dark:text-lsc-cream">
                                  {member.fee_paid_through
                                    ? new Date(member.fee_paid_through).toLocaleDateString()
                                    : 'N/A'}
                                </dd>
                              </div>
                              {member.expiry_date && (
                                <div className="flex justify-between">
                                  <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">Expires:</dt>
                                  <dd className="text-lsc-dark dark:text-lsc-cream">
                                    {new Date(member.expiry_date).toLocaleDateString()}
                                  </dd>
                                </div>
                              )}
                            </dl>
                          </div>
                          {memberDetails.reciprocal_settings && (
                            <div>
                              <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                                Reciprocal Borrowing
                              </h4>
                              <dl className="space-y-1 text-sm">
                                <div className="flex justify-between">
                                  <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                    Incoming Borrowers:
                                  </dt>
                                  <dd className="text-lsc-dark dark:text-lsc-cream">
                                    {memberDetails.reciprocal_settings.allow_incoming_borrowers
                                      ? 'Allowed'
                                      : 'Not Allowed'}
                                  </dd>
                                </div>
                                <div className="flex justify-between">
                                  <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                    Checkout Limit:
                                  </dt>
                                  <dd className="text-lsc-dark dark:text-lsc-cream">
                                    {memberDetails.reciprocal_settings.incoming_checkout_limit}
                                  </dd>
                                </div>
                                <div className="flex justify-between">
                                  <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                    Hold Limit:
                                  </dt>
                                  <dd className="text-lsc-dark dark:text-lsc-cream">
                                    {memberDetails.reciprocal_settings.incoming_hold_limit}
                                  </dd>
                                </div>
                              </dl>
                            </div>
                          )}
                          {memberDetails.library_system && (
                            <div>
                              <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                                Library System
                              </h4>
                              <dl className="space-y-1 text-sm">
                                <div className="flex justify-between">
                                  <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">Name:</dt>
                                  <dd className="text-lsc-dark dark:text-lsc-cream">
                                    {memberDetails.library_system.name}
                                  </dd>
                                </div>
                                <div className="flex justify-between">
                                  <dt className="text-lsc-dark/70 dark:text-lsc-cream/70">Code:</dt>
                                  <dd className="text-lsc-dark dark:text-lsc-cream">
                                    {memberDetails.library_system.code}
                                  </dd>
                                </div>
                              </dl>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Action Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!actionConfirm}
        title={actionConfirm?.action === 'suspend' ? 'Suspend Member' : 'Activate Member'}
        message={
          actionConfirm?.action === 'suspend'
            ? `Are you sure you want to suspend ${actionConfirm?.name}? They will lose access to consortium resources.`
            : `Activate ${actionConfirm?.name}? They will regain access to consortium resources.`
        }
        confirmText={actionConfirm?.action === 'suspend' ? 'Suspend' : 'Activate'}
        confirmVariant={actionConfirm?.action === 'suspend' ? 'warning' : 'success'}
        onConfirm={handleMemberAction}
        onCancel={() => setActionConfirm(null)}
      />
    </div>
  )
}

// ==================== Shared Resources Tab Component ====================

function SharedResourcesTab({
  token,
  selectedConsortium,
}: {
  token: string | null
  selectedConsortium: ConsortiumDetail | null
}) {
  const [settings, setSettings] = useState<ConsortiumSettings | null>(null)
  const [loading, setLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<Partial<ConsortiumSettings>>({})

  useEffect(() => {
    if (selectedConsortium?.settings) {
      setSettings(selectedConsortium.settings)
      setFormData(selectedConsortium.settings)
    }
  }, [selectedConsortium])

  const handleSave = async () => {
    if (!token || !selectedConsortium) return
    setIsSubmitting(true)
    try {
      const updated = await updateConsortiumSettings(token, selectedConsortium.id, formData)
      setSettings(updated)
      setIsEditing(false)
      toast.success('Settings updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update settings')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!selectedConsortium) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
        <Share2 className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
          Select a consortium
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Go to the Consortiums tab and select a consortium to manage shared resources.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Shared Resources & Settings
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Configure reciprocal borrowing, ILL, and resource sharing for {selectedConsortium.name}
          </p>
        </div>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
          >
            <Edit2 className="w-4 h-4" />
            Edit Settings
          </button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Catalog Sharing */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Search className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Catalog Sharing
            </h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Shared Catalog
              </span>
              {isEditing ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.enable_shared_catalog ?? settings?.enable_shared_catalog ?? false}
                    onChange={(e) =>
                      setFormData({ ...formData, enable_shared_catalog: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-lsc-orange rounded-full peer dark:bg-gray-700 peer-checked:bg-lsc-orange"></div>
                </label>
              ) : (
                <span
                  className={`text-sm font-medium ${settings?.enable_shared_catalog ? 'text-green-600' : 'text-gray-500'}`}
                >
                  {settings?.enable_shared_catalog ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Search All Members
              </span>
              {isEditing ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      formData.catalog_search_all_members ??
                      settings?.catalog_search_all_members ??
                      false
                    }
                    onChange={(e) =>
                      setFormData({ ...formData, catalog_search_all_members: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-lsc-orange rounded-full peer dark:bg-gray-700 peer-checked:bg-lsc-orange"></div>
                </label>
              ) : (
                <span
                  className={`text-sm font-medium ${settings?.catalog_search_all_members ? 'text-green-600' : 'text-gray-500'}`}
                >
                  {settings?.catalog_search_all_members ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Reciprocal Borrowing */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <Share2 className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Reciprocal Borrowing
            </h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Enable Reciprocal Borrowing
              </span>
              {isEditing ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      formData.enable_reciprocal_borrowing ??
                      settings?.enable_reciprocal_borrowing ??
                      false
                    }
                    onChange={(e) =>
                      setFormData({ ...formData, enable_reciprocal_borrowing: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-lsc-orange rounded-full peer dark:bg-gray-700 peer-checked:bg-lsc-orange"></div>
                </label>
              ) : (
                <span
                  className={`text-sm font-medium ${settings?.enable_reciprocal_borrowing ? 'text-green-600' : 'text-gray-500'}`}
                >
                  {settings?.enable_reciprocal_borrowing ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Checkout Limit
              </span>
              {isEditing ? (
                <input
                  type="number"
                  value={formData.reciprocal_checkout_limit ?? settings?.reciprocal_checkout_limit ?? 5}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      reciprocal_checkout_limit: parseInt(e.target.value),
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-right"
                  min={0}
                />
              ) : (
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {settings?.reciprocal_checkout_limit ?? 5}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Hold Limit</span>
              {isEditing ? (
                <input
                  type="number"
                  value={formData.reciprocal_hold_limit ?? settings?.reciprocal_hold_limit ?? 3}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      reciprocal_hold_limit: parseInt(e.target.value),
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-right"
                  min={0}
                />
              ) : (
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {settings?.reciprocal_hold_limit ?? 3}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ILL Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <RefreshCw className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
              Interlibrary Loan (ILL)
            </h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Enable ILL</span>
              {isEditing ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.enable_ill ?? settings?.enable_ill ?? false}
                    onChange={(e) => setFormData({ ...formData, enable_ill: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-lsc-orange rounded-full peer dark:bg-gray-700 peer-checked:bg-lsc-orange"></div>
                </label>
              ) : (
                <span
                  className={`text-sm font-medium ${settings?.enable_ill ? 'text-green-600' : 'text-gray-500'}`}
                >
                  {settings?.enable_ill ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Request Limit</span>
              {isEditing ? (
                <input
                  type="number"
                  value={formData.ill_request_limit ?? settings?.ill_request_limit ?? 10}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      ill_request_limit: parseInt(e.target.value),
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-right"
                  min={0}
                />
              ) : (
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {settings?.ill_request_limit ?? 10}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Loan Period (days)
              </span>
              {isEditing ? (
                <input
                  type="number"
                  value={formData.ill_loan_period_days ?? settings?.ill_loan_period_days ?? 21}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      ill_loan_period_days: parseInt(e.target.value),
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-right"
                  min={1}
                />
              ) : (
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {settings?.ill_loan_period_days ?? 21}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Transit Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
              <Settings className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Transit Settings</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Consortium Transit
              </span>
              {isEditing ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      formData.enable_consortium_transit ??
                      settings?.enable_consortium_transit ??
                      false
                    }
                    onChange={(e) =>
                      setFormData({ ...formData, enable_consortium_transit: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-lsc-orange rounded-full peer dark:bg-gray-700 peer-checked:bg-lsc-orange"></div>
                </label>
              ) : (
                <span
                  className={`text-sm font-medium ${settings?.enable_consortium_transit ? 'text-green-600' : 'text-gray-500'}`}
                >
                  {settings?.enable_consortium_transit ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Transit Time (days)
              </span>
              {isEditing ? (
                <input
                  type="number"
                  value={
                    formData.default_transit_time_days ?? settings?.default_transit_time_days ?? 3
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      default_transit_time_days: parseInt(e.target.value),
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-right"
                  min={1}
                />
              ) : (
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  {settings?.default_transit_time_days ?? 3}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {isEditing && (
        <div className="flex justify-end gap-3">
          <button
            onClick={() => {
              setIsEditing(false)
              setFormData(settings || {})
            }}
            disabled={isSubmitting}
            className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-xl font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSubmitting}
            className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            Save Changes
          </button>
        </div>
      )}
    </div>
  )
}

// ==================== Billing Tab Component ====================

function BillingTab({
  token,
  selectedConsortium,
}: {
  token: string | null
  selectedConsortium: ConsortiumDetail | null
}) {
  const [billingRecords, setBillingRecords] = useState<ConsortiumBilling[]>([])
  const [financialSummary, setFinancialSummary] = useState<FinancialSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [generateDates, setGenerateDates] = useState({
    start: '',
    end: '',
  })
  const [isGenerating, setIsGenerating] = useState(false)

  const loadData = useCallback(async () => {
    if (!selectedConsortium) return
    try {
      setLoading(true)
      const [records, summary] = await Promise.all([
        listBillingRecords(selectedConsortium.id, { limit: 50 }),
        getFinancialSummary(selectedConsortium.id),
      ])
      setBillingRecords(records)
      setFinancialSummary(summary)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load billing data')
    } finally {
      setLoading(false)
    }
  }, [selectedConsortium])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleGenerateBilling = async () => {
    if (!token || !selectedConsortium || !generateDates.start || !generateDates.end) return
    setIsGenerating(true)
    try {
      const result = await generateBilling(
        token,
        selectedConsortium.id,
        generateDates.start,
        generateDates.end
      )
      toast.success(`Generated ${result.records_created} billing records`)
      setShowGenerateModal(false)
      loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate billing')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRecordPayment = async (billingId: number) => {
    if (!token) return
    try {
      await recordPayment(token, billingId)
      toast.success('Payment recorded')
      loadData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record payment')
    }
  }

  if (!selectedConsortium) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
        <DollarSign className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
          Select a consortium
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Go to the Consortiums tab and select a consortium to view billing.
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Billing & Cost Sharing
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {selectedConsortium.name} financial management
          </p>
        </div>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
        >
          <Plus className="w-5 h-5" />
          Generate Billing
        </button>
      </div>

      {/* Financial Summary Cards */}
      {financialSummary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-5">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Total Billed</p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              ${parseFloat(financialSummary.total_billed || '0').toLocaleString()}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-5">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Total Paid</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              ${parseFloat(financialSummary.total_paid || '0').toLocaleString()}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-5">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Outstanding</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              ${parseFloat(financialSummary.total_outstanding || '0').toLocaleString()}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-5">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Disputed</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              ${parseFloat(financialSummary.total_disputed || '0').toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* Billing Records Table */}
      {billingRecords.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
          <DollarSign className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            No billing records
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Generate billing to create records for consortium activities.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-lsc-cream/50 dark:bg-earth-700/50 border-b border-lsc-200 dark:border-earth-700">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Period
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Type
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Amount
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {billingRecords.map((record) => (
                  <tr
                    key={record.id}
                    className="border-b border-lsc-200 dark:border-earth-700 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                      {new Date(record.billing_period_start).toLocaleDateString()} -{' '}
                      {new Date(record.billing_period_end).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                      {record.item_type.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                      ${parseFloat(record.total_amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${BILLING_STATUS_STYLES[record.status].bg} ${BILLING_STATUS_STYLES[record.status].text}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {record.status === 'INVOICED' && (
                          <button
                            onClick={() => handleRecordPayment(record.id)}
                            className="px-3 py-1 text-xs font-medium text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generate Billing Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-lsc-200 dark:border-earth-700">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                Generate Billing
              </h2>
              <button
                onClick={() => setShowGenerateModal(false)}
                className="p-1 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-full"
              >
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Period Start *
                </label>
                <input
                  type="date"
                  value={generateDates.start}
                  onChange={(e) => setGenerateDates({ ...generateDates, start: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Period End *
                </label>
                <input
                  type="date"
                  value={generateDates.end}
                  onChange={(e) => setGenerateDates({ ...generateDates, end: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-200 dark:border-earth-700">
                <button
                  onClick={() => setShowGenerateModal(false)}
                  disabled={isGenerating}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-xl font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleGenerateBilling}
                  disabled={isGenerating || !generateDates.start || !generateDates.end}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Generate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ==================== White Label Tab Component ====================

function WhiteLabelTab({
  token,
  selectedConsortium,
}: {
  token: string | null
  selectedConsortium: ConsortiumDetail | null
}) {
  const [members, setMembers] = useState<ConsortiumMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null)
  const [whiteLabel, setWhiteLabel] = useState<ConsortiumWhiteLabel | null>(null)
  const [loading, setLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<Partial<ConsortiumWhiteLabel>>({})

  useEffect(() => {
    if (selectedConsortium) {
      setMembers(selectedConsortium.members || [])
    }
  }, [selectedConsortium])

  useEffect(() => {
    const loadWhiteLabel = async () => {
      if (!selectedMemberId) return
      try {
        setLoading(true)
        const data = await getWhiteLabel(selectedMemberId)
        setWhiteLabel(data)
        setFormData(data || {})
      } catch (err) {
        // White label might not exist yet, which is fine
        setWhiteLabel(null)
        setFormData({})
      } finally {
        setLoading(false)
      }
    }
    loadWhiteLabel()
  }, [selectedMemberId])

  const handleSave = async () => {
    if (!token || !selectedMemberId) return
    setIsSubmitting(true)
    try {
      const updated = await updateWhiteLabel(token, selectedMemberId, formData)
      setWhiteLabel(updated)
      setIsEditing(false)
      toast.success('White label settings saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!selectedConsortium) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-12 text-center">
        <Palette className="w-16 h-16 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
          Select a consortium
        </h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Go to the Consortiums tab and select a consortium to configure white labeling.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            White Label Configuration
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Customize branding for member libraries in {selectedConsortium.name}
          </p>
        </div>
      </div>

      {/* Member Selector */}
      <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
        <label
          htmlFor="member-select"
          className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
        >
          Select Member Library
        </label>
        <select
          id="member-select"
          value={selectedMemberId || ''}
          onChange={(e) => setSelectedMemberId(e.target.value ? parseInt(e.target.value) : null)}
          className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
        >
          <option value="">Choose a member...</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              Library System #{member.library_system_id} ({member.member_type})
            </option>
          ))}
        </select>
      </div>

      {selectedMemberId && (
        <>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {/* Branding Colors */}
              <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Branding Colors
                </h3>
                <div className="space-y-4">
                  {[
                    { key: 'primary_color', label: 'Primary Color' },
                    { key: 'secondary_color', label: 'Secondary Color' },
                    { key: 'accent_color', label: 'Accent Color' },
                  ].map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-4">
                      <label className="flex-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {label}
                      </label>
                      {isEditing ? (
                        <input
                          type="color"
                          value={
                            (formData[key as keyof ConsortiumWhiteLabel] as string) || '#000000'
                          }
                          onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                          className="w-10 h-10 rounded cursor-pointer"
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded border border-lsc-200 dark:border-earth-700"
                          style={{
                            backgroundColor:
                              (whiteLabel?.[key as keyof ConsortiumWhiteLabel] as string) ||
                              '#cccccc',
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Domain & URLs */}
              <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Domain Settings
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      Custom Domain
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.custom_domain || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, custom_domain: e.target.value || null })
                        }
                        placeholder="library.example.com"
                        className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      />
                    ) : (
                      <p className="text-lsc-dark dark:text-lsc-cream">
                        {whiteLabel?.custom_domain || 'Not configured'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      Subdomain
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.subdomain || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, subdomain: e.target.value || null })
                        }
                        placeholder="mylibrary"
                        className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      />
                    ) : (
                      <p className="text-lsc-dark dark:text-lsc-cream">
                        {whiteLabel?.subdomain || 'Not configured'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Logos & Images */}
              <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Logos & Images
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      Logo URL
                    </label>
                    {isEditing ? (
                      <input
                        type="url"
                        value={formData.logo_url || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, logo_url: e.target.value || null })
                        }
                        placeholder="https://..."
                        className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      />
                    ) : whiteLabel?.logo_url ? (
                      <a
                        href={whiteLabel.logo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lsc-orange hover:underline flex items-center gap-1"
                      >
                        View Logo <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Not configured</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      Banner URL
                    </label>
                    {isEditing ? (
                      <input
                        type="url"
                        value={formData.banner_url || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, banner_url: e.target.value || null })
                        }
                        placeholder="https://..."
                        className="w-full px-4 py-2 rounded-xl border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                      />
                    ) : whiteLabel?.banner_url ? (
                      <a
                        href={whiteLabel.banner_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lsc-orange hover:underline flex items-center gap-1"
                      >
                        View Banner <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Not configured</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Display Options */}
              <div className="bg-white dark:bg-earth-800 rounded-2xl border border-lsc-200 dark:border-earth-700 p-6">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Display Options
                </h3>
                <div className="space-y-3">
                  {[
                    { key: 'show_consortium_branding', label: 'Show Consortium Branding' },
                    { key: 'show_member_list', label: 'Show Member List' },
                    { key: 'show_consortium_events', label: 'Show Consortium Events' },
                  ].map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {label}
                      </span>
                      {isEditing ? (
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={
                              (formData[key as keyof ConsortiumWhiteLabel] as boolean) ?? true
                            }
                            onChange={(e) =>
                              setFormData({ ...formData, [key]: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-lsc-orange rounded-full peer dark:bg-gray-700 peer-checked:bg-lsc-orange"></div>
                        </label>
                      ) : (
                        <span
                          className={`text-sm font-medium ${(whiteLabel?.[key as keyof ConsortiumWhiteLabel] as boolean) !== false ? 'text-green-600' : 'text-gray-500'}`}
                        >
                          {(whiteLabel?.[key as keyof ConsortiumWhiteLabel] as boolean) !== false
                            ? 'Yes'
                            : 'No'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            {isEditing ? (
              <>
                <button
                  onClick={() => {
                    setIsEditing(false)
                    setFormData(whiteLabel || {})
                  }}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-xl font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Save Changes
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit Settings
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ==================== Main Page Component ====================

export default function ConsortiumManagementPage(): React.ReactElement {
  const { user, token, isAuthenticated } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('consortiums')
  const [selectedConsortium, setSelectedConsortium] = useState<ConsortiumDetail | null>(null)

  // Check admin access
  if (!isAuthenticated || !user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Access Denied</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
            Admin access required to manage consortiums
          </p>
        </div>
      </div>
    )
  }

  const tabs: Array<{
    id: TabType
    label: string
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  }> = [
    { id: 'consortiums', label: 'Consortiums', icon: Building2 },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'resources', label: 'Shared Resources', icon: Share2 },
    { id: 'billing', label: 'Billing', icon: DollarSign },
    { id: 'whitelabel', label: 'White Label', icon: Palette },
  ]

  const handleSelectConsortium = (consortium: ConsortiumDetail) => {
    setSelectedConsortium(consortium)
    setActiveTab('members')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 shadow-sm border-b border-lsc-200 dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-lsc-orange/10 rounded-lg">
              <Building2 className="w-8 h-8 text-lsc-orange" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                Consortium Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                {selectedConsortium ? (
                  <>
                    Managing:{' '}
                    <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {selectedConsortium.name}
                    </span>
                    <button
                      onClick={() => setSelectedConsortium(null)}
                      className="ml-2 text-lsc-orange hover:underline text-sm"
                    >
                      (change)
                    </button>
                  </>
                ) : (
                  'Manage library consortiums, members, and shared resources'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex flex-wrap gap-2 bg-white dark:bg-earth-800 rounded-lg p-1 shadow-sm border border-lsc-200 dark:border-earth-700">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors ${
                  isActive
                    ? 'bg-lsc-orange text-white'
                    : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'consortiums' && (
          <ConsortiumsTab token={token} onSelectConsortium={handleSelectConsortium} />
        )}
        {activeTab === 'members' && (
          <MembersTab token={token} selectedConsortium={selectedConsortium} />
        )}
        {activeTab === 'resources' && (
          <SharedResourcesTab token={token} selectedConsortium={selectedConsortium} />
        )}
        {activeTab === 'billing' && (
          <BillingTab token={token} selectedConsortium={selectedConsortium} />
        )}
        {activeTab === 'whitelabel' && (
          <WhiteLabelTab token={token} selectedConsortium={selectedConsortium} />
        )}
      </div>
    </div>
  )
}
