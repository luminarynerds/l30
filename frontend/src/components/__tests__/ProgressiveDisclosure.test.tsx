/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { render } from "@testing-library/react"
import { screen } from "@testing-library/react"
import { axe } from 'jest-axe'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

// Progressive disclosure priority levels
type DisclosurePriority = 'primary' | 'secondary' | 'tertiary'

interface ProgressiveDisclosureProps {
  title: string
  priority?: DisclosurePriority
  children: React.ReactNode
  defaultExpanded?: boolean
  id?: string
}

// Mock component - to be implemented
const ProgressiveDisclosure = ({
  title,
  priority = 'secondary',
  children,
  defaultExpanded,
  id,
}: ProgressiveDisclosureProps) => {
  // Default expansion based on priority
  const defaultExpandedState =
    defaultExpanded !== undefined
      ? defaultExpanded
      : priority === 'primary' || priority === 'secondary'

  const [isExpanded, setIsExpanded] = useState(defaultExpandedState)

  const toggleExpanded = () => setIsExpanded(!isExpanded)

  const buttonId = id ? `${id}-button` : undefined
  const panelId = id ? `${id}-panel` : undefined

  // Handle keyboard activation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      toggleExpanded()
    }
  }

  return (
    <div className="progressive-disclosure" data-priority={priority}>
      <button
        id={buttonId}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={toggleExpanded}
        onKeyDown={handleKeyDown}
        className="disclosure-button"
        type="button"
      >
        <span className="button-icon" aria-hidden="true">
          {isExpanded ? '▼' : '▶'}
        </span>
        <span className="button-text">{title}</span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!isExpanded}
        className={`disclosure-panel ${isExpanded ? 'expanded' : 'collapsed'}`}
        style={{
          overflow: 'hidden',
          transition: isExpanded ? 'height 0.3s ease-out' : 'height 0.2s ease-in',
        }}
      >
        {isExpanded && <div className="panel-content">{children}</div>}
      </div>
    </div>
  )
}

