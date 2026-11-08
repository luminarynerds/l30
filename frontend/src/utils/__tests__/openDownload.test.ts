import { afterEach, describe, expect, it, vi } from 'vitest'
import { openDownloadInNewTab } from '../openDownload'

describe('openDownloadInNewTab', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })

  it('opens downloads in a safe new tab and removes the temporary link', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    openDownloadInNewTab('/files/board-packet.pdf', 'board-packet.pdf')

    expect(click).toHaveBeenCalledOnce()
    const link = click.mock.instances[0] as HTMLAnchorElement
    expect(link).toHaveAttribute('href', '/files/board-packet.pdf')
    expect(link).toHaveAttribute('download', 'board-packet.pdf')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(document.body).not.toContainElement(link)
  })
})
