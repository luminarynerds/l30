import { useState, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'

export interface TabDefinition {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  badge?: number
  urgent?: boolean
}

interface AccountTabsOverflowProps {
  tabs: TabDefinition[]
  primaryTabIds: string[]
  activeTab: string
  onTabChange: (tabId: string) => void
  onKeyDown?: (e: React.KeyboardEvent, tabIndex: number) => void
  mobileBreakpoint?: number
}

export function AccountTabsOverflow({
  tabs,
  primaryTabIds,
  activeTab,
  onTabChange,
  onKeyDown,
  mobileBreakpoint = 768,
}: AccountTabsOverflowProps) {
  const [showMoreTabs, setShowMoreTabs] = useState(false)
  const [isMobile, setIsMobile] = useState(window.innerWidth < mobileBreakpoint)

  // Handle window resize for responsive behavior
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < mobileBreakpoint)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [mobileBreakpoint])

  // Separate primary and secondary tabs
  const primaryTabs = tabs.filter(tab => primaryTabIds.includes(tab.id))
  const secondaryTabs = tabs.filter(tab => !primaryTabIds.includes(tab.id))

  // Auto-expand "More" if the active tab is a secondary one
  const isSecondaryTabActive = secondaryTabs.some(t => t.id === activeTab)

  // Determine which tabs to display
  const visibleTabs = isMobile
    ? primaryTabs
    : showMoreTabs || isSecondaryTabActive
      ? [...primaryTabs, ...secondaryTabs]
      : primaryTabs

  const handleTabClick = (tabId: string) => {
    onTabChange(tabId)
  }

  // Desktop layout: horizontal tabs
  if (!isMobile) {
    return (
      <div>
        <nav
          className="flex flex-wrap gap-2 mb-4"
          role="tablist"
          aria-label="Account sections"
          aria-orientation="horizontal"
        >
          {primaryTabs.map((tab, index) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                aria-controls={`tabpanel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => handleTabClick(tab.id)}
                onKeyDown={(e) => onKeyDown?.(e, index)}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors
                  focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2
                  ${
                    isActive
                      ? 'bg-lsc-orange text-white'
                      : 'bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-sage/20 dark:border-earth-700 hover:bg-sage/10 dark:hover:bg-earth-700'
                  }
                `}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`
                      min-w-[20px] h-5 px-1 rounded-full text-xs font-bold flex items-center justify-center
                      ${
                        isActive
                          ? 'bg-white dark:bg-earth-800/20 text-white'
                          : tab.urgent
                            ? 'bg-red-500 text-white'
                            : 'bg-lsc-orange/20 text-lsc-orange'
                      }
                    `}
                    aria-label={`${tab.badge} items`}
                  >
                    {tab.badge}
                  </span>
                )}
                {!tab.badge && tab.urgent && (
                  <span
                    className="w-2 h-2 rounded-full bg-green-500"
                    aria-label="Items ready"
                  />
                )}
              </button>
            )
          })}

          {/* More tabs button - desktop */}
          {secondaryTabs.length > 0 && !isSecondaryTabActive && (
            <button
              onClick={() => setShowMoreTabs(!showMoreTabs)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-lsc-dark/60 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors rounded-lg hover:bg-sage/10 dark:hover:bg-earth-700 border border-sage/20 dark:border-earth-700 bg-white dark:bg-earth-800"
            >
              More
              <ChevronRight
                className={`w-4 h-4 transition-transform ${showMoreTabs ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </nav>

        {/* Secondary tabs - desktop dropdown */}
        {(showMoreTabs || isSecondaryTabActive) && secondaryTabs.length > 0 && (
          <nav
            className="flex flex-wrap gap-2 mb-4"
            role="tablist"
            aria-label="More account sections"
            aria-orientation="horizontal"
          >
            {secondaryTabs.map((tab, index) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              const tabIndex = primaryTabs.length + index

              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`tabpanel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => handleTabClick(tab.id)}
                  onKeyDown={(e) => onKeyDown?.(e, tabIndex)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors
                    focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2
                    ${
                      isActive
                        ? 'bg-lsc-orange text-white'
                        : 'bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-sage/20 dark:border-earth-700 hover:bg-sage/10 dark:hover:bg-earth-700'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`
                        min-w-[20px] h-5 px-1 rounded-full text-xs font-bold flex items-center justify-center
                        ${
                          isActive
                            ? 'bg-white dark:bg-earth-800/20 text-white'
                            : tab.urgent
                              ? 'bg-red-500 text-white'
                              : 'bg-lsc-orange/20 text-lsc-orange'
                        }
                      `}
                      aria-label={`${tab.badge} items`}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {!tab.badge && tab.urgent && (
                    <span
                      className="w-2 h-2 rounded-full bg-green-500"
                      aria-label="Items ready"
                    />
                  )}
                </button>
              )
            })}
          </nav>
        )}
      </div>
    )
  }

  // Mobile layout: dropdown selector
  const allTabs = isMobile ? primaryTabs : visibleTabs
  const activeTabObj = allTabs.find(t => t.id === activeTab)

  return (
    <div className="mb-4">
      <div className="relative">
        <button
          onClick={() => setShowMoreTabs(!showMoreTabs)}
          className={`
            w-full flex items-center justify-between px-4 py-3 rounded-lg font-medium transition-colors
            focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2
            bg-white dark:bg-earth-800 border border-sage/20 dark:border-earth-700
            text-lsc-dark dark:text-lsc-cream hover:bg-sage/10 dark:hover:bg-earth-700
          `}
          aria-haspopup="menu"
          aria-expanded={showMoreTabs}
        >
          <div className="flex items-center gap-2">
            {activeTabObj && (
              <>
                <activeTabObj.icon className="w-4 h-4" aria-hidden="true" />
                <span>{activeTabObj.label}</span>
              </>
            )}
          </div>
          <ChevronRight
            className={`w-5 h-5 transition-transform ${showMoreTabs ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {showMoreTabs && (
          <div
            className="absolute top-full mt-2 w-full bg-white dark:bg-earth-800 border border-sage/20 dark:border-earth-700 rounded-lg shadow-lg z-50"
            role="menu"
            aria-label="Select account section"
          >
            <nav
              className="flex flex-col"
              role="tablist"
              aria-label="Account sections"
              aria-orientation="vertical"
            >
              {(isMobile ? allTabs : [...primaryTabs, ...secondaryTabs]).map((tab, index) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id

                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`tabpanel-${tab.id}`}
                    onClick={() => {
                      handleTabClick(tab.id)
                      setShowMoreTabs(false)
                    }}
                    className={`
                      flex items-center gap-3 px-4 py-3 transition-colors border-b border-sage/20 dark:border-earth-700 last:border-b-0
                      ${
                        isActive
                          ? 'bg-lsc-orange text-white'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-sage/10 dark:hover:bg-earth-700'
                      }
                    `}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-left">{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`
                          min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold flex items-center justify-center
                          ${
                            isActive
                              ? 'bg-white dark:bg-earth-800/20 text-white'
                              : tab.urgent
                                ? 'bg-red-500 text-white'
                                : 'bg-lsc-orange/20 text-lsc-orange'
                          }
                        `}
                        aria-label={`${tab.badge} items`}
                      >
                        {tab.badge}
                      </span>
                    )}
                    {!tab.badge && tab.urgent && (
                      <span
                        className="w-2 h-2 rounded-full bg-green-500"
                        aria-label="Items ready"
                      />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        )}
      </div>
    </div>
  )
}
