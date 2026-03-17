import { useState } from "react"
import { Loader2, Pencil, Save, X, BookOpen, Plus, Clock } from "lucide-react"
import toast from "react-hot-toast"
import type { PatronDetail } from "../types"
import { useAuth } from "../../../../contexts/AuthContext"
import { fetchApi } from "../../../../api/fetchApi"
import { useTranslation } from '@/i18n'

interface PatronProfileTabProps {
  patron: PatronDetail
  isLoadingFamily: boolean
  familyData: any
  onPatronUpdated?: (patron: PatronDetail) => void
}

export function PatronProfileTab({ patron, isLoadingFamily, familyData, onPatronUpdated }: PatronProfileTabProps) {
  const { t } = useTranslation()
  const { token } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Edit form state
  const [firstName, setFirstName] = useState(patron.first_name)
  const [lastName, setLastName] = useState(patron.last_name)
  const [email, setEmail] = useState(patron.email)
  const [phone, setPhone] = useState(patron.phone || '')
  const [address, setAddress] = useState(patron.address || '')

  // Reading minutes state
  const [showAddMinutes, setShowAddMinutes] = useState(false)
  const [showLogMinutes, setShowLogMinutes] = useState(false)
  const [addMinutesValue, setAddMinutesValue] = useState('')
  const [addMinutesReason, setAddMinutesReason] = useState('')
  const [logMinutesValue, setLogMinutesValue] = useState('')
  const [logMinutesNote, setLogMinutesNote] = useState('')
  const [readingMinutes, setReadingMinutes] = useState<{
    minutes_owed: number; minutes_logged: number; minutes_remaining: number; is_clear: boolean
  } | null>(null)
  const [isLoadingMinutes, setIsLoadingMinutes] = useState(false)
  const [isSubmittingMinutes, setIsSubmittingMinutes] = useState(false)

  const startEditing = () => {
    setFirstName(patron.first_name)
    setLastName(patron.last_name)
    setEmail(patron.email)
    setPhone(patron.phone || '')
    setAddress(patron.address || '')
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setIsEditing(false)
  }

  const handleSave = async () => {
    if (!token) return
    setIsSaving(true)
    try {
      const body: Record<string, string> = {}
      if (firstName !== patron.first_name) body.first_name = firstName
      if (lastName !== patron.last_name) body.last_name = lastName
      if (email !== patron.email) body.email = email
      if (phone !== (patron.phone || '')) body.phone = phone
      if (address !== (patron.address || '')) body.address = address

      if (Object.keys(body).length === 0) {
        toast(t('patronProfileTab.noChangesToSave'))
        setIsEditing(false)
        return
      }

      const result = await fetchApi(`/staff/patrons/${patron.id}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      })

      toast.success(result.message || 'Profile updated')
      setIsEditing(false)

      if (onPatronUpdated) {
        onPatronUpdated({
          ...patron,
          first_name: firstName,
          last_name: lastName,
          email,
          phone: phone || null,
          address: address || null,
        })
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update profile')
    } finally {
      setIsSaving(false)
    }
  }

  const loadReadingMinutes = async () => {
    if (!token) return
    setIsLoadingMinutes(true)
    try {
      const data = await fetchApi(`/staff/patrons/${patron.id}/reading-minutes`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setReadingMinutes(data)
    } catch {
      // silent
    } finally {
      setIsLoadingMinutes(false)
    }
  }

  const handleAddMinutesOwed = async () => {
    if (!token || !addMinutesValue || !addMinutesReason) return
    setIsSubmittingMinutes(true)
    try {
      const result = await fetchApi(`/staff/patrons/${patron.id}/reading-minutes/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          minutes: parseInt(addMinutesValue),
          reason: addMinutesReason,
        }),
      })
      toast.success(result.message)
      setReadingMinutes({
        minutes_owed: result.minutes_owed,
        minutes_logged: result.minutes_logged,
        minutes_remaining: result.minutes_remaining,
        is_clear: result.is_clear,
      })
      setShowAddMinutes(false)
      setAddMinutesValue('')
      setAddMinutesReason('')
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add minutes')
    } finally {
      setIsSubmittingMinutes(false)
    }
  }

  const handleLogMinutes = async () => {
    if (!token || !logMinutesValue) return
    setIsSubmittingMinutes(true)
    try {
      const result = await fetchApi(`/staff/patrons/${patron.id}/reading-minutes/log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          minutes: parseInt(logMinutesValue),
          note: logMinutesNote || undefined,
        }),
      })
      toast.success(result.message)
      setReadingMinutes({
        minutes_owed: result.minutes_owed,
        minutes_logged: result.minutes_logged,
        minutes_remaining: result.minutes_remaining,
        is_clear: result.is_clear,
      })
      setShowLogMinutes(false)
      setLogMinutesValue('')
      setLogMinutesNote('')
    } catch (err: any) {
      toast.error(err?.message || 'Failed to log minutes')
    } finally {
      setIsSubmittingMinutes(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Information */}
      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-lg font-semibold text-brand-dark dark:text-brand-cream">
            Profile Information
          </h3>
          {!isEditing ? (
            <button
              onClick={startEditing}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-brand-accent hover:bg-brand-accent/10 rounded-lg transition-colors"
            >
              <Pencil className="w-4 h-4" />
              Edit
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={cancelEditing}
                disabled={isSaving}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-brand-dark/60 dark:text-brand-cream/60 hover:bg-brand-dark/5 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-brand-foundation rounded-lg hover:bg-brand-foundation/90 disabled:opacity-50 transition-colors"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-brand-dark/60 dark:text-brand-cream/60 mb-1">First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-brand-dark/60 dark:text-brand-cream/60 mb-1">Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-brand-dark/60 dark:text-brand-cream/60 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brand-dark/60 dark:text-brand-cream/60 mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={50}
                className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brand-dark/60 dark:text-brand-cream/60 mb-1">Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={500}
                rows={2}
                className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50 resize-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
            <p>
              <span className="font-medium">Name:</span> {patron.first_name} {patron.last_name}
            </p>
            <p>
              <span className="font-medium">Email:</span> {patron.email}
            </p>
            {patron.phone && (
              <p>
                <span className="font-medium">Phone:</span> {patron.phone}
              </p>
            )}
            {patron.address && (
              <p>
                <span className="font-medium">Address:</span> {patron.address}
              </p>
            )}
            {patron.library_card && (
              <p>
                <span className="font-medium">Library Card:</span> {patron.library_card}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Reading Minutes (Read-for-Fines) */}
      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-brand-accent" />
            Reading Minutes
          </h3>
          {!readingMinutes && (
            <button
              onClick={loadReadingMinutes}
              disabled={isLoadingMinutes}
              className="text-sm text-brand-accent hover:text-brand-accent/80 font-medium"
            >
              {isLoadingMinutes ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Load'}
            </button>
          )}
        </div>

        {readingMinutes ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-white/50 dark:bg-earth-800/50 rounded-lg">
                <div className="text-xs text-brand-dark/50 dark:text-brand-cream/50">Owed</div>
                <div className="text-lg font-bold text-brand-dark dark:text-brand-cream">{readingMinutes.minutes_owed}</div>
              </div>
              <div className="text-center p-3 bg-white/50 dark:bg-earth-800/50 rounded-lg">
                <div className="text-xs text-brand-dark/50 dark:text-brand-cream/50">Logged</div>
                <div className="text-lg font-bold text-green-600">{readingMinutes.minutes_logged}</div>
              </div>
              <div className="text-center p-3 bg-white/50 dark:bg-earth-800/50 rounded-lg">
                <div className="text-xs text-brand-dark/50 dark:text-brand-cream/50">Remaining</div>
                <div className={`text-lg font-bold ${readingMinutes.is_clear ? 'text-green-600' : 'text-amber-600'}`}>
                  {readingMinutes.minutes_remaining}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => { setShowAddMinutes(!showAddMinutes); setShowLogMinutes(false) }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-brand-accent border border-brand-accent/30 rounded-lg hover:bg-brand-accent/5"
              >
                <Plus className="w-3 h-3" /> Add Minutes Owed
              </button>
              <button
                onClick={() => { setShowLogMinutes(!showLogMinutes); setShowAddMinutes(false) }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-brand-foundation border border-brand-foundation/30 rounded-lg hover:bg-brand-foundation/5"
              >
                <Clock className="w-3 h-3" /> Log Reading Time
              </button>
            </div>

            {showAddMinutes && (
              <div className="p-3 bg-brand-accent/5 border border-brand-accent/20 rounded-lg space-y-2">
                <input
                  type="number"
                  placeholder="Minutes (1-500)"
                  min={1} max={500}
                  value={addMinutesValue}
                  onChange={(e) => setAddMinutesValue(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800"
                />
                <input
                  type="text"
                  placeholder={t('patronProfileTab.reasonEGOverdueFine')}
                  value={addMinutesReason}
                  onChange={(e) => setAddMinutesReason(e.target.value)}
                  maxLength={500}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800"
                />
                <button
                  onClick={handleAddMinutesOwed}
                  disabled={isSubmittingMinutes || !addMinutesValue || !addMinutesReason}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-brand-accent rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
                >
                  {isSubmittingMinutes ? <Loader2 className="w-3 h-3 inline animate-spin mr-1" /> : null}
                  Add
                </button>
              </div>
            )}

            {showLogMinutes && (
              <div className="p-3 bg-brand-foundation/5 border border-brand-foundation/20 rounded-lg space-y-2">
                <input
                  type="number"
                  placeholder="Minutes read (1-120)"
                  min={1} max={120}
                  value={logMinutesValue}
                  onChange={(e) => setLogMinutesValue(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800"
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={logMinutesNote}
                  onChange={(e) => setLogMinutesNote(e.target.value)}
                  maxLength={200}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-white dark:bg-earth-800"
                />
                <button
                  onClick={handleLogMinutes}
                  disabled={isSubmittingMinutes || !logMinutesValue}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-brand-foundation rounded-lg hover:bg-brand-foundation/90 disabled:opacity-50"
                >
                  {isSubmittingMinutes ? <Loader2 className="w-3 h-3 inline animate-spin mr-1" /> : null}
                  Log Reading
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/50">
            Click "Load" to view reading minutes for this patron.
          </p>
        )}
      </div>

      {/* Family / Linked Accounts */}
      {isLoadingFamily ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
        </div>
      ) : familyData && familyData.linked_accounts?.length > 0 ? (
        <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-xl p-6">
          <h4 className="font-medium text-brand-dark dark:text-brand-cream mb-3">Linked Accounts</h4>
          <div className="space-y-2">
            {familyData.linked_accounts.map((account: any) => (
              <div key={account.id} className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                {account.first_name} {account.last_name} ({account.relationship})
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
