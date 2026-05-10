/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import { Loader2, Pencil, Save, X, BookOpen, Plus, Clock } from "lucide-react"
import toast from "react-hot-toast"
import type { PatronDetail } from "../types"
import type { PatronFamilyResponse } from "../../../../api/staff-api/patrons"
import { useAuth } from "../../../../contexts/AuthContext"
import { fetchApi } from "../../../../api/fetchApi"
import { useTranslation } from '@/i18n'
import { ResetPasswordButton } from "./ResetPasswordButton"
import { PatronOnboardingStatus } from "./PatronOnboardingStatus"

interface PatronProfileTabProps {
  patron: PatronDetail
  isLoadingFamily: boolean
  familyData: (PatronFamilyResponse & { linked_accounts?: Array<{ id: number; first_name: string; last_name: string; relationship?: string }> }) | null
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
    setPhone(patron.phone || '')
    setAddress(patron.address || '')
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setIsEditing(false)
  }

  const handleSave = async () => {
    if (!token) return
    if (!firstName.trim() || !lastName.trim()) {
      toast.error(t('patronProfileTab.firstNameAndLastNameRequired'))
      return
    }
    setIsSaving(true)
    try {
      const body: Record<string, string> = {}
      if (firstName.trim() !== patron.first_name) body.first_name = firstName.trim()
      if (lastName.trim() !== patron.last_name) body.last_name = lastName.trim()
      if (phone !== (patron.phone || '')) body.phone = phone
      if (address !== (patron.address || '')) body.address = address

      if (Object.keys(body).length === 0) {
        toast(t('patronProfileTab.noChangesToSave'))
        setIsEditing(false)
        return
      }

      await fetchApi(`/staff/patrons/${patron.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      })

      toast.success(t('patronProfileTab.profileUpdated'))
      setIsEditing(false)

      if (onPatronUpdated) {
        onPatronUpdated({
          ...patron,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone || null,
          address: address || null,
        })
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('patronProfileTab.failedToUpdateProfile'))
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
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('patronProfileTab.failedToAddMinutes'))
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
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('patronProfileTab.failedToLogMinutes'))
    } finally {
      setIsSubmittingMinutes(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Information */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('patronProfileTab.profileInformation')}
          </h3>
          {!isEditing ? (
            <div className="flex items-center gap-2">
              <ResetPasswordButton
                patronId={patron.id}
                patronName={`${patron.first_name} ${patron.last_name}`}
                patronEmail={patron.email}
              />
              <button
                onClick={startEditing}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-lsc-orange hover:bg-lsc-orange/10 rounded-lg transition-colors"
              >
                <Pencil className="w-4 h-4" />
                {t('patronProfileTab.edit')}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={cancelEditing}
                disabled={isSaving}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/60 hover:bg-lsc-dark/5 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                {t('patronProfileTab.cancel')}
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-lsc-green rounded-lg hover:bg-lsc-green/90 disabled:opacity-50 transition-colors"
              >
                {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Save className="w-4 h-4" />}
                {t('patronProfileTab.save')}
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('patronProfileTab.firstName')}</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('patronProfileTab.lastName')}</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('patronProfileTab.email')}</label>
              <input
                type="email"
                value={patron.email}
                disabled
                className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-earth-100 dark:bg-earth-900 text-lsc-dark/70 dark:text-lsc-cream/50 cursor-not-allowed"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">{t('patronProfileTab.emailChangesMustBeMade')}</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('patronProfileTab.phone')}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={50}
                className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('patronProfileTab.address')}</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={500}
                rows={2}
                className="w-full px-3 py-2 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50 resize-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            <p>
              <span className="font-medium">{t('patronProfileTab.nameLabel')}</span> {patron.first_name} {patron.last_name}
            </p>
            <p>
              <span className="font-medium">{t('patronProfileTab.emailLabel')}</span> {patron.email}
            </p>
            {patron.phone && (
              <p>
                <span className="font-medium">{t('patronProfileTab.phoneLabel')}</span> {patron.phone}
              </p>
            )}
            {patron.address && (
              <p>
                <span className="font-medium">{t('patronProfileTab.addressLabel')}</span> {patron.address}
              </p>
            )}
            {patron.library_card && (
              <p>
                <span className="font-medium">{t('patronProfileTab.libraryCardLabel')}</span> {patron.library_card}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Onboarding Status */}
      <PatronOnboardingStatus
        patronId={patron.id}
        onboardingCompletedAt={patron.onboarding_completed_at}
        onboardingSkipped={patron.onboarding_skipped}
      />

      {/* Reading Minutes (Read-for-Fines) */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-lsc-orange" />
            {t('patronProfileTab.readingMinutes')}
          </h3>
          {!readingMinutes && (
            <button
              onClick={loadReadingMinutes}
              disabled={isLoadingMinutes}
              className="text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium"
            >
              {isLoadingMinutes ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t('patronProfileTab.load')}
            </button>
          )}
        </div>

        {readingMinutes ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-lsc-white/50 dark:bg-earth-800/50 rounded-lg">
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{t('patronProfileTab.owed')}</div>
                <div className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">{readingMinutes.minutes_owed}</div>
              </div>
              <div className="text-center p-3 bg-lsc-white/50 dark:bg-earth-800/50 rounded-lg">
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{t('patronProfileTab.logged')}</div>
                <div className="text-lg font-bold text-green-600">{readingMinutes.minutes_logged}</div>
              </div>
              <div className="text-center p-3 bg-lsc-white/50 dark:bg-earth-800/50 rounded-lg">
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{t('patronProfileTab.remaining')}</div>
                <div className={`text-lg font-bold ${readingMinutes.is_clear ? 'text-green-600' : 'text-amber-600'}`}>
                  {readingMinutes.minutes_remaining}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => { setShowAddMinutes(!showAddMinutes); setShowLogMinutes(false) }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-lsc-orange border border-lsc-orange/30 rounded-lg hover:bg-lsc-orange/5"
              >
                <Plus className="w-3 h-3" /> {t('patronProfileTab.addMinutesOwed')}
              </button>
              <button
                onClick={() => { setShowLogMinutes(!showLogMinutes); setShowAddMinutes(false) }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-lsc-green border border-lsc-green/30 rounded-lg hover:bg-lsc-green/5"
              >
                <Clock className="w-3 h-3" /> {t('patronProfileTab.logReadingTime')}
              </button>
            </div>

            {showAddMinutes && (
              <div className="p-3 bg-lsc-orange/5 border border-lsc-orange/20 rounded-lg space-y-2">
                <input
                  type="number"
                  placeholder={t('patronProfileTab.minutesPlaceholder1to500')}
                  min={1} max={500}
                  value={addMinutesValue}
                  onChange={(e) => setAddMinutesValue(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800"
                />
                <input
                  type="text"
                  placeholder={t('patronProfileTab.reasonEGOverdueFine')}
                  value={addMinutesReason}
                  onChange={(e) => setAddMinutesReason(e.target.value)}
                  maxLength={500}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800"
                />
                <button
                  onClick={handleAddMinutesOwed}
                  disabled={isSubmittingMinutes || !addMinutesValue || !addMinutesReason}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-lsc-orange rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
                >
                  {isSubmittingMinutes ? <Loader2 className="w-3 h-3 inline motion-safe:animate-spin mr-1" /> : null}
                  {t('patronProfileTab.add')}
                </button>
              </div>
            )}

            {showLogMinutes && (
              <div className="p-3 bg-lsc-green/5 border border-lsc-green/20 rounded-lg space-y-2">
                <input
                  type="number"
                  placeholder={t('patronProfileTab.minutesReadPlaceholder1to120')}
                  min={1} max={120}
                  value={logMinutesValue}
                  onChange={(e) => setLogMinutesValue(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800"
                />
                <input
                  type="text"
                  placeholder={t('patronProfileTab.noteOptional')}
                  value={logMinutesNote}
                  onChange={(e) => setLogMinutesNote(e.target.value)}
                  maxLength={200}
                  className="w-full px-3 py-1.5 text-sm border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800"
                />
                <button
                  onClick={handleLogMinutes}
                  disabled={isSubmittingMinutes || !logMinutesValue}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-lsc-green rounded-lg hover:bg-lsc-green/90 disabled:opacity-50"
                >
                  {isSubmittingMinutes ? <Loader2 className="w-3 h-3 inline motion-safe:animate-spin mr-1" /> : null}
                  {t('patronProfileTab.logReading')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/50">
            {t('patronProfileTab.clickLoadToViewReadingMinutes')}
          </p>
        )}
      </div>

      {/* Family / Linked Accounts */}
      {isLoadingFamily ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
        </div>
      ) : familyData && familyData.linked_accounts && familyData.linked_accounts.length > 0 ? (
        <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl p-6">
          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">{t('patronProfileTab.linkedAccounts')}</h4>
          <div className="space-y-2">
            {familyData.linked_accounts!.map((account) => (
              <div key={account.id} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {account.first_name} {account.last_name} ({account.relationship})
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
