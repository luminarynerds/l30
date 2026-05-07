/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Plain Language Transformer Utility
 *
 * Transforms complex jargon and technical language into plain,
 * easy-to-understand English at approximately 6th-grade reading level.
 *
 * Features:
 * - Jargon to plain English dictionary
 * - Sentence simplification
 * - Acronym expansion
 * - Tone preservation
 * - Context-aware transformations
 *
 * @module plainLanguageTransformer
 */

/**
 * Dictionary mapping jargon/complex terms to plain language equivalents
 */
const PLAIN_LANGUAGE_DICTIONARY: Record<string, string> = {
  // Library-specific terms
  'circulation': 'borrowing',
  'patron': 'library member',
  'holdings': 'items we have',
  'acquisitions': 'new items',
  'interlibrary loan': 'borrow from another library',
  'ILL': 'borrow from another library',
  'reference desk': 'help desk',
  'periodicals': 'magazines and newspapers',
  'serials': 'magazines and newspapers',
  'stacks': 'bookshelves',
  'reserves': 'saved items',
  'renewals': 'extend your borrowing time',
  'overdues': 'late returns',
  'fines': 'late fees',
  'consortium': 'library group',
  'cataloging': 'organizing books',
  'metadata': 'book information',
  'bibliographic': 'book details',
  'ISBN': 'book ID number',
  'MARC': 'library book format',
  'call number': 'shelf location',
  'dewey decimal': 'shelf number system',

  // Technical terms
  'authenticate': 'log in',
  'parameters': 'settings',
  'configure': 'set up',
  'initialize': 'start',
  'terminate': 'end',
  'execute': 'run',
  'validate': 'check',
  'implement': 'do',
  'utilize': 'use',
  'optimize': 'improve',
  'facilitate': 'help',
  'leverage': 'use',
  'procure': 'get',
  'commence': 'start',
  'conclude': 'finish',
  'endeavor': 'try',
  'ascertain': 'find out',
  'pursuant to': 'according to',
  'in accordance with': 'following',
  'notwithstanding': 'even though',

  // Interface terms
  'click': 'select',
  'submit': 'send',
  'toggle': 'turn on or off',
  'expand': 'show more',
  'collapse': 'show less',
  'navigate': 'go to',
  'browse': 'look through',
  'filter': 'narrow down',
  'sort': 'arrange',

  // Account/Access terms
  'credentials': 'login information',
  'password': 'secret word',
  'username': 'your name',
  'two-factor authentication': 'two-step login',
  '2FA': 'two-step login',
  'session': 'your time online',
  'timeout': 'automatic logout',

  // Accessibility terms
  'screen reader': 'text-to-speech tool',
  'alt text': 'image description',
  'WCAG': 'web accessibility standards',
  'ARIA': 'accessibility labels',
  'focus indicator': 'selection highlight',

  // General bureaucratic language
  'approximately': 'about',
  'sufficient': 'enough',
  'additional': 'more',
  'assistance': 'help',
  'notification': 'message',
  'modification': 'change',
  'requirement': 'what you need',
  'documentation': 'papers',
  'verification': 'proof',
  'subsequent': 'next',
  'prior to': 'before',
  'in order to': 'to',
  'at this time': 'now',
  'due to the fact that': 'because',
  'in the event that': 'if',
  'for the purpose of': 'to',
};

/**
 * Complex phrases to simpler alternatives
 */
const PHRASE_SIMPLIFICATIONS: Array<[RegExp, string]> = [
  // Wordy phrases
  [/in order to\b/gi, 'to'],
  [/due to the fact that\b/gi, 'because'],
  [/at this point in time\b/gi, 'now'],
  [/in the event that\b/gi, 'if'],
  [/for the purpose of\b/gi, 'to'],
  [/with regard to\b/gi, 'about'],
  [/in accordance with\b/gi, 'by'],
  [/prior to\b/gi, 'before'],
  [/subsequent to\b/gi, 'after'],
  [/in the near future\b/gi, 'soon'],
  [/at the present time\b/gi, 'now'],
  [/in spite of the fact that\b/gi, 'although'],
  [/until such time as\b/gi, 'until'],

  // Passive to active (examples)
  [/it is recommended that you\b/gi, 'we recommend you'],
  [/it should be noted that\b/gi, 'note that'],
  [/it is important to\b/gi, 'you should'],
  [/there are many\b/gi, 'many'],
  [/there is a\b/gi, 'a'],

  // Redundancies
  [/absolutely essential\b/gi, 'essential'],
  [/completely finished\b/gi, 'finished'],
  [/each and every\b/gi, 'every'],
  [/end result\b/gi, 'result'],
  [/final outcome\b/gi, 'outcome'],
  [/future plans\b/gi, 'plans'],
  [/past history\b/gi, 'history'],
  [/advance planning\b/gi, 'planning'],
];

/**
 * Acronyms with full expansions
 */
const ACRONYM_EXPANSIONS: Record<string, string> = {
  'ILL': 'Interlibrary Loan (borrow from another library)',
  'ISBN': 'International Standard Book Number (book ID)',
  'ISSN': 'International Standard Serial Number (magazine ID)',
  'MARC': 'Machine-Readable Cataloging (library book format)',
  'OPAC': 'Online Public Access Catalog (search books online)',
  'API': 'Application Programming Interface (software connection)',
  'FAQ': 'Frequently Asked Questions',
  'WCAG': 'Web Content Accessibility Guidelines',
  'ARIA': 'Accessible Rich Internet Applications',
  'PDF': 'Portable Document Format (file type)',
  'URL': 'web address',
  'HTML': 'web page code',
};

