import { useState } from 'react'
import { useCopyCatalog } from './useCopyCatalog'

export function CopyCatalogPanel() {
  const cc = useCopyCatalog()
  const [isbn, setIsbn] = useState('')
  const [barcode, setBarcode] = useState('')
  const [location, setLocation] = useState('')
  const [callNumber, setCallNumber] = useState('')

  const onIsbnSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isbn.trim()) cc.runPreview(isbn.trim())
  }

  const onCommit = () => {
    cc.runCommit({
      barcode: barcode || undefined,
      location: location || undefined,
      call_number: callNumber || undefined,
    })
  }

  const bib = cc.preview?.bib
  const review = cc.preview?.decision === 'human_review'

  return (
    <section aria-label="Copy catalog by ISBN">
      <form data-testid="copy-catalog-isbn-form" onSubmit={onIsbnSubmit}>
        <label htmlFor="cc-isbn">ISBN</label>
        <input
          id="cc-isbn"
          value={isbn}
          autoFocus
          onChange={(e) => setIsbn(e.target.value)}
          placeholder="Scan or type an ISBN"
        />
        <button type="submit" disabled={cc.loading}>
          Look up
        </button>
      </form>

      {cc.loading && <p>Searching…</p>}
      {cc.notFound && <p>No record found — catalog manually.</p>}
      {cc.error && <p role="alert">{cc.error}</p>}
      {cc.duplicateExistingId != null && (
        <p role="alert">
          This ISBN is already in the catalog (#{cc.duplicateExistingId}). Add a copy to
          the existing record instead.
        </p>
      )}

      {cc.committed && (
        <p role="status">
          Added “{cc.committed.catalog_item.title}” (copy {cc.committed.copy.barcode}).
        </p>
      )}

      {bib && !cc.committed && (
        <div data-testid="copy-catalog-preview">
          <p data-variant={review ? 'warning' : 'success'}>
            {review ? 'Needs review' : 'Ready to add'}
            {typeof cc.preview?.confidence === 'number'
              ? ` (confidence ${cc.preview.confidence})`
              : ''}
          </p>
          <h3>{bib.title}</h3>
          <dl>
            {bib.author && (
              <>
                <dt>Author</dt>
                <dd>{bib.author}</dd>
              </>
            )}
            {bib.publisher && (
              <>
                <dt>Publisher</dt>
                <dd>{bib.publisher}</dd>
              </>
            )}
            {bib.publication_year && (
              <>
                <dt>Year</dt>
                <dd>{bib.publication_year}</dd>
              </>
            )}
          </dl>
          <ul>
            {(cc.preview?.subjects ?? []).map((s, i) => (
              <li key={i}>
                [{s.status}] {s.heading}
              </li>
            ))}
          </ul>

          <div>
            <label htmlFor="cc-barcode">Barcode</label>
            <input
              id="cc-barcode"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
            />
            <label htmlFor="cc-location">Location</label>
            <input
              id="cc-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <label htmlFor="cc-callnumber">Call number</label>
            <input
              id="cc-callnumber"
              value={callNumber || bib.call_number || ''}
              onChange={(e) => setCallNumber(e.target.value)}
            />
            <button type="button" onClick={onCommit} disabled={cc.loading}>
              Add to catalog
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
