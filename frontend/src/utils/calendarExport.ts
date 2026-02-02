/**
 * Calendar Export Utilities
 * Provides functions to generate iCal (.ics) files and Google Calendar links
 */

import type { Event } from '@/services/api'

/**
 * Formats a date for iCal format (YYYYMMDDTHHMMSS)
 */
function formatICalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}${month}${day}T${hours}${minutes}${seconds}`
}

/**
 * Formats a date for Google Calendar URL (YYYYMMDDTHHMMSSZ)
 */
function formatGoogleDate(date: Date): string {
  return date.toISOString().replace(/-|:|\.\d{3}/g, '')
}

/**
 * Escapes special characters for iCal format
 */
function escapeICalText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .replace(/\n/g, '\\n')
}

/**
 * Generates an iCal (.ics) file content for a single event
 */
export function generateICalEvent(event: Event): string {
  const startDate = new Date(event.start_time)
  const endDate = event.end_time
    ? new Date(event.end_time)
    : new Date(startDate.getTime() + 60 * 60 * 1000) // Default 1 hour duration

  const uid = `event-${event.id}@lsclib.org`
  const created = new Date().toISOString().replace(/-|:|\.\d{3}/g, '')

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Little Schitt Creek Regional Library, Somewhere North//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${created}`,
    `DTSTART:${formatICalDate(startDate)}`,
    `DTEND:${formatICalDate(endDate)}`,
    `SUMMARY:${escapeICalText(event.title)}`,
  ]

  if (event.description) {
    lines.push(`DESCRIPTION:${escapeICalText(event.description)}`)
  }

  if (event.location) {
    lines.push(`LOCATION:${escapeICalText(event.location)}`)
  }

  if (event.category) {
    lines.push(`CATEGORIES:${escapeICalText(event.category)}`)
  }

  lines.push('END:VEVENT', 'END:VCALENDAR')

  return lines.join('\r\n')
}

/**
 * Generates iCal content for multiple events
 */
export function generateICalFeed(events: Event[], title = 'Library Events'): string {
  const now = new Date().toISOString().replace(/-|:|\.\d{3}/g, '')

  const eventBlocks = events.map(event => {
    const startDate = new Date(event.start_time)
    const endDate = event.end_time
      ? new Date(event.end_time)
      : new Date(startDate.getTime() + 60 * 60 * 1000)

    const lines = [
      'BEGIN:VEVENT',
      `UID:event-${event.id}@lsclib.org`,
      `DTSTAMP:${now}`,
      `DTSTART:${formatICalDate(startDate)}`,
      `DTEND:${formatICalDate(endDate)}`,
      `SUMMARY:${escapeICalText(event.title)}`,
    ]

    if (event.description) {
      lines.push(`DESCRIPTION:${escapeICalText(event.description)}`)
    }
    if (event.location) {
      lines.push(`LOCATION:${escapeICalText(event.location)}`)
    }
    if (event.category) {
      lines.push(`CATEGORIES:${escapeICalText(event.category)}`)
    }

    lines.push('END:VEVENT')
    return lines.join('\r\n')
  })

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Little Schitt Creek Regional Library, Somewhere North//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICalText(title)}`,
    ...eventBlocks,
    'END:VCALENDAR',
  ].join('\r\n')
}

/**
 * Downloads an iCal file for a single event
 */
export function downloadICalEvent(event: Event): void {
  const icalContent = generateICalEvent(event)
  const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = `${event.title.replace(/[^a-zA-Z0-9]/g, '-')}.ics`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Downloads an iCal file for multiple events
 */
export function downloadICalFeed(events: Event[], filename = 'library-events.ics'): void {
  const icalContent = generateICalFeed(events)
  const blob = new Blob([icalContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generates a Google Calendar URL for an event
 */
export function generateGoogleCalendarUrl(event: Event): string {
  const startDate = new Date(event.start_time)
  const endDate = event.end_time
    ? new Date(event.end_time)
    : new Date(startDate.getTime() + 60 * 60 * 1000)

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${formatGoogleDate(startDate)}/${formatGoogleDate(endDate)}`,
  })

  if (event.description) {
    params.set('details', event.description)
  }

  if (event.location) {
    params.set('location', event.location)
  }

  return `https://www.google.com/calendar/render?${params.toString()}`
}

/**
 * Generates an Outlook Web calendar URL for an event
 */
export function generateOutlookCalendarUrl(event: Event): string {
  const startDate = new Date(event.start_time)
  const endDate = event.end_time
    ? new Date(event.end_time)
    : new Date(startDate.getTime() + 60 * 60 * 1000)

  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: startDate.toISOString(),
    enddt: endDate.toISOString(),
  })

  if (event.description) {
    params.set('body', event.description)
  }

  if (event.location) {
    params.set('location', event.location)
  }

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`
}

/**
 * Opens a calendar service with the event details
 */
export function openCalendarService(event: Event, service: 'google' | 'outlook' | 'ical'): void {
  switch (service) {
    case 'google':
      window.open(generateGoogleCalendarUrl(event), '_blank', 'noopener,noreferrer')
      break
    case 'outlook':
      window.open(generateOutlookCalendarUrl(event), '_blank', 'noopener,noreferrer')
      break
    case 'ical':
      downloadICalEvent(event)
      break
  }
}
