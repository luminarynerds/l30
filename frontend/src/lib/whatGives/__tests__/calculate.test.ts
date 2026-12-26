/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { calculate, spreadInProportion } from '../calculate'
import type { Basis, NumberInput, Service, Task, Worksheet } from '../types'
import { blankWorksheet } from '../worksheet'

const num = (value: number | null, basis: Basis = 'estimate'): NumberInput => ({ value, basis })
const service = (id: string, hours: number | null, moved: number | null = null): Service => ({
  id,
  name: id,
  hours: num(hours),
  moved: num(moved),
  movedBySpread: false,
  picked: false,
})
const task = (hoursEach: number | null, timesPerYear: number | null, savesTime = false): Task => ({
  id: `${hoursEach}-${timesPerYear}-${savesTime}`,
  name: 'task',
  hoursEach: num(hoursEach),
  timesPerYear: num(timesPerYear, 'ruleText'),
  savesTime,
})
const sheet = (over: Partial<Worksheet>): Worksheet => ({ ...blankWorksheet(), services: [], tasks: [], ...over })

describe('calculate', () => {
  it('adds up yearly hours and averages them over 52 weeks', () => {
    const r = calculate(sheet({ tasks: [task(6, 26), task(13, 4)] }))
    expect(r.annualHours?.value).toBe(208)
    expect(r.weeklyHours?.value).toBe(4)
    expect(r.direction).toBe('adds')
  })

  it('has no yearly figure until a task row is complete', () => {
    const r = calculate(sheet({ tasks: [task(6, null), task(null, 4)] }))
    expect(r.annualHours).toBeNull()
    expect(r.weeklyHours).toBeNull()
    expect(r.direction).toBe('none')
    expect(r.uncountedTasks).toHaveLength(2)
  })

  it('counts rows that save time as negative', () => {
    const r = calculate(sheet({ tasks: [task(1, 52), task(3, 52, true)] }))
    expect(r.annualHours?.value).toBe(-104)
    expect(r.direction).toBe('returns')
  })

  it('treats under 26 hours a year, either way, as near zero', () => {
    expect(calculate(sheet({ tasks: [task(25.9, 1)] })).direction).toBe('nearZero')
    expect(calculate(sheet({ tasks: [task(25.9, 1, true)] })).direction).toBe('nearZero')
    expect(calculate(sheet({ tasks: [task(26, 1)] })).direction).toBe('adds')
    expect(calculate(sheet({ tasks: [task(26, 1, true)] })).direction).toBe('returns')
  })

  it('shows hours after and percent change for each service', () => {
    const r = calculate(sheet({ services: [service('Programs', 20, 3)], tasks: [task(3, 52)] }))
    expect(r.services[0]?.after?.value).toBe(17)
    expect(r.services[0]?.percentChange?.value).toBe(-15)
    expect(r.services[0]?.shortfall).toBe(0)
  })

  it('adds hours back when the requirement saves time', () => {
    const r = calculate(sheet({ services: [service('Programs', 20, 3)], tasks: [task(3, 52, true)] }))
    expect(r.services[0]?.after?.value).toBe(23)
    expect(r.services[0]?.percentChange?.value).toBe(15)
  })

  it('shows a shortfall, never negative hours', () => {
    const r = calculate(sheet({ services: [service('Outreach', 2, 5)], tasks: [task(5, 52)] }))
    expect(r.services[0]?.after?.value).toBe(0)
    expect(r.services[0]?.shortfall).toBe(3)
    expect(r.services[0]?.percentChange?.value).toBe(-100)
  })

  it('leaves out percent change when a service has no hours now', () => {
    const r = calculate(sheet({ services: [service('New', 0, 1)], tasks: [task(1, 52)] }))
    expect(r.services[0]?.percentChange).toBeNull()
    expect(r.services[0]?.shortfall).toBe(1)
  })

  it('reports hours not yet assigned, and ignores rounding dust', () => {
    const base = { tasks: [task(4, 52)] }
    expect(calculate(sheet({ ...base, services: [service('A', 20, 1)] })).allocationGap).toBe(3)
    expect(calculate(sheet({ ...base, services: [service('A', 20, 4.0001)] })).allocationGap).toBe(0)
    expect(calculate(sheet({ ...base, services: [service('A', 20, 6)] })).allocationGap).toBe(-2)
  })

  it('reports staff hours that no service accounts for', () => {
    const services = [service('A', 60), service('B', 40)]
    expect(calculate(sheet({ totalWeeklyHours: num(120), services })).notAssigned).toBe(20)
    expect(calculate(sheet({ totalWeeklyHours: num(90), services })).notAssigned).toBe(-10)
    expect(calculate(sheet({ services })).notAssigned).toBeNull()
  })

  it('leaves out cost and full-time figures when their inputs are blank', () => {
    const r = calculate(sheet({ tasks: [task(4, 52)] }))
    expect(r.annualCost).toBeNull()
    expect(r.fullTimeEquivalent).toBeNull()
  })

  it('works out cost and full-time share, and never divides by zero', () => {
    const base = { tasks: [task(4, 52)], hourlyCost: num(32) }
    const r = calculate(sheet({ ...base, fullTimeHours: num(1664) }))
    expect(r.annualCost?.value).toBe(6656)
    expect(r.fullTimeEquivalent?.value).toBe(0.125)
    expect(calculate(sheet({ ...base, fullTimeHours: num(0) })).fullTimeEquivalent).toBeNull()
  })

  it('shows the value of returned time as a positive figure', () => {
    const r = calculate(sheet({ tasks: [task(4, 52, true)], hourlyCost: num(32), fullTimeHours: num(1664) }))
    expect(r.annualCost?.value).toBe(6656)
    expect(r.fullTimeEquivalent?.value).toBe(0.125)
  })

  it('lists the labels each calculated figure depends on, once each', () => {
    const r = calculate(sheet({ tasks: [task(4, 52), task(1, 12)], hourlyCost: num(32, 'records') }))
    expect(r.annualHours?.basis).toBe('calculated')
    expect(r.annualHours?.from).toEqual(['estimate', 'ruleText'])
    expect(r.annualCost?.from).toEqual(['estimate', 'records', 'ruleText'])
  })
})

describe('spreadInProportion', () => {
  it('splits the weekly hours by each service share and marks them as assumptions', () => {
    const w = spreadInProportion(sheet({ services: [service('A', 60), service('B', 20)], tasks: [task(4, 52)] }))
    expect(w.services.map((s) => s.moved)).toEqual([num(3, 'assumption'), num(1, 'assumption')])
    expect(calculate(w).allocationGap).toBe(0)
  })

  it('spreads returned hours the same way, as positive numbers', () => {
    const w = spreadInProportion(sheet({ services: [service('A', 60), service('B', 20)], tasks: [task(4, 52, true)] }))
    expect(w.services.map((s) => s.moved.value)).toEqual([3, 1])
  })

  it('changes nothing when there are no hours to spread, or nowhere to put them', () => {
    const noHours = sheet({ services: [service('A', 60)] })
    expect(spreadInProportion(noHours)).toEqual(noHours)
    const nowhere = sheet({ services: [service('A', 0)], tasks: [task(4, 52)] })
    expect(spreadInProportion(nowhere)).toEqual(nowhere)
  })
})
