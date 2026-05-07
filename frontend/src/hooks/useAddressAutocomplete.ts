/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { getAddressSuggestions, AddressSuggestion } from '@/api/auth-api'

interface UseAddressAutocompleteResult {
  suggestions: AddressSuggestion[]
  showSuggestions: boolean
  setShowSuggestions: (show: boolean) => void
}

export function useAddressAutocomplete(
  address: string,
  debounceMs = 500,
  minLength = 3,
): UseAddressAutocompleteResult {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)

  useEffect(() => {
    if (!address || address.length < minLength) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    const timer = setTimeout(async () => {
      try {
        const result = await getAddressSuggestions(address)
        setSuggestions(result.suggestions)
        setShowSuggestions(result.suggestions.length > 0)
      } catch {
        setSuggestions([])
      }
    }, debounceMs)

    return () => clearTimeout(timer)
  }, [address, debounceMs, minLength])

  return { suggestions, showSuggestions, setShowSuggestions }
}
