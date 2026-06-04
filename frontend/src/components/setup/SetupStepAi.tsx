/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { PlanAi } from '@/lib/setup-plan'

interface Props { value: PlanAi; onChange: (v: PlanAi) => void }

const MODELS = ['qwen2.5:0.5b', 'llama3.2:1b', 'llama3.1']

export default function SetupStepAi({ value, onChange }: Props): React.ReactElement {
  return (
    <div className="space-y-6">
      <p className="text-sm text-earth-600 dark:text-earth-400">
        These preferences are recorded in your plan. AI chat is limited on current hardware,
        so they apply once a capable model is available. Your choices are saved either way.
      </p>
      <div>
        <label htmlFor="ai-model" className="block text-sm font-medium mb-1">Model</label>
        <select id="ai-model" value={value.model}
          onChange={(e) => onChange({ ...value, model: e.target.value })}
          className="border px-3 py-2 rounded-lg">
          {MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="ai-temp" className="block text-sm font-medium mb-1">
          Temperature: {value.temperature.toFixed(1)}
        </label>
        <input id="ai-temp" type="range" min={0} max={1} step={0.1} value={value.temperature}
          onChange={(e) => onChange({ ...value, temperature: Number(e.target.value) })} />
      </div>
      <div>
        <label htmlFor="ai-prompt" className="block text-sm font-medium mb-1">System prompt</label>
        <textarea id="ai-prompt" rows={4} value={value.system_prompt}
          onChange={(e) => onChange({ ...value, system_prompt: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg"
          placeholder="How should the assistant talk to your staff?" />
      </div>
    </div>
  )
}
