import { useState, useCallback } from 'react'
import api from '../../api/client'
import { API_BASE } from '@/api/types'

interface Printer {
  id: number
  name: string
  printer_type: string
  status: string
  location: string
  supports_color: boolean
  supports_double_sided: boolean
  is_enabled: boolean
}

export type { Printer }

export function usePrinters() {
  const [printers, setPrinters] = useState<Printer[]>([])
  const [loading, setLoading] = useState(false)

  const fetchPrinters = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.get(`${API_BASE}/print/printers`)
      setPrinters(data.items || data)
    } catch {
      // silent fail for printer list
    } finally {
      setLoading(false)
    }
  }, [])

  return { printers, loading, fetchPrinters }
}