/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useRef, useEffect } from 'react'
import { HelpCircle } from 'lucide-react'

interface GlossaryTermLinkProps {
  term: string
  definition: string
  children?: React.ReactNode
  className?: string
}

export default function GlossaryTermLink({
  term,
  definition,
  children,
  className = '',
}: GlossaryTermLinkProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState<'top' | 'bottom'>('bottom')
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen && triggerRef.current && popoverRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect()
      const popoverRect = popoverRef.current.getBoundingClientRect()

      // Check if there's enough space below
      if (triggerRect.bottom + popoverRect.height + 10 > window.innerHeight) {
        setPosition('top')
      } else {
        setPosition('bottom')
      }
    }
  }, [isOpen])

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium cursor-help ${className}`}
        title={`Definition: ${definition}`}
        aria-label={`${term}: ${definition}`}
      >
        {children || term}
        <HelpCircle className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          className={`absolute z-50 w-64 p-3 bg-lsc-dark dark:bg-earth-900 text-lsc-cream dark:text-earth-50 rounded-lg shadow-lg border border-lsc-orange/20 ${
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          } left-1/2 -translate-x-1/2 text-sm`}
          role="tooltip"
        >
          <div className="font-semibold text-lsc-orange dark:text-lsc-orange-light mb-1">
            {term}
          </div>
          <p className="text-xs leading-relaxed">{definition}</p>
          {/* Arrow pointer */}
          <div
            className={`absolute w-2 h-2 bg-lsc-dark dark:bg-earth-900 border border-lsc-orange/20 transform rotate-45 ${
              position === 'top' ? 'bottom-[-5px]' : 'top-[-5px]'
            } left-1/2 -translate-x-1/2`}
          />
        </div>
      )}
    </div>
  )
}
