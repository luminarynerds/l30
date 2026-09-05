<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Blog landing page mockup (2027)

Static HTML mockup of a public blog front page and article page, in a
print-magazine treatment. Open `index.html` in a browser; the lead story
links to `post.html`. No build step, no dependencies beyond Google Fonts.

The content is fictional. The publication, company, and figures in the
sample article are invented for the mockup.

## Design decisions

- **Paper and ink.** Oat paper ground (`#EFEAE0`), near-black ink, and
  one cobalt accent (`#2743C9`) for links and labels. A night edition swaps
  to a warm dark ground; the toggle in the top line switches it, and the
  page otherwise follows the reader's system preference.
- **Type.** Fraunces for headlines and the wordmark, Literata for body
  text, small caps for labels. No monospace anywhere.
- **Structure from rules, not panels.** Hairlines and one heavy rule under
  the masthead carry the layout, the way a printed front page does. No
  cards, shadows, or glass surfaces.
- **Illustration.** Two-colour risograph-style compositions drawn inline as
  SVG with a grain filter, standing in for photography.
- **One figure on the article page**, drawn in ink on paper with serif
  labels, plus a disclosure that shows the same numbers as a table.

## Relationship to the L30 blog

The live blog at `/blog` (`frontend/src/pages/BlogListPage.tsx` and
`BlogDetailPage.tsx`) uses the Clean Heritage system described in
[DESIGN.md](../../../DESIGN.md). This mockup deliberately uses a different,
editorial type and colour system. If it is adopted for the product blog,
the fonts and tokens need reconciling with the existing system rather than
being dropped in as-is.
