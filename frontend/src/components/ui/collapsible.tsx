/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';

interface CollapsibleProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Collapsible({ children, className, ...props }: CollapsibleProps) {
  return <div className={className} {...props}>{children}</div>;
}

export function CollapsibleTrigger({ children, className, ...props }: React.HTMLAttributes<HTMLButtonElement> & { asChild?: boolean }) {
  return <button className={className} {...props}>{children}</button>;
}

export function CollapsibleContent({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={className} {...props}>{children}</div>;
}
