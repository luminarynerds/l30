import { libraryConfig } from '@/config/library'

/**
 * Brand Messages Constants
 *
 * Standardized loading and empty state messages that reflect the library's brand voice:
 * warm, community-focused, playfully humorous, inclusive,
 * and neurodivergent-aware.
 *
 * Guidelines:
 * - Use "we" language to foster community connection
 * - Be encouraging without being over-the-top
 * - Provide helpful next actions in empty states
 * - Keep messages concise but friendly
 */

// ============================================================================
// LOADING MESSAGES
// ============================================================================

/**
 * General loading messages - randomly selected for variety
 * These are friendly, non-anxiety-inducing messages for when content is loading
 */
export const LOADING_MESSAGES = [
  'Getting that ready for you...',
  'One moment...',
  'Almost there...',
  'Loading things up...',
  'Just a sec...',
  'On it...',
] as const

/**
 * Page-specific loading messages for full-page loading states
 */
export const PAGE_LOADING_MESSAGES = {
  catalog: 'Finding what you\'re looking for...',
  events: 'Loading upcoming happenings...',
  notifications: 'Checking for updates...',
  account: 'Getting your info...',
  default: 'Loading page content...',
} as const

/**
 * Button loading text for different action contexts
 */
export const BUTTON_LOADING_MESSAGES = {
  save: 'Saving...',
  submit: 'Sending...',
  register: 'Signing you up...',
  search: 'Searching...',
  delete: 'Removing...',
  update: 'Updating...',
  load: 'Loading...',
  default: 'Working on it...',
} as const

// ============================================================================
// EMPTY STATE MESSAGES
// ============================================================================

/**
 * Empty state configuration type
 */
export interface EmptyStateMessage {
  /** The main message to display */
  message: string
  /** A helpful action suggestion */
  suggestion: string
  /** Optional call-to-action button text */
  ctaText?: string
  /** Optional link for the CTA */
  ctaLink?: string
}

/**
 * Empty state messages organized by context
 * Each includes a friendly message and a helpful next action
 */
export const EMPTY_STATE_MESSAGES = {
  // Catalog & Search
  catalog: {
    noResults: {
      message: 'We couldn\'t find anything matching that search.',
      suggestion: 'Try different keywords or browse our catalog.',
      ctaText: 'Clear filters',
    },
    noResultsWithFilters: {
      message: 'No matches with those filters.',
      suggestion: 'Try adjusting your search or removing some filters.',
      ctaText: 'Clear filters',
    },
    initial: {
      message: 'Ready to explore our collection!',
      suggestion: 'Enter a search term or use filters to find items.',
    },
  },

  // Events
  events: {
    noEvents: {
      message: 'No events match your current filters.',
      suggestion: 'Try adjusting your filters or check back soon for new events.',
      ctaText: 'Clear filters',
    },
    noUpcoming: {
      message: 'No upcoming events right now.',
      suggestion: 'We\'re always planning new things! Check back soon or sign up for our newsletter.',
      ctaText: 'Browse all events',
    },
    noPastEvents: {
      message: 'No past events in the archive yet.',
      suggestion: 'Past events will appear here after they\'ve happened.',
    },
    noSavedEvents: {
      message: 'You haven\'t saved any events yet.',
      suggestion: 'Tap the bookmark icon on events you\'re interested in to save them here.',
      ctaText: 'Browse events',
      ctaLink: '/events',
    },
    noRegistrations: {
      message: 'You\'re not registered for any events yet.',
      suggestion: 'Find something fun to join!',
      ctaText: 'Explore events',
      ctaLink: '/events',
    },
  },

  // Notifications
  notifications: {
    noNotifications: {
      message: 'All caught up!',
      suggestion: 'We\'ll let you know when there\'s something that needs your attention.',
    },
    noNotificationsWithFilters: {
      message: 'No notifications match those filters.',
      suggestion: 'Try adjusting your filters to see more.',
      ctaText: 'Clear filters',
    },
  },

  // Account & Personal
  account: {
    noCheckouts: {
      message: 'Nothing checked out right now.',
      suggestion: 'Ready for your next read? We\'ve got plenty to choose from.',
      ctaText: 'Browse catalog',
      ctaLink: '/catalog',
    },
    noHolds: {
      message: 'No holds at the moment.',
      suggestion: 'Place a hold on items you want and we\'ll notify you when they\'re ready.',
      ctaText: 'Search catalog',
      ctaLink: '/catalog',
    },
    noHistory: {
      message: 'Your reading history will appear here.',
      suggestion: 'Check out some items and they\'ll show up in your history.',
    },
    noFavorites: {
      message: 'No favorites saved yet.',
      suggestion: 'Heart items you love to find them easily later.',
      ctaText: 'Explore catalog',
      ctaLink: '/catalog',
    },
    noLists: {
      message: 'No reading lists yet.',
      suggestion: 'Create a list to organize books you want to read or share with friends.',
      ctaText: 'Create a list',
    },
  },

  // Programs & Learning
  programs: {
    noPrograms: {
      message: 'No programs match your search.',
      suggestion: 'Try different keywords or browse all our programs.',
      ctaText: 'View all programs',
    },
    noCourses: {
      message: 'No courses found.',
      suggestion: 'We\'re always adding new learning opportunities. Check back soon!',
    },
  },

  // Community
  community: {
    noResources: {
      message: 'No community resources found.',
      suggestion: 'Try different search terms or browse by category.',
    },
    noAnnouncements: {
      message: 'No announcements at the moment.',
      suggestion: 'Check back for library news and updates.',
    },
  },

  // Staff/Admin
  staff: {
    noResults: {
      message: 'No results found.',
      suggestion: 'Try adjusting your search criteria.',
    },
    noItems: {
      message: 'Nothing here yet.',
      suggestion: 'Items will appear here once added.',
    },
  },

  // Generic fallback
  generic: {
    noResults: {
      message: 'Nothing to show right now.',
      suggestion: 'Try a different search or check back later.',
    },
    empty: {
      message: 'This section is empty.',
      suggestion: 'Content will appear here when available.',
    },
  },
} as const

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get a random loading message for variety
 */
