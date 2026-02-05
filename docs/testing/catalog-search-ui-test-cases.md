# Catalog Search UI Test Cases (30)

Scope: Catalog search UI and results page behavior for query handling, relevance & ranking, filters, and results UI.

**Assumptions / prerequisites (update as needed):**
- Catalog search page is reachable from the public UI.
- The dataset includes common titles/authors used in examples (or substitute local equivalents).
- Filters exist for format, availability, and language (adjust to actual filter set if different).

> **Note:** When expectations depend on business rules not provided, the expected result is marked **Not specified** with the missing rule described.

---

## A) Query handling

1) **Typos: "harry pottre"**
   - **Steps:** Open catalog search page → enter `harry pottre` → submit search.
   - **Expected:** Results include likely corrections (e.g., “Harry Potter” titles) and/or a “Did you mean” suggestion. **Not specified:** Whether fuzzy matching or suggestions are required, and how aggressive typo correction should be.
   - **What tiny detail might break:** Suggestion appears only on certain thresholds (e.g., edit distance), causing no hint for short typos.

2) **Partial words: "har"**
   - **Steps:** Open catalog search page → enter `har` → submit search.
   - **Expected:** Results include items with titles/authors starting with “har” (e.g., “Harry…”, “Harper…”). **Not specified:** Minimum prefix length and whether prefix matching is enabled.
   - **What tiny detail might break:** Search service only does full-token matches, returning zero results.

3) **Plural/singular: "dragon" vs "dragons"**
   - **Steps:** Search for `dragon`, note top results → search for `dragons` → compare overlap.
   - **Expected:** Overlapping core results for both queries (stemming/lemmatization). **Not specified:** Stemming policy and whether it applies to titles/authors/keywords.
   - **What tiny detail might break:** Index uses exact term matching, so one form drops key results.

4) **Punctuation and quotes: `"ender's game"`**
   - **Steps:** Search for `"ender's game"` including quotes.
   - **Expected:** The exact title “Ender’s Game” appears near top; quotes treated as phrase search if supported. **Not specified:** Whether quotes trigger phrase search or are treated as literal characters.
   - **What tiny detail might break:** Escaping logic strips quotes incorrectly, returning an overly broad result set.

5) **Punctuation: `C++`**
   - **Steps:** Search for `C++`.
   - **Expected:** Results for C++ titles appear; UI does not crash or strip `+` unexpectedly. **Not specified:** How special characters are normalized in search.
   - **What tiny detail might break:** Plus signs are treated as query operators and removed.

6) **Hyphens: “Spider-Man”**
   - **Steps:** Search for `Spider-Man`.
   - **Expected:** Results include “Spider-Man” titles; hyphen treated equivalently to a space if normalization is expected. **Not specified:** Hyphen handling rules.
   - **What tiny detail might break:** Tokenizer splits into “Spider” and “Man,” causing incorrect ranking.

7) **Apostrophes: “Gulliver’s Travels”**
   - **Steps:** Search for `Gulliver’s Travels` (curly apostrophe), then repeat with `Gulliver's Travels` (straight apostrophe).
   - **Expected:** Results include “Gulliver’s Travels” regardless of apostrophe type (straight or curly). **Not specified:** Apostrophe normalization rule.
   - **What tiny detail might break:** Smart quotes are not normalized, leading to no match.

8) **Leading/trailing spaces**
   - **Steps:** Search for `   harry potter   ` (spaces before/after).
   - **Expected:** Spaces are trimmed; results same as `harry potter`.
   - **What tiny detail might break:** Query is sent with spaces and treated as empty or as a literal string.

9) **Unicode/diacritics: “Gabriel García Márquez”**
   - **Steps:** Search for `Gabriel García Márquez`, then search for `Gabriel Garcia Marquez` (no diacritics).
   - **Expected:** Both queries surface the author’s works; diacritics should not block matching. **Not specified:** Whether diacritic folding is required.
   - **What tiny detail might break:** Unicode normalization mismatches between frontend and backend.

10) **Emoji query**
   - **Steps:** Search for `📚`.
   - **Expected:** UI handles the query without crashing; either zero results or a stable fallback state. **Not specified:** How emoji should be handled in search.
   - **What tiny detail might break:** UTF-16 encoding issues cause request failure.

11) **Extremely long query (500+ chars)**
   - **Steps:** Paste a 500+ character query (e.g., 10+ repeated sentences) and search.
   - **Expected:** UI remains responsive; backend responds with either results or a graceful validation error. **Not specified:** Maximum query length and error messaging.
   - **What tiny detail might break:** Input overflows or causes request payload rejection without UI error handling.

---

## B) Relevance & ranking

12) **Exact title match outranks author match**
   - **Steps:** Search for a term that appears as a title and as an author name (e.g., `Twain`) → compare top 10 results for title vs author matches.
   - **Expected:** Exact title matches rank above author-only matches. **Not specified:** Rank weighting between title and author fields.
   - **What tiny detail might break:** Author field has a higher boost, reversing expected order.

13) **Exact author match outranks keyword match**
   - **Steps:** Search for `Agatha Christie` → compare author matches vs items that only mention the name in descriptions.
   - **Expected:** Author matches should rank above keyword-only matches. **Not specified:** Field weighting for author vs keyword.
   - **What tiny detail might break:** Keyword field has a stronger boost than author.

