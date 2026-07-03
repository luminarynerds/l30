/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest';
import { render as rtlRender, screen, type RenderOptions } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { I18nProvider } from '@/i18n/I18nContext';
import { BrandingProvider } from '@/contexts/BrandingContext';
import EmotionalSupportPanel from '../EmotionalSupportPanel';

// EmotionalSupportPanel calls useTranslation(), which now requires
// I18nProvider (and I18nProvider itself requires BrandingProvider).
function render(ui: ReactElement, options?: RenderOptions) {
  return rtlRender(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <BrandingProvider>
        <I18nProvider>{children}</I18nProvider>
      </BrandingProvider>
    ),
    ...options,
  });
}

describe('EmotionalSupportPanel peer support additions', () => {
  it('shows new peer support channels and shared support language', () => {
    render(<EmotionalSupportPanel />);

    expect(screen.getByText('Advice exchange forum')).toBeInTheDocument();
    expect(screen.getByText('New staff questions channel')).toBeInTheDocument();
    expect(screen.getByText('Veterans share wisdom')).toBeInTheDocument();
    expect(screen.getByText('Cross-branch connections')).toBeInTheDocument();
    expect(screen.getByText(/support without judgement/i)).toBeInTheDocument();
  });

  it('allows enabling hard-day status and sharing celebrations', async () => {
    const user = userEvent.setup();
    render(<EmotionalSupportPanel />);

    await user.click(screen.getByLabelText(/Set “Having a hard day” status/i));
    expect(screen.getByText(/Support mode is live/i)).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/Share a win: helped a patron/i),
      'Team de-escalated a tense moment together and thanked each other.'
    );
    await user.click(screen.getByRole('button', { name: /Share celebration/i }));

    expect(screen.getByText(/Celebration posted/i)).toBeInTheDocument();
  });
});
