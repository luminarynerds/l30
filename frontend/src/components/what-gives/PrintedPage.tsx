/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { ReactNode } from 'react'
import { formatLongDate, formatNumber, type Language } from '@/i18n'
import { BASES, type Basis, type CalculatedNumber, type Program, type Worksheet, type WorksheetResult } from '@/lib/whatGives/types'
import { hoursParams, type WorksheetText } from './useWorksheetText'

/** L30's existing privacy floor: percentages from fewer responses carry a note. */
const SMALL_SAMPLE = 11

/**
 * The preview is what prints. While it is on the page, printing hides everything
 * except the sheet and its ancestors, and the ancestors lose their own spacing.
 */
const PRINT_CSS = `
.wg-sheet { background: #fff; color: #1e1a24; color-scheme: light; }
.wg-sheet :is(h3, h4, p, th, td, li, dt, dd) { color: inherit; }
.wg-sheet a { color: inherit; }
@media print {
  @page { size: letter; margin: 0.5in 0.6in; }
  html, body {
    background: #fff !important; height: auto !important; min-height: 0 !important;
    margin: 0 !important; padding: 0 !important;
  }
  :has(.wg-sheet)::before, :has(.wg-sheet)::after { content: none !important; }
  body *:not(:has(.wg-sheet), .wg-sheet, .wg-sheet *) { display: none !important; }
  body *:has(.wg-sheet) {
    display: block !important; position: static !important; overflow: visible !important;
    width: auto !important; max-width: none !important; min-height: 0 !important; height: auto !important;
    margin: 0 !important; padding: 0 !important; border: 0 !important;
    background: none !important; box-shadow: none !important; transform: none !important; filter: none !important;
  }
  .wg-sheet { border: 0 !important; box-shadow: none !important; padding: 0 !important; max-width: none !important; font-size: 10.5pt; line-height: 1.35; }
  .wg-sheet h3 { font-size: 17pt; }
  .wg-sheet h4 { font-size: 12.5pt; }
  .wg-sheet .wg-headline { font-size: 14pt; }
  .wg-sheet .wg-small { font-size: 10pt; }
  .wg-sheet .wg-section { margin-top: 9pt; }
  .wg-sheet .wg-services { font-size: 10.5pt; }
  .wg-sheet .wg-services :is(th, td) { padding-block: 2.5pt; }
  .wg-sheet h3, .wg-sheet h4 { break-after: avoid; }
  .wg-sheet .wg-services tr, .wg-sheet li { break-inside: avoid; }
}
`

/** Shown once there is a total, so `result.direction` is never 'none' here. */
interface PrintedPageProps {
  worksheet: Worksheet
  result: WorksheetResult
  text: WorksheetText
  language: Language
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="wg-section mt-6">
      <h4 className="font-serif text-xl">{title}</h4>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  )
}

function longDate(isoDate: string, language: Language): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return year && month && day ? formatLongDate(new Date(year, month - 1, day), language) : ''
}