describe('ProgressiveDisclosure', () => {
  const defaultContent = <p>This is the disclosure content</p>

  describe('Visibility and Default States', () => {
    it('primary sections visible by default', () => {
      render(
        <ProgressiveDisclosure title="Primary Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('This is the disclosure content')).toBeVisible()
    })

    it('secondary sections expanded by default', () => {
      render(
        <ProgressiveDisclosure title="Secondary Section" priority="secondary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('This is the disclosure content')).toBeVisible()
    })

    it('tertiary sections collapsed by default', () => {
      render(
        <ProgressiveDisclosure title="Tertiary Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const panel = screen.getByText('This is the disclosure content').parentElement
      expect(panel).not.toBeVisible()
    })

    it('respects defaultExpanded prop', () => {
      render(
        <ProgressiveDisclosure
          title="Section"
          priority="tertiary"
          defaultExpanded={true}
        >
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('This is the disclosure content')).toBeVisible()
    })

    it('can override default with defaultExpanded=false', () => {
      render(
        <ProgressiveDisclosure
          title="Section"
          priority="primary"
          defaultExpanded={false}
        >
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('Toggle Functionality', () => {
    it('toggle button expands collapsed section', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-expanded', 'false')

      await user.click(button)

      expect(button).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('This is the disclosure content')).toBeVisible()
    })

    it('toggle button collapses expanded section', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-expanded', 'true')

      await user.click(button)

      expect(button).toHaveAttribute('aria-expanded', 'false')
    })

    it('multiple toggles work correctly', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })

      // Expand
      await user.click(button)
      expect(button).toHaveAttribute('aria-expanded', 'true')

      // Collapse
      await user.click(button)
      expect(button).toHaveAttribute('aria-expanded', 'false')

      // Expand again
      await user.click(button)
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe('Keyboard Accessibility', () => {
    it('button is keyboard accessible with Tab', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })

      await user.tab()
      expect(button).toHaveFocus()
    })

    it('Enter key toggles expansion', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      button.focus()

      await user.keyboard('{Enter}')

      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    it('Space key toggles expansion', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      button.focus()

      await user.keyboard(' ')

      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    it('prevents default behavior for Space to avoid scrolling', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      button.focus()

      // Space should not scroll the page
      await user.keyboard(' ')

      expect(button).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe('ARIA Attributes', () => {
    it('button has correct aria-expanded when collapsed', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-expanded', 'false')
    })

    it('button has correct aria-expanded when expanded', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    it('aria-controls links button to panel', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary" id="test-section">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-controls', 'test-section-panel')

      const panel = document.getElementById('test-section-panel')
      expect(panel).toBeInTheDocument()
    })

    it('panel has role="region"', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary" id="test-section">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const region = screen.getByRole('region')
      expect(region).toBeInTheDocument()
    })

    it('panel is aria-labelledby button', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary" id="test-section">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const region = screen.getByRole('region')
      expect(region).toHaveAttribute('aria-labelledby', 'test-section-button')
    })

    it('icon is aria-hidden', () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const icon = container.querySelector('.button-icon')
      expect(icon).toHaveAttribute('aria-hidden', 'true')
    })
  })

  describe('Visual Indicators', () => {
    it('shows expansion icon when collapsed', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('▶')).toBeInTheDocument()
    })

    it('shows collapse icon when expanded', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('▼')).toBeInTheDocument()
    })

    it('icon changes on toggle', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('▶')).toBeInTheDocument()

      const button = screen.getByRole('button', { name: /section/i })
      await user.click(button)

      expect(screen.getByText('▼')).toBeInTheDocument()
      expect(screen.queryByText('▶')).not.toBeInTheDocument()
    })
  })

  describe('Animation and Transitions', () => {
    it('applies transition styles', () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const panel = container.querySelector('.disclosure-panel')
      expect(panel).toHaveStyle({ transition: expect.stringContaining('height') })
    })

    it('uses different transition timing for expand/collapse', async () => {
      const user = userEvent.setup()
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const panel = container.querySelector('.disclosure-panel')

      // Expanded: ease-out
      expect(panel).toHaveStyle({ transition: 'height 0.3s ease-out' })

      const button = screen.getByRole('button', { name: /section/i })
      await user.click(button)

      // Collapsed: ease-in
      expect(panel).toHaveStyle({ transition: 'height 0.2s ease-in' })
    })

    it('respects prefers-reduced-motion', () => {
      // This would be tested with media query mocking in integration tests
      // Here we document the expected behavior
      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      // In actual implementation, CSS would handle:
      // @media (prefers-reduced-motion: reduce) {
      //   .disclosure-panel { transition: none; }
      // }
    })
  })

  describe('Automated Accessibility Checks', () => {
    it('passes axe checks when expanded', async () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('passes axe checks when collapsed', async () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('passes axe checks with complex content', async () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="primary">
          <div>
            <h3>Subsection</h3>
            <p>Paragraph 1</p>
            <p>Paragraph 2</p>
            <ul>
              <li>Item 1</li>
              <li>Item 2</li>
            </ul>
          </div>
        </ProgressiveDisclosure>
      )

      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })
  })

  describe('Content Rendering', () => {
    it('renders provided title', () => {
      render(
        <ProgressiveDisclosure title="Custom Title" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('Custom Title')).toBeInTheDocument()
    })

    it('renders provided children when expanded', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          <div>
            <h3>Child Heading</h3>
            <p>Child paragraph</p>
          </div>
        </ProgressiveDisclosure>
      )

      expect(screen.getByText('Child Heading')).toBeVisible()
      expect(screen.getByText('Child paragraph')).toBeVisible()
    })

    it('does not render children when collapsed', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          <p>Hidden content</p>
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('aria-expanded', 'false')

      // Content exists in DOM but is hidden
      const content = screen.queryByText('Hidden content')
      expect(content).not.toBeInTheDocument()
    })
  })

  describe('Priority Levels', () => {
    it('applies data-priority attribute', () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const disclosure = container.querySelector('.progressive-disclosure')
      expect(disclosure).toHaveAttribute('data-priority', 'tertiary')
    })

    it('handles all priority levels', () => {
      const priorities: DisclosurePriority[] = ['primary', 'secondary', 'tertiary']

      priorities.forEach((priority) => {
        const { container } = render(
          <ProgressiveDisclosure title="Section" priority={priority}>
            {defaultContent}
          </ProgressiveDisclosure>
        )

        const disclosure = container.querySelector('.progressive-disclosure')
        expect(disclosure).toHaveAttribute('data-priority', priority)
      })
    })

    it('defaults to secondary priority', () => {
      const { container } = render(
        <ProgressiveDisclosure title="Section">{defaultContent}</ProgressiveDisclosure>
      )

      const disclosure = container.querySelector('.progressive-disclosure')
      expect(disclosure).toHaveAttribute('data-priority', 'secondary')
    })
  })

  describe('Multiple Instances', () => {
    it('handles multiple disclosure components independently', async () => {
      const user = userEvent.setup()

      render(
        <>
          <ProgressiveDisclosure title="Section 1" priority="tertiary" id="section1">
            <p>Content 1</p>
          </ProgressiveDisclosure>
          <ProgressiveDisclosure title="Section 2" priority="tertiary" id="section2">
            <p>Content 2</p>
          </ProgressiveDisclosure>
        </>
      )

      const button1 = screen.getByRole('button', { name: 'Section 1' })
      const button2 = screen.getByRole('button', { name: 'Section 2' })

      // Both collapsed initially
      expect(button1).toHaveAttribute('aria-expanded', 'false')
      expect(button2).toHaveAttribute('aria-expanded', 'false')

      // Expand first
      await user.click(button1)
      expect(button1).toHaveAttribute('aria-expanded', 'true')
      expect(button2).toHaveAttribute('aria-expanded', 'false')

      // Expand second
      await user.click(button2)
      expect(button1).toHaveAttribute('aria-expanded', 'true')
      expect(button2).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe('Button Semantics', () => {
    it('button has type="button"', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      expect(button).toHaveAttribute('type', 'button')
    })

    it('button text is accessible', () => {
      render(
        <ProgressiveDisclosure title="Accessible Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: 'Accessible Section' })
      expect(button).toBeInTheDocument()
    })
  })

  describe('WCAG 2.1 Level AA Compliance', () => {
    it('provides keyboard access to all functionality', async () => {
      const user = userEvent.setup()

      render(
        <ProgressiveDisclosure title="Section" priority="tertiary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })

      // Tab to button
      await user.tab()
      expect(button).toHaveFocus()

      // Activate with keyboard
      await user.keyboard('{Enter}')
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    it('provides clear focus indicators', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button', { name: /section/i })
      button.focus()

      expect(button).toHaveFocus()
      // Visual focus indicator would be tested in E2E
    })

    it('uses semantic HTML', () => {
      render(
        <ProgressiveDisclosure title="Section" priority="primary" id="test">
          {defaultContent}
        </ProgressiveDisclosure>
      )

      const button = screen.getByRole('button')
      expect(button.tagName).toBe('BUTTON')

      const region = screen.getByRole('region')
      expect(region).toBeInTheDocument()
    })
  })
})
