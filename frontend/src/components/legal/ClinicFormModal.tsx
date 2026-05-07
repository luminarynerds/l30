/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { XCircle, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import type { LegalTopic } from '@/api/legal-api'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface ClinicFormModalProps {
  onClose: () => void
  onSave: (data: Record<string, unknown>) => void
  topics: LegalTopic[]
  saving: boolean
}

export function ClinicFormModal({ onClose, onSave, topics, saving }: ClinicFormModalProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    title: '',
    topic_id: '',
    description: '',
    date: '',
    start_time: '',
    end_time: '',
    is_virtual: false,
    location_name: '',
    location_address: '',
    capacity: 20,
    registration_required: true,
    eligibility_notes: '',
    public_notes: '',
  })

  return (
    <ModalBackdrop onClose={onClose} title="Schedule Legal Clinic">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-lsc-border dark:border-earth-700">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">Schedule Legal Clinic</h2>
          <button onClick={onClose} className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg">
            <XCircle className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Title *</label>
            <input
              type="text" aria-label="Clinic title"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              placeholder={t('placeholder.adminLegal.egFamilyLawFree')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Topic</label>
              <select aria-label="Topic"
                value={form.topic_id}
                onChange={e => setForm(f => ({ ...f, topic_id: e.target.value }))}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              >
                <option value="">Select topic...</option>
                {topics.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Capacity</label>
              <input
                type="number" aria-label="Capacity"
                value={form.capacity}
                onChange={e => setForm(f => ({ ...f, capacity: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
                min={1}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Date *</label>
              <input
                type="date" aria-label="Clinic date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Start Time *</label>
              <input
                type="time" aria-label="Start time"
                value={form.start_time}
                onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">End Time *</label>
              <input
                type="time" aria-label="End time"
                value={form.end_time}
                onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_virtual"
              checked={form.is_virtual}
              onChange={e => setForm(f => ({ ...f, is_virtual: e.target.checked }))}
              className="w-4 h-4 accent-lsc-orange"
            />
            <label htmlFor="is_virtual" className="text-sm text-lsc-dark dark:text-earth-50">Virtual Clinic</label>
          </div>
          {!form.is_virtual && (
            <>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Location Name</label>
                <input
                  type="text" aria-label="Location name"
                  value={form.location_name}
                  onChange={e => setForm(f => ({ ...f, location_name: e.target.value }))}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
                  placeholder={t('placeholder.adminLegal.egMainLibraryMeeting')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Location Address</label>
                <input
                  type="text" aria-label="Location address"
                  value={form.location_address}
                  onChange={e => setForm(f => ({ ...f, location_address: e.target.value }))}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Description</label>
            <textarea aria-label="Description"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              placeholder={t('admin.adminLegal.whatWillBeCoveredAt')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-earth-50 mb-1">Eligibility Notes</label>
            <textarea aria-label="Eligibility notes"
              value={form.eligibility_notes}
              onChange={e => setForm(f => ({ ...f, eligibility_notes: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-earth-50"
              placeholder={t('admin.adminLegal.whoIsEligibleToAttend')}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-6 border-t border-lsc-border dark:border-earth-700">
          <button onClick={onClose} className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-earth-50 hover:bg-lsc-cream dark:hover:bg-earth-700 text-sm">
            Cancel
          </button>
          <button
            onClick={() => onSave({
              ...form,
              topic_id: form.topic_id ? Number(form.topic_id) : null,
            })}
            disabled={saving || !form.title || !form.date || !form.start_time || !form.end_time}
            className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 text-sm font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Schedule Clinic
          </button>
        </div>
      </div>
    </ModalBackdrop>
  )
}
