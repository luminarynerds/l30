import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from './utils/test-utils'
import userEvent from '@testing-library/user-event'

import SetupStepImport from '@/components/setup/SetupStepImport'

const REPORT = {
  detected_columns: ['cardnumber', 'surname'], total_rows: 1, sample_rows: [],
  suggested_mapping: { cardnumber: 'barcode', surname: 'last_name' },
  source_system_detected: 'koha', warnings: [],
  coverage: { patrons: { mapped: ['barcode', 'last_name'], unmapped: ['name', 'email'], missing_required: ['name', 'email'] },
              catalog: { mapped: [], unmapped: ['title'], missing_required: ['title'] } },
}

// SetupStepImport bypasses fetchApi for the multipart upload (fetchApi JSON-stringifies
// FormData to "{}"), so we stub the browser fetch instead.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => REPORT })))
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SetupStepImport', () => {
  it('uploads, shows the mapping table, and reports coverage', async () => {
    const onChange = vi.fn()
    render(<SetupStepImport value={{ source_system: 'koha', field_mapping: {}, options: { migrate_patrons: true, migrate_catalog: true, migrate_checkouts: false, migrate_fines: false } }} onChange={onChange} />)
    const input = screen.getByTestId('ils-file-input')
    await userEvent.upload(input, new File(['cardnumber,surname\nP1,Smith'], 'p.csv', { type: 'text/csv' }))
    await waitFor(() => expect(screen.getByText('cardnumber')).toBeInTheDocument())
    expect(screen.getAllByText(/missing/i).length).toBeGreaterThan(0)
  })

  it('hides a coverage entity that maps no fields', async () => {
    const onChange = vi.fn()
    render(<SetupStepImport value={{ source_system: 'koha', field_mapping: {}, options: { migrate_patrons: true, migrate_catalog: true, migrate_checkouts: false, migrate_fines: false } }} onChange={onChange} />)
    const input = screen.getByTestId('ils-file-input')
    await userEvent.upload(input, new File(['cardnumber,surname\nP1,Smith'], 'p.csv', { type: 'text/csv' }))
    // patrons map 2 fields -> shown; catalog maps 0 -> hidden (no scary "missing title")
    await waitFor(() => expect(screen.getByText(/patrons:/i)).toBeInTheDocument())
    expect(screen.queryByText(/catalog:/i)).toBeNull()
  })
})
