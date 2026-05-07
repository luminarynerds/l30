/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface MenuItem {
  label: string
  path: string
  icon: React.ElementType
  featureFlag?: string
}

interface SubGroup {
  label: string
  items: MenuItem[]
}

interface MenuCategory {
  id: string
  label: string
  icon?: React.ElementType
  items?: MenuItem[]
  subGroups?: SubGroup[]
  access: string[]
  featureFlag?: string
}

export interface SearchResult {
  label: string
  path: string
  icon: React.ElementType
  categoryLabel: string
}

export function filterMenuItems(
  categories: MenuCategory[],
  query: string,
): SearchResult[] {
  if (!query.trim()) {
    return categories.flatMap((cat) => {
      if (cat.items) {
        return cat.items.map((item) => ({
          label: item.label,
          path: item.path,
          icon: item.icon,
          categoryLabel: cat.label,
        }))
      }
      if (cat.subGroups) {
        return cat.subGroups.flatMap((sg) =>
          sg.items.map((item) => ({
            label: item.label,
            path: item.path,
            icon: item.icon,
            categoryLabel: cat.label,
          })),
        )
      }
      return []
    })
  }

  const q = query.toLowerCase()
  const results: SearchResult[] = []

  for (const cat of categories) {
    const allItems = cat.items || cat.subGroups?.flatMap((sg) => sg.items) || []
    for (const item of allItems) {
      if (item.label.toLowerCase().includes(q)) {
        results.push({
          label: item.label,
          path: item.path,
          icon: item.icon,
          categoryLabel: cat.label,
        })
      }
    }
  }

  return results
}
