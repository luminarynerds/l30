/**
 * FAQ Data
 *
 * This file has been refactored into separate category files under ./faq/.
 * This re-export maintains backwards compatibility for existing imports.
 *
 * For new code, import directly from './faq' or './faq/index'.
 */
export { faqCategories } from './faq'
export type { FAQItem, FAQCategory } from './faq'
