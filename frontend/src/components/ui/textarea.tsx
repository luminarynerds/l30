import React from 'react';
import { clsx as cn } from '@/utils/helpers';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  success?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, success, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'w-full px-4 py-3 text-base border-2 rounded-lg',
          'bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream',
          'focus:ring-2 focus:ring-brand-accent focus:border-transparent',
          'transition-all duration-200',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error && 'border-red-500 dark:border-red-500 focus:ring-red-500',
          success && 'border-green-500 dark:border-green-500 focus:ring-green-500',
          !error && !success && 'border-brand-border dark:border-earth-700',
          className
        )}
        ref={ref}
        aria-invalid={error}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
