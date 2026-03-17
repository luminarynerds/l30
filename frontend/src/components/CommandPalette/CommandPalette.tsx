import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, ArrowRight, CornerDownLeft, Command,
  X, Clock, BookOpen, Users, Settings, BarChart3,
  ArrowRightLeft, ShoppingCart, GraduationCap, Radio,
  AlertTriangle, Wrench, Inbox, Shield, Package, TrendingUp
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

const ICON_MAP: Record<string, React.ElementType> = {
  ArrowRightLeft, Users, BookOpen, Package, BarChart3, TrendingUp,
  Clock, ShoppingCart, GraduationCap, Radio, AlertTriangle,
  Wrench, Inbox, Settings, Shield,
}

interface CommandItem {
  id: string
  label: string
  description?: string
  category: 'navigation' | 'action' | 'patron' | 'catalog'
  url: string
  icon?: string
  keywords?: string[]
}

// Static staff navigation commands
const STAFF_COMMANDS: CommandItem[] = [
  { id: 'nav-circulation', label: 'Circulation', description: 'Manage checkouts and returns', category: 'navigation', url: '/staff/circulation', icon: 'ArrowRightLeft' },
  { id: 'nav-patrons', label: 'Patron Management', description: 'Search and manage patrons', category: 'navigation', url: '/staff/patrons', icon: 'Users' },
  { id: 'nav-cataloging', label: 'Cataloging', description: 'Catalog new items', category: 'navigation', url: '/staff/cataloging', icon: 'BookOpen' },
  { id: 'nav-inventory', label: 'Inventory', description: 'Manage library inventory', category: 'navigation', url: '/staff/inventory', icon: 'Package' },
  { id: 'nav-reports', label: 'Circulation Reports', description: 'View reports', category: 'navigation', url: '/staff/reports', icon: 'BarChart3' },
  { id: 'nav-analytics', label: 'Analytics', description: 'System analytics', category: 'navigation', url: '/staff/analytics', icon: 'TrendingUp' },
  { id: 'nav-holds', label: 'Hold Shelf', description: 'Manage hold shelf', category: 'navigation', url: '/staff/holds/shelf', icon: 'Clock' },
  { id: 'nav-acquisition', label: 'Acquisitions', description: 'Purchase orders', category: 'navigation', url: '/staff/acquisition', icon: 'ShoppingCart' },
  { id: 'nav-training', label: 'Staff Training', description: 'Training dashboard', category: 'navigation', url: '/staff/training', icon: 'GraduationCap' },
  { id: 'nav-rfid', label: 'RFID Management', description: 'RFID operations', category: 'navigation', url: '/staff/rfid', icon: 'Radio' },
  { id: 'nav-lost-damaged', label: 'Lost & Damaged', description: 'Manage lost items', category: 'navigation', url: '/staff/lost-damaged', icon: 'AlertTriangle' },
  { id: 'nav-makerspace', label: 'Makerspace', description: 'Makerspace management', category: 'navigation', url: '/staff/makerspace', icon: 'Wrench' },
  { id: 'nav-book-drop', label: 'Book Drop', description: 'Book drop processing', category: 'navigation', url: '/staff/book-drop', icon: 'Inbox' },
  { id: 'nav-admin', label: 'Admin Dashboard', description: 'System administration', category: 'navigation', url: '/staff/admin', icon: 'Settings' },
  { id: 'nav-board', label: 'Board Management', description: 'Board governance', category: 'navigation', url: '/staff/admin/board', icon: 'Shield' },
  { id: 'nav-checkout-streamlined', label: 'Streamlined Checkout', description: 'Fast checkout mode', category: 'navigation', url: '/staff/checkout/streamlined', icon: 'ArrowRightLeft' },
  { id: 'nav-sip2', label: 'SIP2 Terminal', description: 'SIP2 management', category: 'navigation', url: '/staff/sip2', icon: 'Radio' },
  { id: 'nav-shift-swap', label: 'Shift Swap Board', description: 'Manage shift swaps', category: 'navigation', url: '/staff/shift-swap', icon: 'ArrowRightLeft' },
  { id: 'nav-workflows', label: 'Workflows', description: 'Workflow automation', category: 'navigation', url: '/staff/workflows', icon: 'Settings' },
  { id: 'nav-positivity', label: 'Positivity Hub', description: 'Track praise and wins', category: 'navigation', url: '/staff/positivity', icon: 'TrendingUp', keywords: ['praise', 'gratitude', 'win of the day', 'compliment'] },
  { id: 'nav-end-of-day', label: 'End of Day', description: 'End of day procedures', category: 'navigation', url: '/staff/end-of-day', icon: 'Clock' },
  { id: 'nav-program-planning', label: 'Program Planning', description: 'Plan programs with templates, budgets, and supplies', category: 'navigation', url: '/staff/program-planning', icon: 'ClipboardCheck', keywords: ['program', 'planning', 'template', 'budget', 'supplies', 'marketing', 'volunteer', 'evaluation'] },
  { id: 'nav-interlibrary-loan', label: 'Interlibrary Loan', description: 'Manage ILL requests and partner libraries', category: 'navigation', url: '/staff/interlibrary-loan', icon: 'ArrowRightLeft', keywords: ['ill', 'interlibrary', 'loan', 'borrow', 'lend', 'partner'] },
]

