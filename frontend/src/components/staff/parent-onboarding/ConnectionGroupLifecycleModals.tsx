/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Admin-only lifecycle UI for parent connection groups (cg_lifecycle_001).
 *
 * Bundles 4 modals + 1 drawer in one file because they all share narrow
 * types + an i18n namespace; splitting per-modal would just spread the
 * same shape across five files. Each is exported individually for tests.
 *
 *   - CreateGroupModal: name/schedule/cohort one-screen form
 *   - EditGroupModal: same shape, prefilled, with capacity guard
 *   - ArchiveGroupDialog: reason + opt-in wrap-up email
 *   - MeetingsDrawer: lists instances + opens Cancel/Reschedule
 *   - CancelMeetingDialog, RescheduleMeetingDialog: per-meeting actions
 *
 * Role gate: page renders these only when the user has library_admin role.
 * Backend re-enforces via require_library_admin.
 */
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Sentry from '@/lib/sentry-lazy'
import toast from 'react-hot-toast'
import { AlertTriangle, Loader2, X as CloseIcon } from 'lucide-react'

import FocusTrap from 'focus-trap-react'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/i18n'
import {
  archiveConnectionGroup,
  cancelConnectionGroupMeeting,
  createConnectionGroup,
  listConnectionGroupMeetings,
  rescheduleConnectionGroupMeeting,
  updateConnectionGroup,
  type ArchiveReason,
  type CancelMeetingReason,
  type ConnectionGroupCreatePayload,
  type ConnectionGroupType,
  type ConnectionGroupUpdatePayload,
  type GroupMeeting,
  type MeetingFrequency,
  type ParentConnectionGroup,
} from '@/api/parent-onboarding-api'
import { listBranches } from '@/api/branch-api'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-900'

const GROUP_TYPES: ConnectionGroupType[] = [
  'first_time_parents',
  'teen_parents',
  'single_parents',
  'postpartum_support',
  'general',
]

const FREQUENCIES: MeetingFrequency[] = ['weekly', 'biweekly', 'monthly']
const DAYS_OF_WEEK = [
  'monday', 'tuesday', 'wednesday', 'thursday',
  'friday', 'saturday', 'sunday',
] as const

const ARCHIVE_REASONS: ArchiveReason[] = [
  'cohort_complete',
  'low_attendance',
  'facilitator_departed',
  'other',
]

const CANCEL_REASONS: CancelMeetingReason[] = [
  'facilitator_sick',
  'venue_unavailable',
  'weather',
  'low_rsvp',
  'other',
]

const REDACTED_CTX = {
  tags: { group_type: '[redacted]' },
  extra: { group_id: '[redacted]' },
} as const

// ============================================================================
// CreateGroupModal
// ============================================================================

interface CreateProps {
  isOpen: boolean
  onClose: () => void
}

