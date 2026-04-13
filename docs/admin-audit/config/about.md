# About Us
Path: /staff/admin/about   File: src/pages/AdminAboutUsPage.tsx   LOC: 243

## Shape
- Primary pattern: settings-form (2 tabbed one-shot forms: Cookie-of-Week + Ernie sighting)
- Auth wrapper: inline role check (unauthorized renders a message instead of redirecting)
- Layout wrapper: AdminShell
- Top-level hooks: useState(~3), useEffect(0)
- Custom hooks used: useTranslation

## API surface
- Endpoints called: POST /community/admin/cookie, POST /community/ernie
- Fetch mechanism: **raw fetch()** (outlier — siblings use api client)
- Error handling: try/catch + toast
- Loading pattern: inline

## Duplication signals
- Repeated boilerplate: two near-identical handlers with duplicated fetch wiring
- Similar siblings: none in sub-group (only file using raw fetch)
- Candidate for extraction: migrate to api client first, then fold into shared submit helpers

## Smells
- Raw fetch + manual Authorization header
- Hardcoded `${VITE_API_BASE||'/api/v1'}` path
- Tabs nav copy-pasted from elsewhere
- **Mislabeled in Settings Hub:** hub calls this "Public about page content" but it only edits easter eggs (cookie-of-week, Ernie sighting)

## Refactor difficulty: easy

## Notes
First migrate off raw fetch. Then either rename / relocate this page (it's not about page content at all) or actually build the public about-page editor the Settings Hub promises.
