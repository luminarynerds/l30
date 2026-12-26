/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { testAccessibility } from '../utils/accessibility'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { I18nProvider } from '@/i18n'
import { loadLanguage } from '@/i18n/translations'
import { WHAT_GIVES_STORAGE_KEY } from '@/hooks/useWhatGivesWorksheet'
import WhatGivesPage from '@/pages/WhatGivesPage'

let store: Record<string, string>

const showShort = () =>
  render(
    <BrandingProvider>
      <I18nProvider>
        <MemoryRouter>
          <WhatGivesPage />
        </MemoryRouter>
      </I18nProvider>
    </BrandingProvider>,
  )

const show = () => {
  const view = showShort()
  fireEvent.click(screen.getByRole('button', { name: 'Add costs, exact hours or more tasks' }))
  return view
}

const sheet = () => screen.getByRole('article', { name: 'Printed page' })
const row = (name: string) => within(screen.getByRole('group', { name }))
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } })

/** 4 hours a week, from a library with 20 hours of programs and 60 at the desk. */
function fillIn() {
  type(row('Programs').getByLabelText('Hours a week now'), '20')
  type(row('Front desk and patron help').getByLabelText('Hours a week now'), '60')
  type(screen.getByLabelText("What it's called"), 'Materials review rule')
  type(row('Task 1').getByLabelText('Task'), 'Review forms')
  type(row('Review forms').getByLabelText('Hours each time'), '4')
  type(row('Review forms').getByLabelText('Times a year'), '52')
}

beforeEach(async () => {
  await loadLanguage('en')
  await loadLanguage('es')
  store = {}
  vi.mocked(localStorage.getItem).mockImplementation((key) => store[key] ?? null)
  vi.mocked(localStorage.setItem).mockImplementation((key, value) => {
    store[key] = value
  })
  vi.mocked(localStorage.removeItem).mockImplementation((key) => {
    delete store[key]
  })
})

describe('WhatGivesPage, short version', () => {
  it('makes a page from four answers', async () => {
    const { container } = showShort()
    expect(within(container).getAllByRole('textbox')).toHaveLength(4)
    expect(screen.queryByRole('button', { name: 'Print' })).not.toBeInTheDocument()
    type(screen.getByLabelText('What are you being asked to do?'), 'Materials review rule')
    type(screen.getByLabelText('Hours of staff time each time'), '9')
    type(screen.getByLabelText('Times a year'), '24')
    fireEvent.click(screen.getByLabelText('Programs'))
    type(screen.getByLabelText('Something else'), 'Homework help')
    expect(sheet()).toHaveTextContent('Taking this on would add about 216 staff hours a year (about 4.2 a week).')
    const lost = within(sheet()).getByRole('heading', { name: 'If no funding comes with it, these hours would come from' })
    const names = within(lost.parentElement!).getAllByRole('listitem').map((item) => item.textContent)
    expect(names).toEqual(['Programs', 'Homework help'])
    expect(sheet()).toHaveTextContent('Our estimate: 9 hours each time; 24 times a year.')
    expect(sheet()).not.toHaveTextContent('In effect')
    expect(screen.getByRole('button', { name: 'Print' })).toBeInTheDocument()
    await testAccessibility(container)
  })

  it('keeps answers when moving between versions, and says what it is not showing', () => {
    show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Add a task' }))
    fireEvent.click(screen.getByRole('button', { name: 'Back to the short version' }))
    expect(screen.getByLabelText('Hours of staff time each time')).toHaveValue('4')
    expect(screen.getByText('1 more task from the detailed version is counted too.')).toBeInTheDocument()
    expect(screen.getByText('The hours for each service are set in the detailed version.')).toBeInTheDocument()
    expect(within(sheet()).getByRole('row', { name: /^Programs/ })).toBeInTheDocument()
  })
})

