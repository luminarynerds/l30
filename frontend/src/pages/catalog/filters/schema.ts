/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Declarative catalog-filter schema (phase 1 of the filtersSchema refactor).
 *
 * Source of truth for every catalog filter. Later phases derive the URL codec,
 * localStorage codec, API request builder, sidebar UI, and backend mirror from
 * this one array. Adding a new filter = add one entry; no other site changes.
 *
 * Phase 1 invariant: ZERO runtime imports from production code. The schema and
 * its derived `CatalogFilters` type exist alongside the hand-written interface
 * in `pages/catalog/utils/catalogFilters.ts` until Phase 2 begins migrating
 * call sites.
 *
 * See: docs/superpowers/specs/2026-05-19-l30-catalog-filters-phase-0-audit.md
 */

// ---------- value-type registry ----------

export type FilterValueTypeMap = {
  'string': string
  'string-nullable': string | null
  'number-nullable': number | null
}

export type FilterValueType = keyof FilterValueTypeMap

// ---------- scope ----------
//
// `server`      — backend has a predicate; filter participates in the SQL query.
// `client-post` — no backend predicate; FE filters the current page of results
//                 after fetch. Latent under-report bug past page 1 (issue #886).
// `dead`        — exists on the type/LS/sidebar but does nothing. Slated for
//                 removal in phase 6.
export type FilterScope = 'server' | 'client-post' | 'dead'

// ---------- URL serialization ----------

export type FilterUrlConfig = {
  /** Primary URL key written by the serializer. */
  key: string
  /** Additional URL keys the reader accepts (e.g. legacy `item_type` -> `type`). */
  aliases?: readonly string[]
  /** Value that the serializer treats as "absent" and omits from the URL. */
  emptyAs?: string
} | null

// ---------- localStorage ----------

export type FilterLsConfig = {
  /** Path under `prefs.filters.<key>` in the saved-search payload. */
  key: string
  /** Optional max length applied by the validator. */
  maxLength?: number
}

// ---------- API ----------

export type FilterApiConfig = {
  /** Backend `CatalogSearchParams` field name. */
  sendAs: string
} | null

// ---------- filter definition ----------

export interface FilterDef<
  Name extends string = string,
  VT extends FilterValueType = FilterValueType,
> {
  name: Name
  valueType: VT
  default: FilterValueTypeMap[VT]
  scope: FilterScope
  url: FilterUrlConfig
  ls: FilterLsConfig
  api: FilterApiConfig
  /**
   * True when the filter has a non-default value. Drives the active-chip
   * builder and the "any filter active?" guards.
   */
  isActive: (value: FilterValueTypeMap[VT]) => boolean
}

export function defineFilter<Name extends string, VT extends FilterValueType>(
  def: FilterDef<Name, VT>,
): FilterDef<Name, VT> {
  return def
}

// ---------- the schema ----------

const isNonEmptyString = (v: string | null): boolean => v !== null && v !== ''
const isPresentNumber = (v: number | null): boolean => v !== null

