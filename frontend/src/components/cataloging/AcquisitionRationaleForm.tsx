/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, type FormEvent } from 'react'
import { useTranslation } from '@/i18n'
import {
  listBehaviorTags,
  createRationale,
  updateRationale,
  getRationale,
} from '@/api/acquisitionRationale'
import type {
  BehaviorTag,
  SignalType,
  WeedingCondition,
  ChallengeReason,
} from '@/types/acquisitionRationale'
import { SignalLinkSelector } from './SignalLinkSelector'
import { SimilarRationalesPanel } from './SimilarRationalesPanel'

const SIGNAL_TYPES: SignalType[] = [
  'desk_question',
  'purchase_request',
  'agent_conversation',
  'staff_observation',
  'review_publication',
  'awards_list',
  'banned_elsewhere',
  'community_request',
  'gap_in_collection',
  'replacement',
  'other',
]

const WEEDING_CONDITIONS: WeedingCondition[] = [
  'ephemeral_2yr',
  'current_5yr',
  'foundational_indefinite',
  'circ_threshold',
  'damaged_only',
  'signal_persistence',
  'never_weed',
]

const CHALLENGE_REASONS: ChallengeReason[] = [
  'sexual_content',
  'lgbtq_content',
  'violence',
  'language',
  'religious_viewpoint',
  'political_viewpoint',
  'age_inappropriate',
  'racism',
  'drugs_alcohol',
  'anti_family',
  'occult_supernatural',
  'other',
]

const SIGNAL_TABLES: Partial<Record<SignalType, string>> = {
  desk_question: 'reference_questions',
  purchase_request: 'patron_purchase_requests',
  agent_conversation: 'agent_conversations',
}

export interface AcquisitionRationaleFormProps {
  catalogItemId: number
  onSaved: () => void
  mode?: 'create' | 'edit'
}

