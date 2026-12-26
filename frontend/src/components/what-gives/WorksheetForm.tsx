/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Button } from '@/components/ui/Button'
import { formatNumber, type Language } from '@/i18n'
import { spreadInProportion } from '@/lib/whatGives/calculate'
import {
  LIMITS,
  STATUSES,
  type NumberInput,
  type Program,
  type RequirementStatus,
  type Service,
  type Task,
  type Worksheet,
  type WorksheetResult,
} from '@/lib/whatGives/types'
import { newProgram, newResult, newService, newTask } from '@/lib/whatGives/worksheet'
import { AmountField, HELP, NumberWithBasis, SelectField, Step, TextField, VISIBLE_IN_DARK } from './fields'
import { RowList } from './RowList'
import { hoursParams, type WorksheetText } from './useWorksheetText'

const OUTCOME_MEASUREMENT_URL = 'https://www.ala.org/pla/data/outcomemeasurement'
const NOTE = 'text-base font-medium text-earth-700 dark:text-lsc-cream'

interface WorksheetFormProps {
  worksheet: Worksheet
  result: WorksheetResult
  update: (change: (current: Worksheet) => Worksheet) => void
  text: WorksheetText
  language: Language
}

const editRow = <T extends { id: string }>(rows: T[], id: string, edit: Partial<T>): T[] =>
  rows.map((row) => (row.id === id ? { ...row, ...edit } : row))
const withoutRow = <T extends { id: string }>(rows: T[], id: string): T[] => rows.filter((row) => row.id !== id)

/** Typing over a number the spread button filled in makes it the director's estimate. */
function editMoved(service: Service, moved: NumberInput): Partial<Service> {
  const retyped = service.movedBySpread && moved.value !== service.moved.value
  return { moved: retyped ? { ...moved, basis: 'estimate' } : moved, movedBySpread: false }
}

