/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { BASES } from './types'
import type { Basis, CalculatedNumber, Direction, NumberInput, Service, ServiceResult, Task, Worksheet, WorksheetResult } from './types'

const WEEKS_PER_YEAR = 52
/** Half an hour a week. Below this, the page says so instead of showing a breakdown. */
const NEAR_ZERO_ANNUAL_HOURS = 26
/** Gaps smaller than this are rounding, not hours someone forgot. */
const GAP_TOLERANCE = 0.05

type Filled = NumberInput & { value: number }

const isFilled = (input: NumberInput): input is Filled => input.value !== null

const calculated = (value: number, bases: Basis[]): CalculatedNumber => ({
  value,
  basis: 'calculated',
  from: BASES.filter((b) => bases.includes(b)),
})

const sum = (values: number[]): number => values.reduce((total, v) => total + v, 0)

const withoutDust = (gap: number): number => (Math.abs(gap) < GAP_TOLERANCE ? 0 : gap)

const isComplete = (task: Task): boolean => isFilled(task.hoursEach) && isFilled(task.timesPerYear)

/** Has a name or one number, unlike the blank row the page starts with. */
const isStarted = (task: Task): boolean =>
  task.name.trim() !== '' || isFilled(task.hoursEach) || isFilled(task.timesPerYear)

function annualHoursOf(tasks: Task[]): CalculatedNumber | null {
  const complete = tasks.filter(isComplete)
  if (complete.length === 0) return null
  const hours = complete.map((task) => {
    const size = (task.hoursEach.value ?? 0) * (task.timesPerYear.value ?? 0)
    return task.savesTime ? -size : size
  })
  return calculated(
    sum(hours),
    complete.flatMap((task) => [task.hoursEach.basis, task.timesPerYear.basis]),
  )
}

function directionOf(annualHours: CalculatedNumber | null): Direction {
  if (annualHours === null) return 'none'
  if (Math.abs(annualHours.value) < NEAR_ZERO_ANNUAL_HOURS) return 'nearZero'
  return annualHours.value > 0 ? 'adds' : 'returns'
}

function serviceResult(service: Service, returnsTime: boolean): ServiceResult {
  const { hours, moved } = service
  if (!isFilled(hours) || !isFilled(moved)) {
    return { id: service.id, after: null, percentChange: null, shortfall: 0 }
  }
  const bases = [hours.basis, moved.basis]
  const after = returnsTime ? hours.value + moved.value : Math.max(0, hours.value - moved.value)
  return {
    id: service.id,
    after: calculated(after, bases),
    percentChange: hours.value > 0 ? calculated(((after - hours.value) / hours.value) * 100, bases) : null,
    shortfall: returnsTime ? 0 : Math.max(0, withoutDust(moved.value - hours.value)),
  }
}

export function calculate(worksheet: Worksheet): WorksheetResult {
  const { services, tasks, totalWeeklyHours, hourlyCost, fullTimeHours } = worksheet
  const annualHours = annualHoursOf(tasks)
  const weeklyHours = annualHours && calculated(annualHours.value / WEEKS_PER_YEAR, annualHours.from)
  const returnsTime = annualHours !== null && annualHours.value < 0
  const size = Math.abs(annualHours?.value ?? 0)

  return {
    direction: directionOf(annualHours),
    annualHours,
    weeklyHours,
    uncountedTasks: tasks.filter((task) => isStarted(task) && !isComplete(task)).map((task) => task.id),
    services: services.map((service) => serviceResult(service, returnsTime)),
    allocationGap: withoutDust(size / WEEKS_PER_YEAR - sum(services.map((s) => s.moved.value ?? 0))),
    notAssigned: isFilled(totalWeeklyHours)
      ? withoutDust(totalWeeklyHours.value - sum(services.map((s) => s.hours.value ?? 0)))
      : null,
    annualCost:
      annualHours && isFilled(hourlyCost)
        ? calculated(size * hourlyCost.value, [...annualHours.from, hourlyCost.basis])
        : null,
    fullTimeEquivalent:
      annualHours && isFilled(fullTimeHours) && fullTimeHours.value > 0
        ? calculated(size / fullTimeHours.value, [...annualHours.from, fullTimeHours.basis])
        : null,
  }
}

/** Fill each service's moved hours by its share of current hours. */
export function spreadInProportion(worksheet: Worksheet): Worksheet {
  const weekly = Math.abs(calculate(worksheet).weeklyHours?.value ?? 0)
  const total = sum(worksheet.services.map((s) => s.hours.value ?? 0))
  if (weekly === 0 || total === 0) return worksheet
  return {
    ...worksheet,
    services: worksheet.services.map((service) =>
      service.hours.value === null
        ? { ...service, moved: { value: null, basis: 'estimate' }, movedBySpread: false }
        : {
            ...service,
            moved: { value: (weekly * service.hours.value) / total, basis: 'assumption' },
            movedBySpread: true,
          },
    ),
  }
}