export function AcquisitionRationaleForm({
  catalogItemId,
  onSaved,
  mode = 'create',
}: AcquisitionRationaleFormProps): React.ReactElement {
  const { t } = useTranslation()
  const [tags, setTags] = useState<BehaviorTag[]>([])
  const [signalType, setSignalType] = useState<SignalType | ''>('')
  const [signalRefTable, setSignalRefTable] = useState<string | null>(null)
  const [signalRefId, setSignalRefId] = useState<number | null>(null)
  const [signalNote, setSignalNote] = useState('')
  const [policyClause, setPolicyClause] = useState('')
  const [primaryUseCase, setPrimaryUseCase] = useState('')
  const [secondaryUseCases, setSecondaryUseCases] = useState<string[]>([])
  const [weedingCondition, setWeedingCondition] = useState<WeedingCondition>('current_5yr')
  const [weedingNote, setWeedingNote] = useState('')
  const [anticipated, setAnticipated] = useState<ChallengeReason[]>([])
  const [acknowledged, setAcknowledged] = useState(false)
  const [patronVisible, setPatronVisible] = useState(false)
  const [publicSummary, setPublicSummary] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listBehaviorTags()
      .then(setTags)
      .catch((e) => setError(String(e)))

    if (mode === 'edit') {
      getRationale(catalogItemId)
        .then((r) => {
          if (!r) return
          setSignalType(r.signal_type)
          setSignalRefTable(r.signal_ref_table)
          setSignalRefId(r.signal_ref_id)
          setSignalNote(r.signal_note ?? '')
          setPolicyClause(r.policy_clause ?? '')
          setPrimaryUseCase(r.primary_use_case_slug)
          setSecondaryUseCases(r.secondary_use_case_slugs)
          setWeedingCondition(r.weeding_condition)
          setWeedingNote(r.weeding_signal_note ?? '')
          setAnticipated(r.anticipated_challenge_reasons)
          setAcknowledged(r.anticipated_challenge_acknowledged)
          setPatronVisible(r.patron_visible)
          setPublicSummary(r.public_summary ?? '')
        })
        .catch((e) => setError(String(e)))
    }
  }, [catalogItemId, mode])

  const valid = signalType !== '' && primaryUseCase !== ''

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const payload = {
        signal_type: signalType as SignalType,
        signal_ref_table: signalRefTable,
        signal_ref_id: signalRefId,
        signal_note: signalNote || null,
        policy_clause: policyClause || null,
        primary_use_case_slug: primaryUseCase,
        secondary_use_case_slugs: secondaryUseCases,
        weeding_condition: weedingCondition,
        weeding_signal_note: weedingNote || null,
        anticipated_challenge_reasons: anticipated,
        anticipated_challenge_acknowledged: acknowledged,
        patron_visible: patronVisible,
        public_summary: publicSummary || null,
      }
      if (mode === 'edit') {
        await updateRationale(catalogItemId, payload)
      } else {
        await createRationale(catalogItemId, payload)
      }
      onSaved()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setError(t('acquisitionRationale.errorPrefix', { message }))
    } finally {
      setSaving(false)
    }
  }

  const tagsByCategory = tags.reduce<Record<string, BehaviorTag[]>>((acc, tag) => {
    ;(acc[tag.category] ??= []).push(tag)
    return acc
  }, {})

  const allowedSignalTable = signalType ? SIGNAL_TABLES[signalType] : undefined

  return (
    <form onSubmit={handleSave} aria-label={t('acquisitionRationale.title')}>
      <h2>{t('acquisitionRationale.title')}</h2>

      <label>
        {t('acquisitionRationale.signalLabel')}
        <select
          value={signalType}
          onChange={(e) => setSignalType(e.target.value as SignalType | '')}
          required
        >
          <option value="">{t('acquisitionRationale.selectOption')}</option>
          {SIGNAL_TYPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      {allowedSignalTable && (
        <SignalLinkSelector
          catalogItemId={catalogItemId}
          allowedTable={allowedSignalTable}
          selectedTable={signalRefTable}
          selectedId={signalRefId}
          onSelect={(table, id) => {
            setSignalRefTable(table)
            setSignalRefId(id)
          }}
        />
      )}

      <label>
        {t('acquisitionRationale.signalNote')}
        <textarea value={signalNote} onChange={(e) => setSignalNote(e.target.value)} />
      </label>

      <label>
        {t('acquisitionRationale.policyClauseLabel')}
        <input
          type="text"
          value={policyClause}
          onChange={(e) => setPolicyClause(e.target.value)}
        />
      </label>

      <label>
        {t('acquisitionRationale.primaryUseCaseLabel')}
        <select
          value={primaryUseCase}
          onChange={(e) => setPrimaryUseCase(e.target.value)}
          required
        >
          <option value="">{t('acquisitionRationale.selectOption')}</option>
          {Object.entries(tagsByCategory).map(([cat, items]) => (
            <optgroup key={cat} label={cat}>
              {items.map((tg) => (
                <option key={tg.slug} value={tg.slug}>
                  {tg.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <fieldset>
        <legend>{t('acquisitionRationale.secondaryUseCaseLabel')}</legend>
        {tags.map((tag) => (
          <label key={tag.slug}>
            <input
              type="checkbox"
              checked={secondaryUseCases.includes(tag.slug)}
              disabled={tag.slug === primaryUseCase}
              onChange={(e) =>
                setSecondaryUseCases((prev) =>
                  e.target.checked
                    ? [...prev, tag.slug]
                    : prev.filter((s) => s !== tag.slug),
                )
              }
            />
            {tag.label}
          </label>
        ))}
      </fieldset>

      <label>
        {t('acquisitionRationale.weedingConditionLabel')}
        <select
          value={weedingCondition}
          onChange={(e) => setWeedingCondition(e.target.value as WeedingCondition)}
          required
        >
          {WEEDING_CONDITIONS.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </label>

      <label>
        {t('acquisitionRationale.weedingNoteLabel')}
        <textarea value={weedingNote} onChange={(e) => setWeedingNote(e.target.value)} />
      </label>

      <fieldset>
        <legend>{t('acquisitionRationale.anticipatedChallengesLabel')}</legend>
        {CHALLENGE_REASONS.map((r) => (
          <label key={r}>
            <input
              type="checkbox"
              checked={anticipated.includes(r)}
              onChange={(e) =>
                setAnticipated((prev) =>
                  e.target.checked ? [...prev, r] : prev.filter((x) => x !== r),
                )
              }
            />
            {r}
          </label>
        ))}
      </fieldset>

      {anticipated.length > 0 && (
        <label>
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
          />
          {t('acquisitionRationale.anticipatedAcknowledgeLabel')}
        </label>
      )}

      <label>
        <input
          type="checkbox"
          checked={patronVisible}
          onChange={(e) => setPatronVisible(e.target.checked)}
        />
        {t('acquisitionRationale.patronVisibleLabel')}
      </label>

      {patronVisible && (
        <label>
          {t('acquisitionRationale.publicSummaryLabel')}
          <textarea
            value={publicSummary}
            onChange={(e) => setPublicSummary(e.target.value)}
            required
          />
        </label>
      )}

      <SimilarRationalesPanel
        query={
          (publicSummary || '').trim() ||
          [signalNote, primaryUseCase].filter(Boolean).join(' ').trim()
        }
      />

      {error && <p role="alert">{error}</p>}

      <button type="submit" disabled={!valid || saving}>
        {saving ? t('acquisitionRationale.saving') : t('acquisitionRationale.save')}
      </button>
    </form>
  )
}
