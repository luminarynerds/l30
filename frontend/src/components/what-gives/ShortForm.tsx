/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { NumberInput, Worksheet } from '@/lib/whatGives/types'
import { newTask } from '@/lib/whatGives/worksheet'
import { AmountField, HELP, TextField } from './fields'
import type { WorksheetText } from './useWorksheetText'

interface ShortFormProps {
  worksheet: Worksheet
  update: (change: (current: Worksheet) => Worksheet) => void
  text: WorksheetText
}

/** Four answers, enough for a page to print. Edits the same worksheet as the detailed version. */
export function ShortForm({ worksheet, update, text }: ShortFormProps) {
  const { requirement, services, tasks } = worksheet
  const hasExactHours = services.some((s) => s.hours.value !== null || s.moved.value !== null)

  const editFirstTask = (field: 'hoursEach' | 'timesPerYear', value: NumberInput['value']) =>
    update((w) => {
      const [first = newTask(), ...rest] = w.tasks
      return { ...w, tasks: [{ ...first, [field]: { ...first[field], value } }, ...rest] }
    })

  return (
    <div className="space-y-6">
      <TextField
        label={text('short.name')}
        value={requirement.name}
        onChange={(name) => update((w) => ({ ...w, requirement: { ...w.requirement, name } }))}
      />
      <div className="grid items-start gap-6 sm:grid-cols-2">
        <AmountField
          label={text('short.hoursEach')}
          value={tasks[0]?.hoursEach.value ?? null}
          error={text('numberError')}
          onChange={(value) => editFirstTask('hoursEach', value)}
        />
        <AmountField
          label={text('short.timesPerYear')}
          help={text('short.timesHelp')}
          value={tasks[0]?.timesPerYear.value ?? null}
          error={text('numberError')}
          onChange={(value) => editFirstTask('timesPerYear', value)}
        />
      </div>
      {tasks.length > 1 && <p className={HELP}>{text('short.moreTasks', { count: tasks.length - 1 })}</p>}
      {hasExactHours ? (
        <p className={HELP}>{text('short.exactHours')}</p>
      ) : (
        <fieldset>
          <legend className="mb-1.5 block text-sm font-semibold text-earth-700 dark:text-lsc-cream">
            {text('short.services')}
          </legend>
          <div className="grid gap-x-6 sm:grid-cols-2">
            {services
              .filter((service) => service.name.trim())
              .map((service) => (
                <label
                  key={service.id}
                  className="flex min-h-[44px] items-center gap-3 text-base text-earth-700 dark:text-lsc-cream"
                >
                  <input
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-lsc-rose"
                    checked={service.picked}
                    onChange={(e) => {
                      const picked = e.target.checked
                      update((w) => ({
                        ...w,
                        services: w.services.map((s) => (s.id === service.id ? { ...s, picked } : s)),
                      }))
                    }}
                  />
                  {service.name}
                </label>
              ))}
          </div>
          <div className="mt-3">
            <TextField
              label={text('short.other')}
              value={worksheet.otherPick}
              maxLength={60}
              onChange={(otherPick) => update((w) => ({ ...w, otherPick }))}
            />
          </div>
        </fieldset>
      )}
    </div>
  )
}
