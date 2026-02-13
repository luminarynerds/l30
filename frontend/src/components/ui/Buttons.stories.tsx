/**
 * Button Components - Storybook Stories
 *
 * Interactive documentation for Button and IconButton components.
 */

import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Heart, Download, Settings, Trash, Plus, Search, Edit, Star } from 'lucide-react';

/* ===============================================
   BUTTON STORIES
   =============================================== */

const buttonMeta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
Button component with clear visual hierarchy and accessibility.

**Variants:**
- \`primary\`: Main call-to-action (orange)
- \`secondary\`: Secondary actions (cream/brown)
- \`tertiary\`: Subtle actions (transparent)
- \`danger\`: Destructive actions (red)

**Features:**
- Touch target compliant (minimum 44px height)
- Loading states with contextual messages
- Brand-friendly loading text
- Left/right icon support
- Full width option
- Accessible focus states
- Dark mode support

**Loading Actions:**
- \`save\`, \`submit\`, \`register\`, \`login\`, \`checkout\`, \`delete\`, \`upload\`, \`download\`, \`send\`, \`reserve\`
        `,
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'tertiary', 'danger'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    isLoading: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
    fullWidth: {
      control: 'boolean',
    },
  },
};

export default buttonMeta;

type ButtonStory = StoryObj<typeof Button>;

export const Primary: ButtonStory = {
  args: {
    children: 'Primary Button',
    variant: 'primary',
    size: 'md',
  },
};

export const Secondary: ButtonStory = {
  args: {
    children: 'Secondary Button',
    variant: 'secondary',
    size: 'md',
  },
};

export const Tertiary: ButtonStory = {
  args: {
    children: 'Tertiary Button',
    variant: 'tertiary',
    size: 'md',
  },
};

export const Danger: ButtonStory = {
  args: {
    children: 'Delete Item',
    variant: 'danger',
    size: 'md',
  },
};

export const Small: ButtonStory = {
  args: {
    children: 'Small Button',
    variant: 'primary',
    size: 'sm',
  },
};

export const Large: ButtonStory = {
  args: {
    children: 'Large Button',
    variant: 'primary',
    size: 'lg',
  },
};

export const WithLeftIcon: ButtonStory = {
  args: {
    children: 'Add to Favorites',
    variant: 'primary',
    leftIcon: <Heart className="w-5 h-5" />,
  },
};

export const WithRightIcon: ButtonStory = {
  args: {
    children: 'Download PDF',
    variant: 'secondary',
    rightIcon: <Download className="w-5 h-5" />,
  },
};

export const Loading: ButtonStory = {
  args: {
    children: 'Save Changes',
    variant: 'primary',
    isLoading: true,
    loadingAction: 'save',
  },
  parameters: {
    docs: {
      description: {
        story: 'Loading state with contextual message "Saving your changes..."',
      },
    },
  },
};

export const LoadingSubmit: ButtonStory = {
  args: {
    children: 'Submit Form',
    variant: 'primary',
    isLoading: true,
    loadingAction: 'submit',
  },
  parameters: {
    docs: {
      description: {
        story: 'Loading state with contextual message "Submitting..."',
      },
    },
  },
};

export const LoadingCustomText: ButtonStory = {
  args: {
    children: 'Process Payment',
    variant: 'primary',
    isLoading: true,
    loadingText: 'Processing payment...',
  },
  parameters: {
    docs: {
      description: {
        story: 'Loading state with custom loading text',
      },
    },
  },
};

export const Disabled: ButtonStory = {
  args: {
    children: 'Disabled Button',
    variant: 'primary',
    disabled: true,
  },
};

export const FullWidth: ButtonStory = {
  args: {
    children: 'Full Width Button',
    variant: 'primary',
    fullWidth: true,
  },
  parameters: {
    layout: 'padded',
  },
};

export const AllVariants: ButtonStory = {
  render: () => (
    <div className="space-y-4 p-4">
      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Variants</h3>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="tertiary">Tertiary</Button>
          <Button variant="danger">Danger</Button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Sizes</h3>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">With Icons</h3>
        <div className="flex flex-wrap gap-3">
          <Button leftIcon={<Heart className="w-5 h-5" />}>Favorite</Button>
          <Button rightIcon={<Download className="w-5 h-5" />} variant="secondary">Download</Button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">States</h3>
        <div className="flex flex-wrap gap-3">
          <Button isLoading loadingAction="save">Loading</Button>
          <Button disabled>Disabled</Button>
        </div>
      </div>
    </div>
  ),
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        story: 'Overview of all button variants, sizes, and states',
      },
    },
  },
};