14) **Exact keyword match in subtitle**
   - **Steps:** Search for a known subtitle word (e.g., `Philosopher's` for “Harry Potter and the Philosopher’s Stone”).
   - **Expected:** Title/subtitle matches should rank above description-only matches. **Not specified:** Subtitle indexing rules.
   - **What tiny detail might break:** Subtitles are not indexed or are weighted too low.

15) **Series order behavior**
   - **Steps:** Search for a known series name (e.g., `Chronicles of Narnia`) and observe ordering of book results.
   - **Expected:** **Not specified:** Whether results should be sorted by series order or by relevance/popularity. Rule needed: “When series detected, sort by series order.”
   - **What tiny detail might break:** Series metadata missing for some items, causing incorrect ordering.

16) **Format preference ranking (book vs ebook vs audiobook)**
   - **Steps:** Search for a known title with multiple formats and compare ordering.
   - **Expected:** **Not specified:** Whether print books should rank above ebooks/audiobooks or if user preference should drive ordering. Rule needed: “Default format preference order.”
   - **What tiny detail might break:** Format boosting is inconsistent across media types.

17) **Exact title vs keyword in description**
   - **Steps:** Search for a title string that appears in both a title and in unrelated descriptions.
   - **Expected:** Title matches should rank above description-only matches. **Not specified:** Relative weights for title vs description.
   - **What tiny detail might break:** Description field has a high boost due to analyzer settings.

18) **Author with common surname**
   - **Steps:** Search for `King` and review top results.
   - **Expected:** Stephen King books should appear near top; relevance should not be overwhelmed by other “King” matches. **Not specified:** Disambiguation strategy for common names.
   - **What tiny detail might break:** Overly broad matching favors non-author fields.

---

## C) Filters

19) **Multiple filter combinations**
   - **Steps:** Search for a popular term → apply multiple filters (e.g., Format = Ebook, Availability = Available, Language = English).
   - **Expected:** Results reflect all selected filters simultaneously; UI shows all active filters.
   - **What tiny detail might break:** Filters apply with OR instead of AND, causing unexpected extra results.

20) **Conflicting filters yield zero results**
   - **Steps:** Apply filters that cannot coexist (e.g., Format = Audiobook and Format = Print if mutually exclusive).
   - **Expected:** Zero results with clear “no results” state. **Not specified:** Whether multiple format selections are treated as OR or mutually exclusive.
   - **What tiny detail might break:** Filter UI allows conflicting selections without clear behavior, leading to confusing partial results.

21) **Filter persistence across pagination**
   - **Steps:** Apply a filter, go to page 2, and verify filters remain applied.
   - **Expected:** Filters persist across pages and the query string/state stays consistent.
   - **What tiny detail might break:** Pagination link does not include filter params.

22) **Filter persistence across sorting**
   - **Steps:** Apply filters, then change sort order (e.g., relevance → title A–Z).
   - **Expected:** Filters remain applied and results are sorted accordingly.
   - **What tiny detail might break:** Sorting resets filters due to state replacement.

23) **Clearing filters resets properly**
   - **Steps:** Apply multiple filters, then click “Clear all.”
   - **Expected:** All filters reset and results revert to unfiltered query state.
   - **What tiny detail might break:** Some filters remain active but hidden, causing confusing counts.

24) **Counts update correctly when filters applied**
   - **Steps:** Observe facet counts before and after applying a filter.
   - **Expected:** Counts update to reflect remaining results.
   - **What tiny detail might break:** Counts stay global instead of filtered, misleading users.

---

## D) Results UI

25) **Consistent format labels**
   - **Steps:** Review multiple results with different formats.
   - **Expected:** Format labels are consistent (e.g., “Book,” “Ebook,” “Audiobook”) and not mixed (“eBook,” “E-Book”). **Not specified:** Canonical label set.
   - **What tiny detail might break:** Mixed casing or synonyms across sources.

26) **Availability badges correct (Available vs On Hold vs In Transit)**
   - **Steps:** Locate results with each status and compare to their inventory/holds data.
   - **Expected:** Badge matches actual availability. **Not specified:** Badge mapping rules (e.g., On Hold for zero copies + queue).
   - **What tiny detail might break:** Status cached or mapped incorrectly from backend enums.

27) **Branch availability list matches item detail page**
   - **Steps:** Open an item from results, compare branch availability on results row vs detail page.
   - **Expected:** Branch availability info matches; counts are consistent. **Not specified:** Data refresh cadence between list and detail.
   - **What tiny detail might break:** Results list uses stale cache while detail page fetches fresh data.

28) **No duplicate results across pages**
   - **Steps:** Browse page 1 and page 2, verify no duplicate items.
   - **Expected:** Each item appears only once across pages.
   - **What tiny detail might break:** Pagination cursor offset miscalculations.

29) **“Did you mean” suggestions appear when appropriate**
   - **Steps:** Search for a likely misspelling (e.g., `tolkienn`).
   - **Expected:** Suggestion displayed with corrected term. **Not specified:** Thresholds and suggestion rules.
   - **What tiny detail might break:** Suggestion only appears for zero results, not low-relevance queries.

30) **Results card completeness**
   - **Steps:** Inspect a results card for title, author, format, availability, and cover image.
   - **Expected:** Required fields present and correctly aligned; missing data uses placeholders rather than blank gaps. **Not specified:** Required fields for results card.
   - **What tiny detail might break:** Null metadata causes layout shift or broken image icons.
