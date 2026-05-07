/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Accessibility Components Storybook Stories
 *
 * Interactive documentation for all accessibility components.
 */

import type React from 'react';

// Define minimal Storybook-compatible types for documentation purposes
 
type Meta<T> = {
  title: string;
  component: T;
  tags?: string[];
  parameters?: Record<string, unknown>;
  decorators?: Array<(Story: React.ComponentType) => React.ReactElement>;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type StoryObj<_T> = {
  args?: Record<string, unknown>;
  render?: (args: Record<string, unknown>) => React.ReactElement;
  parameters?: Record<string, unknown>;
};

// Components
import { AccessibilityPresetSelector } from './AccessibilityPresetSelector';
import { KeyboardShortcutsOverlay } from './KeyboardShortcutsOverlay';
import { ContrastChecker } from './ContrastChecker';
import { SettingsExportImport } from './SettingsExportImport';
import { AccessibilityOnboarding } from './AccessibilityOnboarding';
import { ContentComplexityIndicator } from './ContentComplexityIndicator';
import { BionicText } from './BionicText';
import { QuickAccessibilityWidget } from './QuickAccessibilityWidget';

// Mock context provider for stories
const MockAccessibilityProvider = ({ children }: { children: React.ReactNode }) => {
  return <div className="p-4">{children}</div>;
};

/* ===============================================
   PRESET SELECTOR STORIES
   =============================================== */

const presetMeta: Meta<typeof AccessibilityPresetSelector> = {
  title: 'Accessibility/Preset Selector',
  component: AccessibilityPresetSelector,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
The Accessibility Preset Selector allows users to quickly apply pre-configured
accessibility settings with a single click. Includes presets for ADHD, Dyslexia,
Anxiety, and other accessibility needs.
        `,
      },
    },
  },
  decorators: [(Story: React.ComponentType) => <MockAccessibilityProvider><Story /></MockAccessibilityProvider>],
};

export default presetMeta;

type PresetStory = StoryObj<typeof AccessibilityPresetSelector>;

export const PresetSelector: PresetStory = {
  args: {
    variant: 'grid',
    showCommonPairs: true,
  },
};

export const PresetSelectorList: PresetStory = {
  args: {
    variant: 'list',
  },
  parameters: {
    docs: {
      description: {
        story: 'List variant for narrower layouts.',
      },
    },
  },
};

/* ===============================================
   KEYBOARD SHORTCUTS STORIES
   =============================================== */

export const keyboardMeta: Meta<typeof KeyboardShortcutsOverlay> = {
  title: 'Accessibility/Keyboard Shortcuts',
  component: KeyboardShortcutsOverlay,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
Displays all available keyboard shortcuts. Users can press "?" anywhere
in the app to toggle this overlay.
        `,
      },
    },
  },
};

export const KeyboardShortcuts: StoryObj<typeof KeyboardShortcutsOverlay> = {
  args: {
    isOpen: true,
  },
  render: (args: Record<string, unknown>) => (
    <div className="min-h-screen bg-earth-100 dark:bg-earth-900 p-8">
      <KeyboardShortcutsOverlay {...args} />
    </div>
  ),
};

/* ===============================================
   CONTRAST CHECKER STORIES
   =============================================== */

export const contrastMeta: Meta<typeof ContrastChecker> = {
  title: 'Accessibility/Contrast Checker',
  component: ContrastChecker,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Interactive color contrast checker that calculates WCAG 2.1 contrast ratios
and provides compliance level indicators.
        `,
      },
    },
  },
};

export const ContrastCheckerDefault: StoryObj<typeof ContrastChecker> = {
  args: {
    initialForeground: '#333333',
    initialBackground: '#ffffff',
    showCommonPairs: true,
  },
};

export const ContrastCheckerLowContrast: StoryObj<typeof ContrastChecker> = {
  args: {
    initialForeground: '#999999',
    initialBackground: '#ffffff',
    showCommonPairs: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Example showing a low contrast color combination that fails WCAG.',
      },
    },
  },
};

export const ContrastCheckerBrandColors: StoryObj<typeof ContrastChecker> = {
  args: {
    initialForeground: '#C67C48',
    initialBackground: '#F9F6F0',
    showCommonPairs: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Checking brand colors for accessibility compliance.',
      },
    },
  },
};

/* ===============================================
   SETTINGS EXPORT/IMPORT STORIES
   =============================================== */

export const exportMeta: Meta<typeof SettingsExportImport> = {
  title: 'Accessibility/Settings Export Import',
  component: SettingsExportImport,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Allows users to export their accessibility settings to a JSON file and
import settings from a file or shareable link.
        `,
      },
    },
  },
  decorators: [(Story: React.ComponentType) => <MockAccessibilityProvider><Story /></MockAccessibilityProvider>],
};

