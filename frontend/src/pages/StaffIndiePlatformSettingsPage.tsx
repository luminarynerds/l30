/**
 * Staff Indie Platform Settings Page
 * Route: /staff/indie-platform-settings (staff only)
 * Manages trust levels, platform toggles, content settings, update types, and reaction types.
 */
import { useState, useEffect, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Settings, Shield, ToggleLeft, FileText, Megaphone, Heart, Loader2, AlertCircle, Save, Plus, Trash2, Check, TrendingUp } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { getAllSettings, updateSettings, getUpdateTypes, createUpdateType, editUpdateType, type PlatformSettings, type UpdateTypeResponse } from '@/api/domains/content/indie-engagement-api'
import { StaffLayout } from '../components/staff/StaffLayout'
import { t } from '@/i18n'

export default function StaffIndiePlatformSettingsPage(): React.ReactElement {
  const qc = useQueryClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [localSettings, setLocalSettings] = useState<Record<string, any>>({})
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [newUpdateSlug, setNewUpdateSlug] = useState('')
  const [newUpdateLabel, setNewUpdateLabel] = useState('')
  const [newReactionSlug, setNewReactionSlug] = useState('')
  const [newReactionLabel, setNewReactionLabel] = useState('')

  const { data: settings, isLoading, error } = useQuery<PlatformSettings>({
    queryKey: ['indie-platform-settings'],
    queryFn: getAllSettings,
  })

  const { data: updateTypes } = useQuery<UpdateTypeResponse[]>({
    queryKey: ['indie-update-types'],
    queryFn: getUpdateTypes,
  })

  useEffect(() => {
    if (settings && Object.keys(localSettings).length === 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setLocalSettings(settings as Record<string, any>)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const changedKeys = Object.keys(localSettings).filter((k) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return JSON.stringify(localSettings[k]) !== JSON.stringify((settings as Record<string, any>)?.[k])
      })
      if (changedKeys.length === 0) return
      const payload = changedKeys.map((key) => ({ key, value: localSettings[key] }))
      await updateSettings(payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['indie-platform-settings'] })
      setDirty(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
  })

  const createUpdateTypeMutation = useMutation({
    mutationFn: () => createUpdateType({ slug: newUpdateSlug, label: newUpdateLabel }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['indie-update-types'] })
      setNewUpdateSlug('')
      setNewUpdateLabel('')
    },
  })

  const toggleUpdateTypeMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => editUpdateType(id, { is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['indie-update-types'] }),
  })

  const setSetting = useCallback((key: string, value: unknown) => {
    setLocalSettings((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }, [])

  const setTrustLevel = useCallback((settingKey: string, level: string, value: boolean | string) => {
    setLocalSettings((prev) => {
      const current = prev[settingKey] || {}
      return { ...prev, [settingKey]: { ...current, [level]: value } }
    })
    setDirty(true)
  }, [])

  const addReaction = useCallback(() => {
    if (!newReactionSlug || !newReactionLabel) return
    const current = localSettings.reaction_types || []
    setSetting('reaction_types', [...current, { slug: newReactionSlug, label: newReactionLabel }])
    setNewReactionSlug('')
    setNewReactionLabel('')
  }, [newReactionSlug, newReactionLabel, localSettings.reaction_types, setSetting])

  const removeReaction = useCallback((slug: string) => {
    const current = localSettings.reaction_types || []
    setSetting('reaction_types', current.filter((r: { slug: string; label: string }) => r.slug !== slug))
  }, [localSettings.reaction_types, setSetting])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Error Loading Settings</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Could not load platform settings.</p>
      </div>
    )
  }

  const trustLevels = ['0', '1', '2']
  const trustLabels: Record<string, string> = { '0': 'New Author', '1': 'Trusted', '2': 'Verified' }
  const boolToggles = [
    { key: 'reactions_enabled', label: 'Reactions Enabled', desc: 'Allow patrons to react to author updates' },
    { key: 'follower_counts_public', label: 'Public Follower Counts', desc: 'Show follower counts on author profiles' },
    { key: 'favorite_counts_public', label: 'Public Favorite Counts', desc: 'Show favorite counts on books' },
    { key: 'happening_now_enabled', label: 'Happening Now Section', desc: 'Show live activity on discover page' },
    { key: 'for_you_feed_enabled', label: 'For You Feed', desc: 'Enable personalized feed for logged-in patrons' },
    { key: 'editorial_hero_enabled', label: 'Editorial in Hero', desc: 'Show editorial in catalog hero area' },
  ]

  return (

    <StaffLayout title="Indie Platform Settings">    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          <Settings className="w-6 h-6 text-lsc-orange" aria-hidden="true" />
          Indie Platform Settings
        </h1>
        <button onClick={() => saveMutation.mutate()} disabled={!dirty || saveMutation.isPending} className={clsx('flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors', dirty ? 'bg-lsc-orange text-white hover:bg-lsc-orange/90' : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/40 dark:text-lsc-cream/60 cursor-not-allowed')}>
          {saved ? <><Check className="w-4 h-4" /> Saved</> : saveMutation.isPending ? <><Loader2 className="w-4 h-4 motion-safe:animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Changes</>}
        </button>
      </div>

      {/* Section 1: Trust Level Permissions */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
        <h2 className="flex items-center gap-2 text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          <Shield className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Trust Level Permissions
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lsc-border dark:border-earth-700">
                <th className="text-left py-2 pr-4 font-medium text-lsc-dark dark:text-lsc-cream">Permission</th>
                {trustLevels.map((l) => (
                  <th key={l} className="text-center py-2 px-4 font-medium text-lsc-dark dark:text-lsc-cream">Level {l}<br /><span className="text-xs font-normal text-lsc-dark/50 dark:text-lsc-cream/50">{trustLabels[l]}</span></th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-lsc-border dark:border-earth-700">
                <td className="py-3 pr-4 text-lsc-dark dark:text-lsc-cream">Auto-approve updates</td>
                {trustLevels.map((l) => (
                  <td key={l} className="py-3 px-4 text-center">
                    <input type="checkbox" checked={!!localSettings.trust_level_auto_approve_updates?.[l]} onChange={(e) => setTrustLevel('trust_level_auto_approve_updates', l, e.target.checked)} className="rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange" aria-label={`Auto-approve for level ${l}`} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-lsc-dark dark:text-lsc-cream">Create events</td>
                {trustLevels.map((l) => (
                  <td key={l} className="py-3 px-4 text-center">
                    <select value={String(localSettings.trust_level_create_events?.[l] ?? false)} onChange={(e) => {
                      const v = e.target.value
                      setTrustLevel('trust_level_create_events', l, v === 'true' ? true : v === 'false' ? false : v)
                    }} className="text-xs border border-lsc-border dark:border-earth-600 rounded px-2 py-1 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" aria-label={`Event creation for level ${l}`}>
                      <option value="false">No</option>
                      <option value="staff_approval">Staff Approval</option>
                      <option value="true">Yes</option>
                    </select>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Platform Toggles */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
        <h2 className="flex items-center gap-2 text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          <ToggleLeft className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Platform Toggles
        </h2>
        <div className="space-y-4">
          {boolToggles.map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{label}</p>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">{desc}</p>
              </div>
              <button onClick={() => setSetting(key, !localSettings[key])} className={clsx('relative inline-flex h-6 w-11 items-center rounded-full transition-colors', localSettings[key] ? 'bg-lsc-orange' : 'bg-lsc-dark/20 dark:bg-earth-600')} role="switch" aria-checked={!!localSettings[key]} aria-label={label}>
                <span className={clsx('inline-block h-4 w-4 transform rounded-full bg-white transition-transform', localSettings[key] ? 'translate-x-6' : 'translate-x-1')} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Content Settings */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
        <h2 className="flex items-center gap-2 text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          <FileText className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Content Settings
        </h2>
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Max Update Body Length</label>
          <input type="number" value={localSettings.update_max_body_length || 500} onChange={(e) => setSetting('update_max_body_length', Number(e.target.value))} min={100} max={5000} className="w-32 border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">Characters allowed in author update body text.</p>
        </div>
      </section>

      {/* Section 4: Update Types */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
        <h2 className="flex items-center gap-2 text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          <Megaphone className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Author Update Types
        </h2>
        <div className="space-y-2 mb-4">
          {updateTypes?.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2 border-b border-lsc-border dark:border-earth-700 last:border-0">
              <div>
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t.label}</span>
                <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-2">({t.slug})</span>
                {t.description && <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/60">{t.description}</p>}
              </div>
              <button onClick={() => toggleUpdateTypeMutation.mutate({ id: t.id, is_active: !t.is_active })} className={clsx('text-xs px-3 py-1 rounded-full font-medium', t.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300')}>
                {t.is_active ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={newUpdateSlug} onChange={(e) => setNewUpdateSlug(e.target.value)} placeholder={t('placeholder.staffEditorialManager.slug')} className="flex-1 text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-1.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
          <input value={newUpdateLabel} onChange={(e) => setNewUpdateLabel(e.target.value)} placeholder={t('placeholder.staffEditorialManager.label')} className="flex-1 text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-1.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
          <button onClick={() => createUpdateTypeMutation.mutate()} disabled={!newUpdateSlug || !newUpdateLabel} className="flex items-center gap-1 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-lg disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
      </section>

      {/* Section 5: Reaction Types */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
        <h2 className="flex items-center gap-2 text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          <Heart className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Reaction Types
        </h2>
        <div className="space-y-2 mb-4">
          {(localSettings.reaction_types || []).map((r: { slug: string; label: string }) => (
            <div key={r.slug} className="flex items-center justify-between py-2 border-b border-lsc-border dark:border-earth-700 last:border-0">
              <div>
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{r.label}</span>
                <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-2">({r.slug})</span>
              </div>
              <button onClick={() => removeReaction(r.slug)} className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded" aria-label={`Remove ${r.label}`}>
                <Trash2 className="w-4 h-4 text-red-500" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={newReactionSlug} onChange={(e) => setNewReactionSlug(e.target.value)} placeholder={t('placeholder.staffEditorialManager.slug')} className="flex-1 text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-1.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
          <input value={newReactionLabel} onChange={(e) => setNewReactionLabel(e.target.value)} placeholder={t('placeholder.staffEditorialManager.label')} className="flex-1 text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-1.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
          <button onClick={addReaction} disabled={!newReactionSlug || !newReactionLabel} className="flex items-center gap-1 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-lg disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">Changes to reaction types require saving above.</p>
      </section>

      {/* Demand & Card Thresholds */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6">
        <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-lsc-orange" />
          Demand &amp; Card Thresholds
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Configure when demand badges appear and when the digital access card purchase unlocks.
          Thresholds are holds-to-copies ratios (e.g., 5 means 5 holds per copy).
        </p>

        <div className="space-y-4">
          {/* Enable toggle */}
          <label className="flex items-center justify-between">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Enable demand indicators</span>
            <button
              type="button"
              role="switch"
              aria-checked={localSettings.buy_now_trigger?.enabled ?? true}
              onClick={() => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                enabled: !(localSettings.buy_now_trigger?.enabled ?? true),
              })}
              className={clsx(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                (localSettings.buy_now_trigger?.enabled ?? true)
                  ? 'bg-lsc-orange'
                  : 'bg-lsc-dark/20 dark:bg-lsc-cream/20'
              )}
            >
              <span className={clsx(
                'inline-block h-4 w-4 rounded-full bg-white transition-transform',
                (localSettings.buy_now_trigger?.enabled ?? true) ? 'translate-x-6' : 'translate-x-1'
              )} />
            </button>
          </label>

          {/* Growing interest threshold */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              &ldquo;Growing interest&rdquo; threshold (holds:copies ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.growing_threshold ?? 5}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                growing_threshold: parseInt(e.target.value) || 5,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* High demand threshold */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              &ldquo;High demand&rdquo; threshold (holds:copies ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.high_threshold ?? 10}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                high_threshold: parseInt(e.target.value) || 10,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Card unlock threshold */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Card unlock threshold (holds:copies ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.min_holds_ratio ?? 15}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                min_holds_ratio: parseInt(e.target.value) || 15,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Min absolute holds */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Minimum absolute holds (regardless of ratio)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={localSettings.buy_now_trigger?.min_absolute_holds ?? 3}
              onChange={(e) => setSetting('buy_now_trigger', {
                ...(localSettings.buy_now_trigger || {}),
                min_absolute_holds: parseInt(e.target.value) || 3,
              })}
              className="w-24 px-3 py-2 rounded-lg border border-lsc-dark/20 dark:border-lsc-cream/20 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
        </div>
      </section>
    </div>
  </StaffLayout>
  )
}
