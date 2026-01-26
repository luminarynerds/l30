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

  // Validation messages - written for clarity and accessibility
  VALIDATION_MESSAGES: {
    EMAIL_REQUIRED: 'Email address is required. Enter the email address you use to log in.',
    EMAIL_INVALID: 'This email address format is not recognized. Example of valid format: name@example.com',
    PASSWORD_REQUIRED: 'Password is required. Enter your account password.',
    PASSWORD_TOO_SHORT: `Password must be at least 8 characters long. Your password is too short.`,
    PASSWORD_NEEDS_DIGIT: 'Password must contain at least one number (0-9). Add a number to your password.',
    PASSWORD_MISMATCH: 'The two passwords you entered do not match. Please re-enter both passwords.',
    CARD_REQUIRED: 'Library card number is required. Find this on your physical library card.',
    CARD_INVALID: 'Library card format: LSC followed by 6 digits. Example: LSC123456. Check your physical card for this number.',
    PIN_REQUIRED: 'PIN is required. This is the 4-6 digit number you created when you registered.',
    PIN_INVALID: 'PIN must be 4, 5, or 6 digits (numbers only, no letters). Example: 1234',
    PHONE_INVALID: 'Phone number format not recognized. Enter 10 digits, with or without dashes. Example: 613-555-1234',
    FIRST_NAME_REQUIRED: 'First name is required. Enter your first name as it appears on your ID.',
    LAST_NAME_REQUIRED: 'Last name is required. Enter your last name as it appears on your ID.',
  },

  // Error codes from API
  ERROR_CODES: {
    INVALID_CREDENTIALS: 401,
    ACCOUNT_LOCKED: 423,
    RATE_LIMITED: 429,
    SERVER_ERROR: 500,
  },

  // Error messages - written for clarity with specific next steps
  ERROR_MESSAGES: {
    RATE_LIMITED: 'Too many login attempts. For security, please wait 5 minutes before trying again. If you have forgotten your password, use the "Forgot Password" link.',
    ACCOUNT_LOCKED: 'Your account is locked for 30 minutes due to multiple failed login attempts. You can try again after 30 minutes, or call (613) 555-1234 for immediate help.',
    INVALID_CREDENTIALS: 'Login unsuccessful. Please check: (1) Your email is spelled correctly, (2) Your password is correct (check Caps Lock), (3) You are using the right account. If you forgot your password, click "Forgot Password".',
    NETWORK_ERROR: 'Cannot connect to the server. Please check: (1) Your internet or WiFi is connected, (2) Try refreshing the page, (3) Wait 30 seconds and try again. If the problem continues, call (613) 555-1234.',
    SERVER_ERROR: 'Our system is temporarily unavailable. Please wait 5 minutes and try again. If this continues, call (613) 555-1234 for assistance.',
    GENERIC_LOGIN_FAILED: 'Login unsuccessful. Please verify your email and password are correct. If you continue to have trouble, use "Forgot Password" or call (613) 555-1234.',
    GENERIC_REGISTER_FAILED: 'Registration could not be completed. Common causes: (1) Email address already in use, (2) Password does not meet requirements, (3) Internet connection issue. Please check each and try again.',
  },
}