export const SettingsExportImportPanel: StoryObj<typeof SettingsExportImport> = {
  args: {
    variant: 'panel',
  },
};

export const SettingsExportImportButtons: StoryObj<typeof SettingsExportImport> = {
  args: {
    variant: 'buttons',
  },
  parameters: {
    docs: {
      description: {
        story: 'Compact button variant for toolbars.',
      },
    },
  },
};

/* ===============================================
   ONBOARDING WIZARD STORIES
   =============================================== */

export const onboardingMeta: Meta<typeof AccessibilityOnboarding> = {
  title: 'Accessibility/Onboarding Wizard',
  component: AccessibilityOnboarding,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
Step-by-step wizard that guides new users through accessibility options.
Helps users discover features they might benefit from.
        `,
      },
    },
  },
  decorators: [(Story: React.ComponentType) => <MockAccessibilityProvider><Story /></MockAccessibilityProvider>],
};

export const OnboardingModal: StoryObj<typeof AccessibilityOnboarding> = {
  args: {
    variant: 'modal',
  },
  render: (args: Record<string, unknown>) => (
    <div className="min-h-screen bg-earth-100 dark:bg-earth-900">
      <AccessibilityOnboarding {...args} />
    </div>
  ),
};

export const OnboardingInline: StoryObj<typeof AccessibilityOnboarding> = {
  args: {
    variant: 'inline',
  },
  render: (args: Record<string, unknown>) => (
    <div className="max-w-2xl mx-auto p-8">
      <AccessibilityOnboarding {...args} />
    </div>
  ),
};

/* ===============================================
   CONTENT COMPLEXITY INDICATOR STORIES
   =============================================== */

export const complexityMeta: Meta<typeof ContentComplexityIndicator> = {
  title: 'Accessibility/Content Complexity',
  component: ContentComplexityIndicator,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Displays content difficulty, reading time, and sensory warnings.
Helps users make informed decisions before engaging with content.
        `,
      },
    },
  },
};

export const ComplexityBadge: StoryObj<typeof ContentComplexityIndicator> = {
  args: {
    metrics: {
      wordCount: 500,
      complexity: 'moderate',
      readingTimeMinutes: 3,
    },
    variant: 'badge',
  },
};

export const ComplexityCard: StoryObj<typeof ContentComplexityIndicator> = {
  args: {
    metrics: {
      wordCount: 1500,
      complexity: 'complex',
      readingTimeMinutes: 8,
      hasVideo: true,
      hasAudio: true,
    },
    variant: 'card',
    detailed: true,
  },
};

export const ComplexityWithWarnings: StoryObj<typeof ContentComplexityIndicator> = {
  args: {
    metrics: {
      wordCount: 800,
      complexity: 'moderate',
      hasFlashing: true,
      hasAutoplay: true,
      sensoryWarnings: ['Contains strobe effects', 'Loud audio'],
    },
    variant: 'card',
    detailed: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Showing sensory warnings for content that may affect sensitive users.',
      },
    },
  },
};

/* ===============================================
   BIONIC TEXT STORIES
   =============================================== */

export const bionicMeta: Meta<typeof BionicText> = {
  title: 'Accessibility/Bionic Text',
  component: BionicText,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Renders text with bionic reading format - the first portion of each word
is bolded to help guide the eye and improve reading speed.
        `,
      },
    },
  },
  decorators: [(Story: React.ComponentType) => <MockAccessibilityProvider><Story /></MockAccessibilityProvider>],
};

export const BionicTextParagraph: StoryObj<typeof BionicText> = {
  args: {
    children:
      'Bionic reading is a method that guides the eyes through artificial fixation points. By bolding the first few letters of each word, your brain can complete the word faster.',
    as: 'p',
    enabled: true,
  },
};

export const BionicTextHeading: StoryObj<typeof BionicText> = {
  args: {
    children: 'Welcome to Accessibility Features',
    as: 'h2',
    className: 'text-2xl font-bold',
    enabled: true,
  },
};

/* ===============================================
   QUICK WIDGET STORIES
   =============================================== */

export const widgetMeta: Meta<typeof QuickAccessibilityWidget> = {
  title: 'Accessibility/Quick Widget',
  component: QuickAccessibilityWidget,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
Floating accessibility widget that provides quick access to common
accessibility settings without leaving the current page.
        `,
      },
    },
  },
  decorators: [(Story: React.ComponentType) => <MockAccessibilityProvider><Story /></MockAccessibilityProvider>],
};

export const QuickWidget: StoryObj<typeof QuickAccessibilityWidget> = {
  render: () => (
    <div className="min-h-screen bg-earth-100 dark:bg-earth-900 p-8">
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
        Click the accessibility button in the bottom corner to open the widget.
      </p>
      <QuickAccessibilityWidget />
    </div>
  ),
};
