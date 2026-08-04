# Banned Books Week booklist — source verification

This is the sourcing behind the "banned/challenged" notes shown to patrons on the Banned
Books Week reading list. The list is built from ten candidate classics already in the
catalog; each candidate was checked individually before being trusted, because a note on
this list is a factual claim published under the library's name.

**If you're maintaining a fork of this codebase:** the booklist feature seeds
`program_booklist.note` from the surviving entries below. If you add or swap titles, verify
them the same way before trusting a note text — banned-books trivia circulates widely online
and a large share of it does not survive checking against a primary source (see "Dropped
titles" below for concrete examples of claims that looked solid and weren't). Every row here
reflects a source that was actually opened and read, not a title or search-snippet
characterization.

Grades: `[P]` primary confirmed (the record itself, or a scholarly/news account citing it
specifically) · `[C]` circumstantial (credible secondary account, no underlying record in
hand) · `[X]` unverified — checked, and did not hold up. `[X]` rows do not get a booklist
entry; they're kept here so the same disproven claim doesn't get re-added by a future editor
without re-checking it.

## Citation table

| Title | Grade | What happened, one line | Source URL | Fetched |
|---|---|---|---|---|
| Adventures of Huckleberry Finn | `[P]` | Removed from required reading in Duluth, MN public schools, Feb. 2018, over racial slurs in the text (kept in school libraries for independent reading) | https://newscut.mprnews.org/2018/02/huck-finn-boo-tossed-off-duluth-schools-required-reading-list | 2026-08-04 |
| The Wonderful Wizard of Oz | `[C]` | Detroit Public Library director publicly called the Oz series valueless in 1957 and continued a decades-old non-purchase policy for children's collections; he himself called it "selection," not banning | https://en.wikipedia.org/wiki/Ralph_Ulveling | 2026-08-04 |
| Ulysses | `[P]` | US Customs seized the imported Paris edition in 1932; federal judge ruled it not obscene Dec. 6, 1933, lifting the US import ban (customs/obscenity case, not a library challenge) | https://en.wikipedia.org/wiki/United_States_v._One_Book_Called_Ulysses | 2026-08-04 |
| Leaves of Grass | `[P]` | Boston's DA threatened the publisher with obscenity prosecution in March 1882 over specific poems; publisher dropped the book rather than fight it, Whitman refused to cut the poems and found a new publisher | https://spatial-humanities.library.utoronto.ca/exhibits/show/whitman/whitman-banning | 2026-08-04 |
| The Call of the Wild | `[X]` | not sustained — see below | — | 2026-08-04 |
| Alice's Adventures in Wonderland | `[X]` | not sustained — see below | — | 2026-08-04 |
| Frankenstein | `[X]` | not sustained — see below | — | 2026-08-04 |
| On the Origin of Species | `[X]` | not sustained — see below | — | 2026-08-04 |
| Uncle Tom's Cabin | `[P]` | Rev. Samuel Green, a free Black preacher in Dorchester County, MD, convicted April 1857 for possessing the book, sentenced to 10 years in the Maryland Penitentiary (criminal prosecution under antebellum MD law, not a library challenge) | https://stampedes.dickinson.edu/document/annapolis-md-gazette-sam-green-and-uncle-toms-cabin-september-2-1858 | 2026-08-04 |
| Moby Dick | `[X]` | not sustained — see below | — | 2026-08-04 |

## Notes to seed `program_booklist.note` (surviving titles only)

**Adventures of Huckleberry Finn** (429 chars)
```
Removed from required reading in Duluth, MN public schools, Feb. 2018, after long-standing complaints about racial slurs in the text. Curriculum director Michael Cary said other novels could meet the same standards without students feeling humiliated or marginalized; copies stayed in school libraries for independent reading. Source: https://newscut.mprnews.org/2018/02/huck-finn-boo-tossed-off-duluth-schools-required-reading-list
```

**The Wonderful Wizard of Oz** (386 chars)
```
Detroit Public Library director Ralph Ulveling told a 1957 state library conference the Oz series had "no value" and promoted "negativism," continuing a decades-old policy of not buying new copies for children's collections. He called it "selection," not banning; the policy held until 1972 and drew national controversy. Source: https://en.wikipedia.org/wiki/Ralph_Ulveling
```

**Ulysses** (392 chars)
```
US Customs seized the Paris edition of Ulysses when Random House imported it in 1932 to force a test case against the US import ban. Federal judge John M. Woolsey ruled Dec. 6, 1933 that the novel was not obscene, lifting the ban. A customs seizure and federal obscenity ruling, not a library challenge. Source: https://en.wikipedia.org/wiki/United_States_v._One_Book_Called_Ulysses
```
*Sourcing gap:* the grade rests on Wikipedia's detailed, citation-backed account of the
case, not the court opinion itself. The actual opinion (5 F. Supp. 182, S.D.N.Y. 1933) is
on Justia at https://law.justia.com/cases/federal/district-courts/FSupp/5/182/2250768/ but
returned a 403 on fetch. To close the gap: open that page in a browser (or via CourtListener,
which also carries this opinion) and confirm the ruling date and holding directly against the
text above before treating this as fully primary-sourced.

**Leaves of Grass** (391 chars)
```
Boston District Attorney Oliver Stevens threatened publisher James Osgood with obscenity prosecution in March 1882 over specific poems in Leaves of Grass. Whitman refused to cut them; Osgood dropped the book under the threat, and Whitman had it reprinted by a Philadelphia publisher instead. Source: https://spatial-humanities.library.utoronto.ca/exhibits/show/whitman/whitman-banning
```
*Sourcing gap:* the grade rests on a University of Toronto digital-humanities exhibit, not
the Whitman Archive's own encyclopedia entry, which independently names the same DA, date,
and pressure campaign in a search snippet but returned a 403 on fetch
(https://whitmanarchive.org/item/encyclopedia_entry211). To close the gap: open that page
directly and confirm it matches before treating this as fully primary-sourced.

**Uncle Tom's Cabin** (401 chars)
```
Rev. Samuel Green, a free Black preacher in Dorchester County, MD, was convicted at the April 1857 term for possessing a copy of Uncle Tom's Cabin and sentenced to 10 years in the Maryland Penitentiary. A criminal prosecution under antebellum MD law, not a library challenge. Source: https://stampedes.dickinson.edu/document/annapolis-md-gazette-sam-green-and-uncle-toms-cabin-september-2-1858
```

## Dropped titles and why

**The Call of the Wild — `[X]`.** The most commonly repeated claim (burned in the 1933 Nazi
book burnings) is directly contradicted by the US Holocaust Memorial Museum's own Jack London
page, opened and read in full: "The Nazis burned this and other socialist-leaning works in
1933, but did not, however, ban London's adventure stories" — Call of the Wild is an adventure
story; the works actually burned were his explicitly political novels (The Iron Heel, Martin
Eden, The Star Rover). A second claim (Italy and Yugoslavia banned it in 1929 as "too radical")
traces through a chain of listicles back to a vague, uncited reference to "the University of
Pennsylvania." I checked the actual UPenn "Banned Books Online" exhibit directly — it has no
entry for The Call of the Wild and does not support the claim. Source: https://encyclopedia.ushmm.org/content/en/article/jack-london (opened, contradicts the claim)

**Alice's Adventures in Wonderland — `[X]`.** The widely repeated "banned in Hunan Province,
China, 1931" story does not hold up. The library blog that carries it (J. Willard Marriott
Library) supplies no citation for the claim and had to silently correct the province name after
a reader flagged it as historically nonexistent. A more detailed piece I opened traces the
actual 1931 document by General/Governor Ho Chien — an essay on school curricula that never
names Alice at all — and notes Alice had a Chinese translation and even a fan-written Chinese
sequel circulating at the time the "ban" supposedly took effect. No primary record of an actual
prohibition was found. Source: https://still-she-haunts-me-phantomwise.tumblr.com/post/50384306263/was-alice-in-wonderland-really-banned-in-china (opened, debunks the claim)

**Frankenstein — `[X]`.** No specific, verifiable incident found. A claim that it was banned in
apartheid South Africa in 1955 and a claim that Souderton, PA schools dropped it as "smut"
both appear only in secondhand listicles (Quora, Prezi, undergrad library blog posts) with no
primary record locatable. PEN America's Halloween-themed banned-books piece, which looked like
the best lead, returned a 403 and could not be opened, so it is not used as support.

**On the Origin of Species — `[X]`.** This title has a strong general reputation as "one of the
most banned books ever," and that reputation does not hold up under checking. The recurring
"Tennessee banned it 1925–1967" claim conflates two different things: the 1925 Butler Act banned *teaching* evolution in public schools, not the book itself
— and Tennessee's own state-mandated biology textbook of the era (Hunter's *A Civic Biology*)
actually taught evolution, undercutting the idea that the book was suppressed. A claim that
Trinity College, Cambridge excluded the book from its library (dates given inconsistently as
1859 or 1895 across sources) could not be corroborated anywhere in the academic literature on
Whewell or Trinity College Library that I searched. Claims of 1935 Yugoslavia / 1937 Greece bans
appear only as bare, uncited assertions repeated across secondary listicles (including ALA's own
OIF blog, which gives no location or citation beyond "banned in 1895"). No specific,
primary-backed incident survived.

**Moby Dick — `[X]`.** Same pattern as Origin of Species: a strong general "banned classic"
reputation that does not survive checking. The specific claim in circulation — that Moby-Dick was one of 32 books the Lindale, TX school board
banned from Advanced Placement English in 1996 — could not be confirmed. The one contemporary
news account I could actually open and read (a Sept. 1997 Virginia Pilot piece via the VT news
archive) names The Scarlet Letter specifically as the book pulled from Lindale's AP reading list,
and separately lists Moby-Dick among generally "challenged" classics nationally — without tying
it to Lindale or any other specific place and year. Every source claiming otherwise is a listicle
without its own citation. Source checked: https://scholar.lib.vt.edu/VA-news/VA-Pilot/issues/1997/vp970921/09110869.htm (opened, does not support the Moby-Dick/Lindale pairing)