function fuzzyMatch(query: string, text: string): boolean {
  const q = query.toLowerCase()
  const t = text.toLowerCase()
  if (t.includes(q)) return true
  // Word boundary match
  const words = t.split(/\s+/)
  return words.some(w => w.startsWith(q))
}

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps): React.ReactElement | null {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const isStaffUser = Boolean(user && ['STAFF', 'ADMIN', 'SUPER_ADMIN', 'DIRECTOR'].includes(user.role))

  // Get recent commands from localStorage
  const getRecentCommands = useCallback((): string[] => {
    try {
      const stored = localStorage.getItem('l30-command-palette-recent')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  }, [])

  const saveRecentCommand = useCallback((commandId: string) => {
    try {
      const recent = getRecentCommands()
      const updated = [commandId, ...recent.filter(id => id !== commandId)].slice(0, 5)
      localStorage.setItem('l30-command-palette-recent', JSON.stringify(updated))
    } catch {
      // Ignore storage errors
    }
  }, [getRecentCommands])

  // Filter commands based on query
  const filteredCommands = query.trim()
    ? STAFF_COMMANDS.filter(cmd =>
        fuzzyMatch(query, cmd.label) ||
        fuzzyMatch(query, cmd.description || '') ||
        (cmd.keywords || []).some(kw => fuzzyMatch(query, kw))
      )
    : (() => {
        const recentIds = getRecentCommands()
        const recentCommands = recentIds
          .map(id => STAFF_COMMANDS.find(cmd => cmd.id === id))
          .filter(Boolean) as CommandItem[]
        return recentCommands.length > 0 ? recentCommands : STAFF_COMMANDS.slice(0, 8)
      })()

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(prev => Math.min(prev + 1, filteredCommands.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(prev => Math.max(prev - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (filteredCommands[selectedIndex]) {
          const cmd = filteredCommands[selectedIndex]
          saveRecentCommand(cmd.id)
          navigate(cmd.url)
          onClose()
        }
        break
      case 'Escape':
        e.preventDefault()
        onClose()
        break
    }
  }, [filteredCommands, selectedIndex, navigate, onClose, saveRecentCommand])

  // Scroll selected item into view
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const items = list.querySelectorAll('[data-command-item]')
    items[selectedIndex]?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  if (!isOpen || !isStaffUser) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-[100] motion-safe:animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Palette */}
      <div
        className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-xl z-[101] motion-safe:animate-scale-in"
        role="dialog"
        aria-label="Command palette"
        aria-modal="true"
      >
        <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-2xl border border-brand-border dark:border-earth-700 overflow-hidden">
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 border-b border-brand-border dark:border-earth-700">
            <Search className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={'Search pages, patrons, or catalog items...'}
              aria-label={'Search pages, patrons, or catalog items'}
              className="flex-1 py-4 bg-transparent text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none text-base"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
              aria-label="Close command palette"
            >
              <X className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
            </button>
          </div>

          {/* Results List */}
          <div
            ref={listRef}
            className="max-h-[360px] overflow-y-auto py-2"
            role="listbox"
            aria-label="Command results"
          >
            {filteredCommands.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-brand-dark/50 dark:text-brand-cream/70">
                  No results for "{query}"
                </p>
              </div>
            ) : (
              <>
                {!query.trim() && (
                  <div className="px-4 py-1.5">
                    <span className="text-xs font-medium text-brand-dark/40 dark:text-brand-cream/70 uppercase tracking-wider">
                      {getRecentCommands().length > 0 ? 'Recent' : 'Quick Access'}
                    </span>
                  </div>
                )}
                {filteredCommands.map((cmd, index) => {
                  const IconComponent = ICON_MAP[cmd.icon || ''] || BookOpen
                  const isSelected = index === selectedIndex
                  return (
                    <button
                      key={cmd.id}
                      data-command-item
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        saveRecentCommand(cmd.id)
                        navigate(cmd.url)
                        onClose()
                      }}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-brand-accent/10 dark:bg-brand-accent/20'
                          : 'hover:bg-brand-cream/50 dark:hover:bg-earth-700/50'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'bg-brand-accent/20' : 'bg-brand-cream dark:bg-earth-700'
                      }`}>
                        <IconComponent className={`w-4 h-4 ${
                          isSelected ? 'text-brand-accent' : 'text-brand-dark/50 dark:text-brand-cream/70'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${
                          isSelected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream'
                        }`}>
                          {cmd.label}
                        </p>
                        {cmd.description && (
                          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 truncate">
                            {cmd.description}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <div className="flex items-center gap-1 text-xs text-brand-dark/40 dark:text-brand-cream/70">
                          <CornerDownLeft className="w-3 h-3" />
                          <span>Enter</span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-900/50">
            <div className="flex items-center gap-4 text-xs text-brand-dark/40 dark:text-brand-cream/70">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-earth-700 rounded border border-brand-border dark:border-earth-500 font-mono text-[10px]">↑↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-earth-700 rounded border border-brand-border dark:border-earth-500 font-mono text-[10px]">↵</kbd>
                Open
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-earth-700 rounded border border-brand-border dark:border-earth-500 font-mono text-[10px]">Esc</kbd>
                Close
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
