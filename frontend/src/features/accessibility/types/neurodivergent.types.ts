/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// ============================================================================
// Break Reminder Types
// ============================================================================

export interface BreakReminderState {
  isVisible: boolean;
  nextBreakTime: Date | null;
  sessionDuration: number; // in minutes
  sessionStart: Date;
}

export interface BreakReminderCallbacks {
  onBreakTaken?: () => void;
  onSnooze?: (snoozeMinutes: number) => void;
  onDismiss?: () => void;
}

// ============================================================================
// Reading Ruler Types
// ============================================================================

export type ReadingRulerPosition = 'above' | 'center' | 'below';

export interface ReadingRulerState {
  isActive: boolean;
  cursorY: number;
  isMouseMoving: boolean;
}

export interface UseReadingRulerReturn {
  isEnabled: boolean;
  toggle: () => void;
  enable: () => void;
  disable: () => void;
}

// ============================================================================
// Blinders Overlay Types
// ============================================================================

export interface BlindersState {
  isActive: boolean;
  contentWidth: number;
  maxWidth: number;
  dimOpacity: number;
}

export interface UseBlindersReturn {
  isEnabled: boolean;
  toggle: () => void;
  enable: () => void;
  disable: () => void;
}

// ============================================================================
// Task Breakdown Form Types
// ============================================================================

export interface TaskFormStep {
  id: string;
  title: string;
  description?: string;
  content: React.ReactNode;
  validate?: () => boolean | Promise<boolean>;
  optional?: boolean;
}

export interface TaskBreakdownFormState {
  currentStep: number;
  completedSteps: Set<number>;
  validationErrors: Record<number, string>;
  isSubmitting: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  timestamp: Date;
}

// ============================================================================
// Decision Help Hint Types
// ============================================================================

export type HintType = 
  | 'info'           // General information
  | 'recommendation' // Recommended approach
  | 'popular'        // Popular choice with statistics
  | 'tip'            // Helpful tip
  | 'warning';       // Important warning

export type HintDisplayMode = 'inline' | 'tooltip';

export interface DecisionHintData {
  hint: string;
  details?: string | React.ReactNode;
  type: HintType;
  recommendedValue?: string;
  popularityPercent?: number;
  display: HintDisplayMode;
  isAdvanced: boolean;
}

export interface FieldHintData extends DecisionHintData {
  label: string;
  required: boolean;
  error?: string;
  description?: string;
}

// ============================================================================
// Plain Language Transformer Types
// ============================================================================

export interface PlainLanguageOptions {
  expandAcronyms?: boolean;
  simplifyPhrases?: boolean;
  replaceJargon?: boolean;
  preserveCase?: boolean;
  targetReadingLevel?: number; // Grade level (default: 6)
}

export interface TransformationResult {
  original: string;
  transformed: string;
  readingLevel: number;
  replacementCount: number;
  timestamp: Date;
}

export interface ReadingLevelAssessment {
  gradeLevel: number; // Flesch-Kincaid grade level
  readingTime: number; // minutes
  complexity: 'simple' | 'moderate' | 'complex';
  suggestions: string[];
}

export interface DictionaryEntry {
  jargon: string;
  plainLanguage: string;
  category: 'technical' | 'bureaucratic' | 'medical' | 'legal' | 'general' | 'library';
  examples?: string[];
  context?: string;
}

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

export interface NeurodivergentState {
  breakReminder: BreakReminderState;
  readingRuler: ReadingRulerState;
  blinders: BlindersState;
  plainLanguage: {
    isEnabled: boolean;
    targetReadingLevel: number;
  };
}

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

export interface AccessibilityEvent {
  feature: 'breakReminder' | 'readingRuler' | 'blinders' | 'taskBreakdown' | 'decisionHint' | 'plainLanguage';
  action: 'enabled' | 'disabled' | 'toggled' | 'used';
  timestamp: Date;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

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
