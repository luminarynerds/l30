import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
import {
  Phone,
  ChevronLeft,
  Plus,
  X,
  Loader2,
  AlertTriangle,
  Mail,
  MessageSquare,
  Users,
  Clock,
  Send,
  Play,
  AlertCircle,
} from "lucide-react"
import toast from "react-hot-toast"
import { emergencyOperationsAPI } from "../api/emergency-operations-api"
import { useTranslation} from '@/i18n'

interface CascadeData {
  id: number
  cascade_name: string
  cascade_description?: string | null
  is_active: boolean
  auto_trigger_events?: string[] | null
  manual_approval_required: boolean
  max_contact_levels: number
  created_at: string
}

interface CascadeContact {
  id: number
  level: number
  contact_role: string
  contact_name: string
  contact_email?: string | null
  contact_phone?: string | null
  contact_method: string
  is_active: boolean
}

export default function EmergencyOperationsCascadePage(): React.ReactElement {
  const { t } = useTranslation()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { user, token: _token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [cascades, setCascades] = useState<CascadeData[]>([])
  const [selectedCascade, setSelectedCascade] = useState<CascadeData | null>(null)
  const [cascadeContacts, _setCascadeContacts] = useState<CascadeContact[]>([])
  const [showCreateCascadeModal, setShowCreateCascadeModal] = useState(false)
  const [showExecuteModal, setShowExecuteModal] = useState(false)
  const [showAddContactModal, setShowAddContactModal] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [cascadeForm, setCascadeForm] = useState({
    cascade_name: "",
    cascade_description: "",
    auto_trigger_events: [] as string[],
    manual_approval_required: true,
    max_contact_levels: 5,
  })

  const [contactForm, setContactForm] = useState({
    level: 1,
    contact_role: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    contact_method: "email",
    wait_time_seconds: 0,
    retry_attempts: 2,
  })

  const [executeForm, setExecuteForm] = useState({
    trigger_reason: "",
  })

  const triggerEvents = [
    { id: "building_closure", label: "Building Closure" },
    { id: "power_outage", label: "Power Outage" },
    { id: "data_loss", label: "Data Loss" },
    { id: "security_incident", label: "Security Incident" },
    { id: "natural_disaster", label: "Natural Disaster" },
    { id: "system_failure", label: "System Failure" },
    { id: "manual_trigger", label: "Manual Trigger" },
  ]

  const contactMethods = [
    { id: "email", label: "Email" },
    { id: "sms", label: "SMS" },
    { id: "phone_call", label: "Phone Call" },
    { id: "all", label: "All Methods" },
  ]

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login")
      return
    }

    if (!["admin", "director"].includes(user?.role?.toLowerCase() ?? '')) {
      navigate("/")
      return
    }

    loadCascades()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.role, navigate])

  const loadCascades = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await emergencyOperationsAPI.emergencyContact.getActiveCascades()
      setCascades(data)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('emergencyOperationsCascade.failedToLoadCascades'))
    } finally {
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCreateCascade = async () => {
    if (!cascadeForm.cascade_name.trim()) {
      toast.error(t('emergencyOperationsCascade.pleaseProvideACascadeName'))
      return
    }

    try {
      setIsSaving(true)
      const messageTemplate = `Emergency alert: {reason}. Estimated restoration: {estimated_time}.`

      await emergencyOperationsAPI.emergencyContact.createCascade({
        cascade_name: cascadeForm.cascade_name,
        auto_trigger_events: cascadeForm.auto_trigger_events,
        message_template: messageTemplate,
        manual_approval_required: cascadeForm.manual_approval_required,
        max_contact_levels: cascadeForm.max_contact_levels,
      })

      toast.success(t('emergencyOperationsCascade.emergencyCascadeCreatedSuccessfully'))
      setShowCreateCascadeModal(false)
      resetCascadeForm()
      loadCascades()
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('emergencyOperationsCascade.failedToCreateCascade'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddContact = async () => {
    if (!selectedCascade || !contactForm.contact_name || !contactForm.contact_role) {
      toast.error(t('emergencyOperationsCascade.pleaseFillInAllRequired'))
      return
    }

    if (!contactForm.contact_email && !contactForm.contact_phone) {
      toast.error(t('emergencyOperationsCascade.pleaseProvideAtLeastAn'))
      return
    }

    try {
      setIsSaving(true)
      await emergencyOperationsAPI.emergencyContact.addCascadeContact(selectedCascade.id, {
        level: contactForm.level,
        contact_role: contactForm.contact_role,
        contact_name: contactForm.contact_name,
        ...(contactForm.contact_email ? { contact_email: contactForm.contact_email } : {}),
        ...(contactForm.contact_phone ? { contact_phone: contactForm.contact_phone } : {}),
        contact_method: contactForm.contact_method,
        wait_time_seconds: contactForm.wait_time_seconds,
        retry_attempts: contactForm.retry_attempts,
      })

      toast.success(t('emergencyOperationsCascade.contactAddedToCascade'))
      setShowAddContactModal(false)
      resetContactForm()
      // Reload contacts list would go here
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('emergencyOperationsCascade.failedToAddContact'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleExecuteCascade = async () => {
    if (!selectedCascade || !executeForm.trigger_reason.trim()) {
      toast.error(t('emergencyOperationsCascade.pleaseProvideATriggerReason'))
      return
    }

    try {
      setIsSaving(true)
      await emergencyOperationsAPI.emergencyContact.executeCascade(
        selectedCascade.id,
        executeForm.trigger_reason
      )

      toast.success(t('emergencyOperationsCascade.emergencyCascadeExecutedContactingAll'))
      setShowExecuteModal(false)
      setExecuteForm({ trigger_reason: "" })
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error(t('emergencyOperationsCascade.failedToExecuteCascade'))
    } finally {
      setIsSaving(false)
    }
  }

  const resetCascadeForm = () => {
    setCascadeForm({
      cascade_name: "",
      cascade_description: "",
      auto_trigger_events: [],
      manual_approval_required: true,
      max_contact_levels: 5,
    })
  }

  const resetContactForm = () => {
    setContactForm({
      level: 1,
      contact_role: "",
      contact_name: "",
      contact_email: "",
      contact_phone: "",
      contact_method: "email",
      wait_time_seconds: 0,
      retry_attempts: 2,
    })
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  return (
    <AdminShell title="Emergency Contact Cascades" subtitle={t('emergencyOperationsCascade.multiLevelEmergencyNotificationSystem')}>
      <div>
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate("/emergency-operations")} className="hover:text-lsc-orange">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div></div>
          </div>
          <button
            onClick={() => setShowCreateCascadeModal(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Cascade
          </button>
        </div>

        {/* Cascades Grid */}
        {cascades.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {cascades.map((cascade) => (
              <div
                key={cascade.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg border-2 border-purple-200 dark:border-purple-800 p-6 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setSelectedCascade(cascade)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => setSelectedCascade(cascade))(); } }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">{cascade.cascade_name}</h3>
                    {cascade.cascade_description && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{cascade.cascade_description}</p>
                    )}
                  </div>
                  <div
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      cascade.is_active
                        ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                        : "bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100"
                    }`}
                  >
                    {cascade.is_active ? "ACTIVE" : "INACTIVE"}
                  </div>
                </div>

                <div className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                  <p className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <strong>Max Levels:</strong> {cascade.max_contact_levels}
                  </p>
                  <p className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <strong>Approval Required:</strong> {cascade.manual_approval_required ? "Yes" : "No"}
                  </p>

                  {cascade.auto_trigger_events && cascade.auto_trigger_events.length > 0 && (
                    <div className="flex items-start gap-2 mt-2">
                      <span className="font-bold flex-shrink-0">Auto-Triggers:</span>
                      <div className="flex flex-wrap gap-1">
                        {cascade.auto_trigger_events.map((event) => (
                          <span key={event} className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 rounded text-xs">
                            {event}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedCascade(cascade)
                      setShowExecuteModal(true)
                    }}
                    className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold flex items-center justify-center gap-2 text-sm"
                  >
                    <Play className="w-4 h-4" />
                    Execute
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedCascade(cascade)
                      setShowAddContactModal(true)
                    }}
                    className="flex-1 px-3 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-semibold flex items-center justify-center gap-2 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Contact
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-earth-50 dark:bg-earth-800/20 border-2 border-lsc-border dark:border-earth-700 rounded-lg p-8 text-center mb-8">
            <Phone className="w-12 h-12 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-semibold">{t('emergencyOperationsCascade.noCascadesCreatedYet')}</p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">{t('emergencyOperationsCascade.createYourFirstCascadeTo')}</p>
          </div>
        )}

        {/* Selected Cascade Details */}
        {selectedCascade && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border-2 border-lsc-border dark:border-earth-700 p-6">
            <h2 className="text-2xl font-serif font-bold mb-6 flex items-center gap-2">
              <Phone className="w-6 h-6 text-purple-600" />
              {selectedCascade.cascade_name} - Contact Hierarchy
            </h2>

            {cascadeContacts.length > 0 ? (
              <div className="space-y-4">
                {cascadeContacts.map((contact, index) => (
                  <div key={contact.id} className="p-4 bg-earth-50 dark:bg-earth-900 rounded-lg border-l-4 border-purple-400">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="inline-flex items-center justify-center w-8 h-8 bg-purple-600 text-white rounded-full font-bold text-sm">
                            {contact.level}
                          </span>
                          <div>
                            <h4 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream">{contact.contact_name}</h4>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{contact.contact_role}</p>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          contact.is_active
                            ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                            : "bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100"
                        }`}
                      >
                        {contact.is_active ? "ACTIVE" : "INACTIVE"}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      {contact.contact_email && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                          <span className="text-lsc-dark/70 dark:text-lsc-cream/70 break-all">{contact.contact_email}</span>
                        </div>
                      )}

                      {contact.contact_phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                          <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{contact.contact_phone}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                        <span className="text-lsc-dark/70 dark:text-lsc-cream/70 capitalize">{contact.contact_method}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Wait: varies</span>
                      </div>
                    </div>

                    {index < cascadeContacts.length - 1 && (
                      <div className="mt-4 flex justify-center">
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                          <Phone className="w-4 h-4 rotate-90" />
                          <span>escalate if no response</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">{t('emergencyOperationsCascade.noContactsAddedToThis')}</p>
            )}
          </div>
        )}

      {/* Create Cascade Modal */}
      {showCreateCascadeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg max-w-lg w-full mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-serif font-bold flex items-center gap-2">
                <Phone className="w-6 h-6 text-purple-600" />
                Create Cascade
              </h2>
              <button onClick={() => setShowCreateCascadeModal(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block font-semibold mb-2">Cascade Name *</label>
                <input
                  type="text"
                  value={cascadeForm.cascade_name}
                  onChange={(e) => setCascadeForm({ ...cascadeForm, cascade_name: e.target.value })}
                  placeholder={t('placeholder.emergencyOperationsCascade.egCriticalIncidentResponse')}
                  className="w-full p-3 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-2">Description</label>
                <textarea
                  value={cascadeForm.cascade_description}
                  onChange={(e) => setCascadeForm({ ...cascadeForm, cascade_description: e.target.value })}
                  placeholder={t('emergencyOperationsCascade.describeThePurposeOfThis')}
                  className="w-full p-3 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                  rows={2}
                />
              </div>

              <div>
                <label className="block font-semibold mb-2">Max Contact Levels</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={cascadeForm.max_contact_levels}
                  onChange={(e) => setCascadeForm({ ...cascadeForm, max_contact_levels: parseInt(e.target.value) })}
                  className="w-full p-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="approval_required"
                  checked={cascadeForm.manual_approval_required}
                  onChange={(e) =>
                    setCascadeForm({ ...cascadeForm, manual_approval_required: e.target.checked })
                  }
                />
                <label htmlFor="approval_required" className="font-semibold">
                  Require manual approval before executing
                </label>
              </div>

              <div>
                <label className="block font-semibold mb-2">Auto-Trigger Events</label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {triggerEvents.map((event) => (
                    <label key={event.id} className="flex items-center gap-2 p-2 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                      <input
                        type="checkbox"
                        checked={cascadeForm.auto_trigger_events.includes(event.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCascadeForm({
                              ...cascadeForm,
                              auto_trigger_events: [...cascadeForm.auto_trigger_events, event.id],
                            })
                          } else {
                            setCascadeForm({
                              ...cascadeForm,
                              auto_trigger_events: cascadeForm.auto_trigger_events.filter((ev) => ev !== event.id),
                            })
                          }
                        }}
                      />
                      <span>{event.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowCreateCascadeModal(false)}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateCascade}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create Cascade
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Execute Cascade Modal */}
      {showExecuteModal && selectedCascade && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg max-w-md w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-serif font-bold flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-red-600" />
                Execute Cascade
              </h2>
              <button onClick={() => setShowExecuteModal(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>

            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              This will immediately notify all contacts in the <strong>{selectedCascade.cascade_name}</strong> cascade.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block font-semibold mb-2">Reason for Emergency *</label>
                <textarea
                  value={executeForm.trigger_reason}
                  onChange={(e) => setExecuteForm({ ...executeForm, trigger_reason: e.target.value })}
                  placeholder={t('emergencyOperationsCascade.describeTheEmergencySituation')}
                  className="w-full p-3 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-red-500 outline-none"
                  rows={3}
                />
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <p className="text-sm text-yellow-900 dark:text-yellow-200">
                  <strong>Warning:</strong> All contacts will be notified immediately. This action cannot be undone.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowExecuteModal(false)}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExecuteCascade}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Send className="w-4 h-4" />}
                  Execute Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Contact Modal */}
      {showAddContactModal && selectedCascade && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg max-w-lg w-full mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-serif font-bold flex items-center gap-2">
                <Users className="w-6 h-6 text-purple-600" />
                Add Contact to Cascade
              </h2>
              <button onClick={() => setShowAddContactModal(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-2">Level *</label>
                  <input
                    type="number"
                    min="1"
                    max={selectedCascade.max_contact_levels}
                    value={contactForm.level}
                    onChange={(e) => setContactForm({ ...contactForm, level: parseInt(e.target.value) })}
                    className="w-full p-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-2">Contact Method</label>
                  <select
                    value={contactForm.contact_method}
                    onChange={(e) => setContactForm({ ...contactForm, contact_method: e.target.value })}
                    className="w-full p-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                  >
                    {contactMethods.map((method) => (
                      <option key={method.id} value={method.id}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-2">Role *</label>
                <input
                  type="text"
                  value={contactForm.contact_role}
                  onChange={(e) => setContactForm({ ...contactForm, contact_role: e.target.value })}
                  placeholder={t('placeholder.emergencyOperationsCascade.egLibraryDirectorEmergency')}
                  className="w-full p-3 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-2">Name *</label>
                <input
                  type="text"
                  value={contactForm.contact_name}
                  onChange={(e) => setContactForm({ ...contactForm, contact_name: e.target.value })}
                  placeholder={t('placeholder.guestPassForm.fullName')}
                  className="w-full p-3 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-2">Email</label>
                  <input
                    type="email"
                    value={contactForm.contact_email}
                    onChange={(e) => setContactForm({ ...contactForm, contact_email: e.target.value })}
                    placeholder={t('placeholder.guestPassForm.emailexamplecom')}
                    className="w-full p-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-2">Phone</label>
                  <input
                    type="tel"
                    value={contactForm.contact_phone}
                    onChange={(e) => setContactForm({ ...contactForm, contact_phone: e.target.value })}
                    className="w-full p-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:border-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowAddContactModal(false)}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 border-2 border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddContact}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
                  Add Contact
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </AdminShell>
  )
}
