import { describe, expect, it } from 'vitest'
import { summarizePositivity } from '../../pages/StaffPositivityHubPage'

describe('summarizePositivity', () => {
  it('returns empty state when no complaints and no praise are logged', () => {
    const result = summarizePositivity([], 0)

    expect(result.praiseCount).toBe(0)
    expect(result.ratioLabel).toBe('No entries yet')
  })

  it('returns all-praise state when no complaints are logged', () => {
    const result = summarizePositivity([
      { id: '1', type: 'feedback', text: 'Great service', createdAt: new Date().toISOString() },
    ], 0)

    expect(result.praiseCount).toBe(1)
    expect(result.ratioLabel).toBe('All praise this month')
  })

  it('calculates praise-to-complaint ratio for balanced tracking', () => {
    const result = summarizePositivity([
      { id: '1', type: 'win', text: 'Storytime success', createdAt: new Date().toISOString() },
      { id: '2', type: 'thank-you', text: 'Patron sent card', createdAt: new Date().toISOString() },
      { id: '3', type: 'story', text: 'Helped someone find housing resources', createdAt: new Date().toISOString() },
    ], 2)

    expect(result.praiseCount).toBe(3)
    expect(result.ratioLabel).toBe('1.5:1 praise-to-complaint')
  })
})
