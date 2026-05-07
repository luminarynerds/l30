/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Sparkles, Save, Loader2 } from "lucide-react"
import { SectionCard, Label, InputField, TextArea, PrimaryButton } from "./ai-settings-primitives"
import type { OllamaStatus } from "./types"

interface ConfigTabProps {
  briefConfig: Record<string, unknown>
  setBriefConfig: (cfg: Record<string, unknown>) => void
  ollamaStatus: OllamaStatus | null
  saving: boolean
  onSaveConfig: (key: string, value: Record<string, unknown>) => void
}

export function ConfigTab({
  briefConfig,
  setBriefConfig,
  ollamaStatus,
  saving,
  onSaveConfig,
}: ConfigTabProps) {
  return (
    <div className="space-y-6">
      <SectionCard>
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-lsc-orange" /> Meeting Brief Configuration
        </h3>
        <div className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="ai-model-select">Model</Label>
              <select
                id="ai-model-select"
                value={String(briefConfig.model || "")}
                onChange={(e) => setBriefConfig({ ...briefConfig, model: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-100"
              >
                {ollamaStatus?.models?.map((m) => (<option key={m.name} value={m.name}>{m.name}</option>))}
                <option value="llama3.2:3b">llama3.2:3b (default)</option>
              </select>
            </div>
            <div>
              <Label>Temperature ({Number(briefConfig.temperature || 0.7)})</Label>
              <input type="range" min="0" max="1" step="0.1" value={Number(briefConfig.temperature || 0.7)}
                onChange={(e) => setBriefConfig({ ...briefConfig, temperature: parseFloat(e.target.value) })} className="w-full" />
            </div>
            <div>
              <Label>Max Tokens</Label>
              <InputField type="number" value={Number(briefConfig.max_tokens || 2000)}
                onChange={(e) => setBriefConfig({ ...briefConfig, max_tokens: parseInt(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>System Prompt</Label>
            <TextArea value={String(briefConfig.system_prompt || "")} onChange={(e) => setBriefConfig({ ...briefConfig, system_prompt: e.target.value })} rows={3} />
          </div>
          <div>
            <Label>Brief Prompt Template</Label>
            <TextArea value={String(briefConfig.brief_prompt_template || "")} onChange={(e) => setBriefConfig({ ...briefConfig, brief_prompt_template: e.target.value })} rows={5} className="font-mono text-sm" />
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              Available placeholders: {"{title}"}, {"{meeting_type}"}, {"{date}"}, {"{description}"}, {"{agenda_items}"}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={briefConfig.enabled !== false} onChange={(e) => setBriefConfig({ ...briefConfig, enabled: e.target.checked })} className="rounded" />
            Enable AI brief generation
          </label>
          <PrimaryButton onClick={() => onSaveConfig("meeting_brief", briefConfig)} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
            Save Configuration
          </PrimaryButton>
        </div>
      </SectionCard>
    </div>
  )
}
