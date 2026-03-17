/**
 * Skeleton Loading Components - Storybook Stories
 *
 * Interactive documentation for all skeleton loading components.
 * Skeletons provide visual feedback while content loads.
 */

import type { Meta, StoryObj } from '@storybook/react';

// Skeleton Components
import { SkeletonTable, SkeletonTableCompact } from './SkeletonTable';
import {
  StaffStatsCardsSkeleton,
  StaffListItemSkeleton,
  StaffListSkeleton,
  StaffPageWithTabsSkeleton,
  StaffDashboardPanelSkeleton,
} from './StaffPageSkeleton';

/* ===============================================
   SKELETON TABLE STORIES
   =============================================== */

const skeletonTableMeta: Meta<typeof SkeletonTable> = {
  title: 'Loading/Skeleton Table',
  component: SkeletonTable,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Skeleton loading component for tables. Provides visual feedback while table data loads.

**Features:**
- Configurable rows and columns
- Shimmer animation (respects reduced motion)
- Accessible with aria-label
- Matches table layout patterns
- Optional header and action column

**Accessibility:**
- Uses \role="status"\ for loading state
- Includes screen reader text "Loading..."
- Respects \prefers-reduced-motion\
        `,
      },
    },
  },
};

export default skeletonTableMeta;

type SkeletonTableStory = StoryObj<typeof SkeletonTable>;

export const Default: SkeletonTableStory = {
  args: {
    rows: 5,
    columns: 4,
    showHeader: true,
    showActions: false,
  },
};

export const WithActions: SkeletonTableStory = {
  args: {
    rows: 5,
    columns: 4,
    showHeader: true,
    showActions: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Table skeleton with an actions column (narrower, for buttons)',
      },
    },
  },
};

export const NoHeader: SkeletonTableStory = {
  args: {
    rows: 5,
    columns: 4,
    showHeader: false,
    showActions: false,
  },
  parameters: {
    docs: {
      description: {
        story: 'Table skeleton without header row',
      },
    },
  },
};

export const FewRows: SkeletonTableStory = {
  args: {
    rows: 3,
    columns: 3,
    showHeader: true,
    showActions: false,
  },
  parameters: {
    docs: {
      description: {
        story: 'Smaller table skeleton with fewer rows and columns',
      },
    },
  },
};

export const ManyColumns: SkeletonTableStory = {
  args: {
    rows: 5,
    columns: 8,
    showHeader: true,
    showActions: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Wide table skeleton with many columns',
      },
    },
  },
};

/* ===============================================
   COMPACT TABLE SKELETON
   =============================================== */

const _compactTableMeta: Meta<typeof SkeletonTableCompact> = {
  title: 'Loading/Skeleton Table Compact',
  component: SkeletonTableCompact,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Compact skeleton table for smaller UI sections. Uses a simplified row layout instead of full table markup.

**Use Cases:**
- Sidebar lists
- Dashboard widgets
- Compact data displays
        `,
      },
    },
  },
};

export const CompactDefault: StoryObj<typeof SkeletonTableCompact> = {
  args: {
    rows: 3,
    columns: 3,
  },
};

export const CompactFewItems: StoryObj<typeof SkeletonTableCompact> = {
  args: {
    rows: 2,
    columns: 2,
  },
};

/* ===============================================
   STAFF STATS CARDS SKELETON
   =============================================== */

const _statsCardsMeta: Meta<typeof StaffStatsCardsSkeleton> = {
  title: 'Loading/Staff Stats Cards',
  component: StaffStatsCardsSkeleton,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Skeleton for staff stats cards used in dashboards. Shows placeholder for icon, value, and label.

**Responsive:**
- 1 column on mobile
- 2 columns on tablet
- 4 columns on desktop
        `,
      },
    },
  },
};

export const StatsCards: StoryObj<typeof StaffStatsCardsSkeleton> = {
  args: {
    count: 4,
  },
};

export const StatsCardsFew: StoryObj<typeof StaffStatsCardsSkeleton> = {
  args: {
    count: 2,
  },
  parameters: {
    docs: {
      description: {
        story: 'Fewer stat cards for smaller dashboards',
      },
    },
  },
};

export const StatsCardsMany: StoryObj<typeof StaffStatsCardsSkeleton> = {
  args: {
    count: 6,
  },
  parameters: {
    docs: {
      description: {
        story: 'More stat cards for comprehensive dashboards',
      },
    },
  },
};

/* ===============================================
   STAFF LIST SKELETON
   =============================================== */

const _listMeta: Meta<typeof StaffListSkeleton> = {
  title: 'Loading/Staff List',
  component: StaffListSkeleton,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Skeleton for staff list items (patrons, items, etc.). Shows placeholder for avatar, content, and action buttons.

**Layout:**
- Avatar/icon placeholder
- Title and metadata placeholders
- Action button placeholders
        `,
      },
    },
  },
};

export const List: StoryObj<typeof StaffListSkeleton> = {
  args: {
    count: 5,
  },
};

export const ListShort: StoryObj<typeof StaffListSkeleton> = {
  args: {
    count: 3,
  },
  parameters: {
    docs: {
      description: {
        story: 'Shorter list for compact displays',
      },
    },
  },
};

export const ListLong: StoryObj<typeof StaffListSkeleton> = {
  args: {
    count: 10,
  },
  parameters: {
    docs: {
      description: {
        story: 'Longer list for full page displays',
      },
    },
  },
};

export const ListItem: StoryObj<typeof StaffListItemSkeleton> = {
  render: () => <StaffListItemSkeleton />,
  parameters: {
    docs: {
      description: {
        story: 'Single list item skeleton',
      },
    },
  },
};

/* ===============================================
   STAFF PAGE SKELETONS
   =============================================== */

const _pageWithTabsMeta: Meta<typeof StaffPageWithTabsSkeleton> = {
  title: 'Loading/Staff Page With Tabs',
  component: StaffPageWithTabsSkeleton,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Complete page skeleton for staff pages with tabs. Includes:
- Page header with title and action button
- Tab navigation
- Stats cards
- Content area with list

**Use Cases:**
- Patron management pages
- Item management pages
- Staff dashboard pages
        `,
      },
    },
  },
};

export const PageWithTabs: StoryObj<typeof StaffPageWithTabsSkeleton> = {
  render: () => <StaffPageWithTabsSkeleton />,
};

/* ===============================================
   STAFF DASHBOARD PANEL
   =============================================== */

const _dashboardPanelMeta: Meta<typeof StaffDashboardPanelSkeleton> = {
  title: 'Loading/Staff Dashboard Panel',
  component: StaffDashboardPanelSkeleton,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Skeleton for staff dashboard panels. Shows placeholder for:
- Panel header with icon and title
- Action button
- List of items with details

**Use Cases:**
- Dashboard widgets
- Recent activity panels
- Quick action panels
        `,
      },
    },
  },
};

export const DashboardPanel: StoryObj<typeof StaffDashboardPanelSkeleton> = {
  render: () => <StaffDashboardPanelSkeleton />,
};
