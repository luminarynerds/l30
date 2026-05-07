/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';

interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function Tabs({ children, className, ...props }: TabsProps) {
  return <div className={className} {...props}>{children}</div>;
}

export function TabsList({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={className} {...props}>{children}</div>;
}

export function TabsTrigger({ children, className, value, ...props }: { value: string } & React.HTMLAttributes<HTMLButtonElement>) {
  return <button className={className} data-value={value} {...props}>{children}</button>;
}

export function TabsContent({ children, className, value, ...props }: { value: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={className} data-value={value} {...props}>{children}</div>;
}
