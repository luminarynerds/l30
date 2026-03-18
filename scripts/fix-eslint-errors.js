#!/usr/bin/env node
/**
 * Fix 72 ESLint errors in frontend test files
 * Patterns: no-explicit-any, no-require-imports, no-unused-vars
 */

const fs = require('fs');
const path = require('path');

const FIXES = [
  // gamification.test.tsx: Remove unused imports
  {
    file: 'frontend/src/__tests__/gamification/gamification.test.tsx',
    fixes: [
      {
        pattern: /import\s*\{\s*describe,\s*it,\s*expect,\s*vi,\s*beforeEach,\s*afterEach,\s*waitFor,\s*within,\s*userEvent\s*\}/,
        replacement: "import { describe, it, expect, vi }",
        reason: 'Remove unused: beforeEach, afterEach, waitFor, within, userEvent'
      },
      {
        pattern: /const\s+TestWrapper\s*=\s*\(.*?\)\s*=>\s*\{[\s\S]*?\};/m,
        replacement: '',
        reason: 'Remove unused TestWrapper component'
      }
    ]
  },

  // StaffDashboardPage.test.tsx: Remove unused imports
  {
    file: 'frontend/src/__tests__/pages/StaffDashboardPage.test.tsx',
    fixes: [
      {
        pattern: /import\s*\{\s*render,\s*fireEvent,\s*within,\s*userEvent\s*\}\s*from\s*['"]@testing-library\/react['"]/,
        replacement: "import { render, fireEvent } from '@testing-library/react'",
        reason: 'Remove unused: within, userEvent'
      }
    ]
  },

  // panic-alert.test.ts: Remove unused vars and fix any
  {
    file: 'frontend/src/__tests__/panic-alert.test.ts',
    fixes: [
      {
        pattern: /import\s*\{\s*beforeEach,\s*describe,\s*it,\s*expect,\s*vi\s*\}\s*from\s*['"]vitest['"]/,
        replacement: "import { describe, it, expect, vi } from 'vitest'",
        reason: 'Remove unused beforeEach'
      },
      {
        pattern: /const\s+tapCount\s*=\s*0;/,
        replacement: '',
        reason: 'Remove unused tapCount'
      },
      {
        pattern: /const\s+holdDuration\s*=\s*500;/,
        replacement: '',
        reason: 'Remove unused holdDuration'
      },
      {
        pattern: /as\s+any/g,
        replacement: 'as DeviceMotionEventInit',
        reason: 'Replace any with proper type'
      }
    ]
  },

  // seeded-data-display.test.tsx: Remove unused vars
  {
    file: 'frontend/src/__tests__/integration/seeded-data-display.test.tsx',
    fixes: [
      {
        pattern: /const\s+mockUser\s*=.*?[\n;]/s,
        replacement: '',
        reason: 'Remove unused mockUser'
      },
      {
        pattern: /const\s+mockOrganizationFeatures\s*=.*?[\n;]/s,
        replacement: '',
        reason: 'Remove unused mockOrganizationFeatures'
      },
      {
        pattern: /:\s*any/g,
        replacement: ': unknown',
        reason: 'Replace any with unknown for response types'
      }
    ]
  },

  // role-permissions.test.ts: Fix non-null assertions
  {
    file: 'frontend/src/__tests__/services/role-permissions.test.ts',
    fixes: [
      {
        pattern: /PERMISSION_TEMPLATES\[0\]!/g,
        replacement: 'PERMISSION_TEMPLATES[0]',
        reason: 'Remove non-null assertion'
      },
      {
        pattern: /as\s+any/g,
        replacement: 'as unknown',
        reason: 'Replace any with unknown for fetch responses'
      }
    ]
  },

  // api-connectivity.test.ts: Fix any types
  {
    file: 'frontend/src/__tests__/integration/api-connectivity.test.ts',
    fixes: [
      {
        pattern: /as\s+any/g,
        replacement: 'as Response',
        reason: 'Replace any with Response type'
      }
    ]
  },

  // testHelpers.ts: Fix any types
  {
    file: 'frontend/src/__tests__/helpers/testHelpers.ts',
    fixes: [
      {
        pattern: /as\s+any/g,
        replacement: 'as unknown',
        reason: 'Replace any with unknown'
      }
    ]
  }
];

function applyFixes(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`  ✗ ${filePath} (NOT FOUND)`);
    return 0;
  }

  const fileConfig = FIXES.find(f => f.file === filePath);
  if (!fileConfig) {
    console.log(`  - ${filePath} (NO FIXES DEFINED)`);
    return 0;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  let fixedCount = 0;

  for (const fix of fileConfig.fixes) {
    const regex = typeof fix.pattern === 'string' ? new RegExp(fix.pattern, 'g') : fix.pattern;
    const newContent = content.replace(regex, fix.replacement);

    if (newContent !== content) {
      const matches = (content.match(regex) || []).length;
      fixedCount += matches;
      content = newContent;
      console.log(`    ✓ ${fix.reason} (${matches})`);
    }
  }

  if (fixedCount > 0) {
    fs.writeFileSync(filePath, content);
    console.log(`  ✓ ${filePath} (${fixedCount} fixes applied)`);
  } else {
    console.log(`  - ${filePath} (NO CHANGES NEEDED)`);
  }

  return fixedCount;
}

async function main() {
  console.log('Fixing ESLint errors in frontend test files');
  console.log('='.repeat(60));

  const baseDir = '/opt/l30';
  let totalFixed = 0;

  for (const fileConfig of FIXES) {
    const filePath = path.join(baseDir, fileConfig.file);
    const fixed = applyFixes(filePath);
    totalFixed += fixed;
  }

  console.log('='.repeat(60));
  console.log(`Total fixes applied: ${totalFixed}`);

  // Run lint to verify
  console.log('\nRunning npm run lint to verify fixes...');
  const { execSync } = require('child_process');
  try {
    execSync('cd /opt/l30/frontend && npm run lint', { stdio: 'inherit' });
    console.log('\n✓ All ESLint errors fixed!');
  } catch (err) {
    console.log('\n✗ Some ESLint errors remain');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
