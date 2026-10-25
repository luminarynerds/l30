/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Staff "Get help" chat. Backend: backend/app/api/v1/help_agent.py.
 *
 * Privacy: a picked patron's name lives only in this component's state (the
 * chip). The message carries an opaque `[patron:<ref>]` token and nothing
 * else about the patron.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LifeBuoy, Loader2 } from 'lucide-react'

import { AdminShell } from '@/components/shells/AdminShell'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { ApiError } from '@/lib/api-client'
import { fetchPatronSuggestions } from '@/api/staff-api/patrons'
import type { Patron } from '@/api/staff-api/patrons'
import {
  acknowledgeHelpNotice,
  createPatronRef,
  decideHelpProposal,
  getHelpAgentState,
  listPendingProposals,
  markHelpResolved,
  sendHelpTurn,
  talkToHuman,
} from '@/api/help-agent-api'
import type { HelpAgentState, HelpProposal, PendingProposal, TurnOutcome } from '@/api/help-agent-api'

const AUDIT_REVERSAL_PATH = '/staff/audit-reversal'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-900'
const BTN_PRIMARY = `px-4 py-2 rounded-xl bg-lsc-rose text-white font-medium disabled:opacity-60 disabled:cursor-not-allowed ${FOCUS_RING}`
const BTN_SECONDARY = `px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream font-medium hover:bg-earth-100 dark:hover:bg-earth-700 disabled:opacity-60 disabled:cursor-not-allowed ${FOCUS_RING}`
const INPUT =
  'w-full px-3 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream'
const CARD = 'bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm text-lsc-dark dark:text-lsc-cream'

type Entry =
  | { id: number; kind: 'staff' | 'assistant' | 'notice'; text: string }
  | { id: number; kind: 'proposal'; proposal: HelpProposal; status: CardStatus; error?: string }

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never

type Feedback =
  | { kind: 'blocked' }
  | { kind: 'checkFailed' }
  | { kind: 'cap' }
  | { kind: 'hubDown'; email: string }
  | { kind: 'error'; text: string }

/** Last four of the card number, so same-name patrons can be told apart in the picker. */
function cardEnding(patron: Patron): string | null {
  const card = patron.library_card_number ?? patron.library_card
  return card ? card.slice(-4) : null
}

function SupportEmail({ email }: { email: string }) {
  const { t } = useTranslation()
  if (!email) return <p>{t('helpAgent.contactAdmin')}</p>
  return (
    <p>
      {t('helpAgent.supportEmail')}{' '}
      <a href={`mailto:${email}`} className="underline">
        {email}
      </a>
    </p>
  )
}

export default function StaffHelpAgentPage() {
  const { t } = useTranslation()
  const [agent, setAgent] = useState<HelpAgentState | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      setAgent(await getHelpAgentState())
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getHelpAgentState()
      .then((next) => !cancelled && setAgent(next))
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <AdminShell title={t('helpAgent.title')} icon={<LifeBuoy className="w-6 h-6" aria-hidden="true" />}>
      <div className="max-w-3xl space-y-4">
        {loadFailed && (
          <div className={CARD} role="alert">
            <p>{t('helpAgent.loadFailed')}</p>
            <button type="button" className={`${BTN_SECONDARY} mt-3`} onClick={() => {
                setLoadFailed(false)
                void load()
              }}
            >
              {t('helpAgent.retry')}
            </button>
          </div>
        )}
        {!agent && !loadFailed && (
          <p role="status" className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream">
            <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
            {t('helpAgent.loading')}
          </p>
        )}
        {agent?.state === 'off_no_hub' && (
          <div className={CARD}>
            <p>{t('helpAgent.noHub')}</p>
          </div>
        )}
        {(agent?.state === 'off_by_admin' || (agent?.state === 'needs_notice' && !agent.is_admin)) && (
          <div className={CARD}>
            <p>{t('helpAgent.needsAdmin')}</p>
            <SupportEmail email={agent.support_email} />
          </div>
        )}
        {agent?.state === 'needs_notice' && agent.is_admin && (
          <NoticeCard onAcknowledged={load} />
        )}
        {agent?.state === 'on' && (
          <HelpChat isAdmin={agent.is_admin} supportEmail={agent.support_email} onAgentOff={load} />
        )}
      </div>
    </AdminShell>
  )
}

