/**
 * ESLint Plugin: lsc-design-tokens
 *
 * Enforces the LSC design token scale across all components and pages.
 * See src/theme/design-tokens.ts for the canonical token definitions.
 *
 * Rules:
 *   lsc-design-tokens/no-banned-tokens
 *     Flags usage of gray-*, rounded-md, rounded-2xl, shadow-xl, shadow-2xl
 *     in JSX className strings.
 */

// ── Banned patterns with their replacements ───────────────────

const BANNED_COLORS = [
  { pattern: /\bgray-50\b/g, replacement: 'earth-50' },
  { pattern: /\bgray-100\b/g, replacement: 'earth-100' },
  { pattern: /\bgray-200\b/g, replacement: 'earth-200' },
  { pattern: /\bgray-300\b/g, replacement: 'earth-300' },
  { pattern: /\bgray-400\b/g, replacement: 'earth-400' },
  { pattern: /\bgray-500\b/g, replacement: 'earth-500' },
  { pattern: /\bgray-600\b/g, replacement: 'earth-600' },
  { pattern: /\bgray-700\b/g, replacement: 'earth-700' },
  { pattern: /\bgray-800\b/g, replacement: 'earth-800' },
  { pattern: /\bgray-900\b/g, replacement: 'earth-900' },
  { pattern: /\bgray-950\b/g, replacement: 'earth-950' },
];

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
      if (token.startsWith('gray-')) category = 'color';
      else if (token.startsWith('rounded-')) category = 'border-radius';
      else category = 'shadow';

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
      description: 'Disallow banned design tokens (gray-*, rounded-md/2xl/3xl, shadow-xl/2xl)',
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

// ── Plugin export ─────────────────────────────────────────────

const plugin = {
  meta: {
    name: 'eslint-plugin-lsc-design-tokens',
    version: '1.0.0',
  },
  rules: {
    'no-banned-tokens': noBannedTokensRule,
  },
};

export default plugin;
