/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/** Where a number came from, as picked by the person filling in the page. */
export const BASES = ['estimate', 'records', 'ruleText', 'assumption'] as const
export type Basis = (typeof BASES)[number]

export const STATUSES = ['notStated', 'inEffect', 'passed', 'proposed'] as const
export type RequirementStatus = (typeof STATUSES)[number]

/** Row limits that keep the printed page to about one letter-size sheet. */
export const LIMITS = { services: 8, tasks: 8, programs: 3, results: 3 } as const

export interface NumberInput {
  value: number | null
  basis: Basis
}

/** A figure the page worked out, with the labels of the inputs behind it. */
export interface CalculatedNumber {
  value: number
  basis: 'calculated'
  from: Basis[]
}

export interface Service {
  id: string
  name: string
  /** Hours a week now. */
  hours: NumberInput
  /** Hours a week the requirement takes from this service, or gives back. Never negative. */
  moved: NumberInput
  /** True while `moved` still holds what the spread button put there. */
  movedBySpread: boolean
  /** Checked in the short version as a service that would get less time. */
  picked: boolean
}

export interface Task {
  id: string
  name: string
  hoursEach: NumberInput
  timesPerYear: NumberInput
  savesTime: boolean
}

export interface ProgramResult {
  id: string
  statement: string
  percent: number | null
}

export interface Program {
  id: string
  name: string
  survey: string
  responses: number | null
  results: ProgramResult[]
}

export interface Worksheet {
  /** True once someone opens the detailed version. */
  detailed: boolean
  /** A service typed into the short version's "Something else". */
  otherPick: string
  library: { name: string; preparedBy: string; date: string }
  totalWeeklyHours: NumberInput
  services: Service[]
  requirement: { name: string; description: string; source: string; status: RequirementStatus }
  tasks: Task[]
  hourlyCost: NumberInput
  /** Hours a full-time person actually works in a year. */
  fullTimeHours: NumberInput
  programs: Program[]
}

/** 'none' means no task row is complete yet. */
export type Direction = 'none' | 'nearZero' | 'adds' | 'returns'

export interface ServiceResult {
  id: string
  after: CalculatedNumber | null
  percentChange: CalculatedNumber | null
  /** Hours a week needed beyond what this service has. */
  shortfall: number
}

export interface WorksheetResult {
  direction: Direction
  annualHours: CalculatedNumber | null
  weeklyHours: CalculatedNumber | null
  /** Ids of tasks that were started but are missing a number, so they aren't counted. */
  uncountedTasks: string[]
  services: ServiceResult[]
  /** Weekly hours still to assign to services; negative when too many are assigned. */
  allocationGap: number
  /** Staff hours no service accounts for; negative when services add up to more than the total. */
  notAssigned: number | null
  annualCost: CalculatedNumber | null
  fullTimeEquivalent: CalculatedNumber | null
}