export function getRandomLoadingMessage(): string {
  const randomIndex = Math.floor(Math.random() * LOADING_MESSAGES.length)
  return LOADING_MESSAGES[randomIndex]
}

/**
 * Get page-specific loading message
 */
export function getPageLoadingMessage(page: keyof typeof PAGE_LOADING_MESSAGES): string {
  return PAGE_LOADING_MESSAGES[page] || PAGE_LOADING_MESSAGES.default
}

/**
 * Get button loading text based on action type
 */
export function getButtonLoadingText(action: keyof typeof BUTTON_LOADING_MESSAGES): string {
  return BUTTON_LOADING_MESSAGES[action] || BUTTON_LOADING_MESSAGES.default
}

// ============================================================================
// FRIENDLY RESULT MESSAGES (for search results)
// ============================================================================

/**
 * Generate a friendly message based on result count
 * These are the "gentle results messages" used in the catalog
 */
export function getResultsMessage(total: number, hasFilters: boolean = false): string {
  if (total === 0) {
    return hasFilters
      ? EMPTY_STATE_MESSAGES.catalog.noResultsWithFilters.message
      : EMPTY_STATE_MESSAGES.catalog.noResults.message
  }
  if (total === 1) {
    return 'Found exactly what you might be looking for!'
  }
  if (total <= 5) {
    return `Found ${total} items that might interest you.`
  }
  if (total <= 20) {
    return `Found some great options for you (${total} items).`
  }
  return 'Lots of options available! Browse at your own pace.'
}

// ============================================================================
// ERROR MESSAGES
// ============================================================================

/**
 * User-friendly error messages for data loading and general errors
 */
export const ERROR_MESSAGES = {
  loadFailed: {
    title: 'Unable to load this right now',
    message: 'This is usually a temporary issue. Try refreshing the page.',
    suggestion: `If the problem continues, please call ${libraryConfig.phone} for help.`,
  },
  saveFailed: {
    title: 'Couldn\'t save your changes',
    message: 'Something went wrong on our end.',
    suggestion: 'Please try again. Your work hasn\'t been lost.',
  },
  networkError: {
    title: 'Connection issue',
    message: 'We\'re having trouble connecting.',
    suggestion: 'Check your internet connection and try again.',
  },
  notFound: {
    title: 'Page not found',
    message: 'We couldn\'t find what you were looking for.',
    suggestion: 'The page may have moved or no longer exists.',
  },
} as const

