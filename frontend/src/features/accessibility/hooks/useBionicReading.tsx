/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Bionic Reading Hook
 *
 * Transforms text content to use bionic reading format,
 * where the first portion of each word is bolded to guide
 * the eye and improve reading speed for neurodivergent readers.
 *
 * Based on the Bionic Reading technique.
 */

import { useCallback, useMemo } from 'react';
import { useAccessibility } from './useAccessibility';

interface BionicReadingOptions {
  /** Percentage of word to bold (0.3 = 30%, 0.5 = 50%) */
  fixationStrength?: number;
  /** Minimum word length to apply bionic reading */
  minWordLength?: number;
  /** Skip common short words */
  skipCommonWords?: boolean;
}

interface BionicWord {
  bold: string;
  regular: string;
  original: string;
}

const COMMON_SHORT_WORDS = new Set([
  'a', 'an', 'the', 'is', 'it', 'to', 'of', 'in', 'on', 'at', 'by', 'or', 'and', 'but', 'if', 'as', 'be', 'we', 'he', 'she', 'me', 'my', 'so', 'no', 'up', 'do'
]);

/**
 * Calculate how many characters to bold based on word length
 */
function calculateFixation(wordLength: number, strength: number): number {
  if (wordLength <= 1) return 1;
  if (wordLength <= 3) return 1;
  if (wordLength <= 6) return Math.ceil(wordLength * strength);
  if (wordLength <= 9) return Math.ceil(wordLength * strength * 0.9);
  return Math.ceil(wordLength * strength * 0.8);
}

/**
 * Process a single word into bionic format
 */
function processWord(
  word: string,
  options: Required<BionicReadingOptions>
): BionicWord {
  const { fixationStrength, minWordLength, skipCommonWords } = options;

  // Keep punctuation separate
  const punctuationMatch = word.match(/^([^a-zA-Z]*)([a-zA-Z]+)([^a-zA-Z]*)$/);

  if (!punctuationMatch) {
    // Not a word (just punctuation or numbers)
    return { bold: '', regular: word, original: word };
  }

  const [, leadingPunct = '', letters = '', trailingPunct = ''] = punctuationMatch;

  // Skip if word is too short
  if (letters.length < minWordLength) {
    return { bold: '', regular: word, original: word };
  }

  // Skip common short words if enabled
  if (skipCommonWords && COMMON_SHORT_WORDS.has(letters.toLowerCase())) {
    return { bold: '', regular: word, original: word };
  }

  const fixationLength = calculateFixation(letters.length, fixationStrength);
  const boldPart = letters.slice(0, fixationLength);
  const regularPart = letters.slice(fixationLength);

  return {
    bold: leadingPunct + boldPart,
    regular: regularPart + trailingPunct,
    original: word,
  };
}

/**
 * Hook for applying bionic reading transformation to text
 */
export function useBionicReading(options: BionicReadingOptions = {}) {
  const { settings } = useAccessibility();
  const isEnabled = settings.bionicReading;

  const resolvedOptions: Required<BionicReadingOptions> = useMemo(
    () => ({
      fixationStrength: options.fixationStrength ?? 0.4,
      minWordLength: options.minWordLength ?? 3,
      skipCommonWords: options.skipCommonWords ?? true,
    }),
    [options.fixationStrength, options.minWordLength, options.skipCommonWords]
  );

  /**
   * Transform text to bionic reading format
   * Returns an array of word objects with bold and regular parts
   */
  const transformText = useCallback(
    (text: string): BionicWord[] => {
      if (!isEnabled || !text) return [{ bold: '', regular: text, original: text }];

      const words = text.split(/(\s+)/);
      return words.map((word) => {
        // Preserve whitespace
        if (/^\s+$/.test(word)) {
          return { bold: '', regular: word, original: word };
        }
        return processWord(word, resolvedOptions);
      });
    },
    [isEnabled, resolvedOptions]
  );

  /**
   * Transform text and return as React-ready JSX structure
   */
  const transformToJSX = useCallback(
    (text: string): React.ReactNode => {
      if (!isEnabled || !text) return text;

      const words = transformText(text);
      return words.map((word, index) => {
        if (!word.bold) {
          return <span key={index}>{word.regular}</span>;
        }
        return (
          <span key={index}>
            <span className="bionic-bold">{word.bold}</span>
            <span className="bionic-light">{word.regular}</span>
          </span>
        );
      });
    },
    [isEnabled, transformText]
  );

  /**
   * Transform text and return as HTML string (for dangerouslySetInnerHTML)
   */
  const transformToHTML = useCallback(
    (text: string): string => {
      if (!isEnabled || !text) return text;

      const words = transformText(text);
      return words
        .map((word) => {
          if (!word.bold) {
            return word.regular;
          }
          return `<span class="bionic-bold">${escapeHtml(word.bold)}</span><span class="bionic-light">${escapeHtml(word.regular)}</span>`;
        })
        .join('');
    },
    [isEnabled, transformText]
  );

  return {
    isEnabled,
    transformText,
    transformToJSX,
    transformToHTML,
  };
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return text.replace(/[&<>"']/g, (char) => htmlEscapes[char] || char);
}

export default useBionicReading;
