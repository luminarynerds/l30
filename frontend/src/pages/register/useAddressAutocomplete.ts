import { useEffect, useState } from 'react'
import { getAddressSuggestions, AddressSuggestion } from '@/api/auth-api'

interface FetchedAddresses {
  query: string
  suggestions: AddressSuggestion[]
}

const EMPTY: FetchedAddresses = { query: '', suggestions: [] }

export function useAddressAutocomplete(address: string) {
  const [fetched, setFetched] = useState<FetchedAddresses>(EMPTY)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!address || address.length < 3) return

    const timer = setTimeout(async () => {
      try {
        const result = await getAddressSuggestions(address)
        setFetched({ query: address, suggestions: result.suggestions })
        setHidden(false)
      } catch {
        setFetched({ query: address, suggestions: [] })
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [address])

  // Derive: only expose suggestions that match the current input.
  const matchesCurrent =
    address.length >= 3 && fetched.query === address && fetched.suggestions.length > 0
  const suggestions = matchesCurrent ? fetched.suggestions : []
  const showSuggestions = matchesCurrent && !hidden

  const setShowSuggestions = (show: boolean) => setHidden(!show)

  return { suggestions, showSuggestions, setShowSuggestions }
}
