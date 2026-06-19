/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * ESLint Plugin: lsc-design-tokens
 *
 * Enforces the LSC design token scale across all components and pages.
 * See src/theme/design-tokens.ts for the canonical token definitions.
 *
 * Rules:
 *   lsc-design-tokens/no-banned-tokens
 *     Flags usage of gray, slate, stone, zinc, neutral color families,
 *     rounded-md/2xl/3xl, shadow-xl/2xl in JSX className strings.
 *
 *   lsc-design-tokens/no-low-contrast-text
 *     Flags text-earth-400 and text-earth-500 which fail or barely pass
 *     WCAG AA contrast requirements on light backgrounds.
 */

// ── Banned patterns with their replacements ───────────────────

// All Tailwind gray families → earth-*
const BANNED_GRAY_FAMILIES = ['gray', 'slate', 'stone', 'zinc', 'neutral'];
const SHADE_STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

const BANNED_COLORS = BANNED_GRAY_FAMILIES.flatMap((family) =>
  SHADE_STEPS.map((shade) => ({
    pattern: new RegExp(`\b${family}-${shade}\b`, 'g'),
    replacement: `earth-${shade}`,
  }))
);

const BANNED_RADII = [
  { pattern: /\brounded-md\b/g, replacement: 'rounded-lg' },
  { pattern: /\brounded-2xl\b/g, replacement: 'rounded-xl' },
  { pattern: /\brounded-3xl\b/g, replacement: 'rounded-xl' },
];

const BANNED_SHADOWS = [
  { pattern: /\bshadow-xl\b/g, replacement: 'shadow-lg' },
  { pattern: /\bshadow-2xl\b/g, replacement: 'shadow-lg' },
];

const ALL_BANNED = [...BANNED_COLORS, ...BANNED_RADII, ...BANNED_SHADOWS];

// ── Helper: check a string literal for banned tokens ──────────

function checkStringForBannedTokens(context, node, value) {
  for (const { pattern, replacement } of ALL_BANNED) {
    // Reset regex lastIndex for global patterns
    pattern.lastIndex = 0;
    const match = pattern.exec(value);
    if (match) {
      const token = match[0];
      let category;
      if (token.startsWith('rounded-')) category = 'border-radius';
      else if (token.startsWith('shadow-')) category = 'shadow';
      else category = 'color';

      context.report({
        node,
        message: `Banned design token "{{ token }}" ({{ category }}). Use "{{ replacement }}" instead. See src/theme/design-tokens.ts.`,
        data: { token, category, replacement },
      });
    }
  }
}

// ── Rule definition ───────────────────────────────────────────

const noBannedTokensRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow banned design tokens (gray/slate/stone/zinc/neutral-*, rounded-md/2xl/3xl, shadow-xl/2xl)',
      category: 'Design System',
      recommended: true,
    },
    schema: [],
    messages: {},
  },
  create(context) {
    return {
      // Check className="..." string literals
      JSXAttribute(node) {
        if (node.name.name !== 'className') return;

        // className="literal string"
        if (node.value && node.value.type === 'Literal' && typeof node.value.value === 'string') {
          checkStringForBannedTokens(context, node.value, node.value.value);
        }
      },

      // Check string literals inside template literals and expressions
      // e.g., className={`bg-gray-100 ${...}`} or className={condition ? 'bg-gray-100' : '...'}
      Literal(node) {
        if (typeof node.value !== 'string') return;

        // Only check strings that look like they contain Tailwind classes
        const hasClassLikeContent = /\b(bg-|text-|border-|divide-|ring-|placeholder-|shadow-|rounded-|hover:|dark:|focus:|active:)/.test(node.value);
        if (!hasClassLikeContent) return;

        // Check if we're inside a className context
        const ancestors = context.getAncestors ? context.getAncestors() : context.sourceCode.getAncestors(node);
        const isInClassName = ancestors.some(
          (ancestor) =>
            ancestor.type === 'JSXAttribute' && ancestor.name && ancestor.name.name === 'className'
        );
        const isInClassnameCall = ancestors.some(
          (ancestor) =>
            ancestor.type === 'CallExpression' &&
            ancestor.callee &&
            (ancestor.callee.name === 'clsx' || ancestor.callee.name === 'cn' || ancestor.callee.name === 'twMerge')
        );

        if (isInClassName || isInClassnameCall) {
          checkStringForBannedTokens(context, node, node.value);
        }
      },

      // Check template literal parts: className={`bg-gray-100 ...`}
      TemplateLiteral(node) {
        const ancestors = context.getAncestors ? context.getAncestors() : context.sourceCode.getAncestors(node);
        const isInClassName = ancestors.some(
          (ancestor) =>
            ancestor.type === 'JSXAttribute' && ancestor.name && ancestor.name.name === 'className'
        );
        const isInClassnameCall = ancestors.some(
          (ancestor) =>
            ancestor.type === 'CallExpression' &&
            ancestor.callee &&
            (ancestor.callee.name === 'clsx' || ancestor.callee.name === 'cn' || ancestor.callee.name === 'twMerge')
        );

        if (!isInClassName && !isInClassnameCall) return;

        for (const quasi of node.quasis) {
          if (quasi.value && quasi.value.raw) {
            checkStringForBannedTokens(context, quasi, quasi.value.raw);
          }
        }
      },
    };
  },
};

// ── Rule: no-low-contrast-text ────────────────────────────────
// Flags text-earth-400 (2.6:1) and text-earth-500 (4.2:1) which fail or
// barely pass WCAG AA on light backgrounds.  Suggests earth-600 (6.0:1).

