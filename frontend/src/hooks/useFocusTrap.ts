/**
 * useFocusTrap stub - No-op for now
 */
import { useRef } from 'react'

interface FocusTrapOptions {
  isActive?: boolean
  initialFocus?: boolean
  restoreFocus?: boolean
}

export function useFocusTrap<T extends HTMLElement = HTMLElement>(_options?: FocusTrapOptions) {
  const ref = useRef<T>(null)
  return ref
}
