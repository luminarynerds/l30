/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Accessibility Components Index
 *
 * Exports all accessibility-related components for easy importing.
 */

// Core overlay and integration
export { AccessibilityOverlay } from './AccessibilityOverlay';
export { default as AccessibilityOverlayDefault } from './AccessibilityOverlay';

// Color blind support
export { ColorBlindFilters } from './ColorBlindFilters';
export { default as ColorBlindFiltersDefault } from './ColorBlindFilters';

// Reading assistance
export { ReadingMask } from './ReadingMask';
export { default as ReadingMaskDefault } from './ReadingMask';
export { LineFocusGuide } from './LineFocusGuide';
export { default as LineFocusGuideDefault } from './LineFocusGuide';

// Session and break management
export { SessionTimeAwareness } from './SessionTimeAwareness';
export { default as SessionTimeAwarenessDefault } from './SessionTimeAwareness';

// Voice control
export { VoiceControlIndicator } from './VoiceControlIndicator';
export { default as VoiceControlIndicatorDefault } from './VoiceControlIndicator';

// Quick toggle widget
export { QuickAccessibilityWidget } from './QuickAccessibilityWidget';
export { default as QuickAccessibilityWidgetDefault } from './QuickAccessibilityWidget';

// Neurodivergent-first components
export { ReadingRuler, useReadingRuler } from './ReadingRuler';
export { default as ReadingRulerDefault } from './ReadingRuler';
export type { ReadingRulerProps } from './ReadingRuler';

export { BlindersOverlay, useBlinders } from './BlindersOverlay';
export { default as BlindersOverlayDefault } from './BlindersOverlay';
export type { BlindersOverlayProps } from './BlindersOverlay';



