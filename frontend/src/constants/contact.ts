/**
 * Contact Information Constants
 *
 * MIGRATION NOTE: These static constants are kept for backward compatibility.
 * New code should use the `useLibraryInfo()` hook from
 * `@/contexts/LibraryInfoContext` instead — it reads the library's identity
 * from the database so another library can plug in their info without
 * changing code.
 *
 * Example:
 *   const { library } = useLibraryInfo()
 *   library.contact.contact_email  // replaces CONTACT_EMAIL
 *   library.contact.phone          // replaces CONTACT_PHONE
 *   library.address.city           // replaces LIBRARY_CITY
 */

// Primary contact email
export const CONTACT_EMAIL = 'howdy@littleschitt.com'

// Department-specific emails
export const PRIVACY_EMAIL = 'privacy@littleschitt.com'
export const GIVING_EMAIL = 'giving@littleschitt.com'
export const PRINT_EMAIL = 'print@littleschitt.com'
export const MAKERSPACE_EMAIL = 'makerspace@littleschitt.com'
export const INDIE_EMAIL = 'indie@littleschitt.com'
export const EVENTS_EMAIL = 'events@littleschitt.com'

// Phone
export const CONTACT_PHONE = '(555) 867-5309'

// Support phone
export const SUPPORT_PHONE = '(555) 867-5309'

// Library address
export const LIBRARY_ADDRESS = '1234 Main Street'
export const LIBRARY_CITY = "Schitt's Creek"
export const LIBRARY_STATE = 'ON'
export const LIBRARY_ZIP = 'K0L 1T0'