export function WorksheetForm({ worksheet, result, update, text, language }: WorksheetFormProps) {
  const { library, requirement, services, tasks, programs } = worksheet
  const hours = (value: number) => formatNumber(Math.abs(value), language, { maximumFractionDigits: 1 })
  const returns = result.direction === 'returns'

  const editService = (id: string, edit: Partial<Service>) =>
    update((w) => ({ ...w, services: editRow(w.services, id, edit) }))
  const editTask = (id: string, edit: Partial<Task>) => update((w) => ({ ...w, tasks: editRow(w.tasks, id, edit) }))
  const editProgram = (id: string, edit: Partial<Program>) =>
    update((w) => ({ ...w, programs: editRow(w.programs, id, edit) }))
  const editLibrary = (edit: Partial<Worksheet['library']>) =>
    update((w) => ({ ...w, library: { ...w.library, ...edit } }))
  const editRequirement = (edit: Partial<Worksheet['requirement']>) =>
    update((w) => ({ ...w, requirement: { ...w.requirement, ...edit } }))

  const serviceName = (s: Service, i: number) => s.name.trim() || text('services.unnamed', { number: i + 1 })
  const taskName = (task: Task, i: number) => task.name.trim() || text('tasks.unnamed', { number: i + 1 })
  const programName = (p: Program, i: number) => p.name.trim() || text('programs.numbered', { number: i + 1 })

  const hoursSummary = (): string => {
    if (result.direction === 'none') return text('tasks.summaryEmpty')
    if (result.direction === 'nearZero') return text('page.nearZero.now')
    return text(returns ? 'tasks.summaryReturns' : 'tasks.summaryAdds', {
      annual: formatNumber(Math.abs(result.annualHours?.value ?? 0), language, { maximumFractionDigits: 0 }),
      weekly: hours(result.weeklyHours?.value ?? 0),
    })
  }
  const gapSummary = (): string => {
    if (result.allocationGap === 0) return text('allocate.done')
    return text(result.allocationGap > 0 ? 'allocate.left' : 'allocate.over', hoursParams(result.allocationGap, language))
  }

  return (
    <div className="space-y-6">
      <Step title={text('library.title')} intro={text('library.intro')}>
        <TextField label={text('library.name')} value={library.name} onChange={(name) => editLibrary({ name })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={text('library.preparedBy')}
            value={library.preparedBy}
            onChange={(preparedBy) => editLibrary({ preparedBy })}
          />
          <TextField label={text('library.date')} type="date" value={library.date} onChange={(date) => editLibrary({ date })} />
        </div>
      </Step>

      <Step title={text('services.title')} intro={text('services.intro')}>
        <NumberWithBasis
          text={text}
          label={text('services.total')}
          input={worksheet.totalWeeklyHours}
          onChange={(totalWeeklyHours) => update((w) => ({ ...w, totalWeeklyHours }))}
        />
        <RowList
          items={services}
          max={LIMITS.services}
          nameOf={serviceName}
          addLabel={text('services.add')}
          fullNote={text('services.full', { max: LIMITS.services })}
          removeLabel={text('remove')}
          onAdd={() => update((w) => ({ ...w, services: [...w.services, newService()] }))}
          onRemove={(id) => update((w) => ({ ...w, services: withoutRow(w.services, id) }))}
        >
          {(service, _, removeButton) => (
            <div className="grid items-end gap-3 md:grid-cols-[1.7fr_1fr_1.6fr_auto]">
              <TextField
                label={text('services.name')}
                value={service.name}
                maxLength={60}
                onChange={(name) => editService(service.id, { name })}
              />
              <NumberWithBasis
                bare
                text={text}
                label={text('services.hours')}
                input={service.hours}
                onChange={(input) => editService(service.id, { hours: input })}
              />
              {removeButton}
            </div>
          )}
        </RowList>
        {result.notAssigned !== null && result.notAssigned !== 0 && (
          <p className={NOTE}>
            {text(result.notAssigned > 0 ? 'services.notAssigned' : 'services.overTotal', hoursParams(result.notAssigned, language))}
          </p>
        )}
      </Step>

      <Step title={text('requirement.title')} intro={text('requirement.intro')}>
        <TextField label={text('requirement.name')} value={requirement.name} onChange={(name) => editRequirement({ name })} />
        <TextField
          label={text('requirement.description')}
          value={requirement.description}
          maxLength={240}
          onChange={(description) => editRequirement({ description })}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={text('requirement.source')}
            help={text('requirement.sourceHelp')}
            value={requirement.source}
            onChange={(source) => editRequirement({ source })}
          />
          <SelectField<RequirementStatus>
            label={text('requirement.status')}
            value={requirement.status}
            options={STATUSES.map((s) => ({ value: s, label: text(`status.${s}`) }))}
            onChange={(status) => editRequirement({ status })}
          />
        </div>
        <h3 className="font-serif text-xl text-earth-700 dark:text-lsc-cream pt-2">{text('tasks.title')}</h3>
        <RowList
          items={tasks}
          max={LIMITS.tasks}
          nameOf={taskName}
          addLabel={text('tasks.add')}
          fullNote={text('tasks.full', { max: LIMITS.tasks })}
          removeLabel={text('remove')}
          onAdd={() => update((w) => ({ ...w, tasks: [...w.tasks, newTask()] }))}
          onRemove={(id) => update((w) => ({ ...w, tasks: withoutRow(w.tasks, id) }))}
        >
          {(task, _, removeButton) => (
            <>
              <TextField
                label={text('tasks.name')}
                value={task.name}
                maxLength={80}
                onChange={(name) => editTask(task.id, { name })}
              />
              <div className="grid items-end gap-3 sm:grid-cols-2 md:grid-cols-[1fr_1.7fr_1fr_1.7fr]">
              <NumberWithBasis
                bare
                text={text}
                label={text('tasks.hoursEach')}
                input={task.hoursEach}
                onChange={(hoursEach) => editTask(task.id, { hoursEach })}
              />
              <NumberWithBasis
                bare
                text={text}
                label={text('tasks.timesPerYear')}
                input={task.timesPerYear}
                onChange={(timesPerYear) => editTask(task.id, { timesPerYear })}
              />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-6">
              <label className="flex min-h-[44px] items-center gap-3 text-base text-earth-700 dark:text-lsc-cream">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-lsc-rose"
                  checked={task.savesTime}
                  onChange={(e) => editTask(task.id, { savesTime: e.target.checked })}
                />
                {text('tasks.savesTime')}
              </label>
              {removeButton}
              </div>
            </>
          )}
        </RowList>
        <p className={NOTE} aria-live="polite">
          {hoursSummary()}
          {result.uncountedTasks.length > 0 && result.direction !== 'none' && ` ${text('tasks.incomplete')}`}
        </p>
      </Step>

      <Step title={text(returns ? 'allocate.titleReturns' : 'allocate.title')}>
        {result.direction === 'none' && <p className={HELP}>{text('allocate.needTasks')}</p>}
        {result.direction === 'nearZero' && <p className={HELP}>{text('allocate.nearZero')}</p>}
        {(result.direction === 'adds' || returns) && (
          <>
            <p className={HELP}>{text(returns ? 'allocate.introReturns' : 'allocate.intro')}</p>
            {services.some((service) => service.hours.value) ? (
              <Button
                variant="secondary"
                size="sm"
                type="button"
                className={VISIBLE_IN_DARK}
                onClick={() => update(spreadInProportion)}
              >
                {text('allocate.spread')}
              </Button>
            ) : (
              <p className={HELP}>{text('allocate.spreadNeedsHours')}</p>
            )}
            {services.map((service, i) => (
              <NumberWithBasis
                key={service.id}
                text={text}
                label={text(returns ? 'allocate.hoursTo' : 'allocate.hoursFrom', { service: serviceName(service, i) })}
                input={service.moved}
                decimals={service.movedBySpread ? 2 : undefined}
                onChange={(moved) => editService(service.id, editMoved(service, moved))}
              />
            ))}
            <p className={NOTE} aria-live="polite">
              {gapSummary()}
            </p>
          </>
        )}
      </Step>

      <Step title={text(returns ? 'funding.titleReturns' : 'funding.title')} intro={text('funding.intro')}>
        <NumberWithBasis
          text={text}
          label={text('funding.hourlyCost')}
          input={worksheet.hourlyCost}
          onChange={(hourlyCost) => update((w) => ({ ...w, hourlyCost }))}
        />
        <NumberWithBasis
          text={text}
          label={text('funding.fullTimeHours')}
          help={text('funding.fullTimeHelp')}
          input={worksheet.fullTimeHours}
          onChange={(fullTimeHours) => update((w) => ({ ...w, fullTimeHours }))}
        />
      </Step>

      <Step title={text('programs.title')} intro={text('programs.intro')}>
        <p className={HELP}>
          <a className="underline text-lsc-rose dark:text-lsc-rose-light" href={OUTCOME_MEASUREMENT_URL}>
            {text('programs.surveyLink')}
          </a>
        </p>
        <RowList
          items={programs}
          max={LIMITS.programs}
          nameOf={programName}
          addLabel={text('programs.add')}
          fullNote={text('programs.full', { max: LIMITS.programs })}
          removeLabel={text('remove')}
          onAdd={() => update((w) => ({ ...w, programs: [...w.programs, newProgram()] }))}
          onRemove={(id) => update((w) => ({ ...w, programs: withoutRow(w.programs, id) }))}
        >
          {(program, _, removeButton) => (
            <>
              <TextField
                label={text('programs.name')}
                value={program.name}
                maxLength={80}
                onChange={(name) => editProgram(program.id, { name })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={text('programs.survey')}
                  value={program.survey}
                  help={text('programs.surveyHelp')}
                  onChange={(survey) => editProgram(program.id, { survey })}
                />
                <AmountField
                  label={text('programs.responses')}
                  value={program.responses}
                  error={text('numberError')}
                  onChange={(responses) => editProgram(program.id, { responses })}
                />
              </div>
              <RowList
                items={program.results}
                max={LIMITS.results}
                nameOf={(_, i) => text('results.numbered', { number: i + 1 })}
                addLabel={text('results.add')}
                fullNote={text('results.full', { max: LIMITS.results })}
                removeLabel={text('remove')}
                onAdd={() => editProgram(program.id, { results: [...program.results, newResult()] })}
                onRemove={(id) => editProgram(program.id, { results: withoutRow(program.results, id) })}
              >
                {(r, _, removeResult) => (
                  <div className="grid items-end gap-3 md:grid-cols-[1fr_7rem_auto]">
                    <TextField
                      label={text('results.statement')}
                      value={r.statement}
                      help={r.percent !== null && !r.statement.trim() ? text('results.needsStatement') : undefined}
                      onChange={(statement) => editProgram(program.id, { results: editRow(program.results, r.id, { statement }) })}
                    />
                    <AmountField
                      label={text('results.percent')}
                      value={r.percent}
                      max={100}
                      error={text('percentError')}
                      onChange={(percent) => editProgram(program.id, { results: editRow(program.results, r.id, { percent }) })}
                    />
                    {removeResult}
                  </div>
                )}
              </RowList>
              {removeButton}
            </>
          )}
        </RowList>
      </Step>
    </div>
  )
}
