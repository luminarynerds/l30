/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react';

export function Table({ children, className, ...props }: React.HTMLAttributes<HTMLTableElement>) {
  return <table className={className} {...props}>{children}</table>;
}

export function TableHeader({ children, className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={className} {...props}>{children}</thead>;
}

export function TableBody({ children, className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={className} {...props}>{children}</tbody>;
}

export function TableRow({ children, className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={className} {...props}>{children}</tr>;
}

export function TableHead({ children, className, ...props }: React.HTMLAttributes<HTMLTableCellElement>) {
  return <th className={className} {...props}>{children}</th>;
}

export function TableCell({ children, className, ...props }: React.HTMLAttributes<HTMLTableCellElement>) {
  return <td className={className} {...props}>{children}</td>;
}
