/**
 * Opens a downloadable resource in a separate browsing context while
 * preventing the opened page from gaining access to the opener.
 */
export function openDownloadInNewTab(href: string, filename?: string): void {
  const link = document.createElement('a')
  link.href = href
  link.target = '_blank'
  link.rel = 'noopener noreferrer'

  if (filename) link.download = filename

  document.body.appendChild(link)
  link.click()
  link.remove()
}