/* ===============================================
   ICON BUTTON STORIES
   =============================================== */

const iconButtonMeta: Meta<typeof IconButton> = {
  title: 'Components/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
Icon-only button with required ARIA labels for accessibility.

**Features:**
- Required \`ariaLabel\` for screen readers
- Touch target compliant (minimum 44x44px)
- Multiple variants (default, danger, success, info)
- Optional hover background
- Consistent focus states
- Dark mode support

**Accessibility:**
- Requires \`ariaLabel\` prop (enforced by TypeScript)
- Auto-adds \`title\` attribute for tooltips
- WCAG AA compliant focus indicators
        `,
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'danger', 'success', 'info'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    showBackground: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
  },
};

export const IconDefault: StoryObj<typeof IconButton> = {
  args: {
    icon: <Settings className="w-5 h-5" />,
    ariaLabel: 'Settings',
  },
};

export const IconDanger: StoryObj<typeof IconButton> = {
  args: {
    icon: <Trash className="w-5 h-5" />,
    ariaLabel: 'Delete item',
    variant: 'danger',
  },
};

export const IconSuccess: StoryObj<typeof IconButton> = {
  args: {
    icon: <Plus className="w-5 h-5" />,
    ariaLabel: 'Add item',
    variant: 'success',
  },
};

export const IconInfo: StoryObj<typeof IconButton> = {
  args: {
    icon: <Search className="w-5 h-5" />,
    ariaLabel: 'Search',
    variant: 'info',
  },
};

export const IconSmall: StoryObj<typeof IconButton> = {
  args: {
    icon: <Heart className="w-4 h-4" />,
    ariaLabel: 'Favorite',
    size: 'sm',
  },
};

export const IconLarge: StoryObj<typeof IconButton> = {
  args: {
    icon: <Settings className="w-6 h-6" />,
    ariaLabel: 'Settings',
    size: 'lg',
  },
};

export const IconNoBackground: StoryObj<typeof IconButton> = {
  args: {
    icon: <Edit className="w-5 h-5" />,
    ariaLabel: 'Edit',
    showBackground: false,
  },
  parameters: {
    docs: {
      description: {
        story: 'Icon button without hover background',
      },
    },
  },
};

export const IconDisabled: StoryObj<typeof IconButton> = {
  args: {
    icon: <Star className="w-5 h-5" />,
    ariaLabel: 'Rate',
    disabled: true,
  },
};

export const IconButtonGallery: StoryObj<typeof IconButton> = {
  render: () => (
    <div className="space-y-6 p-4">
      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Variants</h3>
        <div className="flex gap-3">
          <IconButton icon={<Settings className="w-5 h-5" />} ariaLabel="Settings" variant="default" />
          <IconButton icon={<Trash className="w-5 h-5" />} ariaLabel="Delete" variant="danger" />
          <IconButton icon={<Plus className="w-5 h-5" />} ariaLabel="Add" variant="success" />
          <IconButton icon={<Search className="w-5 h-5" />} ariaLabel="Search" variant="info" />
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Sizes</h3>
        <div className="flex items-center gap-3">
          <IconButton icon={<Heart className="w-4 h-4" />} ariaLabel="Favorite" size="sm" />
          <IconButton icon={<Heart className="w-5 h-5" />} ariaLabel="Favorite" size="md" />
          <IconButton icon={<Heart className="w-6 h-6" />} ariaLabel="Favorite" size="lg" />
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Background Options</h3>
        <div className="flex gap-3">
          <IconButton icon={<Edit className="w-5 h-5" />} ariaLabel="Edit" showBackground={true} />
          <IconButton icon={<Edit className="w-5 h-5" />} ariaLabel="Edit" showBackground={false} />
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">States</h3>
        <div className="flex gap-3">
          <IconButton icon={<Star className="w-5 h-5" />} ariaLabel="Rate" />
          <IconButton icon={<Star className="w-5 h-5" />} ariaLabel="Rate" disabled />
        </div>
      </div>
    </div>
  ),
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        story: 'Overview of all icon button variants, sizes, and states',
      },
    },
  },
};
