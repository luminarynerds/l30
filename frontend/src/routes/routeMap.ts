/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export const ROUTE_MODULE_MAP = {
  public: [
    '/login',
    '/register',
    '/events',
    '/digital',
    '/about',
    '/youth',
    '/learning-paths',
    '/rubrics',
    '/emergency-operations',
  ],
  catalog: ['/catalog', '/catalog/bibframe', '/catalog/search', '/catalog/:id', '/search'],
  genealogy: [
    '/genealogy',
    '/genealogy/training',
    '/genealogy/inquiry',
    '/genealogy/archives',
    '/genealogy/research',
  ],
  legal: ['/legal', '/legal/calculators', '/legal/wizard', '/legal/bankruptcy', '/banned-books', '/intellectual-freedom', '/ban-tracker', '/advocacy'],
  domainSubrouters: ['/staff/*', '/admin/*', '/board/*', '/indie/*', '/learn/*'],
} as const

export const ROUTE_MODULES = Object.keys(ROUTE_MODULE_MAP) as Array<keyof typeof ROUTE_MODULE_MAP>