/**
 * Transform text to plain language
 *
 * @param text - The text to transform
 * @param options - Transformation options
 * @returns Transformed plain language text
 */
export function transformToPlainLanguage(
  text: string,
  options: {
    /** Whether to expand acronyms */
    expandAcronyms?: boolean;
    /** Whether to simplify phrases */
    simplifyPhrases?: boolean;
    /** Whether to replace jargon */
    replaceJargon?: boolean;
    /** Whether to preserve capitalization */
    preserveCase?: boolean;
  } = {}
): string {
  const {
    expandAcronyms = true,
    simplifyPhrases = true,
    replaceJargon = true,
    preserveCase = true,
  } = options;

  let transformed = text;

  // Replace jargon with plain language
  if (replaceJargon) {
    Object.entries(PLAIN_LANGUAGE_DICTIONARY).forEach(([jargon, plain]) => {
      const regex = new RegExp(`\b${jargon}\b`, preserveCase ? 'gi' : 'g');
      transformed = transformed.replace(regex, (match) => {
        // Preserve original capitalization
        if (preserveCase) {
          if (match === match.toUpperCase()) return plain.toUpperCase();
          if (match[0] === match[0]!.toUpperCase()) {
            return plain.charAt(0).toUpperCase() + plain.slice(1);
          }
        }
        return plain;
      });
    });
  }

  // Simplify complex phrases
  if (simplifyPhrases) {
    PHRASE_SIMPLIFICATIONS.forEach(([pattern, replacement]) => {
      transformed = transformed.replace(pattern, replacement);
    });
  }

  // Expand acronyms
  if (expandAcronyms) {
    Object.entries(ACRONYM_EXPANSIONS).forEach(([acronym, expansion]) => {
      // Only expand if acronym is standalone (not part of a word)
      const regex = new RegExp(`\b${acronym}\b`, 'g');
      transformed = transformed.replace(regex, expansion);
    });
  }

  // Shorten overly long sentences (split on semicolons and long conjunctions)
  transformed = shortenLongSentences(transformed);

  return transformed;
}

/**
 * Shorten overly long sentences
 */
function shortenLongSentences(text: string): string {
  // Split text into sentences
  const sentences = text.split(/([.!?]+\s+)/);

  const shortened = sentences.map((sentence) => {
    // Skip sentence delimiters
    if (/^[.!?]+\s*$/.test(sentence)) return sentence;

    // Count words
    const wordCount = sentence.split(/\s+/).length;

    // If sentence is too long (>20 words), try to split it
    if (wordCount > 20) {
      // Split on semicolons
      if (sentence.includes(';')) {
        return sentence.replace(/;\s*/g, '. ');
      }

      // Split on long conjunctions
      if (sentence.includes(', and ')) {
        // Only split if both parts are substantial
        const parts = sentence.split(', and ');
        if (parts.length === 2 && parts[0]!.split(/\s+/).length > 8) {
          return parts[0] + '. ' + parts[1]!.charAt(0).toUpperCase() + parts[1]!.slice(1);
        }
      }
    }

    return sentence;
  });

  return shortened.join('');
}

/**
 * Get reading level estimate (Flesch-Kincaid grade level approximation)
 *
 * @param text - Text to analyze
 * @returns Approximate grade level
 */
export function estimateReadingLevel(text: string): number {
  // Count sentences
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  if (sentences === 0) return 0;

  // Count words
  const words = text.split(/\s+/).filter(w => w.length > 0).length;
  if (words === 0) return 0;

  // Count syllables (rough approximation)
  const syllables = countSyllables(text);

  // Flesch-Kincaid Grade Level formula
  const gradeLevel = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59;

  return Math.max(0, Math.round(gradeLevel * 10) / 10);
}

/**
 * Count syllables in text (approximation)
 */
function countSyllables(text: string): number {
  const words = text.toLowerCase().split(/\s+/);
  let syllableCount = 0;

  words.forEach((word) => {
    // Remove non-letters
    word = word.replace(/[^a-z]/g, '');
    if (word.length === 0) return;

    // Count vowel groups
    const vowelGroups = word.match(/[aeiouy]+/g);
    let count = vowelGroups ? vowelGroups.length : 0;

    // Adjust for silent 'e' at end
    if (word.endsWith('e') && count > 1) {
      count--;
    }

    // Every word has at least one syllable
    syllableCount += Math.max(1, count);
  });

  return syllableCount;
}

/**
 * Check if text needs simplification
 *
 * @param text - Text to check
 * @param targetGradeLevel - Target reading level (default: 6)
 * @returns Whether text should be simplified
 */
export function needsSimplification(text: string, targetGradeLevel = 6): boolean {
  const currentLevel = estimateReadingLevel(text);
  return currentLevel > targetGradeLevel;
}

/**
 * Add plain language explanation to complex term
 *
 * @param term - Complex term
 * @param context - Surrounding context (optional)
 * @returns Plain language explanation or original term if not found
 */
export function getPlainLanguageExplanation(term: string, _context?: string): string {
  const lowerTerm = term.toLowerCase();

  // Check dictionary
  const dictEntry = PLAIN_LANGUAGE_DICTIONARY[lowerTerm];
  if (dictEntry) {
    return dictEntry;
  }

  // Check acronyms
  const acronymEntry = ACRONYM_EXPANSIONS[term.toUpperCase()];
  if (acronymEntry) {
    return acronymEntry;
  }

  // No explanation found
  return term;
}

export default transformToPlainLanguage;
