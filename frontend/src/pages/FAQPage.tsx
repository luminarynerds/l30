import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  HelpCircle,
  ChevronDown,
  Search,
  Users,
  ArrowRight
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { faqCategories, FAQCategory } from '../data/faq-data'
import { useTranslation } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function FAQPage(): React.ReactElement {
  usePageTitle('Frequently Asked Questions')
  const { t } = useTranslation()
  const [openItems, setOpenItems] = useState<Record<string, number | null>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const toggleFAQ = (categoryId: string, index: number): void => {
    setOpenItems((prev) => ({
      ...prev,
      [categoryId]: prev[categoryId] === index ? null : index,
    }))
  }

  const searchInContent = (content: React.ReactNode): boolean => {
    if (typeof content === 'string') {
      return content.toLowerCase().includes(searchQuery.toLowerCase())
    }
    return false
  }

  const filteredCategories = faqCategories.map((category) => ({
    ...category,
    items: category.items.filter(
      (item) =>
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.quickAnswer?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        searchInContent(item.answer)
    ),
  })).filter((category) => category.items.length > 0)

  const displayCategories = activeCategory
    ? filteredCategories.filter((c) => c.id === activeCategory)
    : filteredCategories

  const totalQuestions = faqCategories.reduce((acc, cat) => acc + cat.items.length, 0)

  return (
    <StandardPageLayout
      title="Frequently Asked Questions"
      subtitle={t('fAQ.findAnswersToCommonQuestions')}
      icon={HelpCircle}
    >

      {/* Search */}
      <section className="max-w-2xl mx-auto">
        <label htmlFor="faq-search" className="sr-only">Search FAQs</label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70"
          />
          <input
            id="faq-search"
            type="text"
            placeholder="Search FAQs..."
            aria-label="Search FAQs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent transition-colors"
          />
        </div>
        {searchQuery && (
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-2 text-center" aria-live="polite">
            Found {filteredCategories.reduce((acc, cat) => acc + cat.items.length, 0)} results for "{searchQuery}"
          </p>
        )}
      </section>

      {/* Category Pills */}
      <section aria-label="Filter by category" className="flex flex-wrap justify-center gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          aria-pressed={activeCategory === null}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeCategory === null
              ? 'bg-brand-accent text-white'
              : 'bg-brand-cream dark:bg-earth-800 text-brand-dark dark:text-brand-cream hover:bg-brand-accent/10 dark:hover:bg-brand-accent/20'
          }`}
        >
          All ({totalQuestions})
        </button>
        {faqCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => setActiveCategory(activeCategory === category.id ? null : category.id)}
            aria-pressed={activeCategory === category.id}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${
              activeCategory === category.id
                ? 'bg-brand-accent text-white'
                : 'bg-brand-cream dark:bg-earth-800 text-brand-dark dark:text-brand-cream hover:bg-brand-accent/10 dark:hover:bg-brand-accent/20'
            }`}
          >
            {category.icon}
            {category.title} ({category.items.length})
          </button>
        ))}
      </section>

      {/* Screen reader announcement for filter results */}
      <div role="status" aria-live="polite" className="sr-only">
        {activeCategory
          ? `Showing ${displayCategories.reduce((acc, cat) => acc + cat.items.length, 0)} questions in ${faqCategories.find(c => c.id === activeCategory)?.title || 'selected'} category`
          : ''}
      </div>

      {/* FAQ Categories */}
      <section className="space-y-8">
        {displayCategories.length === 0 ? (
          <div className="text-center py-12">
            <HelpCircle aria-hidden="true" className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
            <p className="text-brand-dark/70 dark:text-brand-cream/70">
              No FAQs found matching your search. Try different keywords or{' '}
              <Link to="/contact" className="text-brand-accent hover:underline">
                contact us
              </Link>{' '}
              with your question.
            </p>
          </div>
        ) : (
          displayCategories.map((category) => (
            <FAQCategorySection
              key={category.id}
              category={category}
              openItems={openItems}
              toggleFAQ={toggleFAQ}
            />
          ))
        )}
      </section>

      {/* Still Have Questions */}
      <section className="bg-gradient-to-br from-brand-cream to-brand-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Users aria-hidden="true" className="w-6 h-6 text-brand-accent" />
          <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream">
            Still Have Questions?
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-xl mx-auto mb-6">
          Our friendly staff is here to help! Visit us in person, give us a call, or send us a message.
          We typically respond within 1-2 business days.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-xl transition-colors"
          >
            Contact Us
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="tel:5558675309"
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-white dark:bg-earth-700 hover:bg-brand-cream dark:hover:bg-earth-600 text-brand-dark dark:text-brand-cream font-medium rounded-xl border border-brand-border dark:border-earth-500 transition-colors"
          >
            Call (555) 867-5309
          </a>
        </div>
      </section>
    </StandardPageLayout>
  )
}

interface FAQCategorySectionProps {
  category: FAQCategory
  openItems: Record<string, number | null>
  toggleFAQ: (categoryId: string, index: number) => void
}

function FAQCategorySection({ category, openItems, toggleFAQ }: FAQCategorySectionProps) {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-brand-cream dark:bg-brand-surface/30 flex items-center justify-center text-brand-accent">
          {category.icon}
        </div>
        <div>
          <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream">
            {category.title}
          </h2>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
            {category.description}
          </p>
        </div>
      </div>

      <div className="space-y-3 mt-6">
        {category.items.map((item, index) => (
          <div
            key={index}
            className="border border-brand-border dark:border-earth-700 rounded-xl overflow-hidden"
          >
            <button
              onClick={() => toggleFAQ(category.id, index)}
              aria-expanded={openItems[category.id] === index}
              className="w-full flex items-center justify-between p-4 text-left bg-brand-cream dark:bg-brand-surface hover:bg-brand-white dark:hover:bg-brand-surface/90 transition-colors"
            >
              <div className="pr-4">
                <span className="font-medium text-brand-dark dark:text-brand-cream block">
                  {item.question}
                </span>
                {item.quickAnswer && (
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1 block">
                    {item.quickAnswer}
                  </span>
                )}
              </div>
              <ChevronDown
                aria-hidden="true"
                className={`w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80 transition-transform flex-shrink-0 ${
                  openItems[category.id] === index ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openItems[category.id] === index && (
              <div className="p-4 bg-brand-white dark:bg-earth-800 border-t border-brand-border dark:border-earth-700">
                <div className="text-brand-dark/70 dark:text-brand-cream/80 leading-relaxed">
                  {item.answer}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
