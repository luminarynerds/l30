import { useMemo } from 'react'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import {
  CONTACT_EMAIL, CONTACT_PHONE, SUPPORT_PHONE,
  LIBRARY_ADDRESS, LIBRARY_CITY, LIBRARY_STATE, LIBRARY_ZIP,
  PRIVACY_EMAIL, GIVING_EMAIL, PRINT_EMAIL,
  MAKERSPACE_EMAIL, INDIE_EMAIL, EVENTS_EMAIL,
} from '@/constants/contact'

interface ContactInfo {
  email: string
  phone: string
  supportPhone: string
  address: string
  city: string
  state: string
  zip: string
  privacyEmail: string
  givingEmail: string
  printEmail: string
  makerspaceEmail: string
  indieEmail: string
  eventsEmail: string
}

/**
 * Returns contact info from org features configuration, falling back to constants.
 * Update values in Admin > Organization Features > configuration.contact_info
 */
export function useContactInfo(): ContactInfo {
  const { features } = useOrganizationFeatures()

  return useMemo(() => {
    const cfg = (features?.configuration as Record<string, unknown>)?.contact_info as Record<string, string> | undefined
    return {
      email: cfg?.email ?? CONTACT_EMAIL,
      phone: cfg?.phone ?? CONTACT_PHONE,
      supportPhone: cfg?.support_phone ?? SUPPORT_PHONE,
      address: cfg?.address ?? LIBRARY_ADDRESS,
      city: cfg?.city ?? LIBRARY_CITY,
      state: cfg?.state ?? LIBRARY_STATE,
      zip: cfg?.zip ?? LIBRARY_ZIP,
      privacyEmail: cfg?.privacy_email ?? PRIVACY_EMAIL,
      givingEmail: cfg?.giving_email ?? GIVING_EMAIL,
      printEmail: cfg?.print_email ?? PRINT_EMAIL,
      makerspaceEmail: cfg?.makerspace_email ?? MAKERSPACE_EMAIL,
      indieEmail: cfg?.indie_email ?? INDIE_EMAIL,
      eventsEmail: cfg?.events_email ?? EVENTS_EMAIL,
    }
  }, [features])
}