export function PrintedPage({ worksheet, result, text, language }: PrintedPageProps) {
  const { library, requirement } = worksheet
  const returns = result.direction === 'returns'
  const isFuture = requirement.status !== 'inEffect'
  const hasBreakdown = result.direction === 'adds' || returns
  const hours = (value: number) => formatNumber(value, language, { maximumFractionDigits: 1 })
  /** Typed numbers print as typed, not rounded. */
  const exact = (value: number) => formatNumber(value, language, { maximumFractionDigits: 6 })
  const whole = (value: number) => formatNumber(value, language, { maximumFractionDigits: 0 })
  const origin = [
    requirement.source.trim(),
    requirement.status !== 'notStated' && text(`status.${requirement.status}`),
  ].filter(Boolean)
  const byline = [
    library.name,
    library.preparedBy && text('page.preparedBy', { name: library.preparedBy }),
    longDate(library.date, language),
  ].filter(Boolean)

  const services = worksheet.services
    .map((service, i) => ({
      service,
      name: service.name.trim() || text('services.unnamed', { number: i + 1 }),
      outcome: result.services[i],
    }))
    .filter(({ service }) => service.hours.value !== null || service.moved.value !== null)
  // Used until someone enters hours for a service in the detailed version.
  const picks = [
    ...worksheet.services.filter((s) => s.picked).map((s) => s.name.trim()),
    worksheet.otherPick.trim(),
  ].filter(Boolean)
  const servicesHeading = text(returns ? 'page.hoursTo' : isFuture ? 'page.hoursFromFuture' : 'page.hoursFrom')
  // Once every hour is assigned, a service left blank is one that doesn't change.
  const allAssigned = result.allocationGap === 0
  const programs = worksheet.programs.filter((p) => p.name.trim() || p.results.some((r) => r.statement.trim()))

  const headline = (): string => {
    const tense = isFuture ? 'future' : 'now'
    if (result.direction === 'nearZero') return text(`page.nearZero.${tense}`)
    return text(`page.${returns ? 'returns' : 'adds'}.${tense}`, {
      annual: whole(Math.abs(result.annualHours?.value ?? 0)),
      weekly: hours(Math.abs(result.weeklyHours?.value ?? 0)),
    })
  }

  const signed = (difference: number): string => {
    const direction = difference > 0 ? 'up' : 'down'
    const { count, hours: size } = hoursParams(difference, language)
    if (count === 0) return text(`page.tiny.${direction}`)
    return text('page.changeHours', { count, change: `${difference > 0 ? '+' : '−'}${size}` })
  }
  const change = (before: number | null, after: number | null, moved: number | null, percent: number | null, shortfall: number): string => {
    if (shortfall > 0) return text('page.shortfall', hoursParams(shortfall, language))
    if (before === null) return moved ? signed(returns ? moved : -moved) : text('page.notEntered')
    if (after === null) return text('page.notEntered')
    if (after === before) return text('page.noChange')
    const amount = signed(after - before)
    if (percent === null) return amount
    const size = Math.round(Math.abs(percent))
    const share = size === 0 ? text('page.underOnePercent') : `${percent > 0 ? '+' : '−'}${whole(size)}%`
    return `${amount} (${share})`
  }
  const uncounted = worksheet.tasks.flatMap((task, i) =>
    result.uncountedTasks.includes(task.id) ? [task.name.trim() || text('tasks.unnamed', { number: i + 1 })] : [],
  )

  return (
    <>
      <style>{PRINT_CSS}</style>
      <article
        className="wg-sheet mx-auto max-w-[816px] rounded border border-earth-300 p-5 shadow-soft-md sm:p-12"
        aria-label={text('page.label')}
      >
        {/* A table only so that browsers repeat its head on a second printed page. */}
        <table role="presentation" className="w-full table-fixed">
          <thead>
            <tr>
              <td className="pb-3">
                <div className="border-b-2 border-earth-700 pb-2 break-words">
                <h3 className="font-serif text-3xl leading-tight">
                  {requirement.name.trim() || text('page.unnamedRequirement')}
                </h3>
                {origin.length > 0 && <p className="wg-small mt-1 text-sm">{origin.join(' · ')}</p>}
                {byline.length > 0 && <p className="wg-small text-sm">{byline.join(' · ')}</p>}
                </div>
              </td>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="break-words">
                {requirement.description.trim() && <p>{requirement.description}</p>}
                <p className="wg-headline mt-4 font-serif text-2xl leading-snug">{headline()}</p>
                {uncounted.length > 0 && (
                  <p className="mt-1">{text('page.uncounted', { tasks: uncounted.join(', ') })}</p>
                )}
                {hasBreakdown && (
                  <p className="wg-small mt-1 text-sm">{text(returns ? 'page.averagedReturns' : 'page.averaged')}</p>
                )}

                {hasBreakdown && services.length > 0 && (
                  <Section title={servicesHeading}>
                    <table className="wg-services w-full border-collapse text-left text-sm sm:text-base">
                      <thead>
                        <tr className="wg-small border-b border-earth-600 text-sm">
                          <th scope="col" className="py-1.5 pr-3 font-semibold">{text('page.service')}</th>
                          <th scope="col" className="py-1.5 pr-3 text-right font-semibold">{text('page.hoursNow')}</th>
                          <th scope="col" className="py-1.5 pr-3 text-right font-semibold">{text('page.hoursAfter')}</th>
                          <th scope="col" className="py-1.5 pl-3 font-semibold">{text('page.change')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.map(({ service, name, outcome }) => {
                          const before = service.hours.value
                          const after = outcome?.after?.value ?? (service.moved.value === null && allAssigned ? before : null)
                          return (
                            <tr key={service.id} className="border-b border-earth-200 align-top">
                              <th scope="row" className="py-1.5 pr-3 font-normal break-words">{name}</th>
                              <td className="py-1.5 pr-3 text-right font-mono">
                                {before === null ? text('page.notEntered') : exact(before)}
                              </td>
                              <td className="py-1.5 pr-3 text-right font-mono">
                                {after === null ? text('page.notEntered') : hours(after)}
                              </td>
                              <td className="py-1.5 pl-3">
                                {change(before, after, service.moved.value, outcome?.percentChange?.value ?? null, outcome?.shortfall ?? 0)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                    {result.allocationGap !== 0 && (
                      <p>
                        {text(result.allocationGap > 0 ? 'page.gapLeft' : 'page.gapOver', hoursParams(result.allocationGap, language))}
                      </p>
                    )}
                    {result.notAssigned !== null && result.notAssigned !== 0 && (
                      <p>
                        {text(result.notAssigned > 0 ? 'page.notAssigned' : 'page.overTotal', {
                          ...hoursParams(result.notAssigned, language),
                          total: exact(worksheet.totalWeeklyHours.value ?? 0),
                        })}
                      </p>
                    )}
                  </Section>
                )}

                {hasBreakdown && services.length === 0 && picks.length > 0 && (
                  <Section title={servicesHeading}>
                    <ul className="ml-5 list-disc">
                      {picks.map((pick, i) => (
                        <li key={i}>{pick}</li>
                      ))}
                    </ul>
                  </Section>
                )}

                {programs.length > 0 && (
                  <Section title={text('page.programs')}>
                    {programs.map((program) => (
                      <ProgramResults key={program.id} program={program} text={text} percent={exact} />
                    ))}
                  </Section>
                )}

                {hasBreakdown && (result.annualCost || result.fullTimeEquivalent) && (
                  <Section title={text(returns ? 'page.valueReturned' : 'page.toFund')}>
                    <p>
                      {result.annualCost &&
                        text('page.cost', {
                          amount: formatNumber(result.annualCost.value, language, {
                            style: 'currency',
                            currency: 'USD',
                            maximumFractionDigits: 0,
                          }),
                        })}{' '}
                      {result.fullTimeEquivalent &&
                        (result.fullTimeEquivalent.value < 0.01
                          ? text('page.fullTimeTiny')
                          : text('page.fullTime', {
                              share: formatNumber(result.fullTimeEquivalent.value, language, { maximumFractionDigits: 2 }),
                            }))}
                    </p>
                  </Section>
                )}

                  <Section title={text('page.basedOn')}>
                    <Sources {...{ worksheet, result, text, services, hasBreakdown, returns, language }} number={exact} />
                    <p className="wg-small text-sm">{text('page.notForecast')}</p>
                  </Section>
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </>
  )
}

function ProgramResults({ program, text, percent }: { program: Program; text: WorksheetText; percent: (n: number) => string }) {
  const { responses } = program
  const count = responses === null ? text('page.responsesMissing') : text('page.responses', { count: responses })
  const small = responses !== null && responses < SMALL_SAMPLE ? `, ${text('page.smallNumber')}` : ''
  const results = program.results.filter((r) => r.statement.trim())
  return (
    <div>
      <p>
        <strong>{program.name.trim() || text('programs.unnamed')}</strong>
        {` · ${program.survey.trim() || text('page.surveyMissing')}`}
      </p>
      {results.length > 0 && (
        <ul className="ml-5 list-disc">
          {results.map((r) => (
            <li key={r.id}>
              {r.statement}
              {r.percent !== null && (
                <>
                  {': '}
                  <span className="font-mono">{percent(r.percent)}%</span> ({count}
                  {small})
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface SourcesProps {
  worksheet: Worksheet
  result: WorksheetResult
  text: WorksheetText
  services: { service: Worksheet['services'][number]; name: string }[]
  hasBreakdown: boolean
  returns: boolean
  number: (value: number) => string
  language: Language
}

/** One line per label, listing the figures on the page that carry it. */
function Sources({ worksheet, result, text, services, hasBreakdown, returns, number, language }: SourcesProps) {
  const inputLines = (basis: Basis): string[] => {
    const lines = worksheet.tasks.flatMap((task, i) => {
      if (task.hoursEach.value === null || task.timesPerYear.value === null) return []
      const isOnlyTask = worksheet.tasks.length === 1
      const name = task.name.trim() || (isOnlyTask ? text('sources.thisWork') : text('tasks.unnamed', { number: i + 1 }))
      const label = task.savesTime ? text('sources.savesTime', { task: name }) : name
      // The page title already names a single unnamed task.
      const prefix = isOnlyTask && !task.name.trim() && !task.savesTime ? '' : `${label}: `
      return [
        task.hoursEach.basis === basis && `${prefix}${text('sources.hoursEach', { count: task.hoursEach.value, hours: number(task.hoursEach.value) })}`,
        task.timesPerYear.basis === basis && `${prefix}${text('sources.timesPerYear', { count: task.timesPerYear.value, times: number(task.timesPerYear.value) })}`,
      ]
    })
    if (hasBreakdown) {
      const named = (field: 'hours' | 'moved') => {
        const listed = services.filter(({ service }) => service[field].value !== null && service[field].basis === basis)
        if (listed.length > 1 && listed.length === services.length) return text('sources.everyService')
        return listed.map(({ name }) => name).join(', ')
      }
      const now = named('hours')
      const moved = named('moved')
      const { totalWeeklyHours, hourlyCost, fullTimeHours } = worksheet
      lines.push(
        now && text('sources.hoursNow', { services: now }),
        moved && text(returns ? 'sources.hoursReturned' : 'sources.hoursTaken', { services: moved }),
        result.notAssigned !== null && result.notAssigned !== 0 && totalWeeklyHours.basis === basis && text('sources.total'),
        result.annualCost !== null &&
          hourlyCost.basis === basis &&
          text('sources.hourlyCost', {
            amount: formatNumber(hourlyCost.value ?? 0, language, {
              style: 'currency',
              currency: 'USD',
              minimumFractionDigits: Number.isInteger(hourlyCost.value) ? 0 : 2,
            }),
          }),
        result.fullTimeEquivalent !== null &&
          fullTimeHours.basis === basis &&
          text('sources.fullTimeHours', { hours: number(fullTimeHours.value ?? 0) }),
      )
    }
    return lines.filter((line): line is string => Boolean(line))
  }

  // Services left blank print as "No change" once every hour is assigned, so their hours count here too.
  const afterBases = BASES.filter(
    (b) =>
      result.services.some((s) => s.after?.from.includes(b)) ||
      (result.allocationGap === 0 &&
        services.some(({ service }) => service.moved.value === null && service.hours.value !== null && service.hours.basis === b)),
  )
  const calculated: [string, Basis[]][] = [
    ['sources.staffHours', result.annualHours?.from ?? []],
    ['sources.cost', hasBreakdown ? basesOf(result.annualCost) : []],
    ['sources.fullTime', hasBreakdown ? basesOf(result.fullTimeEquivalent) : []],
    ['sources.hoursAfter', hasBreakdown ? afterBases : []],
  ]
  // Figures worked out from the same labels share one entry.
  const figuresByLabels = new Map<string, string[]>()
  for (const [key, bases] of calculated) {
    if (bases.length === 0) continue
    const labels = bases.map((b) => text(`basis.${b}`)).join(', ')
    figuresByLabels.set(labels, [...(figuresByLabels.get(labels) ?? []), text(key)])
  }
  const calculatedLines = [...figuresByLabels].map(([labels, figures]) =>
    text('sources.calculatedFrom', { figure: figures.join(', '), labels }),
  )

  const groups = [
    ...BASES.map((b) => ({ label: text(`basis.${b}`), lines: inputLines(b) })),
    { label: text('sources.calculated'), lines: calculatedLines },
  ].filter((g) => g.lines.length > 0)

  return (
    <ul className="wg-small space-y-1 text-sm">
      {groups.map((g) => (
        <li key={g.label}>
          <strong>{g.label}:</strong> {g.lines.join('; ')}.
        </li>
      ))}
    </ul>
  )
}

const basesOf = (figure: CalculatedNumber | null): Basis[] => figure?.from ?? []
