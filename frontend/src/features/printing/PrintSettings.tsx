/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { t } from '@/i18n'

interface PrintSettingsProps {
  settings: {
    copies: number
    color_mode: string
    paper_size: string
    double_sided: boolean
    page_range: string
  }
  onChange: (settings: PrintSettingsProps['settings']) => void
  costEstimate?: { total: number; cost_per_page: number } | null
}

export function PrintSettings({ settings, onChange, costEstimate }: PrintSettingsProps) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Print Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Copies</label>
            <input
              type="number"
              min="1"
              max="100"
              value={settings.copies}
              onChange={(e) => onChange({ ...settings, copies: parseInt(e.target.value) || 1 })}
              className="w-full p-2 border border-lsc-border dark:border-earth-700 rounded bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Color</label>
            <select
              value={settings.color_mode}
              onChange={(e) => onChange({ ...settings, color_mode: e.target.value })}
              className="w-full p-2 border border-lsc-border dark:border-earth-700 rounded bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="blackwhite">Black & White</option>
              <option value="color">Color</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Paper Size</label>
            <select
              value={settings.paper_size}
              onChange={(e) => onChange({ ...settings, paper_size: e.target.value })}
              className="w-full p-2 border border-lsc-border dark:border-earth-700 rounded bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="letter">Letter</option>
              <option value="legal">Legal</option>
              <option value="a4">A4</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="double-sided"
              checked={settings.double_sided}
              onChange={(e) => onChange({ ...settings, double_sided: e.target.checked })}
            />
            <label htmlFor="double-sided" className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Double-sided</label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Page Range (optional)</label>
          <input
            type="text"
            placeholder={t('placeholder.common.eg1581012')}
            value={settings.page_range}
            onChange={(e) => onChange({ ...settings, page_range: e.target.value })}
            className="w-full p-2 border border-lsc-border dark:border-earth-700 rounded bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          />
        </div>

        {costEstimate && (
          <div className="bg-earth-50 dark:bg-earth-800 p-3 rounded-lg">
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Estimated Cost</div>
            <div className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">${costEstimate.total.toFixed(2)}</div>
            <div className="text-xs text-earth-600 dark:text-earth-400">
              ${costEstimate.cost_per_page.toFixed(2)} per page
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
