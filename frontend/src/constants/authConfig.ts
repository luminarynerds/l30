/**
 * Authentication configuration and validation rules
 */

export const AUTH_CONFIG = {
  // Password requirements
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_DIGIT: true,
    REQUIRE_SPECIAL_CHAR: false,
    REQUIRE_UPPERCASE: false,
  },

  // Library card format
  LIBRARY_CARD: {
    PREFIX: 'LSC',
    LENGTH: 9, // LSC + 6 digits
  },

  // PIN requirements
  PIN: {
    MIN_LENGTH: 4,
    MAX_LENGTH: 6,
  },

  // UI timeouts (ms)
  TIMEOUTS: {
    MODAL_SUCCESS: 1500,
    PAGE_SUCCESS: 2500,
    PASSWORD_RESET_SUCCESS: 3000,
  },

  // Validation messages
  VALIDATION_MESSAGES: {
    EMAIL_REQUIRED: 'Email address is required',
    EMAIL_INVALID: 'Please enter a valid email address',
    PASSWORD_REQUIRED: 'Password is required',
    PASSWORD_TOO_SHORT: `Password must be at least ${8} characters`,
    PASSWORD_NEEDS_DIGIT: 'Password must contain at least one number',
    PASSWORD_MISMATCH: 'Passwords do not match',
    CARD_REQUIRED: 'Library card number is required',
    CARD_INVALID: 'Library card must start with LSC followed by 6 digits (e.g., LSC123456)',
    PIN_REQUIRED: 'PIN is required',
    PIN_INVALID: 'PIN must be 4-6 digits',
    PHONE_INVALID: 'Please enter a valid phone number',
    FIRST_NAME_REQUIRED: 'First name is required',
    LAST_NAME_REQUIRED: 'Last name is required',
  },

  // Error codes from API
  ERROR_CODES: {
    INVALID_CREDENTIALS: 401,
    ACCOUNT_LOCKED: 423,
    RATE_LIMITED: 429,
    SERVER_ERROR: 500,
  },

  // Error messages
  ERROR_MESSAGES: {
    RATE_LIMITED: 'Too many login attempts. Please try again in a few minutes.',
    ACCOUNT_LOCKED: 'Your account has been locked due to multiple failed login attempts. Please contact support.',
    INVALID_CREDENTIALS: 'Invalid email or password. Please check your information and try again.',
    NETWORK_ERROR: 'Network error. Please check your connection and try again.',
    SERVER_ERROR: 'Server error. Please try again later.',
    GENERIC_LOGIN_FAILED: 'Login failed. Please check your information and try again.',
    GENERIC_REGISTER_FAILED: 'Registration failed. Please try again.',
  },
}
