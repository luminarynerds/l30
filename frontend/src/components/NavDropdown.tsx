import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { clsx } from '@/utils/helpers'

type IconComponent = React.ReactNode

interface NavItem {
  to: string
  label: string
  icon: IconComponent
  exact?: boolean
}

interface NavDropdownProps {
  label: string
  icon: IconComponent
  items: NavItem[]
  isActive: (path: string, exact?: boolean) => boolean
  customContent?: React.ReactNode
}


export default function NavDropdown({ label, icon: Icon, items, isActive, customContent }: NavDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const location = useLocation()

  // Check if any child is active
  const hasActiveChild = useMemo(
    () => items.some(item => isActive(item.to, item.exact)),
    [isActive, items]
  )

  // Close on route change
  useEffect(() => {
    // Use a microtask to avoid synchronous setState in effect
    Promise.resolve().then(() => {
      setIsOpen(false)
    })
  }, [location.pathname])

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setFocusedIndex(-1)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'Escape':
        setIsOpen(false)
        setFocusedIndex(-1)
        buttonRef.current?.focus()
        event.preventDefault()
        break
      case 'ArrowDown':
        event.preventDefault()
        if (!isOpen) {
          setIsOpen(true)
          setFocusedIndex(0)
        } else {
          setFocusedIndex(prev => (prev + 1) % items.length)
        }
        break
      case 'ArrowUp':
        event.preventDefault()
        if (isOpen) {
          setFocusedIndex(prev => (prev - 1 + items.length) % items.length)
        }
        break
      case 'Home':
        if (isOpen) {
          event.preventDefault()
          setFocusedIndex(0)
        }
        break
      case 'End':
        if (isOpen) {
          event.preventDefault()
          setFocusedIndex(items.length - 1)
        }
        break
      case 'Tab':
        // Allow natural tab behavior, but close menu
        setIsOpen(false)
        setFocusedIndex(-1)
        break
    }
  }, [isOpen, items.length])

  // Focus management for menu items
  useEffect(() => {
    if (isOpen && focusedIndex >= 0 && menuRef.current) {
      const menuItems = menuRef.current.querySelectorAll('[role="menuitem"]')
      const item = menuItems[focusedIndex] as HTMLElement
      item?.focus()
    }
  }, [focusedIndex, isOpen])

  const toggleDropdown = () => {
    setIsOpen(prev => !prev)
    if (!isOpen) {
      setFocusedIndex(-1)
    }
  }

  return (
    <div ref={dropdownRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        onClick={toggleDropdown}
        className={clsx(
          'flex items-center gap-2 px-3 py-2 rounded-2xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
          hasActiveChild
            ? 'bg-lsc-orange text-white'
            : 'text-lsc-cream hover:bg-lsc-orange hover:text-white'
        )}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <Icon aria-hidden className="w-4 h-4" />
        {label}
        <ChevronDown
          aria-hidden
          className={clsx(
            'w-3 h-3',
            // Only animate the rotation when motion is safe
            'motion-safe:transition-transform motion-safe:duration-200',
            // Instant rotation when motion is reduced
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        customContent ? (
          <div
            className="absolute top-full right-0 mt-1 min-w-[200px] max-w-[320px] bg-white dark:bg-earth-900 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 z-50 overflow-y-auto max-h-[calc(100vh-120px)]"
            role="menu"
            aria-label={label}
          >
            {customContent}
          </div>
        ) : (
          <ul
            ref={menuRef}
            role="menu"
            aria-label={label}
            className="absolute top-full left-0 mt-1 min-w-[200px] max-w-[320px] bg-white dark:bg-earth-900 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 py-1 z-50 overflow-y-auto max-h-[calc(100vh-120px)]"
          >
            {items.map((item, index) => {
              const ItemIcon = item.icon
              return (
                <li key={item.to} role="none">
                  <Link
                    to={item.to}
                    role="menuitem"
                    tabIndex={focusedIndex === index ? 0 : -1}
                    className={clsx(
                      'flex items-center gap-3 px-4 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:bg-lsc-orange/10',
                      isActive(item.to, item.exact)
                        ? 'bg-lsc-orange/10 text-lsc-orange font-medium'
                        : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800'
                    )}
                    aria-current={isActive(item.to, item.exact) ? 'page' : undefined}
                    onClick={() => {
                      setIsOpen(false)
                      setFocusedIndex(-1)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        // Let the click handler deal with it
                      }
                    }}
                  >
                    <ItemIcon aria-hidden className="w-4 h-4" />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        )
      )}
    </div>
  )
}
