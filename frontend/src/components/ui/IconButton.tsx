/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * IconButton component for icon-only buttons with required ARIA labels
 * Ensures WCAG compliance by requiring aria-label for all icon buttons
 *
 * Features:
 * - Required aria-label for accessibility
 * - Touch target compliant (minimum 44x44px)
 * - Consistent focus states
 * - Dark mode support
 */

import React from 'react'
import { clsx } from '@/utils/helpers'

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: descriptive label for screen readers */
  ariaLabel: string
  /** Icon component to display */
  icon: React.ReactNode
  /** Visual variant for button styling */
  variant?: 'default' | 'danger' | 'success' | 'info'
  /** Button size - defaults to md */
  size?: 'sm' | 'md' | 'lg'
  /** Whether to show hover background */
  showBackground?: boolean
  /** Custom className for additional styling */
  className?: string
  /** Whether button is disabled */
  disabled?: boolean
  /** Click handler */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  /** Tooltip title attribute */
  title?: string
}

const variantStyles = {
  default: 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream',
  danger: 'text-status-danger-600 dark:text-status-danger-400 hover:text-status-danger-700 dark:hover:text-status-danger-300',
  success: 'text-status-success-600 dark:text-status-success-400 hover:text-status-success-700 dark:hover:text-status-success-300',
  info: 'text-lsc-rose dark:text-lsc-rose-light hover:text-lsc-rose dark:hover:text-lsc-rose',
}

const backgroundStyles = {
  default: 'hover:bg-lsc-cream dark:hover:bg-lsc-brown/30',
  danger: 'hover:bg-status-danger-50 dark:bg-status-danger-900/20 dark:hover:bg-status-danger-900/20',
  success: 'hover:bg-status-success-50 dark:bg-status-success-900/20 dark:hover:bg-status-success-900/20',
  info: 'hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20',
}

const sizeStyles = {
  sm: 'p-1.5 min-h-[44px] min-w-[44px]',
  md: 'p-2 min-h-[44px] min-w-[44px]',
  lg: 'p-3 min-h-[48px] min-w-[48px]',
}

export function IconButton({
  ariaLabel,
  icon,
  variant = 'default',
  size = 'md',
  showBackground = true,
  className,
  disabled = false,
  title,
  ...props
}: IconButtonProps): React.ReactElement {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-earth-800 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation',
        sizeStyles[size],
        variantStyles[variant],
        showBackground && backgroundStyles[variant],
        className
      )}
      aria-label={ariaLabel}
      disabled={disabled}
      title={title || ariaLabel}
      {...props}
    >
      <span aria-hidden="true" className="flex items-center justify-center">
        {icon}
      </span>
    </button>
  )
}

export default IconButton
