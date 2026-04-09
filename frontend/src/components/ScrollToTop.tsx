import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop(): null {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    // Staff/admin routes use an overflow-auto container instead of window scroll
    const main = document.getElementById('main-content')
    if (main) main.scrollTop = 0
  }, [pathname])

  return null
}
