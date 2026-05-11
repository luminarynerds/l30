/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Popular items ranking table.
 * Shows top items by checkout count with theme badges.
 */

import React from 'react';
import { TrendingUp } from 'lucide-react';
import { usePopularItems } from '@/hooks/useDashboardMetrics';

interface Props {
  days?: number;
  limit?: number;
}

const PopularItemsRanking: React.FC<Props> = ({ days = 90, limit = 20 }) => {
  const { data: popular, isLoading } = usePopularItems(days, limit);

  const getThemeColor = (theme: string): string => {
    const colors: Record<string, string> = {
      'Neurodiversity & Inclusion': 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light/80',
      'Community & Connection': 'bg-category-100 dark:bg-category-900/30 text-category-800 dark:text-category-200',
      'Creative Expression': 'bg-pink-100 dark:bg-pink-900/30 text-pink-800 dark:text-pink-200',
      'Digital & AI Literacy': 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-200',
      'Wellness & Growth': 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-200',
      'Adventure & Escape': 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-200',
    };

    return colors[theme] || 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-200';
  };

  return (
    <div className="divide-y divide-earth-200 dark:divide-earth-700">
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-earth-50 dark:bg-earth-700/50">
            <tr>
              <th scope="col" className="text-left px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 w-8">
                #
              </th>
              <th scope="col" className="text-left px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Title
              </th>
              <th scope="col" className="text-center px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Checkouts
              </th>
              <th scope="col" className="text-center px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Holds
              </th>
              <th scope="col" className="text-left px-4 py-3 font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                Themes
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  <div className="motion-safe:animate-pulse">Loading popular items...</div>
                </td>
              </tr>
            ) : popular && popular.items.length > 0 ? (
              popular.items.map((item, index) => (
                <tr
                  key={item.item_id}
                  className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50 transition-colors"
                >
                  {/* Rank */}
                  <td className="px-4 py-3 text-center">
                    <span className="font-bold text-lsc-dark/70 dark:text-lsc-cream/70">
                      {index + 1}
                    </span>
                  </td>

                  {/* Title */}
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {item.title}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                        {item.author || 'Unknown author'} • {item.item_type}
                      </p>
                    </div>
                  </td>

                  {/* Checkouts */}
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <TrendingUp className="h-4 w-4 text-status-success-600 dark:text-status-success-400" />
                      <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                        {item.checkout_count}
                      </span>
                    </div>
                  </td>

                  {/* Holds */}
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                        item.hold_count > 0
                          ? 'bg-status-warning-100 dark:bg-status-warning-900/20 text-status-warning-800 dark:text-status-warning-200'
                          : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                      }`}
                    >
                      {item.hold_count}
                    </span>
                  </td>

                  {/* Themes */}
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {item.subjects.slice(0, 3).map((theme) => (
                        <span
                          key={theme}
                          className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${getThemeColor(
                            theme
                          )}`}
                        >
                          {theme}
                        </span>
                      ))}
                      {item.subjects.length > 3 && (
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 px-1">
                          +{item.subjects.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                  No items with circulation data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PopularItemsRanking;
