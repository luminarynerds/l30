/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import lscDesignTokens from './eslint-plugins/lsc-design-tokens.js';

export default tseslint.config(
  { ignores: ['dist', 'src/api/generated/'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
      'lsc-design-tokens': lscDesignTokens,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@/services/auth-api', '@/services/events-api', '@/services/legal-api', '**/services/auth-api', '**/services/events-api', '**/services/legal-api'],
          message: 'Use the canonical API modules under @/api/* (services/* is deprecated compatibility only).',
        }],
      }],
      // Outside src/api/, no caller should know the API base URL or call
      // fetch() directly. fetchApi() in @/api/fetchApi attaches the JWT
      // Bearer token and parses JSON. Bypassing it caused the 2026-05-15
      // library-visits/requests 401. Warning, not error, because the
      // existing 170+ callsites migrate incrementally; bump to 'error'
      // once the backlog is gone. The src/api/** override below allows
      // legitimate use inside the API layer itself.
      'no-restricted-syntax': ['warn', {
        selector: "ImportSpecifier[imported.name='API_BASE']",
        message: 'Do not import API_BASE outside src/api/. Use fetchApi() from @/api/fetchApi instead - it attaches the Authorization header and base URL.',
      }],
      // Design token enforcement — see src/theme/design-tokens.ts
      'lsc-design-tokens/no-banned-tokens': 'error',
      'lsc-design-tokens/no-low-contrast-text': 'warn',
      // Accessibility rules - enforce best practices
      'jsx-a11y/alt-text': 'warn',
      'jsx-a11y/anchor-has-content': 'warn',
      'jsx-a11y/anchor-is-valid': 'warn',
      'jsx-a11y/aria-props': 'warn',
      'jsx-a11y/aria-role': 'warn',
      'jsx-a11y/click-events-have-key-events': 'warn',
      'jsx-a11y/heading-has-content': 'warn',
      'jsx-a11y/label-has-associated-control': 'off', // Disabled: eslint-plugin-jsx-a11y@6.10.2 crashes with ESLint 9 (minimatch compat issue)
      'jsx-a11y/no-autofocus': 'off', // Allow autofocus for modals
      'jsx-a11y/no-noninteractive-element-interactions': 'off',
      // Guardrails against new page-level monoliths
      complexity: ['warn', 40],
      'max-lines': ['warn', { max: 1200, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/pages/**/*.tsx'],
    rules: {
      complexity: ['warn', 40],
      'max-lines': ['warn', { max: 1200, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // The API layer (and the two adapter files that bridge to it) are the
    // legitimate homes for API_BASE.
    files: ['src/api/**/*.{ts,tsx}', 'src/constants/api.ts', 'src/lib/api-client.ts'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  }
);
