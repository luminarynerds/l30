/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Neurodivergent Accessibility Types
 *
 * Type definitions for neurodivergent-specific accessibility features.
 * Includes types for all 6 neurodivergent-first components.
 */

// ============================================================================
// Break Reminder Types
// ============================================================================

/**
 * Break reminder state
 */
export interface BreakReminderState {
  isVisible: boolean;
  nextBreakTime: Date | null;
  sessionDuration: number; // in minutes
  sessionStart: Date;
}

/**
 * Break reminder callback parameters
 */
export interface BreakReminderCallbacks {
  onBreakTaken?: () => void;
  onSnooze?: (snoozeMinutes: number) => void;
  onDismiss?: () => void;
}

// ============================================================================
// Reading Ruler Types
// ============================================================================

/**
 * Reading ruler position relative to cursor
 */
export type ReadingRulerPosition = 'above' | 'center' | 'below';

/**
 * Reading ruler state
 */
export interface ReadingRulerState {
  isActive: boolean;
  cursorY: number;
  isMouseMoving: boolean;
}

/**
 * useReadingRuler hook return type
 */
export interface UseReadingRulerReturn {
  isEnabled: boolean;
  toggle: () => void;
  enable: () => void;
  disable: () => void;
}

// ============================================================================
// Blinders Overlay Types
// ============================================================================

/**
 * Blinders overlay state
 */
export interface BlindersState {
  isActive: boolean;
  contentWidth: number;
  maxWidth: number;
  dimOpacity: number;
}

/**
 * useBlinders hook return type
 */
export interface UseBlindersReturn {
  isEnabled: boolean;
  toggle: () => void;
  enable: () => void;
  disable: () => void;
}

// ============================================================================
// Task Breakdown Form Types
// ============================================================================

/**
 * Form step configuration
 */
export interface TaskFormStep {
  id: string;
  title: string;
  description?: string;
  content: React.ReactNode;
  validate?: () => boolean | Promise<boolean>;
  optional?: boolean;
}

/**
 * Task breakdown form state
 */
export interface TaskBreakdownFormState {
  currentStep: number;
  completedSteps: Set<number>;
  validationErrors: Record<number, string>;
  isSubmitting: boolean;
}

/**
 * Task breakdown form validation result
 */
export interface ValidationResult {
  isValid: boolean;
  error?: string;
  timestamp: Date;
}

// ============================================================================
// Decision Help Hint Types
// ============================================================================

/**
 * Hint type classification - each serves a specific purpose
 */
export type HintType = 
  | 'info'           // General information
  | 'recommendation' // Recommended approach
  | 'popular'        // Popular choice with statistics
  | 'tip'            // Helpful tip
  | 'warning';       // Important warning

/**
 * Hint display mode
 */
export type HintDisplayMode = 'inline' | 'tooltip';

/**
 * Decision help hint data
 */
export interface DecisionHintData {
  hint: string;
  details?: string | React.ReactNode;
  type: HintType;
  recommendedValue?: string;
  popularityPercent?: number;
  display: HintDisplayMode;
  isAdvanced: boolean;
}

/**
 * Field wrapper with hint data
 */
export interface FieldHintData extends DecisionHintData {
  label: string;
  required: boolean;
  error?: string;
  description?: string;
}

// ============================================================================
// Plain Language Transformer Types
// ============================================================================

/**
 * Plain language transformation options
 */
export interface PlainLanguageOptions {
  expandAcronyms?: boolean;
  simplifyPhrases?: boolean;
  replaceJargon?: boolean;
  preserveCase?: boolean;
  targetReadingLevel?: number; // Grade level (default: 6)
}

/**
 * Plain language transformation result
 */
export interface TransformationResult {
  original: string;
  transformed: string;
  readingLevel: number;
  replacementCount: number;
  timestamp: Date;
}

/**
 * Reading level assessment
 */
export interface ReadingLevelAssessment {
  gradeLevel: number; // Flesch-Kincaid grade level
  readingTime: number; // minutes
  complexity: 'simple' | 'moderate' | 'complex';
  suggestions: string[];
}

/**
 * Plain language dictionary entry
 */
export interface DictionaryEntry {
  jargon: string;
  plainLanguage: string;
  category: 'technical' | 'bureaucratic' | 'medical' | 'legal' | 'general' | 'library';
  examples?: string[];
  context?: string;
}