// ============================================================================
// BRAND ERROR MESSAGES (Detailed, warm, community-focused)
// ============================================================================

/**
 * Comprehensive brand-consistent error messages
 *
 * Brand voice: warm, community-focused, supportive, and helpful
 * Guidelines:
 * - Be encouraging, not blaming
 * - Provide clear next steps
 * - Use "we" language where appropriate
 * - Be specific about what went wrong
 * - Maintain a friendly tone without being dismissive
 */
export const BRAND_ERROR_MESSAGES = {
  // Network and connectivity errors
  network: {
    offline: `It looks like we've lost our connection. Here's what you can try:\n1. Check that your WiFi or internet is connected\n2. Refresh the page\n3. Wait a moment and try again\n\nIf you're still having trouble, give us a call at ${libraryConfig.phone} - we're happy to help!`,
    timeout: "This is taking longer than expected. The library's servers might be busy right now. Would you mind trying again in a moment?",
    serverUnavailable: `Our system is taking a quick break right now. We're working on it! Please try again in a few minutes. If you need immediate assistance, call us at ${libraryConfig.phone}.`,
  },

  // Authentication errors
  auth: {
    loginFailed: "Hmm, we couldn't find that combination. Double-check your email and password? If you've forgotten your password, the 'Forgot Password' link can help you get back in.",
    cardLoginFailed: `We couldn't match that library card and PIN. Take a moment to double-check both - your card number starts with ${libraryConfig.cardPrefix} followed by 6 digits (like ${libraryConfig.cardPrefix}123456).`,
    registrationFailed: `We weren't able to create your account just yet. This usually happens when:\n- The email address is already in use\n- The password doesn't meet our requirements\n- There's a connection hiccup\n\nGive it another try, and if it's still not working, we're here to help at ${libraryConfig.phone}.`,
    sessionExpired: "Your session has timed out for security. No worries - just sign in again and you'll be right back where you were!",
    accountLocked: `For your security, we've temporarily locked this account after several login attempts. You can try again in 30 minutes, or call us at ${libraryConfig.phone} and we'll help sort it out.`,
    rateLimited: "Whoa, that's a lot of attempts! Let's take a 5-minute breather, then try again. If you're having trouble remembering your password, the 'Forgot Password' link is there for you.",
    invalidCredentials: "Hmm, we couldn't find that combination. Double-check your email and password? If you've forgotten your password, the 'Forgot Password' link can help you get back in.",
  },

  // Action errors
  actions: {
    saveFailed: "We couldn't save your changes just now. Your work isn't lost - try saving again in a moment.",
    deleteFailed: "We couldn't complete that deletion. Please try again.",
    updateFailed: "Those changes didn't go through. Mind trying again?",
    submitFailed: "We couldn't submit that just yet. Please check your connection and try again.",
    sendFailed: "Your message couldn't be sent right now. Please try again in a moment.",
    loadFailed: "We're having a little trouble loading this right now. Give it another try, or check back in a moment.",
  },

  // Permission and access errors
  access: {
    notFound: "We couldn't find what you're looking for. It might have been moved or removed. Try searching, or head back to the homepage.",
    forbidden: "You don't have access to this page. If you think you should, please contact the library staff.",
    unauthorized: "Please sign in to access this page. We'll be waiting for you!",
  },

  // Fallback messages
  fallback: {
    generic: `Something unexpected happened. Please try again, and if it keeps happening, let us know at ${libraryConfig.phone}.`,
    tryAgain: "That didn't work as expected. Mind giving it another try?",
    contactSupport: `If you're still having trouble, we're here to help! Call us at ${libraryConfig.phone} or stop by the library.`,
  },
} as const

// ============================================================================
// FORM VALIDATION MESSAGES (Friendly, encouraging)
// ============================================================================

/**
 * Friendly validation messages for form fields
 */