const LOW_CONTRAST_TEXT = [
  { pattern: /(?<!dark:|placeholder:)\btext-earth-400\b/g, ratio: '2.6:1', replacement: 'text-earth-600' },
  { pattern: /(?<!dark:|placeholder:)\btext-earth-500\b/g, ratio: '4.2:1', replacement: 'text-earth-600' },
];

function checkStringForLowContrastText(context, node, value) {
  for (const { pattern, ratio, replacement } of LOW_CONTRAST_TEXT) {
    pattern.lastIndex = 0;
    const match = pattern.exec(value);
    if (match) {
      context.report({
        node,
        message: `Low-contrast text token "{{ token }}" ({{ ratio }} on white). Use "{{ replacement }}" (6.0:1) or darker for WCAG AA compliance.`,
        data: { token: match[0], ratio, replacement },
      });
    }
  }
}

const noLowContrastTextRule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Warn on text color tokens that fail WCAG AA contrast on light backgrounds',
      category: 'Accessibility',
      recommended: true,
    },
    schema: [],
    messages: {},
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.name !== 'className') return;
        if (node.value && node.value.type === 'Literal' && typeof node.value.value === 'string') {
          checkStringForLowContrastText(context, node.value, node.value.value);
        }
      },

      Literal(node) {
        if (typeof node.value !== 'string') return;
        if (!/\btext-earth-[45]00\b/.test(node.value)) return;

        const ancestors = context.getAncestors ? context.getAncestors() : context.sourceCode.getAncestors(node);
        const isInClassName = ancestors.some(
          (a) => a.type === 'JSXAttribute' && a.name && a.name.name === 'className'
        );
        const isInClassnameCall = ancestors.some(
          (a) =>
            a.type === 'CallExpression' &&
            a.callee &&
            (a.callee.name === 'clsx' || a.callee.name === 'cn' || a.callee.name === 'twMerge')
        );

        if (isInClassName || isInClassnameCall) {
          checkStringForLowContrastText(context, node, node.value);
        }
      },

      TemplateLiteral(node) {
        const ancestors = context.getAncestors ? context.getAncestors() : context.sourceCode.getAncestors(node);
        const isInClassName = ancestors.some(
          (a) => a.type === 'JSXAttribute' && a.name && a.name.name === 'className'
        );
        const isInClassnameCall = ancestors.some(
          (a) =>
            a.type === 'CallExpression' &&
            a.callee &&
            (a.callee.name === 'clsx' || a.callee.name === 'cn' || a.callee.name === 'twMerge')
        );

        if (!isInClassName && !isInClassnameCall) return;

        for (const quasi of node.quasis) {
          if (quasi.value && quasi.value.raw) {
            checkStringForLowContrastText(context, quasi, quasi.value.raw);
          }
        }
      },
    };
  },
};

// ── Rule: no-hardcoded-page-width ─────────────────────────────
// Flags hand-rolled page-root width wrappers (max-w-{2..7}xl + mx-auto + px-4).
// Use <PageContainer width="…"> or StandardPageLayout so the content width
// stays in one place (src/components/layout/page-width.ts) and can't drift.

const PAGE_WIDTH_WRAPPER = /max-w-(?:2xl|3xl|4xl|5xl|6xl|7xl)\b/;

function checkStringForPageWidth(context, node, value) {
  if (
    PAGE_WIDTH_WRAPPER.test(value) &&
    /\bmx-auto\b/.test(value) &&
    /\bpx-4\b/.test(value) &&
    !/\bflex\b/.test(value) &&
    !/\bcontainer\b/.test(value)
  ) {
    context.report({
      node,
      message:
        'Hardcoded page width. Use <PageContainer width="…"> or StandardPageLayout instead of max-w-*xl mx-auto on a page root. See src/components/layout/page-width.ts.',
    });
  }
}

const noHardcodedPageWidthRule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow hardcoded page-root content widths; use PageContainer/StandardPageLayout',
      category: 'Design System',
      recommended: true,
    },
    schema: [],
    messages: {},
  },
  create(context) {
    // Page-root widths only live in src/pages/**; chrome components legitimately set widths.
    const fn = context.filename || (context.getFilename && context.getFilename()) || '';
    if (!/[\\/]pages[\\/]/.test(fn)) return {};
    function inClassName(node) {
      const ancestors = context.getAncestors ? context.getAncestors() : context.sourceCode.getAncestors(node);
      return ancestors.some(
        (a) =>
          (a.type === 'JSXAttribute' && a.name && a.name.name === 'className') ||
          (a.type === 'CallExpression' &&
            a.callee &&
            (a.callee.name === 'clsx' || a.callee.name === 'cn' || a.callee.name === 'twMerge'))
      );
    }
    return {
      JSXAttribute(node) {
        if (node.name.name !== 'className') return;
        if (node.value && node.value.type === 'Literal' && typeof node.value.value === 'string') {
          checkStringForPageWidth(context, node.value, node.value.value);
        }
      },
      Literal(node) {
        if (typeof node.value !== 'string') return;
        if (!PAGE_WIDTH_WRAPPER.test(node.value)) return;
        if (inClassName(node)) checkStringForPageWidth(context, node, node.value);
      },
      TemplateLiteral(node) {
        if (!inClassName(node)) return;
        for (const quasi of node.quasis) {
          if (quasi.value && quasi.value.raw) {
            checkStringForPageWidth(context, quasi, quasi.value.raw);
          }
        }
      },
    };
  },
};

// ── Plugin export ─────────────────────────────────────────────

const plugin = {
  meta: {
    name: 'eslint-plugin-lsc-design-tokens',
    version: '1.2.0',
  },
  rules: {
    'no-banned-tokens': noBannedTokensRule,
    'no-low-contrast-text': noLowContrastTextRule,
    'no-hardcoded-page-width': noHardcodedPageWidthRule,
  },
};

export default plugin;