type CardStatus = 'pending' | 'busy' | 'applied' | 'declined' | 'error'

/** One suggested rule change with its Yes / No controls. `domKey` keeps element ids unique per card. */
function ProposalCard({
  domKey,
  proposal,
  status,
  error,
  reply,
  canDecide,
  onDecide,
}: {
  domKey: string
  proposal: HelpProposal
  status: CardStatus
  error?: string
  reply?: string | null
  canDecide: boolean
  onDecide: (approve: boolean) => void
}) {
  const { t } = useTranslation()
  const statusId = `proposal-status-${domKey}`
  return (
    <article
      className="rounded-xl border border-lsc-border dark:border-earth-600 p-4"
      aria-labelledby={`proposal-${domKey}`}
    >
      <h3 id={`proposal-${domKey}`} className="font-semibold">
        {t('helpAgent.proposal.title')}
      </h3>
      <dl className="mt-2 text-sm space-y-1">
        <div className="flex gap-2">
          <dt className="font-medium">{t('helpAgent.proposal.field')}</dt>
          <dd>{t(`helpAgent.fields.${proposal.field}`, proposal.field)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-medium">{t('helpAgent.proposal.change')}</dt>
          <dd>{`${proposal.old_value} → ${proposal.new_value}`}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-medium">{t('helpAgent.proposal.reason')}</dt>
          <dd>{proposal.reason}</dd>
        </div>
      </dl>
      {status === 'pending' || status === 'busy' ? (
        canDecide ? (
          <div className="flex gap-3 mt-3">
            <button
              id={`proposal-yes-${domKey}`}
              type="button"
              className={BTN_PRIMARY}
              disabled={status === 'busy'}
              onClick={() => onDecide(true)}
            >
              {t('helpAgent.proposal.yes')}
            </button>
            <button
              type="button"
              className={BTN_SECONDARY}
              disabled={status === 'busy'}
              onClick={() => onDecide(false)}
            >
              {t('helpAgent.proposal.no')}
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm">{t('helpAgent.proposal.adminOnly')}</p>
        )
      ) : null}
      {status === 'pending' && error && (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      )}
      {status === 'applied' && (
        <p id={statusId} tabIndex={-1} className="mt-3 text-sm">
          {t('helpAgent.proposal.applied')}{' '}
          <Link to={AUDIT_REVERSAL_PATH} className="underline">
            {t('helpAgent.proposal.undo')}
          </Link>
        </p>
      )}
      {status === 'declined' && (
        <p id={statusId} tabIndex={-1} className="mt-3 text-sm">
          {t('helpAgent.proposal.declined')}
        </p>
      )}
      {status === 'error' && (
        <p id={statusId} tabIndex={-1} className="mt-3 text-sm">
          {error}
        </p>
      )}
      {reply && <p className="mt-2 text-sm">{reply}</p>}
    </article>
  )
}

type PendingItem = { proposal: PendingProposal; status: CardStatus; error?: string; reply?: string | null }

/**
 * Admin-only list of suggestions still waiting on a decision. Suggestions made
 * in a non-admin's chat exist only in that browser, so this is where an admin
 * finds them. The decision's follow-up reply shows under the item, not in the
 * transcript, because the conversation may not be the one open here.
 */
function PendingProposals({
  hiddenIds,
  onAgentOff,
}: {
  hiddenIds: Set<string>
  onAgentOff: () => Promise<void>
}) {
  const { t } = useTranslation()
  const [items, setItems] = useState<PendingItem[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const pendingFocusId = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listPendingProposals()
      .then((rows) => !cancelled && setItems(rows.map((proposal) => ({ proposal, status: 'pending' }))))
      .catch((error) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 404) void onAgentOff()
        else setLoadFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [onAgentOff])

  useEffect(() => {
    if (!pendingFocusId.current) return
    document.getElementById(pendingFocusId.current)?.focus()
    pendingFocusId.current = null
  }, [items])

  const decide = async (id: string, approve: boolean) => {
    const update = (patch: Partial<PendingItem>) =>
      setItems((prev) => prev.map((i) => (i.proposal.proposal_id === id ? { ...i, ...patch } : i)))
    const statusId = `proposal-status-pending-${id}`
    update({ status: 'busy', error: undefined })
    try {
      const outcome = await decideHelpProposal(id, approve)
      pendingFocusId.current = statusId
      update({ status: approve ? 'applied' : 'declined', reply: outcome.text })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const reason = (error.body as { reason?: string } | undefined)?.reason
        pendingFocusId.current = statusId
        update({
          status: 'error',
          error: t(reason === 'stale' ? 'helpAgent.proposal.stale' : 'helpAgent.proposal.alreadyDecided'),
        })
        return
      }
      pendingFocusId.current = `proposal-yes-pending-${id}`
      if (error instanceof ApiError && error.status === 404) {
        void onAgentOff()
        return
      }
      update({ status: 'pending', error: t('helpAgent.status.error') })
    }
  }

  const visible = items.filter((i) => !hiddenIds.has(i.proposal.proposal_id))
  if (visible.length === 0 && !loadFailed) return null
  return (
    <section className={CARD} aria-labelledby="help-agent-waiting-title">
      <h2 id="help-agent-waiting-title" className="text-lg font-semibold mb-2">
        {t('helpAgent.proposal.waitingTitle')}
      </h2>
      {loadFailed && (
        <p role="alert" className="mb-3">
          {t('helpAgent.proposal.waitingLoadFailed')}
        </p>
      )}
      <ul className="space-y-3">
        {visible.map((item) => (
          <li key={item.proposal.proposal_id}>
            <ProposalCard
              domKey={`pending-${item.proposal.proposal_id}`}
              proposal={item.proposal}
              status={item.status}
              error={item.error}
              reply={item.reply}
              canDecide
              onDecide={(approve) => void decide(item.proposal.proposal_id, approve)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function NoticeCard({ onAcknowledged }: { onAcknowledged: () => Promise<void> }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [failed, setFailed] = useState(false)

  const turnOn = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await acknowledgeHelpNotice()
      await onAcknowledged()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  if (dismissed) {
    return (
      <div className={CARD}>
        <p>{t('helpAgent.notice.dismissed')}</p>
        <button type="button" className={`${BTN_SECONDARY} mt-3`} onClick={() => setDismissed(false)}>
          {t('helpAgent.notice.reopen')}
        </button>
      </div>
    )
  }

  return (
    <section className={CARD} aria-labelledby="help-agent-notice-title">
      <h2 id="help-agent-notice-title" className="text-lg font-semibold mb-2">
        {t('helpAgent.notice.title')}
      </h2>
      <p>{t('helpAgent.notice.body')}</p>
      {failed && (
        <p role="alert" className="mt-3 text-red-800 dark:text-red-300">
          {t('helpAgent.notice.failed')}
        </p>
      )}
      <div className="flex gap-3 mt-4">
        <button type="button" className={BTN_PRIMARY} disabled={busy} onClick={() => void turnOn()}>
          {t('helpAgent.notice.turnOn')}
        </button>
        <button type="button" className={BTN_SECONDARY} disabled={busy} onClick={() => setDismissed(true)}>
          {t('helpAgent.notice.notNow')}
        </button>
      </div>
    </section>
  )
}

function HelpChat({
  isAdmin,
  supportEmail,
  onAgentOff,
}: {
  isAdmin: boolean
  supportEmail: string
  onAgentOff: () => Promise<void>
}) {
  const { t } = useTranslation()
  const { token } = useAuth()
  const nextId = useRef(1)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const hintId = useId()
  const logRef = useRef<HTMLDivElement>(null)
  const askRef = useRef<HTMLButtonElement>(null)
  const humanRef = useRef<HTMLButtonElement>(null)
  const patronSearchRef = useRef<HTMLInputElement>(null)
  const summaryRef = useRef<HTMLInputElement>(null)
  // Element id to focus after the next render (for controls that are removed or replaced).
  const pendingFocusId = useRef<string | null>(null)

  const [entries, setEntries] = useState<Entry[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [hasReply, setHasReply] = useState(false)
  const [resolved, setResolved] = useState(false)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [patronQuery, setPatronQuery] = useState('')
  const [patronResults, setPatronResults] = useState<Patron[]>([])
  const [patronName, setPatronName] = useState<string | null>(null)
  const [patronSearch, setPatronSearch] = useState<'idle' | 'done' | 'error'>('idle')

  const [humanOpen, setHumanOpen] = useState(false)
  const [summary, setSummary] = useState('')
  const [details, setDetails] = useState('')

  const transcriptProposalIds = useMemo(
    () =>
      new Set(entries.flatMap((e) => (e.kind === 'proposal' ? [e.proposal.proposal_id] : []))),
    [entries],
  )

  const push = useCallback((entry: DistributiveOmit<Entry, 'id'>) => {
    setEntries((prev) => [...prev, { ...entry, id: nextId.current++ } as Entry])
  }, [])

  const pushProposals = useCallback(
    (proposals: HelpProposal[]) => {
      proposals.forEach((proposal) => push({ kind: 'proposal', proposal, status: 'pending' }))
    },
    [push],
  )

  /** Shared failure handling. Returns after setting the right banner. */
  const handleError = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError) {
        if (error.status === 404) {
          void onAgentOff()
          return
        }
        const body = (error.body ?? {}) as { reason?: string; support_email?: string }
        if (error.status === 503) {
          setFeedback({ kind: 'hubDown', email: body.support_email ?? supportEmail })
          return
        }
        if (error.status === 422 && body.reason === 'check_failed') {
          setFeedback({ kind: 'checkFailed' })
          return
        }
        if (error.status === 422 && body.reason === 'patron_name') {
          setFeedback({ kind: 'blocked' })
          return
        }
      }
      setFeedback({ kind: 'error', text: t('helpAgent.status.error') })
    },
    [onAgentOff, supportEmail, t],
  )

  /** Turn a TurnOutcome into transcript entries or a banner. Returns true if the turn was processed. */
  const applyOutcome = useCallback(
    (outcome: TurnOutcome, staffText?: string): boolean => {
      if (outcome.conversation_id) setConversationId(outcome.conversation_id)
      if (outcome.status === 'blocked') {
        setFeedback({ kind: outcome.blocked_reason === 'check_failed' ? 'checkFailed' : 'blocked' })
        return false
      }
      if (outcome.status === 'hub_unavailable') {
        setFeedback({ kind: 'hubDown', email: supportEmail })
        return false
      }
      if (outcome.status === 'cap_reached') {
        setFeedback({ kind: 'cap' })
        return false
      }
      if (staffText) push({ kind: 'staff', text: staffText })
      if (outcome.text) push({ kind: 'assistant', text: outcome.text })
      if (outcome.status === 'ticket_opened' && outcome.ticket_public_id) {
        push({ kind: 'notice', text: t('helpAgent.status.ticketOpened', { id: outcome.ticket_public_id }) })
      }
      pushProposals(outcome.proposals)
      setHasReply(true)
      return true
    },
    [push, pushProposals, supportEmail, t],
  )

  const send = async (event: React.FormEvent) => {
    event.preventDefault()
    const text = message.trim()
    if (!text || busy) return
    setBusy(true)
    setFeedback(null)
    try {
      const outcome = await sendHelpTurn(conversationId, text)
      if (applyOutcome(outcome, text)) {
        setMessage('')
        setPatronName(null)
      }
    } catch (error) {
      handleError(error)
    } finally {
      setBusy(false)
      // Send is disabled while busy; keep focus in the box so it never drops to <body>.
      messageRef.current?.focus()
    }
  }

  const resolve = async () => {
    if (!conversationId || busy) return
    setBusy(true)
    setFeedback(null)
    try {
      const outcome = await markHelpResolved(conversationId)
      if (applyOutcome(outcome)) setResolved(true)
    } catch (error) {
      handleError(error)
    } finally {
      setBusy(false)
      // "That fixed it" disappears after success; move focus to the box.
      messageRef.current?.focus()
    }
  }

  const decide = async (entryId: number, proposal: HelpProposal, approve: boolean) => {
    const update = (patch: Partial<Extract<Entry, { kind: 'proposal' }>>) =>
      setEntries((prev) => prev.map((e) => (e.id === entryId && e.kind === 'proposal' ? { ...e, ...patch } : e)))
    update({ status: 'busy', error: undefined })
    setFeedback(null)
    try {
      const outcome = await decideHelpProposal(proposal.proposal_id, approve)
      pendingFocusId.current = `proposal-status-${entryId}`
      update({ status: approve ? 'applied' : 'declined' })
      applyOutcome(outcome)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const reason = (error.body as { reason?: string } | undefined)?.reason
        pendingFocusId.current = `proposal-status-${entryId}`
        update({
          status: 'error',
          error: t(reason === 'stale' ? 'helpAgent.proposal.stale' : 'helpAgent.proposal.alreadyDecided'),
        })
        return
      }
      pendingFocusId.current = `proposal-yes-${entryId}`
      update({ status: 'pending' })
      handleError(error)
    }
  }

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
    if (!pendingFocusId.current) return
    document.getElementById(pendingFocusId.current)?.focus()
    pendingFocusId.current = null
  }, [entries])

  useEffect(() => {
    if (pickerOpen) patronSearchRef.current?.focus()
  }, [pickerOpen])

  useEffect(() => {
    if (humanOpen) summaryRef.current?.focus()
  }, [humanOpen])

  const closePicker = () => {
    setPickerOpen(false)
    askRef.current?.focus()
  }

  const closeHuman = () => {
    setHumanOpen(false)
    humanRef.current?.focus()
  }

  // Patron picker: same suggestion search the staff patron screens use, but errors reach the UI.
  useEffect(() => {
    if (!pickerOpen || !token || patronQuery.trim().length < 2) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const results = await fetchPatronSuggestions(token, patronQuery.trim())
        if (cancelled) return
        setPatronResults(results)
        setPatronSearch('done')
      } catch {
        if (cancelled) return
        setPatronResults([])
        setPatronSearch('error')
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [pickerOpen, patronQuery, token])

  const pickPatron = async (patron: Patron) => {
    if (!conversationId) return
    setFeedback(null)
    try {
      const { patron_ref } = await createPatronRef(conversationId, patron.id)
      setMessage((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}[patron:${patron_ref}] `)
      setPatronName(`${patron.first_name} ${patron.last_name}`.trim())
      setPickerOpen(false)
      setPatronQuery('')
      setPatronResults([])
      messageRef.current?.focus()
    } catch (error) {
      handleError(error)
    }
  }

  const submitHuman = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!summary.trim() || !details.trim() || busy) return
    setBusy(true)
    setFeedback(null)
    try {
      const { public_id } = await talkToHuman(conversationId, summary.trim(), details.trim())
      push({ kind: 'notice', text: t('helpAgent.human.opened', { id: public_id }) })
      closeHuman()
      setSummary('')
      setDetails('')
    } catch (error) {
      handleError(error)
    } finally {
      setBusy(false)
    }
  }

    return (
    <div className="space-y-4">
      <section className={CARD} aria-labelledby="help-agent-chat-title">
        <h2 id="help-agent-chat-title" className="sr-only">
          {t('helpAgent.chat.heading')}
        </h2>
        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-label={t('helpAgent.chat.transcript')}
          className={`space-y-3 min-h-24 max-h-[28rem] overflow-y-auto mb-4 rounded-xl ${FOCUS_RING}`}
          tabIndex={0}
        >
          {entries.length === 0 && <p className="text-lsc-dark/80 dark:text-lsc-cream/80">{t('helpAgent.chat.empty')}</p>}
          {entries.map((entry) => {
            if (entry.kind === 'proposal') {
              return (
                <ProposalCard
                  key={entry.id}
                  domKey={String(entry.id)}
                  proposal={entry.proposal}
                  status={entry.status}
                  error={entry.error}
                  canDecide={isAdmin}
                  onDecide={(approve) => void decide(entry.id, entry.proposal, approve)}
                />
              )
            }
            const label =
              entry.kind === 'staff'
                ? t('helpAgent.chat.you')
                : entry.kind === 'assistant'
                  ? t('helpAgent.chat.assistant')
                  : null
            return (
              <p key={entry.id} className={entry.kind === 'staff' ? 'text-right' : ''}>
                {label && <span className="font-semibold">{label}: </span>}
                {entry.text}
              </p>
            )
          })}
        </div>

        {feedback && (
          <div role="alert" className="mb-4 p-3 rounded-xl border border-lsc-border dark:border-earth-600 bg-earth-100 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream">
            {feedback.kind === 'blocked' && t('helpAgent.status.blocked')}
            {feedback.kind === 'checkFailed' && t('helpAgent.status.checkFailed')}
            {feedback.kind === 'cap' && t('helpAgent.status.capReached')}
            {feedback.kind === 'error' && feedback.text}
            {feedback.kind === 'hubDown' && (
              <>
                <p>{t('helpAgent.status.hubDown')}</p>
                <SupportEmail email={feedback.email} />
              </>
            )}
          </div>
        )}

        <form onSubmit={(e) => void send(e)} className="space-y-3">
          <div>
            <label htmlFor="help-agent-message" className="block text-sm font-medium mb-1">
              {t('helpAgent.chat.messageLabel')}
            </label>
            <textarea
              id="help-agent-message"
              ref={messageRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={8000}
              rows={3}
              className={`${INPUT} ${FOCUS_RING}`}
            />
          </div>
          {patronName && (
            <p className="text-sm flex items-center gap-2">
              <span>{t('helpAgent.patron.chip', { name: patronName })}</span>
              <button type="button" className={`underline ${FOCUS_RING}`} onClick={() => setPatronName(null)}>
                {t('helpAgent.patron.hideName')}
              </button>
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" className={BTN_PRIMARY} disabled={busy || !message.trim()}>
              {busy ? t('helpAgent.chat.sending') : t('helpAgent.chat.send')}
            </button>
            <button
              type="button"
              className={BTN_SECONDARY}
              ref={askRef}
              disabled={!conversationId}
              aria-describedby={!conversationId ? hintId : undefined}
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((open) => !open)}
            >
              {t('helpAgent.patron.ask')}
            </button>
            {hasReply && !resolved && (
              <button type="button" className={BTN_SECONDARY} disabled={busy} onClick={() => void resolve()}>
                {t('helpAgent.chat.resolved')}
              </button>
            )}
            <button
              ref={humanRef}
              type="button"
              className={BTN_SECONDARY}
              aria-expanded={humanOpen}
              onClick={() => setHumanOpen((open) => !open)}
            >
              {t('helpAgent.human.button')}
            </button>
          </div>
          {!conversationId && (
            <p id={hintId} className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
              {t('helpAgent.patron.needConversation')}
            </p>
          )}
        </form>
      </section>

      {isAdmin && <PendingProposals hiddenIds={transcriptProposalIds} onAgentOff={onAgentOff} />}

      {pickerOpen && conversationId && (
        <section
          className={CARD}
          aria-labelledby="help-agent-patron-title"
          onKeyDown={(e) => e.key === 'Escape' && closePicker()}
        >
          <h2 id="help-agent-patron-title" className="text-lg font-semibold mb-2">
            {t('helpAgent.patron.title')}
          </h2>
          <label htmlFor="help-agent-patron-search" className="block text-sm font-medium mb-1">
            {t('helpAgent.patron.searchLabel')}
          </label>
          <input
            id="help-agent-patron-search"
            ref={patronSearchRef}
            type="text"
            value={patronQuery}
            onChange={(e) => {
              setPatronQuery(e.target.value)
              if (e.target.value.trim().length < 2) setPatronSearch('idle')
            }}
            autoComplete="off"
            className={`${INPUT} ${FOCUS_RING}`}
          />
          <p role="status" className="mt-2 text-sm">
            {patronQuery.trim().length >= 2 && patronSearch === 'done'
              ? patronResults.length === 0
                ? t('helpAgent.patron.none')
                : t(patronResults.length === 1 ? 'helpAgent.patron.found_one' : 'helpAgent.patron.found_other', {
                    count: patronResults.length,
                  })
              : ''}
          </p>
          {patronSearch === 'error' && patronQuery.trim().length >= 2 && (
            <p role="alert" className="mt-2 text-sm">
              {t('helpAgent.patron.searchFailed')}
            </p>
          )}
          {patronQuery.trim().length >= 2 && patronResults.length > 0 && (
            <ul className="mt-2 space-y-1">
              {patronResults.map((patron) => (
                <li key={patron.id}>
                  <button
                    type="button"
                    className={`w-full text-left px-3 py-2 rounded-xl hover:bg-earth-100 dark:hover:bg-earth-700 ${FOCUS_RING}`}
                    onClick={() => void pickPatron(patron)}
                  >
                    {`${patron.first_name} ${patron.last_name}`.trim()}
                    {cardEnding(patron) && (
                      <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                        {t('helpAgent.patron.cardEnding', { last4: cardEnding(patron) })}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={`${BTN_SECONDARY} mt-3`} onClick={closePicker}>
            {t('helpAgent.patron.close')}
          </button>
        </section>
      )}

      {humanOpen && (
        <section
          className={CARD}
          aria-labelledby="help-agent-human-title"
          onKeyDown={(e) => e.key === 'Escape' && closeHuman()}
        >
          <h2 id="help-agent-human-title" className="text-lg font-semibold mb-2">
            {t('helpAgent.human.title')}
          </h2>
          <form onSubmit={(e) => void submitHuman(e)} className="space-y-3">
            <div>
              <label htmlFor="help-agent-human-summary" className="block text-sm font-medium mb-1">
                {t('helpAgent.human.summary')}
              </label>
              <input
                id="help-agent-human-summary"
                ref={summaryRef}
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                maxLength={255}
                className={`${INPUT} ${FOCUS_RING}`}
              />
            </div>
            <div>
              <label htmlFor="help-agent-human-details" className="block text-sm font-medium mb-1">
                {t('helpAgent.human.details')}
              </label>
              <textarea
                id="help-agent-human-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={8000}
                rows={4}
                className={`${INPUT} ${FOCUS_RING}`}
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" className={BTN_PRIMARY} disabled={busy || !summary.trim() || !details.trim()}>
                {t('helpAgent.human.send')}
              </button>
              <button type="button" className={BTN_SECONDARY} onClick={closeHuman}>
                {t('helpAgent.human.cancel')}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  )
}
