/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useId, useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { BASES, type Basis, type NumberInput } from '@/lib/whatGives/types'
import { clsx } from '@/utils/helpers'
import type { WorksheetText } from './useWorksheetText'

const LABEL = 'block text-sm font-semibold text-earth-700 dark:text-lsc-cream mb-1.5'
/** The secondary button's dark border matches these cards, so it needs a lighter one. */
export const VISIBLE_IN_DARK = 'dark:border-earth-400'
export const HELP = 'text-sm text-earth-600 dark:text-lsc-cream/80'
const SELECT =
  'w-full min-h-[52px] px-3 py-2 text-base border-2 rounded-lg border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent'

/** Null when the text is empty or isn't a number from 0 to max. */
function parseAmount(text: string, max: number): number | null {
  const plain = text.trim()
  // Commas count only between thousands, so "2,5" is an error and never 25.
  if (!/^((\d+|\d{1,3}(,\d{3})+)(\.\d*)?|\.\d+)$/.test(plain)) return null
  const value = Number(plain.replace(/,/g, ''))
  return value <= max ? value : null
}

const showAmount = (value: number | null, decimals: number): string =>
  value === null ? '' : String(Number(value.toFixed(decimals)))

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'date'
  help?: string
  maxLength?: number
}

export function TextField({ label, value, onChange, type = 'text', help, maxLength = 120 }: TextFieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Input
        id={id}
        type={type}
        value={value}
        maxLength={type === 'text' ? maxLength : undefined}
        autoComplete="off"
        aria-describedby={help ? `${id}-help` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {help && (
        <p id={`${id}-help`} className={clsx(HELP, 'mt-1.5')}>
          {help}
        </p>
      )}
    </div>
  )
}

interface AmountFieldProps {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  error: string
  max?: number
  /** Decimals shown for a value that wasn't typed here. */
  decimals?: number
  help?: string
}

export function AmountField({ label, value, onChange, error, max = 1_000_000, decimals = 6, help }: AmountFieldProps) {
  const id = useId()
  const [typed, setTyped] = useState(() => showAmount(value, decimals))
  // Keep what was typed ("2.", "1,200") unless the value changed somewhere else.
  const shown = parseAmount(typed, max) === value ? typed : showAmount(value, decimals)
  const invalid = value === null && shown.trim() !== ''
  const describedBy = [help && `${id}-help`, invalid && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className="font-mono"
        value={shown}
        error={invalid}
        aria-describedby={describedBy || undefined}
        onChange={(e) => {
          setTyped(e.target.value)
          onChange(parseAmount(e.target.value, max))
        }}
      />
      {help && (
        <p id={`${id}-help`} className={clsx(HELP, 'mt-1.5')}>
          {help}
        </p>
      )}
      {invalid && (
        <p id={`${id}-error`} className="text-sm font-medium mt-1.5 text-status-danger-700 dark:text-status-danger-300">
          {error}
        </p>
      )}
    </div>
  )
}

interface SelectFieldProps<T extends string> {
  label: string
  /** Read by screen readers in place of the short visible label. */
  fullLabel?: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

export function SelectField<T extends string>({ label, fullLabel, value, options, onChange }: SelectFieldProps<T>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <select
        id={id}
        className={SELECT}
        value={value}
        aria-label={fullLabel}
        onChange={(e) => {
          const picked = options.find((o) => o.value === e.target.value)
          if (picked) onChange(picked.value)
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

interface NumberWithBasisProps {
  text: WorksheetText
  label: string
  input: NumberInput
  onChange: (input: NumberInput) => void
  help?: string
  decimals?: number
  /** Leave the grid to the row this sits in. */
  bare?: boolean
}

/** A number and, beside it, where that number came from. */
export function NumberWithBasis({ text, label, input, onChange, help, decimals, bare = false }: NumberWithBasisProps) {
  const fields = (
    <>
      <AmountField
        label={label}
        value={input.value}
        help={help}
        decimals={decimals}
        error={text('numberError')}
        onChange={(value) => onChange({ ...input, value })}
      />
      <SelectField<Basis>
        label={text('basisLabel')}
        fullLabel={text('basisFor', { figure: label })}
        value={input.basis}
        options={BASES.map((b) => ({ value: b, label: text(`basis.${b}`) }))}
        onChange={(basis) => onChange({ ...input, basis })}
      />
    </>
  )
  return bare ? fields : <div className="grid items-start gap-3 sm:grid-cols-2">{fields}</div>
}

export function Step({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="rounded-lg border border-earth-200 dark:border-earth-700 bg-lsc-white dark:bg-earth-800 shadow-soft-sm p-5 sm:p-7"
    >
      <h2 id={id} className="font-serif text-2xl text-earth-700 dark:text-lsc-cream">
        {title}
      </h2>
      {intro && <p className={clsx(HELP, 'mt-2 max-w-prose')}>{intro}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

/** One repeating row: a named group, separated from the next by a rule. */
export function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={name}
      className="space-y-4 border-t border-earth-200 dark:border-earth-700 pt-5 first:border-t-0 first:pt-0"
    >
      {children}
    </div>
  )
}