export function CreateGroupModal({ isOpen, onClose }: CreateProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  // Branch list. Bare loader — branches change rarely, so we don't bother
  // with optimistic cache invalidation; admin reload is fine.
  const branchesQuery = useQuery({
    queryKey: ['branches', 'admin-create-group'],
    queryFn: () => listBranches({ active_only: true }),
    enabled: isOpen,
  })

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [groupType, setGroupType] = useState<ConnectionGroupType>('general')
  const [branchId, setBranchId] = useState<number | ''>('')
  const [frequency, setFrequency] = useState<MeetingFrequency>('weekly')
  const [dayOfWeek, setDayOfWeek] = useState<string>('monday')
  const [meetingTime, setMeetingTime] = useState<string>('')
  const [location, setLocation] = useState<string>('')
  const [maxMembers, setMaxMembers] = useState<number>(12)
  const [cohortStart, setCohortStart] = useState<string>('')
  const [cohortEnd, setCohortEnd] = useState<string>('')

  useEffect(() => {
    if (!isOpen) {
      setName('')
      setDescription('')
      setGroupType('general')
      setBranchId('')
      setFrequency('weekly')
      setDayOfWeek('monday')
      setMeetingTime('')
      setLocation('')
      setMaxMembers(12)
      setCohortStart('')
      setCohortEnd('')
    }
  }, [isOpen])

  const mutation = useMutation({
    mutationFn: (payload: ConnectionGroupCreatePayload) => createConnectionGroup(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-groups'] })
      toast.success(t('parentOnboarding.connectionGroups.admin.create.success'))
      onClose()
    },
    onError: (err) => {
      Sentry.captureException(err, REDACTED_CTX)
      toast.error(t('parentOnboarding.connectionGroups.admin.create.errorGeneric'))
    },
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || branchId === '') return
    const payload: ConnectionGroupCreatePayload = {
      name: name.trim(),
      description: description.trim() || undefined,
      group_type: groupType,
      branch_id: Number(branchId),
      meeting_frequency: frequency,
      meeting_day_of_week: dayOfWeek || null,
      meeting_time: meetingTime || null,
      location: location || null,
      max_members: maxMembers,
      cohort_start_date: cohortStart || null,
      cohort_end_date: cohortEnd || null,
    }
    mutation.mutate(payload)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('parentOnboarding.connectionGroups.admin.create.title')}
      size="2xl"
    >
      <form onSubmit={submit} className="space-y-6" data-testid="cg-create-form">
        <Section title={t('parentOnboarding.connectionGroups.admin.create.sectionBasics')}>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldName')} required>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={200}
              className={inputCls}
            />
          </Field>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldDescription')}>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={3}
              className={inputCls}
            />
          </Field>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldGroupType')}>
            <select
              value={groupType}
              onChange={(e) => setGroupType(e.target.value as ConnectionGroupType)}
              className={inputCls}
            >
              {GROUP_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {t(`parentOnboarding.connectionGroups.types.${gt}`)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldBranch')} required>
            <select
              required
              value={branchId === '' ? '' : String(branchId)}
              onChange={(e) => setBranchId(e.target.value === '' ? '' : Number(e.target.value))}
              className={inputCls}
              data-testid="cg-create-branch"
            >
              <option value="">--</option>
              {(branchesQuery.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title={t('parentOnboarding.connectionGroups.admin.create.sectionSchedule')}>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldMeetingFrequency')}>
            <div role="radiogroup" className="flex gap-3 flex-wrap">
              {FREQUENCIES.map((f) => (
                <label key={f} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="meeting-frequency"
                    value={f}
                    checked={frequency === f}
                    onChange={() => setFrequency(f)}
                  />
                  {t(`parentOnboarding.connectionGroups.admin.meetingFrequency.${f}`)}
                </label>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldDayOfWeek')}>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className={inputCls}
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {t(`parentOnboarding.connectionGroups.admin.dayOfWeek.${d}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldMeetingTime')}>
              <input
                type="time"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldLocation')}>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={300}
              className={inputCls}
            />
          </Field>
        </Section>

        <Section title={t('parentOnboarding.connectionGroups.admin.create.sectionCohort')}>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldMaxMembers')}>
            <input
              type="number"
              value={maxMembers}
              onChange={(e) => setMaxMembers(Math.max(2, Math.min(30, Number(e.target.value))))}
              min={2}
              max={30}
              className={inputCls}
            />
          </Field>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 -mt-2">
            {t('parentOnboarding.connectionGroups.admin.create.fieldCohortHint')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldCohortStart')}>
              <input
                type="date"
                value={cohortStart}
                onChange={(e) => setCohortStart(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldCohortEnd')}>
              <input
                type="date"
                value={cohortEnd}
                onChange={(e) => setCohortEnd(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
        </Section>

        <ModalFooter
          onCancel={onClose}
          cancelLabel={t('parentOnboarding.connectionGroups.admin.create.cancel')}
          submitLabel={t('parentOnboarding.connectionGroups.admin.create.submit')}
          submitting={mutation.isPending}
          submitDisabled={!name.trim() || branchId === ''}
        />
      </form>
    </Modal>
  )
}


// ============================================================================
// EditGroupModal
// ============================================================================

interface EditProps {
  group: ParentConnectionGroup
  activeMemberCount?: number
  isOpen: boolean
  onClose: () => void
}

export function EditGroupModal({ group, activeMemberCount, isOpen, onClose }: EditProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  // Prefill from group. Re-runs on every open so re-opening for a different
  // group reflects that group's current values.
  const [name, setName] = useState(group.name)
  const [description, setDescription] = useState(group.description ?? '')
  const [groupType, setGroupType] = useState<ConnectionGroupType>(group.group_type)
  const [frequency, setFrequency] = useState<MeetingFrequency>(
    group.meeting_frequency ?? 'weekly',
  )
  const [dayOfWeek, setDayOfWeek] = useState<string>(group.meeting_day_of_week ?? 'monday')
  const [meetingTime, setMeetingTime] = useState<string>(group.meeting_time ?? '')
  const [location, setLocation] = useState<string>(group.location ?? group.meeting_location ?? '')
  const [maxMembers, setMaxMembers] = useState<number>(group.max_members)
  const [cohortStart, setCohortStart] = useState<string>(group.cohort_start_date ?? '')
  const [cohortEnd, setCohortEnd] = useState<string>(group.cohort_end_date ?? '')
  const [capacityError, setCapacityError] = useState<{ excess: number } | null>(null)

  useEffect(() => {
    if (isOpen) {
      setName(group.name)
      setDescription(group.description ?? '')
      setGroupType(group.group_type)
      setFrequency(group.meeting_frequency ?? 'weekly')
      setDayOfWeek(group.meeting_day_of_week ?? 'monday')
      setMeetingTime(group.meeting_time ?? '')
      setLocation(group.location ?? group.meeting_location ?? '')
      setMaxMembers(group.max_members)
      setCohortStart(group.cohort_start_date ?? '')
      setCohortEnd(group.cohort_end_date ?? '')
      setCapacityError(null)
    }
  }, [isOpen, group])

  const mutation = useMutation({
    mutationFn: (payload: ConnectionGroupUpdatePayload) =>
      updateConnectionGroup(group.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-groups'] })
      toast.success(t('parentOnboarding.connectionGroups.admin.edit.success'))
      onClose()
    },
    onError: (err: unknown) => {
      // Inspect the 422 capacity-conflict body so we can render an inline
      // error instead of a toast. The shape is documented in
      // CapacityConflictDetail server-side.
      const detail =
        err &&
        typeof err === 'object' &&
        'data' in err &&
        typeof (err as { data?: unknown }).data === 'object'
          ? (err as { data?: { detail?: unknown } }).data?.detail
          : undefined
      const conflict =
        detail &&
        typeof detail === 'object' &&
        (detail as { error?: string }).error === 'capacity_below_active_members'
          ? (detail as { excess?: number; current_active_count?: number })
          : null
      if (conflict) {
        setCapacityError({ excess: Number(conflict.excess ?? 0) })
        return
      }
      Sentry.captureException(err, REDACTED_CTX)
      toast.error(t('parentOnboarding.connectionGroups.admin.edit.errorGeneric'))
    },
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setCapacityError(null)
    const payload: ConnectionGroupUpdatePayload = {
      name: name.trim(),
      description: description.trim() || undefined,
      group_type: groupType,
      meeting_frequency: frequency,
      meeting_day_of_week: dayOfWeek || null,
      meeting_time: meetingTime || null,
      location: location || null,
      max_members: maxMembers,
      cohort_start_date: cohortStart || null,
      cohort_end_date: cohortEnd || null,
    }
    mutation.mutate(payload)
  }

  const capacityHelperId = 'cg-edit-capacity-helper'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('parentOnboarding.connectionGroups.admin.edit.title', { groupName: group.name })}
      size="2xl"
    >
      <form onSubmit={submit} className="space-y-6" data-testid="cg-edit-form">
        <Section title={t('parentOnboarding.connectionGroups.admin.create.sectionBasics')}>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldName')} required>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={200}
              className={inputCls}
            />
          </Field>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldDescription')}>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={3}
              className={inputCls}
            />
          </Field>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldGroupType')}>
            <select
              value={groupType}
              onChange={(e) => setGroupType(e.target.value as ConnectionGroupType)}
              className={inputCls}
            >
              {GROUP_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {t(`parentOnboarding.connectionGroups.types.${gt}`)}
                </option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title={t('parentOnboarding.connectionGroups.admin.create.sectionSchedule')}>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldMeetingFrequency')}>
            <div role="radiogroup" className="flex gap-3 flex-wrap">
              {FREQUENCIES.map((f) => (
                <label key={f} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="meeting-frequency-edit"
                    value={f}
                    checked={frequency === f}
                    onChange={() => setFrequency(f)}
                  />
                  {t(`parentOnboarding.connectionGroups.admin.meetingFrequency.${f}`)}
                </label>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldDayOfWeek')}>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className={inputCls}
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {t(`parentOnboarding.connectionGroups.admin.dayOfWeek.${d}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldMeetingTime')}>
              <input
                type="time"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldLocation')}>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={300}
              className={inputCls}
            />
          </Field>
        </Section>

        <Section title={t('parentOnboarding.connectionGroups.admin.create.sectionCohort')}>
          <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldMaxMembers')}>
            <input
              type="number"
              value={maxMembers}
              onChange={(e) => setMaxMembers(Math.max(2, Math.min(30, Number(e.target.value))))}
              min={2}
              max={30}
              className={inputCls}
              aria-describedby={capacityHelperId}
            />
            {typeof activeMemberCount === 'number' && (
              <p
                id={capacityHelperId}
                className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1"
                data-testid="cg-edit-capacity-current"
              >
                {t('parentOnboarding.connectionGroups.admin.edit.capacityCurrent', {
                  count: String(activeMemberCount),
                })}
              </p>
            )}
            {capacityError && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-status-danger-600 dark:text-status-danger-400 mt-1"
                data-testid="cg-edit-capacity-error"
              >
                {t('parentOnboarding.connectionGroups.admin.edit.errorCapacityTooLow', {
                  excess: String(capacityError.excess),
                })}
              </p>
            )}
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldCohortStart')}>
              <input
                type="date"
                value={cohortStart}
                onChange={(e) => setCohortStart(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label={t('parentOnboarding.connectionGroups.admin.create.fieldCohortEnd')}>
              <input
                type="date"
                value={cohortEnd}
                onChange={(e) => setCohortEnd(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
        </Section>

        <ModalFooter
          onCancel={onClose}
          cancelLabel={t('parentOnboarding.connectionGroups.admin.edit.cancel')}
          submitLabel={t('parentOnboarding.connectionGroups.admin.edit.submit')}
          submitting={mutation.isPending}
        />
      </form>
    </Modal>
  )
}


// ============================================================================
// ArchiveGroupDialog
// ============================================================================

interface ArchiveProps {
  group: ParentConnectionGroup
  isOpen: boolean
  onClose: () => void
}

export function ArchiveGroupDialog({ group, isOpen, onClose }: ArchiveProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const [reason, setReason] = useState<ArchiveReason>('cohort_complete')
  const [notes, setNotes] = useState('')
  const [notify, setNotify] = useState(false)
  const [patronMessage, setPatronMessage] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setReason('cohort_complete')
      setNotes('')
      setNotify(false)
      setPatronMessage('')
    }
  }, [isOpen])

  const mutation = useMutation({
    mutationFn: () =>
      archiveConnectionGroup(group.id, {
        archive_reason: reason,
        archive_notes: notes || undefined,
        notify_members: notify,
        patron_message: patronMessage || undefined,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['connection-groups'] })
      if (res.email_dispatched && (res.notified_member_count ?? 0) > 0) {
        toast.success(
          t('parentOnboarding.connectionGroups.admin.archive.successNotified', {
            count: String(res.notified_member_count ?? 0),
          }),
        )
      } else {
        toast.success(t('parentOnboarding.connectionGroups.admin.archive.success'))
      }
      onClose()
    },
    onError: (err) => {
      Sentry.captureException(err, REDACTED_CTX)
      toast.error(t('parentOnboarding.connectionGroups.admin.archive.errorGeneric'))
    },
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('parentOnboarding.connectionGroups.admin.archive.title', { groupName: group.name })}
      size="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
        className="space-y-4"
        data-testid="cg-archive-form"
      >
        <Field
          label={t('parentOnboarding.connectionGroups.admin.archive.reasonLabel')}
          required
        >
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ArchiveReason)}
            className={inputCls}
            data-testid="cg-archive-reason"
          >
            {ARCHIVE_REASONS.map((r) => (
              <option key={r} value={r}>
                {t(`parentOnboarding.connectionGroups.admin.archive.reason.${r}`)}
              </option>
            ))}
          </select>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {t('parentOnboarding.connectionGroups.admin.archive.reasonHint')}
          </p>
        </Field>

        <Field label={t('parentOnboarding.connectionGroups.admin.archive.notesLabel')}>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={2000}
            rows={3}
            className={inputCls}
          />
        </Field>

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
            data-testid="cg-archive-notify-toggle"
          />
          {t('parentOnboarding.connectionGroups.admin.archive.notifyToggle')}
        </label>
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 -mt-2">
          {t('parentOnboarding.connectionGroups.admin.archive.notifyHint')}
        </p>

        {notify && (
          <Field label={t('parentOnboarding.connectionGroups.admin.archive.patronMessageLabel')}>
            <textarea
              value={patronMessage}
              onChange={(e) => setPatronMessage(e.target.value)}
              maxLength={2000}
              rows={4}
              className={inputCls}
              data-testid="cg-archive-patron-message"
            />
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('parentOnboarding.connectionGroups.admin.archive.patronMessageHint')}
            </p>
          </Field>
        )}

        <ModalFooter
          onCancel={onClose}
          cancelLabel={t('parentOnboarding.connectionGroups.admin.archive.cancel')}
          submitLabel={t('parentOnboarding.connectionGroups.admin.archive.submit')}
          submitting={mutation.isPending}
        />
      </form>
    </Modal>
  )
}


// ============================================================================
// MeetingsDrawer
// ============================================================================

interface MeetingsProps {
  group: ParentConnectionGroup
  isOpen: boolean
  onClose: () => void
}

export function MeetingsDrawer({ group, isOpen, onClose }: MeetingsProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const [cancelFor, setCancelFor] = useState<GroupMeeting | null>(null)
  const [rescheduleFor, setRescheduleFor] = useState<GroupMeeting | null>(null)

  const meetingsQuery = useQuery({
    queryKey: ['connection-group-meetings', group.id],
    queryFn: () => listConnectionGroupMeetings(group.id),
    enabled: isOpen,
  })

  const meetings = meetingsQuery.data?.meetings ?? []

  const closeAllDialogs = () => {
    setCancelFor(null)
    setRescheduleFor(null)
  }

  const refreshMeetings = () => {
    queryClient.invalidateQueries({
      queryKey: ['connection-group-meetings', group.id],
    })
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('parentOnboarding.connectionGroups.admin.meetings.drawerTitle', {
        groupName: group.name,
      })}
      className="fixed inset-0 z-50 flex"
      data-testid="cg-meetings-drawer"
    >
      <div
        className="flex-1 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <FocusTrap
        focusTrapOptions={{
          escapeDeactivates: false,
          allowOutsideClick: true,
          returnFocusOnDeactivate: true,
          fallbackFocus: () => document.body,
        }}
      >
      <div className="w-full max-w-2xl bg-lsc-white dark:bg-earth-900 shadow-xl flex flex-col">
        <div className="flex items-start justify-between px-6 py-4 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('parentOnboarding.connectionGroups.admin.meetings.drawerTitle', {
              groupName: group.name,
            })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('parentOnboarding.connectionGroups.admin.meetings.close')}
            className={`p-1 rounded ${FOCUS_RING}`}
          >
            <CloseIcon className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {meetingsQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" role="status" />
            </div>
          ) : meetingsQuery.isError ? (
            <p className="text-status-danger-600">
              <AlertTriangle className="inline w-4 h-4 mr-1" aria-hidden="true" />
              {t('parentOnboarding.connectionGroups.failedToLoad')}
            </p>
          ) : meetings.length === 0 ? (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('parentOnboarding.connectionGroups.admin.meetings.empty')}
            </p>
          ) : (
            <table className="w-full text-sm" data-testid="cg-meetings-table">
              <thead>
                <tr className="text-left text-xs uppercase text-lsc-dark/60 dark:text-lsc-cream/60 border-b border-lsc-border dark:border-earth-700">
                  <th className="py-2 pr-2">{t('parentOnboarding.connectionGroups.admin.meetings.headerDate')}</th>
                  <th className="py-2 pr-2">{t('parentOnboarding.connectionGroups.admin.meetings.headerTime')}</th>
                  <th className="py-2 pr-2">{t('parentOnboarding.connectionGroups.admin.meetings.headerLocation')}</th>
                  <th className="py-2 pr-2">{t('parentOnboarding.connectionGroups.admin.meetings.headerStatus')}</th>
                  <th className="py-2">{t('parentOnboarding.connectionGroups.admin.meetings.headerActions')}</th>
                </tr>
              </thead>
              <tbody>
                {meetings.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-lsc-border/40 dark:border-earth-700/40"
                    data-testid="cg-meeting-row"
                    data-status={m.status}
                  >
                    <td className="py-2 pr-2">{m.meeting_date}</td>
                    <td className="py-2 pr-2">{m.scheduled_time ?? '-'}</td>
                    <td className="py-2 pr-2">{m.location ?? '-'}</td>
                    <td className="py-2 pr-2">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="py-2">
                      {m.status === 'scheduled' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setCancelFor(m)}
                            className={`text-xs underline ${FOCUS_RING}`}
                            data-testid="cg-meeting-cancel-action"
                          >
                            {t('parentOnboarding.connectionGroups.admin.meetings.cancelAction')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRescheduleFor(m)}
                            className={`text-xs underline ${FOCUS_RING}`}
                            data-testid="cg-meeting-reschedule-action"
                          >
                            {t('parentOnboarding.connectionGroups.admin.meetings.rescheduleAction')}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      </FocusTrap>

      {cancelFor && (
        <CancelMeetingDialog
          group={group}
          meeting={cancelFor}
          isOpen
          onClose={() => closeAllDialogs()}
          onSuccess={() => {
            refreshMeetings()
            closeAllDialogs()
          }}
        />
      )}
      {rescheduleFor && (
        <RescheduleMeetingDialog
          group={group}
          meeting={rescheduleFor}
          isOpen
          onClose={() => closeAllDialogs()}
          onSuccess={() => {
            refreshMeetings()
            closeAllDialogs()
          }}
        />
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: GroupMeeting['status'] }) {
  const { t } = useTranslation()
  const cls = useMemo(() => {
    switch (status) {
      case 'cancelled':
        return 'bg-status-danger-50 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-300'
      case 'rescheduled':
        return 'bg-status-warning-50 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-300'
      case 'completed':
        return 'bg-sage-100 text-sage-800 dark:bg-sage-900/30 dark:text-sage-300'
      default:
        return 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
    }
  }, [status])
  const label = t(
    `parentOnboarding.connectionGroups.admin.meetings.status${
      status.charAt(0).toUpperCase() + status.slice(1)
    }`,
  )
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {label}
    </span>
  )
}


// ============================================================================
// CancelMeetingDialog
// ============================================================================

interface CancelProps {
  group: ParentConnectionGroup
  meeting: GroupMeeting
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CancelMeetingDialog({
  group, meeting, isOpen, onClose, onSuccess,
}: CancelProps) {
  const { t } = useTranslation()
  const [reason, setReason] = useState<CancelMeetingReason>('facilitator_sick')
  const [notes, setNotes] = useState('')
  const [patronMessage, setPatronMessage] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setReason('facilitator_sick')
      setNotes('')
      setPatronMessage('')
    }
  }, [isOpen])

  const mutation = useMutation({
    mutationFn: () =>
      cancelConnectionGroupMeeting(group.id, meeting.id, {
        reason,
        notes: notes || undefined,
        patron_message: patronMessage || undefined,
      }),
    onSuccess: (res) => {
      const msg = res.email_partial
        ? t('parentOnboarding.connectionGroups.admin.meetings.cancelPartial')
        : t('parentOnboarding.connectionGroups.admin.meetings.cancelSuccess', {
            count: String(res.notified_member_count ?? 0),
          })
      toast.success(msg)
      onSuccess()
    },
    onError: (err) => {
      Sentry.captureException(err, REDACTED_CTX)
      toast.error(t('parentOnboarding.connectionGroups.admin.meetings.cancelErrorGeneric'))
    },
  })

  // role=alertdialog: cancellation is irreversible AND emails go out.
  // We intentionally override Modal's role via the wrapping div + don't
  // rely on Modal's role="dialog" for this case. Modal still owns focus
  // trapping.
  const preview = patronMessage
    ? patronMessage
    : t('parentOnboarding.connectionGroups.admin.meetings.previewBodyDefault', {
        groupName: group.name,
        date: meeting.meeting_date,
      })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('parentOnboarding.connectionGroups.admin.meetings.cancelTitle')}
      size="lg"
    >
      <div role="alertdialog" aria-live="polite" data-testid="cg-cancel-meeting-dialog">
        <p className="text-sm mb-4">
          {t('parentOnboarding.connectionGroups.admin.meetings.cancelConfirm')}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            mutation.mutate()
          }}
          className="space-y-4"
        >
          <Field
            label={t('parentOnboarding.connectionGroups.admin.meetings.cancelReasonLabel')}
            required
          >
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as CancelMeetingReason)}
              className={inputCls}
              data-testid="cg-cancel-reason"
            >
              {CANCEL_REASONS.map((r) => (
                <option key={r} value={r}>
                  {t(`parentOnboarding.connectionGroups.admin.meetings.reason.${r}`)}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t('parentOnboarding.connectionGroups.admin.meetings.cancelNotesLabel')}>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={2}
              className={inputCls}
            />
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('parentOnboarding.connectionGroups.admin.meetings.cancelNotesHint')}
            </p>
          </Field>

          <Field label={t('parentOnboarding.connectionGroups.admin.meetings.patronMessageLabel')}>
            <textarea
              value={patronMessage}
              onChange={(e) => setPatronMessage(e.target.value)}
              maxLength={500}
              rows={3}
              className={inputCls}
              data-testid="cg-cancel-patron-message"
            />
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {t('parentOnboarding.connectionGroups.admin.meetings.patronMessageHint')}
            </p>
          </Field>

          <div className="bg-lsc-cream/40 dark:bg-earth-800/60 rounded-lg p-3">
            <p className="text-xs font-semibold uppercase text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">
              {t('parentOnboarding.connectionGroups.admin.meetings.previewHeading')}
            </p>
            <p
              className="text-sm whitespace-pre-wrap"
              data-testid="cg-cancel-preview"
            >
              {preview}
            </p>
          </div>

          <ModalFooter
            onCancel={onClose}
            cancelLabel={t('parentOnboarding.connectionGroups.admin.meetings.cancelKeepOpen')}
            submitLabel={t('parentOnboarding.connectionGroups.admin.meetings.cancelSubmit')}
            submitting={mutation.isPending}
            destructive
          />
        </form>
      </div>
    </Modal>
  )
}


