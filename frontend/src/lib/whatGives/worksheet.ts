/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { BASES, LIMITS, STATUSES } from './types'
import type { Basis, NumberInput, Program, Service, Task, Worksheet } from './types'

/** Raise this when the saved shape changes; older saves then open as a blank page. */
const SAVE_VERSION = 2

const empty = (basis: Basis): NumberInput => ({ value: null, basis })

let lastId = 0
/** Unique among rows made in this tab and rows restored from a save. */
const newId = (): string => `${Date.now().toString(36)}-${(lastId += 1)}`

export const newService = (name = ''): Service => ({
  id: newId(),
  name,
  hours: empty('estimate'),
  moved: empty('estimate'),
  movedBySpread: false,
  picked: false,
})

export const newTask = (): Task => ({
  id: newId(),
  name: '',
  hoursEach: empty('estimate'),
  timesPerYear: empty('estimate'),
  savesTime: false,
})

export const newProgram = (): Program => ({
  id: newId(),
  name: '',
  survey: '',
  responses: null,
  results: [{ id: newId(), statement: '', percent: null }],
})

export const newResult = (): Program['results'][number] => ({ id: newId(), statement: '', percent: null })

export const blankWorksheet = (serviceNames: string[] = [], date = ''): Worksheet => ({
  detailed: false,
  otherPick: '',
  library: { name: '', preparedBy: '', date },
  totalWeeklyHours: empty('records'),
  services: serviceNames.map((name) => newService(name)),
  requirement: { name: '', description: '', source: '', status: 'notStated' },
  tasks: [newTask()],
  hourlyCost: empty('estimate'),
  fullTimeHours: empty('estimate'),
  programs: [],
})

export const serializeWorksheet = (worksheet: Worksheet): string =>
  JSON.stringify({ version: SAVE_VERSION, worksheet })

type Check = (value: unknown) => boolean

const isText: Check = (v) => typeof v === 'string'
const isFlag: Check = (v) => typeof v === 'boolean'
const isAmount: Check = (v) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0)
const oneOf =
  (options: readonly string[]): Check =>
  (v) =>
    typeof v === 'string' && options.includes(v)
const shape =
  (fields: Record<string, Check>): Check =>
  (v) =>
    typeof v === 'object' &&
    v !== null &&
    Object.entries(fields).every(([key, check]) => check((v as Record<string, unknown>)[key]))
const listOf =
  (check: Check, max: number): Check =>
  (v) =>
    Array.isArray(v) && v.length <= max && v.every(check)

const isNumberInput = shape({ value: isAmount, basis: oneOf(BASES) })

const isWorksheet = shape({
  detailed: isFlag,
  otherPick: isText,
  library: shape({ name: isText, preparedBy: isText, date: isText }),
  totalWeeklyHours: isNumberInput,
  services: listOf(
    shape({ id: isText, name: isText, hours: isNumberInput, moved: isNumberInput, movedBySpread: isFlag, picked: isFlag }),
    LIMITS.services,
  ),
  requirement: shape({ name: isText, description: isText, source: isText, status: oneOf(STATUSES) }),
  tasks: listOf(
    shape({
      id: isText,
      name: isText,
      hoursEach: isNumberInput,
      timesPerYear: isNumberInput,
      savesTime: isFlag,
    }),
    LIMITS.tasks,
  ),
  hourlyCost: isNumberInput,
  fullTimeHours: isNumberInput,
  programs: listOf(
    shape({
      id: isText,
      name: isText,
      survey: isText,
      responses: isAmount,
      results: listOf(shape({ id: isText, statement: isText, percent: isAmount }), LIMITS.results),
    }),
    LIMITS.programs,
  ),
})

/** The saved worksheet, or null if there is none or it can't be trusted. */
export function parseSavedWorksheet(raw: string | null): Worksheet | null {
  if (!raw) return null
  try {
    const saved: unknown = JSON.parse(raw)
    const valid = shape({ version: (v) => v === SAVE_VERSION, worksheet: isWorksheet })(saved)
    return valid ? (saved as { worksheet: Worksheet }).worksheet : null
  } catch {
    return null
  }
}