/**
 * usePlainLanguage hook return type
 */
export interface UsePlainLanguageReturn {
  isEnabled: boolean;
  transform: (text: string, options?: PlainLanguageOptions) => string;
  getReadingLevel: (text: string) => number;
  shouldSimplify: (text: string, targetLevel?: number) => boolean;
  explain: (term: string, context?: string) => string | undefined;
}

// ============================================================================
// Unified Neurodivergent State
// ============================================================================

/**
 * All neurodivergent features combined
 */
export interface NeurodivergentState {
  breakReminder: BreakReminderState;
  readingRuler: ReadingRulerState;
  blinders: BlindersState;
  plainLanguage: {
    isEnabled: boolean;
    targetReadingLevel: number;
  };
}

/**
 * Neurodivergent UX context
 */
export interface NeurodivergentUXContext extends NeurodivergentState {
  // Individual feature toggles
  toggleBreakReminder: () => void;
  toggleReadingRuler: () => void;
  toggleBlinders: () => void;
  togglePlainLanguage: () => void;

  // Batch operations
  enableAll: () => void;
  disableAll: () => void;
  resetToDefaults: () => void;
  exportState: () => string;
  importState: (json: string) => boolean;
}

// ============================================================================
// Profile/Preset Types
// ============================================================================

/**
 * Neurodivergent accessibility profile preset
 */
export interface NeurodivergentPreset {
  id: string;
  name: string;
  description: string;
  breakReminders: boolean;
  breakIntervalMinutes: number;
  readingGuide: boolean;
  blinders: boolean;
  taskBreakdown: boolean;
  plainLanguage: boolean;
  focusMode: boolean;
  simplifiedView: boolean;
  reduceMotion: boolean;
  quietMode: boolean;
}

/**
 * Preset categories
 */
export const NEURODIVERGENT_PRESETS = {
  ADHD: {
    id: 'adhd',
    name: 'ADHD Support',
    description: 'Settings optimized for ADHD: focus mode, break reminders, task breakdown',
    breakReminders: true,
    breakIntervalMinutes: 25,
    readingGuide: true,
    blinders: true,
    taskBreakdown: true,
    plainLanguage: false,
    focusMode: true,
    simplifiedView: true,
    reduceMotion: false,
    quietMode: false,
  },
  DYSLEXIA: {
    id: 'dyslexia',
    name: 'Dyslexia Support',
    description: 'Settings for dyslexia: reading ruler, plain language',
    breakReminders: true,
    breakIntervalMinutes: 30,
    readingGuide: true,
    blinders: false,
    taskBreakdown: false,
    plainLanguage: true,
    focusMode: false,
    simplifiedView: false,
    reduceMotion: true,
    quietMode: false,
  },
  AUTISM: {
    id: 'autism',
    name: 'Autism Support',
    description: 'Settings for autism: sensory adjustments, plain language, reduced motion',
    breakReminders: true,
    breakIntervalMinutes: 45,
    readingGuide: false,
    blinders: false,
    taskBreakdown: true,
    plainLanguage: true,
    focusMode: false,
    simplifiedView: true,
    reduceMotion: true,
    quietMode: true,
  },
  ANXIETY: {
    id: 'anxiety',
    name: 'Anxiety Support',
    description: 'Settings for anxiety: clear guidance, decision help, gentle UI',
    breakReminders: true,
    breakIntervalMinutes: 20,
    readingGuide: false,
    blinders: false,
    taskBreakdown: true,
    plainLanguage: true,
    focusMode: false,
    simplifiedView: true,
    reduceMotion: true,
    quietMode: false,
  },
} as const;

// ============================================================================
// Accessibility Event Types
// ============================================================================

/**
 * Accessibility feature event
 */
export interface AccessibilityEvent {
  feature: 'breakReminder' | 'readingRuler' | 'blinders' | 'taskBreakdown' | 'decisionHint' | 'plainLanguage';
  action: 'enabled' | 'disabled' | 'toggled' | 'used';
  timestamp: Date;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

/**
 * Accessibility analytics
 */
export interface AccessibilityAnalytics {
  featuresUsed: Set<string>;
  totalSessionTime: number;
  breaksTaken: number;
  lastInteraction: Date;
  preferredSettings: NeurodivergentPreset;
}

export default {
  NEURODIVERGENT_PRESETS,
};
