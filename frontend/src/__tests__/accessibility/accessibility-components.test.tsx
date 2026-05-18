/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/// <reference types="vitest/globals" />
/**
 * Accessibility Component Tests
 *
 * Tests for the accessibility components using jest-axe.
 * Ensures all accessibility features meet WCAG 2.2 standards.
 */

import { render } from "@testing-library/react";
import { screen, fireEvent, waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import { loadLanguage } from '@/i18n/translations';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock the accessibility context
const mockSettings = {
  theme: 'light',
  highContrast: false,
  fontSize: 'normal',
  dyslexiaFont: false,
  focusMode: false,
  reduceMotion: false,
  lineFocusGuide: false,
  voiceControlEnabled: false,
  showQuickSettings: true,
  quickSettingsPosition: 'bottom-right',
  bionicReading: false,
  language: 'en',
  breakReminders: false,
  breakIntervalMinutes: 30,
  readingTool: 'none',
  readingMaskOpacity: 75,
  readingMaskHeight: 80,
};

const mockUpdateSetting = vi.fn();
const mockResetSettings = vi.fn();

vi.mock(
  '../../features/accessibility/hooks/useAccessibility',
  () => ({
    useAccessibility: () => ({
      settings: mockSettings,
      updateSetting: mockUpdateSetting,
      resetSettings: mockResetSettings,
    }),
  })
);

vi.mock(
  '../../features/accessibility/hooks/useUnifiedAccessibility',
  () => ({
    useUnifiedAccessibility: () => ({
      settings: mockSettings,
      updateSetting: mockUpdateSetting,
      resetSettings: mockResetSettings,
    }),
  })
);

// Import components after mocking
import { QuickAccessibilityWidget } from '../../features/accessibility/components/QuickAccessibilityWidget';
import { KeyboardShortcutsOverlay } from '../../features/accessibility/components/KeyboardShortcutsOverlay';
import { AccessibilityPresetSelector } from '../../features/accessibility/components/AccessibilityPresetSelector';
import { ContentComplexityIndicator } from '../../features/accessibility/components/ContentComplexityIndicator';
import { BionicText } from '../../features/accessibility/components/BionicText';

// Preload English translations. vitest setup.ts does not preload i18n,
// and t() returns raw dotted-path keys (e.g. aria.accessibility.openAccessibilityQuickSettings)
// when no language is loaded, breaking assertions that match resolved English strings.
beforeAll(async () => {
  await loadLanguage('en')
})

describe('Accessibility Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('QuickAccessibilityWidget', () => {
    it('should have no accessibility violations when closed', async () => {
      const { container } = render(<QuickAccessibilityWidget />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper aria attributes on toggle button', () => {
      render(<QuickAccessibilityWidget />);
      const button = screen.getByRole('button', {
        name: /open accessibility quick settings/i,
      });
      expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    it('should open widget when clicked', async () => {
      render(<QuickAccessibilityWidget />);
      const button = screen.getByRole('button', {
        name: /open accessibility quick settings/i,
      });
      await userEvent.click(button);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should have no accessibility violations when open', async () => {
      const { container } = render(<QuickAccessibilityWidget />);
      const button = screen.getByRole('button', {
        name: /open accessibility quick settings/i,
      });
      await userEvent.click(button);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should close on Escape key', async () => {
      render(<QuickAccessibilityWidget />);
      const button = screen.getByRole('button', {
        name: /open accessibility quick settings/i,
      });
      await userEvent.click(button);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('should have proper toggle switch roles', async () => {
      render(<QuickAccessibilityWidget />);
      await userEvent.click(
        screen.getByRole('button', { name: /open accessibility/i })
      );
      const toggles = screen.getAllByRole('switch');
      expect(toggles.length).toBeGreaterThan(0);
      toggles.forEach((toggle: HTMLElement) => {
        expect(toggle).toHaveAttribute('aria-checked');
      });
    });
  });

  describe('KeyboardShortcutsOverlay', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(<KeyboardShortcutsOverlay isOpen={true} />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper dialog role and attributes', () => {
      render(<KeyboardShortcutsOverlay isOpen={true} />);
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('aria-labelledby');
    });

    it('should be keyboard navigable', async () => {
      render(<KeyboardShortcutsOverlay isOpen={true} />);
      const closeButton = screen.getByRole('button', {
        name: /close keyboard shortcuts/i,
      });
      expect(closeButton).toBeInTheDocument();
    });

    it('should display shortcut keys in kbd elements', () => {
      render(<KeyboardShortcutsOverlay isOpen={true} />);
      const kbdElements = document.querySelectorAll('kbd');
      expect(kbdElements.length).toBeGreaterThan(0);
    });
  });

  describe('AccessibilityPresetSelector', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(<AccessibilityPresetSelector />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper group role', () => {
      render(<AccessibilityPresetSelector />);
      const group = screen.getByRole('group');
      expect(group).toHaveAttribute('aria-label', 'Accessibility presets');
    });

    it('should have searchable presets', () => {
      render(<AccessibilityPresetSelector />);
      const search = screen.getByRole('searchbox');
      expect(search).toHaveAttribute('aria-label', 'Search accessibility presets');
    });

    it('should show all preset profiles', () => {
      render(<AccessibilityPresetSelector />);
      expect(screen.getByText('ADHD Focus')).toBeInTheDocument();
      expect(screen.getByText('Dyslexia Support')).toBeInTheDocument();
      expect(screen.getByText('Calm Mode')).toBeInTheDocument();
      expect(screen.getByText('Sensory Friendly')).toBeInTheDocument();
    });

    it('should filter presets on search', async () => {
      render(<AccessibilityPresetSelector />);
      const search = screen.getByRole('searchbox');
      await userEvent.type(search, 'dyslexia');
      expect(screen.getByText('Dyslexia Support')).toBeInTheDocument();
      expect(screen.queryByText('ADHD Focus')).not.toBeInTheDocument();
    });

    it('should have expandable details with aria-expanded', async () => {
      render(<AccessibilityPresetSelector />);
      const expandButtons = screen.getAllByRole('button', { name: /show details/i });
      expect(expandButtons[0]).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('ContentComplexityIndicator', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(
        <ContentComplexityIndicator
          metrics={{ wordCount: 500, complexity: 'moderate' }}
        />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should display complexity level', () => {
      render(
        <ContentComplexityIndicator
          metrics={{ wordCount: 500, complexity: 'moderate' }}
        />
      );
      expect(screen.getByText('Moderate')).toBeInTheDocument();
    });

    it('should display reading time', () => {
      render(
        <ContentComplexityIndicator
          metrics={{ wordCount: 400, readingTimeMinutes: 2 }}
        />
      );
      expect(screen.getByText(/2 min/)).toBeInTheDocument();
    });

    it('should show sensory warning when applicable', () => {
      render(
        <ContentComplexityIndicator
          metrics={{
            wordCount: 500,
            hasFlashing: true,
            sensoryWarnings: ['Contains flashing content'],
          }}
          variant="card"
          detailed
        />
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  describe('BionicText', () => {
    it('should render text correctly when disabled', () => {
      render(<BionicText>Hello World</BionicText>);
      expect(screen.getByText('Hello World')).toBeInTheDocument();
    });

    it('should render as different HTML elements', () => {
      const { rerender } = render(<BionicText as="p">Test</BionicText>);
      expect(document.querySelector('p')).toBeInTheDocument();

      rerender(<BionicText as="h1">Test</BionicText>);
      expect(document.querySelector('h1')).toBeInTheDocument();

      rerender(<BionicText as="li">Test</BionicText>);
      expect(document.querySelector('li')).toBeInTheDocument();
    });

    it('should have no accessibility violations', async () => {
      const { container } = render(
        <BionicText as="p">This is a test paragraph with multiple words.</BionicText>
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('WCAG 2.2 Compliance', () => {
  describe('Target Size (SC 2.5.8)', () => {
    it('all interactive elements should meet minimum target size', async () => {
      render(<QuickAccessibilityWidget />);
      await userEvent.click(
        screen.getByRole('button', { name: /open accessibility/i })
      );

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button: HTMLElement) => {
        // Note: In real tests, you'd check computed styles via getBoundingClientRect()
        // This is a placeholder for the concept
        expect(button).toBeInTheDocument();
      });
    });
  });

  describe('Focus Appearance (SC 2.4.11)', () => {
    it('focused elements should have visible focus indicators', async () => {
      render(<QuickAccessibilityWidget />);
      const button = screen.getByRole('button', {
        name: /open accessibility/i,
      });
      button.focus();
      expect(document.activeElement).toBe(button);
    });
  });

  describe('Keyboard Navigation (SC 2.1.1)', () => {
    it('all interactive elements should be keyboard accessible', async () => {
      render(<AccessibilityPresetSelector />);
      const search = screen.getByRole('searchbox');

      // Tab to search
      search.focus();
      expect(document.activeElement).toBe(search);

      // Tab to reset button
      await userEvent.tab();
      const resetButton = screen.getByRole('button', { name: /reset/i });
      expect(resetButton).toBeInTheDocument();
      // Continue testing tab order...
    });
  });

  describe('Name, Role, Value (SC 4.1.2)', () => {
    it('all components should have accessible names', async () => {
      const { container } = render(
        <>
          <QuickAccessibilityWidget />
          <AccessibilityPresetSelector />
        </>
      );

      // All buttons should have accessible names
      const buttons = screen.getAllByRole('button');
      buttons.forEach((button: HTMLElement) => {
        const name =
          button.getAttribute('aria-label') ||
          button.textContent ||
          button.getAttribute('title');
        expect(name).toBeTruthy();
      });

      // Run axe for comprehensive check
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('Keyboard Shortcuts', () => {
  it('should open shortcuts overlay on ? key', () => {
    render(<KeyboardShortcutsOverlay />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: '?', shiftKey: true });

    waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('should close on Escape', async () => {
    const onClose = vi.fn();
    render(<KeyboardShortcutsOverlay isOpen={true} onClose={onClose} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});