export const filterSchema = [
  defineFilter({
    name: 'item_type',
    valueType: 'string-nullable',
    default: '',
    scope: 'server',
    url: { key: 'type', aliases: ['item_type'] },
    ls: { key: 'item_type' },
    api: { sendAs: 'item_type' },
    isActive: isNonEmptyString,
  }),
  defineFilter({
    name: 'status',
    valueType: 'string-nullable',
    default: '',
    scope: 'server',
    // Serializer writes `status=available` only; `status=all` is omitted.
    url: { key: 'status', emptyAs: 'all' },
    ls: { key: 'status' },
    api: { sendAs: 'status' },
    isActive: isNonEmptyString,
  }),
  defineFilter({
    name: 'year_min',
    valueType: 'string',
    default: '',
    scope: 'server',
    url: { key: 'year_min' },
    ls: { key: 'year_min' },
    api: { sendAs: 'year_min' },
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'year_max',
    valueType: 'string',
    default: '',
    scope: 'server',
    url: { key: 'year_max' },
    ls: { key: 'year_max' },
    api: { sendAs: 'year_max' },
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'location',
    valueType: 'string',
    default: '',
    scope: 'server',
    // PR #941 closed issue #884: location now round-trips through the URL
    // so reload/share preserves the patron's filter selection.
    url: { key: 'location' },
    ls: { key: 'location', maxLength: 50 },
    api: { sendAs: 'location' },
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'character',
    valueType: 'string',
    default: '',
    // Fully dead-wired: no backend predicate, no FE post-filter, no matcher.
    // Kept in phase 1 to preserve type equality with the legacy interface;
    // scheduled for removal in phase 6.
    scope: 'dead',
    url: null,
    ls: { key: 'character', maxLength: 100 },
    api: null,
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'publisher',
    valueType: 'string',
    default: '',
    // Backend `advanced_search` accepts publisher; the `/search` query-param
    // surface does not currently expose it from the UI. Tracked in #885.
    scope: 'server',
    url: null,
    ls: { key: 'publisher', maxLength: 100 },
    api: { sendAs: 'publisher' },
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'reading_time',
    valueType: 'string',
    default: '',
    scope: 'client-post',
    url: null,
    ls: { key: 'reading_time' },
    api: null,
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'access',
    valueType: 'string',
    default: '',
    scope: 'client-post',
    url: null,
    ls: { key: 'access' },
    api: null,
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'topic',
    valueType: 'string',
    default: '',
    scope: 'client-post',
    url: null,
    ls: { key: 'topic' },
    api: null,
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'language',
    valueType: 'string',
    default: '',
    scope: 'server',
    url: { key: 'language' },
    ls: { key: 'language', maxLength: 10 },
    api: { sendAs: 'language' },
    isActive: (v) => v !== '',
  }),
  defineFilter({
    name: 'min_lexile',
    valueType: 'number-nullable',
    default: null,
    scope: 'server',
    url: { key: 'min_lexile' },
    ls: { key: 'min_lexile' },
    api: { sendAs: 'min_lexile' },
    isActive: isPresentNumber,
  }),
  defineFilter({
    name: 'max_lexile',
    valueType: 'number-nullable',
    default: null,
    scope: 'server',
    url: { key: 'max_lexile' },
    ls: { key: 'max_lexile' },
    api: { sendAs: 'max_lexile' },
    isActive: isPresentNumber,
  }),
] as const

export type FilterSchema = typeof filterSchema
export type FilterName = FilterSchema[number]['name']

// ---------- sibling booleans ----------
//
// `showNewArrivals` and `showLargePrintOnly` are stored as sibling state in
// `useCatalogSearch`, not inside `CatalogFilters`. They follow the same
// schema-driven pattern but with a separate registry so the derived
// `CatalogFilters` type stays structurally identical to the legacy interface.

export interface SiblingBoolDef<Name extends string = string> {
  name: Name
  default: boolean
  scope: FilterScope
  url: FilterUrlConfig
  ls: { key: string }
  api: FilterApiConfig
}

export function defineSiblingBool<Name extends string>(
  def: SiblingBoolDef<Name>,
): SiblingBoolDef<Name> {
  return def
}

export const siblingBoolSchema = [
  defineSiblingBool({
    name: 'showNewArrivals',
    default: false,
    scope: 'server',
    url: { key: 'is_new' },
    ls: { key: 'showNewArrivals' },
    api: { sendAs: 'is_new' },
  }),
  defineSiblingBool({
    name: 'showLargePrintOnly',
    default: false,
    scope: 'server',
    // Not exposed via unified-search today; only the `/catalog/` fallback
    // surfaces `is_large_print`. Tracked in #887.
    url: null,
    ls: { key: 'showLargePrintOnly' },
    api: { sendAs: 'is_large_print' },
  }),
] as const

export type SiblingBoolSchema = typeof siblingBoolSchema
export type SiblingBoolName = SiblingBoolSchema[number]['name']
