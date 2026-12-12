<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Blog landing page mockup (2027)

Static HTML mockup of a public blog front page and article page. Open
`index.html` in a browser; the lead story links to `post.html`. No build
step, no dependencies beyond Google Fonts.

The content is fictional. The publication, its two writers, the company in
the sample article and its figures are all invented for the mockup.

## Design decisions

- **Paper and ink.** Oat paper ground (`#EFEAE0`), near-black ink, and one
  cobalt (`#2743C9`) used only for links. Dark mode follows the reader's
  system setting, and the header toggle overrides it.
- **One typeface.** Source Serif 4 throughout, using its optical sizes for
  headlines and body. Labels are small sentence-case text, not small caps
  or monospace.
- **Text first, no stock imagery.** The front page is a lead story and a
  dated list. Abstract placeholder illustrations were removed because they
  read as filler; real photography or commissioned art should go in only
  when a story has it.
- **Structure from rules.** Hairlines separate items; there are no cards,
  shadows, or entrance animations.
- **Written by people.** Every piece has a byline, and the copy avoids
  stock constructions ("it's not X, it's Y", lists of three, aphoristic
  quotes) so the mockup is judged on its layout, not its filler text.
- **One figure on the article page**, drawn in ink with a disclosure that
  shows the same numbers as a table.

## Relationship to the L30 blog

The live blog at `/blog` (`frontend/src/pages/BlogListPage.tsx` and
`BlogDetailPage.tsx`) uses the Clean Heritage system described in
[DESIGN.md](../../../DESIGN.md). This mockup deliberately uses a different,
editorial type and colour system. If it is adopted for the product blog,
the fonts and tokens need reconciling with the existing system rather than
being dropped in as-is.
