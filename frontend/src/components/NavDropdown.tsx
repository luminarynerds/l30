/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect, useCallback, useMemo, useId } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { clsx } from '@/utils/helpers'

type IconComponent = React.ElementType

interface NavItem {
  to: string
  label: string
  icon: IconComponent
  description?: string
  exact?: boolean
}

interface NavSection {
  heading: string
  items: NavItem[]
}

interface NavDropdownProps {
  label: string
  icon: IconComponent
  /** Flat list of items (simple dropdown) */
  items?: NavItem[]
  /** Grouped sections (mega-menu panel) */
  sections?: NavSection[]
  isActive: (path: string, exact?: boolean) => boolean
  /** Custom render content (e.g. account menu) */
  customContent?: React.ReactNode
  /** Align dropdown panel: 'left' | 'right' | 'center' */
  align?: 'left' | 'right' | 'center'
}


export default function NavDropdown({
  label,
  icon: Icon,
  items = [],
  sections,
  isActive,
  customContent,
  align = 'left',
}: NavDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const location = useLocation()

  // Flatten sections into a single items list for keyboard navigation
  const allItems = useMemo(() => {
    if (sections) {
      return sections.flatMap(section => section.items)
    }
    return items
  }, [sections, items])

  // Check if any child is active
  const hasActiveChild = useMemo(
    () => allItems.some(item => isActive(item.to, item.exact)),
    [isActive, allItems]
  )

  // Close on route change
  useEffect(() => {
    Promise.resolve().then(() => {
      setIsOpen(false)
    })
  }, [location.pathname])

  // Close on click outside (check both the trigger wrapper and the portal menu)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      const inTrigger = dropdownRef.current?.contains(target)
      const inMenu = menuRef.current?.contains(target)
      if (!inTrigger && !inMenu) {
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
    // For customContent, only handle Escape and Tab
    if (customContent) {
      switch (event.key) {
        case 'Escape':
          setIsOpen(false)
          buttonRef.current?.focus()
          event.preventDefault()
          break
        case 'Tab':
          if (!isOpen) return
          // Let tab work naturally within the custom content
          break
      }
      return
    }

    const itemCount = allItems.length
    if (itemCount === 0) return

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
          setFocusedIndex(prev => (prev + 1) % itemCount)
        }
        break
      case 'ArrowUp':
        event.preventDefault()
        if (isOpen) {
          setFocusedIndex(prev => (prev - 1 + itemCount) % itemCount)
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
          setFocusedIndex(itemCount - 1)
        }
        break
      case 'Tab':
        setIsOpen(false)
        setFocusedIndex(-1)
        break
    }
  }, [isOpen, allItems.length, customContent])

  // Focus management for menu items
  useEffect(() => {
    if (isOpen && focusedIndex >= 0 && menuRef.current) {
      const menuItems = menuRef.current.querySelectorAll('[role="menuitem"]')
      const item = menuItems[focusedIndex] as HTMLElement
      item?.focus()
    }
  }, [focusedIndex, isOpen])

  // Track dropdown position for portal rendering
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number; viewportWidth: number }>({ top: 0, left: 0, width: 0, viewportWidth: window.innerWidth })

  const updateMenuPos = useCallback(() => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setMenuPos({ top: rect.bottom + 8, left: rect.left, width: rect.width, viewportWidth: window.innerWidth })
    }
  }, [])

  const toggleDropdown = () => {
    if (!isOpen) {
      updateMenuPos()
    }
    setIsOpen(prev => !prev)
    if (!isOpen) {
      setFocusedIndex(-1)
    }
  }

  // Reposition on scroll/resize while open
  useEffect(() => {
    if (!isOpen) return
    const handleReposition = () => updateMenuPos()
    window.addEventListener('scroll', handleReposition, true)
    window.addEventListener('resize', handleReposition)
    return () => {
      window.removeEventListener('scroll', handleReposition, true)
      window.removeEventListener('resize', handleReposition)
    }
  }, [isOpen, updateMenuPos])

  const handleItemClick = () => {
    setIsOpen(false)
    setFocusedIndex(-1)
  }

  // Compute left position for the fixed portal based on alignment
  const getMenuStyle = useCallback((): React.CSSProperties => {
    const style: React.CSSProperties = { position: 'fixed', top: menuPos.top, zIndex: 9999 }
    if (align === 'right') {
      style.right = menuPos.viewportWidth - menuPos.left - menuPos.width
    } else if (align === 'center') {
      style.left = menuPos.left + menuPos.width / 2
      style.transform = 'translateX(-50%)'
    } else {
      style.left = menuPos.left
    }
    return style
  }, [menuPos, align])

  const hasSections = sections && sections.length > 0
  const isMegaMenu = hasSections

  const renderItem = (item: NavItem, index: number) => {
    const ItemIcon = item.icon
    return (
      <li key={item.to} role="none">
        <Link
          to={item.to}
          role="menuitem"
          tabIndex={focusedIndex === index ? 0 : -1}
          className={clsx(
            'flex items-start gap-3 px-4 py-3 text-sm transition-colors rounded-lg mx-1',
            'focus-visible:outline-none focus-visible:bg-lsc-orange/10',
            isActive(item.to, item.exact)
              ? 'bg-lsc-orange/10 text-lsc-orange font-medium'
              : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10'
          )}
          aria-current={isActive(item.to, item.exact) ? 'page' : undefined}
          onClick={handleItemClick}
        >
          <ItemIcon aria-hidden="true" className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="block font-medium leading-tight">{item.label}</span>
            {item.description && (
              <span className="block text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5 leading-snug">
                {item.description}
              </span>
            )}
          </div>
        </Link>
      </li>
    )
  }

  // Calculate the global index for items within sections
  const renderSections = () => {
    let globalIndex = 0
    return sections!.map((section) => {
      const sectionItems = section.items.map((item) => {
        const currentIndex = globalIndex
        globalIndex++
        return renderItem(item, currentIndex)
      })

      return (
        <div key={section.heading} className="py-2">
          <div className="px-4 pb-1">
            <span className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
              {section.heading}
            </span>
          </div>
          <ul role="group" aria-label={section.heading}>
            {sectionItems}
          </ul>
        </div>
      )
    })
  }

  return (
    <div ref={dropdownRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        type="button"
        ref={buttonRef}
        onClick={toggleDropdown}
        className={clsx(
          'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium motion-safe:transition-all',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
          hasActiveChild
            ? 'bg-lsc-orange/10 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange'
            : 'text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/15 hover:text-[#111111] dark:hover:text-[#F5F5F0]'
        )}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-label={`${label}, ${allItems.length} items`}
      >
        <Icon aria-hidden="true" className="w-5 h-5" />
        {label}
        <ChevronDown
          aria-hidden="true"
          className={clsx(
            'w-3.5 h-3.5',
            'motion-safe:transition-transform motion-safe:duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && createPortal(
        customContent ? (
          <div
            id={menuId}
            ref={menuRef}
            style={getMenuStyle()}
            className={clsx(
              'bg-lsc-white dark:bg-earth-800 ring-1 ring-black/5 dark:ring-white/10 rounded-xl shadow-soft-xl dark:shadow-[0_8px_30px_rgba(0,0,0,0.6)] border border-lsc-border dark:border-earth-400/50 overflow-y-auto max-h-[calc(100vh-120px)]',
              'min-w-[200px] max-w-[calc(100vw-2rem)] sm:max-w-[360px]',
              'motion-safe:animate-menu-enter'
            )}
            role="menu"
            aria-label={label}
          >
            {customContent}
          </div>
        ) : (
          <div
            id={menuId}
            ref={menuRef}
            role="menu"
            aria-label={label}
            style={getMenuStyle()}
            className={clsx(
              'bg-lsc-white dark:bg-earth-800 ring-1 ring-black/5 dark:ring-white/10 rounded-xl shadow-soft-xl dark:shadow-[0_8px_30px_rgba(0,0,0,0.6)] border border-lsc-border dark:border-earth-400/50 overflow-y-auto max-h-[calc(100vh-120px)]',
              isMegaMenu
                ? 'min-w-[280px] max-w-[calc(100vw-2rem)] sm:max-w-[420px] py-1'
                : 'min-w-[200px] max-w-[calc(100vw-2rem)] sm:max-w-[320px] py-1',
              'motion-safe:animate-menu-enter'
            )}
          >
            {hasSections ? (
              renderSections()
            ) : (
              <ul>
                {allItems.map((item, index) => renderItem(item, index))}
              </ul>
            )}
          </div>
        ),
        document.body
      )}
    </div>
  )
}