describe('WhatGivesPage, detailed version', () => {
  it('writes the headline and the services table from what was typed', () => {
    show()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    fillIn()
    type(screen.getByLabelText('Hours a week from Programs'), '4')
    type(screen.getByLabelText('Status'), 'inEffect')
    expect(sheet()).toHaveTextContent('Taking this on adds about 208 staff hours a year (about 4 a week).')
    expect(sheet()).toHaveTextContent('If no funding comes with it, these hours come from')
    expect(within(sheet()).getByRole('row', { name: /^Programs/ })).toHaveTextContent('Programs2016−4 hours (−20%)')
    expect(within(sheet()).getByRole('row', { name: /^Front desk/ })).toHaveTextContent('6060No change')
  })

  it('does not call a blank service unchanged while hours are still unassigned', () => {
    show()
    fillIn()
    type(screen.getByLabelText('Hours a week from Programs'), '1')
    expect(within(sheet()).getByRole('row', { name: /^Front desk/ })).toHaveTextContent('Not entered')
    expect(sheet()).toHaveTextContent('Not yet assigned to a service: 3 hours a week.')
  })

  it('uses "would" for a rule that is not in effect', () => {
    show()
    fillIn()
    type(screen.getByLabelText('Status'), 'proposed')
    expect(sheet()).toHaveTextContent('Taking this on would add about 208')
    expect(sheet()).toHaveTextContent('these hours would come from')
  })

  it('shows saved time as hours returned, not as a cost', () => {
    show()
    fillIn()
    fireEvent.click(row('Review forms').getByLabelText('This saves time'))
    type(screen.getByLabelText('Hours a week to Programs'), '4')
    type(screen.getByLabelText('Average hourly staff cost in dollars, with benefits'), '30')
    type(screen.getByLabelText('Status'), 'inEffect')
    expect(sheet()).toHaveTextContent('This returns about 208 staff hours a year.')
    expect(sheet()).toHaveTextContent('Where those hours go back')
    expect(sheet()).toHaveTextContent('Value of staff time returned')
    expect(sheet()).toHaveTextContent('About $6,240 a year')
    expect(within(sheet()).getByRole('row', { name: /^Programs/ })).toHaveTextContent('+4 hours (+20%)')
  })

  it('leaves the table and cost off when the change is under half an hour a week', () => {
    show()
    fillIn()
    type(screen.getByLabelText('Average hourly staff cost in dollars, with benefits'), '30')
    type(row('Review forms').getByLabelText('Times a year'), '2')
    expect(sheet()).toHaveTextContent('less than half an hour a week')
    expect(sheet()).not.toHaveTextContent('To fund it instead')
    expect(sheet()).not.toHaveTextContent('Hours after')
  })

  it('marks spread hours as assumptions until one is retyped', () => {
    show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Spread in proportion to current hours' }))
    const programs = screen.getByLabelText('Hours a week from Programs')
    const basis = screen.getByLabelText('Based on: Hours a week from Programs')
    expect(programs).toHaveValue('1')
    expect(basis).toHaveValue('assumption')
    type(programs, '2')
    expect(basis).toHaveValue('estimate')
    type(basis, 'assumption')
    type(programs, '3')
    expect(basis).toHaveValue('assumption')
  })

  it('names the label behind every figure', () => {
    show()
    fillIn()
    type(row('Review forms').getByLabelText('Based on: Times a year'), 'ruleText')
    expect(sheet()).toHaveTextContent("From the rule's text: Review forms: 52 times a year.")
    expect(sheet()).toHaveTextContent("Staff hours a year and a week (from: Our estimate, From the rule's text)")
    expect(sheet()).toHaveTextContent('It is not a forecast.')
  })

  it('prints typed numbers as typed', () => {
    show()
    fillIn()
    type(row('Review forms').getByLabelText('Hours each time'), '100.75')
    type(row('Review forms').getByLabelText('Times a year'), '1')
    type(screen.getByLabelText('Average hourly staff cost in dollars, with benefits'), '34.5')
    expect(sheet()).toHaveTextContent('Review forms: 100.75 hours each time; Review forms: once a year;')
    expect(sheet()).toHaveTextContent('$34.50 average hourly staff cost')
    expect(sheet()).toHaveTextContent('Hours a week now for every service listed')
  })

  it('never reads "2,5" as 25', () => {
    show()
    fillIn()
    const hoursEach = row('Review forms').getByLabelText('Hours each time')
    type(hoursEach, '2,5')
    expect(hoursEach).toHaveAccessibleDescription('Enter a number, like 2.5.')
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    type(hoursEach, '1,250')
    expect(sheet()).toHaveTextContent('about 65,000 staff hours a year')
  })

  it('names tasks the total leaves out, but not a blank row', () => {
    show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Add a task' }))
    expect(sheet()).not.toHaveTextContent('Not counted yet')
    type(row('Task 2').getByLabelText('Task'), 'Train staff')
    expect(sheet()).toHaveTextContent('Not counted yet, because a number is missing: Train staff.')
  })

  it('spreads hours only over services that have hours now', () => {
    show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Spread in proportion to current hours' }))
    expect(within(sheet()).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      'Front desk and patron help',
      'Programs',
    ])
    expect(screen.getByLabelText('Hours a week from Outreach')).toHaveValue('')
  })

  it('says what the spread needs when no service has hours', () => {
    show()
    type(row('Task 1').getByLabelText('Hours each time'), '4')
    type(row('Task 1').getByLabelText('Times a year'), '52')
    expect(screen.queryByRole('button', { name: /^Spread/ })).not.toBeInTheDocument()
    expect(screen.getByText(/needs hours a week for at least one service/)).toBeInTheDocument()
  })

  it('never prints a change of zero hours', () => {
    show()
    fillIn()
    type(screen.getByLabelText('Hours a week from Programs'), '0.04')
    expect(within(sheet()).getByRole('row', { name: /^Programs/ })).toHaveTextContent(
      'Down less than 0.1 hours (less than 1%)',
    )
  })

  it('shows hours taken from a service whose current hours are blank', () => {
    show()
    fillIn()
    type(screen.getByLabelText('Hours a week from Outreach'), '4')
    expect(within(sheet()).getByRole('row', { name: /^Outreach/ })).toHaveTextContent('OutreachNot enteredNot entered−4 hours')
  })

  it('credits the label behind hours that do not change', () => {
    show()
    fillIn()
    type(screen.getByLabelText('Hours a week from Programs'), '4')
    type(row('Front desk and patron help').getByLabelText(/^Based on/), 'records')
    expect(sheet()).toHaveTextContent('Hours after and change (from: Our estimate, From our records)')
  })

  it('notes a small number of survey responses', () => {
    show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Add a program' }))
    expect(screen.getByLabelText('Program name')).toHaveFocus()
    type(screen.getByLabelText('Program name'), 'Story time')
    type(screen.getByLabelText('What people said'), 'Read more at home')
    type(screen.getByLabelText('Percent'), '80')
    type(screen.getByLabelText('Number of responses'), '10')
    expect(sheet()).toHaveTextContent('Read more at home: 80% (10 responses, small number of responses)')
    type(screen.getByLabelText('Number of responses'), '11')
    expect(sheet()).toHaveTextContent('80% (11 responses)')
    expect(sheet()).toHaveTextContent('Story time · survey not entered')
    type(screen.getByLabelText('Percent'), '99.6')
    expect(sheet()).toHaveTextContent('99.6%')
    type(screen.getByLabelText('What people said'), '')
    expect(screen.getByLabelText('What people said')).toHaveAccessibleDescription(/this percent won't print/)
  })

  it('explains a number it cannot read and leaves it out', () => {
    show()
    fillIn()
    const cost = screen.getByLabelText('Average hourly staff cost in dollars, with benefits')
    type(cost, 'about 30')
    expect(cost).toHaveValue('about 30')
    expect(cost).toHaveAccessibleDescription('Enter a number, like 2.5.')
    expect(sheet()).not.toHaveTextContent('To fund it instead')
    type(cost, '1,030.')
    expect(cost).toHaveValue('1,030.')
    expect(cost).toBeValid()
  })

  it('keeps the work in this browser and clears it on "Start over"', () => {
    const first = show()
    fillIn()
    first.unmount()
    showShort()
    expect(screen.getByLabelText("What it's called")).toHaveValue('Materials review rule')
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Start over' }))
    expect(screen.getByLabelText('What are you being asked to do?')).toHaveValue('')
    expect(store[WHAT_GIVES_STORAGE_KEY]).toBeUndefined()
  })

  it('opens blank when the save is damaged, and says so when it cannot save', () => {
    store[WHAT_GIVES_STORAGE_KEY] = '{"version":2,"worksheet":{}}'
    vi.mocked(localStorage.setItem).mockImplementation(() => {
      throw new Error('full')
    })
    showShort()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    type(screen.getByLabelText('Times a year'), '24')
    expect(screen.getByRole('alert')).toHaveTextContent("isn't saving your work")
  })

  it('counts a print without sending anything typed', () => {
    const track = vi.fn()
    const print = vi.fn()
    vi.stubGlobal('umami', { track })
    vi.stubGlobal('print', print)
    show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Print' }))
    expect(track.mock.calls).toEqual([['what-gives-print']])
    expect(print).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })

  it('shows Spanish readers the English text with a note', () => {
    store['lsc-language-preference'] = 'es'
    show()
    expect(screen.getByText('Por ahora, esta página solo está en inglés.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('If we take this on, what gives?')
    expect(screen.getByRole('heading', { level: 1 }).closest('[lang]')).toHaveAttribute('lang', 'en')
  })

  it('has no accessibility violations once filled in', async () => {
    const { container } = show()
    fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Add a program' }))
    await testAccessibility(container)
  })
})