export const VALIDATION_MESSAGES = {
  // Required field messages
  required: {
    default: "We'll need this one to continue",
    email: "We'll need your email to keep you updated on your account",
    password: "Please enter your password",
    firstName: "What should we call you? Your first name helps us personalize your experience",
    lastName: "We'll need your last name too",
    libraryCard: "Pop in your library card number - you'll find it on your physical card",
    pin: "Your PIN is the 4-6 digit number you created when you signed up",
    field: (fieldName: string) => `We'll need your ${fieldName} to continue`,
  },

  // Format validation messages
  format: {
    email: "That email doesn't look quite right. It should look something like: name@example.com",
    passwordShort: "Your password needs to be at least 8 characters - a bit longer for better security!",
    passwordNeedsNumber: "Add a number to your password (0-9) to make it stronger",
    passwordMismatch: "Those passwords don't match. Try typing them both again?",
    libraryCard: `Library card numbers look like ${libraryConfig.cardPrefix} followed by 6 digits - for example, ${libraryConfig.cardPrefix}123456. Check your physical card!`,
    pin: "PINs are 4 to 6 digits, numbers only - like 1234 or 123456",
    phone: `That phone number doesn't look quite right. Try a format like ${libraryConfig.phone}`,
    url: "That URL doesn't look quite right. Make sure it starts with http:// or https://",
    date: "That date doesn't look quite right. Please check the format.",
    number: "Please enter a valid number here",
  },

  // Helpful tips
  tips: {
    password: "A good password is at least 8 characters with a mix of letters and numbers",
    email: "We only use this to send important updates about your holds and account",
    phone: "This is optional - we'll only use it to text you when your holds are ready",
    address: "This helps us verify you live in our service area",
  },
} as const

// ============================================================================
// SUCCESS MESSAGES (For consistency)
// ============================================================================

/**
 * Friendly success messages
 */
export const SUCCESS_MESSAGES = {
  saved: "All saved! Your changes are safe and sound.",
  submitted: "Got it! Your submission is on its way.",
  sent: "Message sent! We'll get back to you soon.",
  deleted: "Done! That's been removed.",
  updated: "Updated! Your changes are now live.",
  loggedIn: "Welcome back! Great to see you.",
  registered: `Welcome to ${libraryConfig.city}! Your account is all set up.`,
  passwordReset: "Check your email! We've sent you a link to reset your password.",
  holdPlaced: "Hold placed! We'll let you know when it's ready for pickup.",
  itemReturned: "Thanks for returning that! It's all checked in.",
} as const

// ============================================================================
// CONFIRMATION DIALOG MESSAGES
// ============================================================================

/**
 * Friendly confirmation dialog messages and button text
 */
export const CONFIRM_MESSAGES = {
  unsavedChanges: {
    title: "Leave without saving?",
    message: "You have some unsaved work here. Are you sure you want to leave? Your changes will be lost.",
    confirmText: "Leave anyway",
    cancelText: "Stay and save",
  },
  deleteItem: {
    title: "Remove this item?",
    message: "This will permanently remove this item. This action cannot be undone.",
    confirmText: "Yes, remove it",
    cancelText: "Keep it",
  },
  cancelAction: {
    title: "Cancel this?",
    message: "Are you sure you want to cancel? Any progress will be lost.",
    confirmText: "Yes, cancel",
    cancelText: "Go back",
  },
  logout: {
    title: "Sign out?",
    message: "You'll need to sign back in to access your account.",
    confirmText: "Sign out",
    cancelText: "Stay signed in",
  },
} as const

// ============================================================================
// HELPER FUNCTIONS FOR ERROR MESSAGES
// ============================================================================

/**
 * Get a friendly error message with fallback
 */
export function getBrandErrorMessage(
  category: keyof typeof BRAND_ERROR_MESSAGES,
  key: string,
  fallback?: string
): string {
  const categoryMessages = BRAND_ERROR_MESSAGES[category] as Record<string, string>
  if (categoryMessages && typeof categoryMessages[key] === 'string') {
    return categoryMessages[key]
  }
  return fallback || BRAND_ERROR_MESSAGES.fallback.generic
}

/**
 * Get a friendly validation message
 */
export function getValidationMessage(
  type: 'required' | 'format' | 'tips',
  key: string,
  fallback?: string
): string {
  const typeMessages = VALIDATION_MESSAGES[type] as Record<string, string | ((name: string) => string)>
  if (typeMessages && typeof typeMessages[key] === 'string') {
    return typeMessages[key] as string
  }
  return fallback || VALIDATION_MESSAGES.required.default
}
