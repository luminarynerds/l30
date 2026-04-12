import React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: string;
}

export function Badge({ children, className, variant: _variant, ...props }: BadgeProps) {
  return <span className={className} {...props}>{children}</span>;
}