// ============================================================================
// RescheduleMeetingDialog
// ============================================================================

interface RescheduleProps {
  group: ParentConnectionGroup
  meeting: GroupMeeting
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function RescheduleMeetingDialog({
  group, meeting, isOpen, onClose, onSuccess,
}: RescheduleProps) {
  const { t } = useTranslation()
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState(meeting.scheduled_time ?? '')
  const [newLocation, setNewLocation] = useState(meeting.location ?? '')
  const [notes, setNotes] = useState('')
  const [patronMessage, setPatronMessage] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setNewDate('')
      setNewTime(meeting.scheduled_time ?? '')
      setNewLocation(meeting.location ?? '')
      setNotes('')
      setPatronMessage('')
    }
  }, [isOpen, meeting])

  const mutation = useMutation({
    mutationFn: () =>
      rescheduleConnectionGroupMeeting(group.id, meeting.id, {
        new_date: newDate,
        new_time: newTime || null,
        new_location: newLocation || null,
        notes: notes || undefined,
        patron_message: patronMessage || undefined,
      }),
    onSuccess: (res) => {
      const msg = res.email_partial
        ? t('parentOnboarding.connectionGroups.admin.meetings.reschedulePartial')
        : t('parentOnboarding.connectionGroups.admin.meetings.rescheduleSuccess', {
            count: String(res.notified_member_count ?? 0),
          })
      toast.success(msg)
      onSuccess()
    },
    onError: (err) => {
      Sentry.captureException(err, REDACTED_CTX)
      toast.error(t('parentOnboarding.connectionGroups.admin.meetings.rescheduleErrorGeneric'))
    },
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('parentOnboarding.connectionGroups.admin.meetings.rescheduleTitle')}
      size="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!newDate) return
          mutation.mutate()
        }}
        className="space-y-4"
        data-testid="cg-reschedule-form"
      >
        <Field
          label={t('parentOnboarding.connectionGroups.admin.meetings.rescheduleNewDateLabel')}
          required
        >
          <input
            type="date"
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className={inputCls}
            data-testid="cg-reschedule-date"
          />
        </Field>
        <Field
          label={t('parentOnboarding.connectionGroups.admin.meetings.rescheduleNewTimeLabel')}
        >
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field
          label={t('parentOnboarding.connectionGroups.admin.meetings.rescheduleNewLocationLabel')}
        >
          <input
            type="text"
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            maxLength={300}
            className={inputCls}
          />
        </Field>
        <Field label={t('parentOnboarding.connectionGroups.admin.meetings.cancelNotesLabel')}>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={2000}
            rows={2}
            className={inputCls}
          />
        </Field>
        <Field label={t('parentOnboarding.connectionGroups.admin.meetings.patronMessageLabel')}>
          <textarea
            value={patronMessage}
            onChange={(e) => setPatronMessage(e.target.value)}
            maxLength={500}
            rows={3}
            className={inputCls}
          />
        </Field>
        <ModalFooter
          onCancel={onClose}
          cancelLabel={t('parentOnboarding.connectionGroups.admin.meetings.cancelKeepOpen')}
          submitLabel={t('parentOnboarding.connectionGroups.admin.meetings.rescheduleSubmit')}
          submitting={mutation.isPending}
          submitDisabled={!newDate}
        />
      </form>
    </Modal>
  )
}


// ============================================================================
// Shared subcomponents
// ============================================================================

const inputCls =
  'mt-1 block w-full rounded-md border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Field({
  label, required, children,
}: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
        {label}
        {required && <span className="text-status-danger-600 ml-1">*</span>}
      </span>
      {children}
    </label>
  )
}

function ModalFooter({
  onCancel, cancelLabel, submitLabel, submitting, submitDisabled, destructive,
}: {
  onCancel: () => void
  cancelLabel: string
  submitLabel: string
  submitting?: boolean
  submitDisabled?: boolean
  destructive?: boolean
}) {
  return (
    <div className="flex justify-end gap-2 pt-4 border-t border-lsc-border dark:border-earth-700">
      <button
        type="button"
        onClick={onCancel}
        className={`px-4 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 ${FOCUS_RING}`}
      >
        {cancelLabel}
      </button>
      <button
        type="submit"
        disabled={submitting || submitDisabled}
        className={`inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50 ${
          destructive ? 'bg-status-danger-600 hover:bg-status-danger-700' : 'bg-lsc-rose hover:bg-lsc-rose/90'
        } ${FOCUS_RING}`}
      >
        {submitting && <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />}
        {submitLabel}
      </button>
    </div>
  )
}
