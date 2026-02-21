import { describe, expect, it } from 'vitest'
import { generateSlug } from './indie-api'

describe('generateSlug', () => {
  it('generates a normalized slug from a title', () => {
    expect(generateSlug('My Great Book!', 42)).toBe('my-great-book-42')
  })

  it('falls back to item when title is missing', () => {
    expect(generateSlug(null, 7)).toBe('item-7')
    expect(generateSlug(undefined, 8)).toBe('item-8')
  })
})
