import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  HelpCircle,
  ChevronDown,
  Search,
  Users,
  ArrowRight
} from 'lucide-react'
import { faqCategories, FAQCategory } from '../data/faq-data'

export default function FAQPage(): React.ReactElement {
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
    <div className="space-y-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <section className="text-center py-6">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center">
            <HelpCircle aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Frequently Asked Questions
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-2xl mx-auto">
          Find answers to common questions about the Little Schitt Creek Regional Library, Somewhere North.
          Can't find what you're looking for? <Link to="/contact" className="text-lsc-orange underline decoration-2 underline-offset-2 hover:decoration-lsc-orange/50">Contact us</Link> and we'll be happy to help.
        </p>
      </section>

      {/* Search */}
      <section className="max-w-2xl mx-auto">
        <label htmlFor="faq-search" className="sr-only">Search FAQs</label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/70"
          />
          <input
            id="faq-search"
            type="text"
            placeholder="Search FAQs..."
            aria-label="Search FAQs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
          />
        </div>
        {searchQuery && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 text-center" aria-live="polite">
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
              ? 'bg-lsc-orange text-white'
              : 'bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20'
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
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20'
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
            <HelpCircle aria-hidden="true" className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No FAQs found matching your search. Try different keywords or{' '}
              <Link to="/contact" className="text-lsc-orange hover:underline">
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
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Users aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Still Have Questions?
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-xl mx-auto mb-6">
          Our friendly staff is here to help! Visit us in person, give us a call, or send us a message.
          We typically respond within 1-2 business days.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-xl transition-colors"
          >
            Contact Us
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="tel:5551234567"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-white dark:bg-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-600 transition-colors"
          >
            Call (555) 123-4567
          </a>
        </div>
      </section>
    </div>
  )
}

interface FAQCategorySectionProps {
  category: FAQCategory
  openItems: Record<string, number | null>
  toggleFAQ: (categoryId: string, index: number) => void
}

function FAQCategorySection({ category, openItems, toggleFAQ }: FAQCategorySectionProps) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30 flex items-center justify-center text-lsc-orange">
          {category.icon}
        </div>
        <div>
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            {category.title}
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {category.description}
          </p>
        </div>
      </div>

      <div className="space-y-3 mt-6">
        {category.items.map((item, index) => (
          <div
            key={index}
            className="border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden"
          >
            <button
              onClick={() => toggleFAQ(category.id, index)}
              aria-expanded={openItems[category.id] === index}
              className="w-full flex items-center justify-between p-4 text-left bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-white dark:hover:bg-lsc-brown/90 transition-colors"
            >
              <div className="pr-4">
                <span className="font-medium text-lsc-dark dark:text-lsc-cream block">
                  {item.question}
                </span>
                {item.quickAnswer && (
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 block">
                    {item.quickAnswer}
                  </span>
                )}
              </div>
              <ChevronDown
                aria-hidden="true"
                className={`w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80 transition-transform flex-shrink-0 ${
                  openItems[category.id] === index ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openItems[category.id] === index && (
              <div className="p-4 bg-lsc-white dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700">
                <div className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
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
