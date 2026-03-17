/**
 * Button component with clear visual hierarchy and accessibility
 * Implements button variants (primary, secondary, tertiary) with proper touch targets
 *
 * Features friendly, branded loading text that matches the library's warm voice.
 */

import React from 'react'
import { clsx } from '@/utils/helpers'
import { Loader2 } from 'lucide-react'
import { BUTTON_LOADING_MESSAGES } from '@/constants/brandMessages'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'default' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

/** Action types for contextual loading messages */
export type ButtonLoadingAction = keyof typeof BUTTON_LOADING_MESSAGES

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  /** Custom loading text (overrides loadingAction) */
  loadingText?: string
  /** Action type for contextual loading text (e.g., 'save', 'submit', 'register') */
  loadingAction?: ButtonLoadingAction
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  fullWidth?: boolean
}

const variantStyles = {
  // WCAG AA: Disabled states use solid colors for readability (4.5:1+ contrast)
  primary: 'bg-brand-accent hover:bg-brand-accent/90 text-white shadow-md hover:shadow-lg active:shadow-sm rounded-xl font-semibold border-2 border-transparent focus:ring-offset-2 disabled:bg-earth-500 disabled:opacity-100 disabled:cursor-not-allowed disabled:shadow-none',
  secondary: 'bg-brand-cream dark:bg-brand-surface hover:bg-brand-border dark:hover:bg-brand-surface/80 text-brand-dark dark:text-brand-cream border-2 border-brand-border dark:border-brand-surface rounded-xl font-medium shadow-sm hover:shadow disabled:opacity-50 disabled:cursor-not-allowed',
  tertiary: 'bg-transparent hover:bg-brand-cream dark:hover:bg-brand-surface/50 text-brand-dark dark:text-brand-cream border-2 border-transparent rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed',
  danger: 'bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg active:shadow-sm rounded-xl font-semibold border-2 border-transparent focus:ring-offset-2 disabled:bg-earth-500 disabled:opacity-100 disabled:cursor-not-allowed disabled:shadow-none',
  // Additional variants for compatibility
  default: 'bg-brand-cream dark:bg-brand-surface hover:bg-brand-border dark:hover:bg-brand-surface/80 text-brand-dark dark:text-brand-cream border-2 border-brand-border dark:border-brand-surface rounded-xl font-medium shadow-sm hover:shadow disabled:opacity-50 disabled:cursor-not-allowed',
  outline: 'bg-transparent border-2 border-brand-border dark:border-brand-surface text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface/50 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'bg-transparent text-brand-dark dark:text-brand-cream hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30 border-none rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed',
}

const sizeStyles = {
  sm: 'px-3 py-2 text-sm min-h-[44px]', // Touch target compliant
  md: 'px-4 py-3 text-base min-h-[48px]',
  lg: 'px-6 py-4 text-lg min-h-[56px]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  loadingAction = 'default',
  leftIcon,
  rightIcon,
  fullWidth = false,
  children,
  className,
  disabled,
  ...props
}: ButtonProps): React.ReactElement {
  // Get the appropriate loading text
  const displayLoadingText = loadingText ?? BUTTON_LOADING_MESSAGES[loadingAction] ?? BUTTON_LOADING_MESSAGES.default

  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-accent touch-manipulation interactive-press',
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
          <span>{displayLoadingText}</span>
        </>
      ) : (
        <>
          {leftIcon && <span className="flex-shrink-0" aria-hidden="true">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="flex-shrink-0" aria-hidden="true">{rightIcon}</span>}
        </>
      )}
    </button>
  )
}

export default Button
