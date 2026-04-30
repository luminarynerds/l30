# Podcast Companion Demo: "AI at the Library: One Year Later"

**Runtime:** ~6 minutes 30 seconds
**Format:** Screen recording with caption overlays (no voiceover required initially)
**Audience:** Library directors evaluating technology adoption
**Companion to:** "Overdue Conversations" podcast Episode 1

---

## Concept

The podcast tells the story through conversation. This video shows it.

Each scene opens with a quote from the podcast staff, then the screen shows the
actual system feature they described. Staff say something compelling; the viewer
immediately sees it is real.

---

## SCENE 0: COLD OPEN (0:00 - 0:15)

**Screen:** Black (#0f172a), white text fading in.

**Caption 1 (0:00-0:05):**
> "We were drowning."
> -- Sam Whitmore, Director

**Caption 2 (0:05-0:10):**
> "60% of our time on things that didn't require a master's degree."

**Caption 3 (0:10-0:15):**
> "Then we built something different."

Fade to L30 homepage.

**Recording:** New title cards via ImageMagick.

---

## SCENE 1: THE LIBRARY TODAY (0:15 - 1:00)

**Purpose:** Establish L30 as a real, functioning library system.

**Caption (0:15-0:22):**
> "A library with 8 FTE and a modest budget in a town most people
> only know from a TV show."
> -- Sam Whitmore

**Screen actions:**
1. **(0:15-0:30)** `https://l30.org/` -- slow scroll through homepage hero, search bar, event highlights, featured content.
2. **(0:30-0:45)** `https://l30.org/about` -- scroll to staff section. Pause on each staff bio card: Sam Whitmore (Director), Janet Ruiz (Reference Librarian), Rachel Kim (Children's Librarian), David Brooks (Head of Circulation).
3. **(0:45-1:00)** Continue scrolling about page -- library stats, timeline, branches.

**Caption (0:35-0:45):**
> These are the voices from the podcast. Real staff. Real library.

**Recording:** New. Must capture current staff bios matching podcast names.

---

## SCENE 2: THE AI TOOLS (1:00 - 2:15)

**Purpose:** Show the AI page -- the centerpiece of what the podcast discusses.

**Caption (1:00-1:08):**
> "If your kid asks Ernie for books about divorce, or depression,
> or being gay, nobody will ever know."
> -- Rachel Kim, Children's Librarian

**Screen actions:**
1. **(1:00-1:15)** `https://l30.org/ai` -- page loads. Scroll to "Our AI Promise" section with three cards: "Runs on our computers," "No training on your data," "No tracking, period."
2. **(1:15-1:35)** Continue to "Why a Small Library Does AI" narrative. Pause to let viewer read.
3. **(1:35-1:55)** Scroll to AI tool cards. Click to expand each:
   - **Ask Ernie** -- "Reference help with cattitude."
   - **What Should I Read Next?** -- "Better than 'customers also bought.'"
   - **AI Writing Assistant** -- "Your words stay yours."
   - **Seed Library Helper** -- shows "Coming soon" badge (demonstrates modular approach).
4. **(1:55-2:15)** Scroll to "Safety Guardrails" and "Radical Transparency" sections. Pause on Board Policy 2024-07 quote. Then "The Actual Hardware" section.

**Caption (1:40-1:50):**
> "They didn't just teach us how to use the tools. They taught us
> how to think about the tools."
> -- Sam Whitmore

**Caption (2:05-2:15):**
> "Everything runs on Llama locally. It's not magic -- it's just
> thoughtful design."

**Recording:** New. /ai page was never previously captured.

---

## SCENE 3: ERNIE IN ACTION (2:15 - 3:00)

**Purpose:** Show the chatbot working. This is David's point: "the questions I'm not getting anymore."

**Caption (2:15-2:22):**
> "People used to line up just to ask where things were. Now Ernie
> handles most of that."
> -- David Brooks, Head of Circulation

**Screen actions:**
1. **(2:15-2:30)** FAQ chatbot interface on /ai page. Show the chat ready state.
2. **(2:30-2:40)** Type: "How do I get a library card?" -- show response loading, then the answer appearing (100% confidence match).
3. **(2:40-2:50)** Type: "How do I place a hold on a book?" -- show the detailed walkthrough response.
4. **(2:50-3:00)** Type: "Do you have books for kids with disabilities?" -- show recommendation response.

**Caption (2:48-2:58):**
> "I had a mom tear up because her daughter found a chapter book
> with a character who uses a wheelchair, just like her."
> -- Rachel Kim

**Recording:** New. Interactive, must be live. Test all three queries before recording.

**API endpoint:** POST `/api/v1/faq-chatbot/chat` with `{"question": "..."}`

---

## SCENE 4: CATALOG SEARCH (3:00 - 3:45)

**Purpose:** Show the catalog surfaces diverse content.

**Caption (3:00-3:08):**
> "The recommendation engine surfaces diverse voices by default.
> I didn't have to fight for that."
> -- Rachel Kim

**Screen actions:**
1. **(3:00-3:15)** `https://l30.org/catalog` -- show catalog page with search and browse options.
2. **(3:15-3:30)** Search "immigration identity" -- results show "Borderlands of Belonging" by Amara Osei and other diverse titles.
3. **(3:30-3:45)** Click a result to show book detail (cover, description, availability). Navigate back, search "mystery Ohio" to show local flavor.

**Existing clips:** `clip-034-catalog.mp4`, `clip-035-search.mp4` for establishing shots. New recordings needed for specific searches.

**Note:** If children's books have been seeded, also demo "picture books astronaut" or "kids adventure" as a search.

---

## SCENE 5: EVENTS + PROGRAMS (3:45 - 4:15)

**Purpose:** Show the 40+ new programs. Freed-up staff time became real community programs.

**Caption (3:45-3:52):**
> "The coding club for kids. The seed library. We finally had time
> to do these things."
> -- Rachel Kim

**Screen actions:**
1. **(3:45-4:00)** `https://l30.org/events` -- show events list. Viewer sees real events: Storytime, STEM Saturday, Book Clubs, Craft Club, Author Visits.
2. **(4:00-4:10)** Filter to "Adults" -- show "Tech Help Tuesday" prominently.

**Caption (4:00-4:08):**
> "The 'tech help, no judgment' sessions for seniors have a waitlist now."
> -- David Brooks

3. **(4:10-4:15)** Click "Tech Help Tuesday" to show detail, registration.

**Existing clips:** `clip-033-events.mp4` -- verify data is current before reusing.

---

## SCENE 6: STAFF DASHBOARD (4:15 - 5:00)

**Purpose:** Show the director/staff perspective. Library directors need to see the admin tools.

**Caption (4:15-4:22):**
> "We haven't cut a single position. In fact, we're looking at
> adding part-time hours."
> -- Sam Whitmore

**Screen actions:**
1. **(4:15-4:30)** Log in as admin (`sam@l30.org`). Show admin dashboard -- stats, system health, recent activity.
2. **(4:30-4:42)** Navigate to Feature Flags / Organization Features. Scroll through toggles: Gamification, Reading Programs, Board Features, Training, Community, Ernie Sightings, Patron Portal, Self-Checkout, Indie Platform.

**Caption (4:32-4:42):**
> Every feature has a kill switch. Turn it off without breaking anything.

3. **(4:42-5:00)** Show staff sidebar: Daily Operations, Collections, Programs, Analytics. Brief scroll through circulation stats and activity feed.

**Existing clips:** `clip-011-admin.mp4`, `clip-012-features.mp4`, `clip-021-staffdash.mp4` -- likely reusable with trimming. Verify data matches current state.

---

## SCENE 7: THE RESULTS (5:00 - 5:30)

**Purpose:** Present the metrics from the podcast, visually.

**Caption (5:00-5:08):**
> "Circulation is up 34%. Digital resource usage went from
> 23% to almost 90%."
> -- Sam Whitmore

**Screen actions:**
1. **(5:00-5:15)** Analytics dashboard -- circulation trends, usage charts.
2. **(5:15-5:30)** Metrics overlay (burned into video or shown on dashboard):
   - +34% circulation
   - 89% digital usage (up from 23%)
   - 3-minute average resolution (down from 12)
   - 40+ new programs
   - 0 staff positions cut
   - 0 patron queries logged

**Caption (5:20-5:30):**
> "Average question resolution dropped from 12 minutes to 3."

**Existing clips:** `clip-061-analytics.mp4`, `clip-062-staffanalytics.mp4` -- strong reuse candidates.

---

## SCENE 8: THE HUMAN ELEMENT + CLOSE (5:30 - 6:30)

**Purpose:** Bring it back to the people. End on the emotional note.

**Caption (5:30-5:38):**
> "I'm doing real reference work again. Last month I helped someone
> trace their family tree back five generations. That's why I became
> a librarian."
> -- Janet Ruiz

**Screen actions:**
1. **(5:30-5:45)** `https://l30.org/about` -- scroll to staff section. Pause on Janet Ruiz's bio. Then David Brooks. Then Rachel Kim.
2. **(5:45-5:55)** Navigate to `https://l30.org/ai` -- scroll to "Prefer a Human?" section (if present). Drives home both/and message.

**Caption (5:47-5:55):**
> "The humans are the point."
> -- David Brooks

3. **(5:55-6:10)** Slow fade to homepage hero. Let it breathe.
4. **(6:10-6:30)** End card on dark background:

```
Little Schitt Creek Regional Library
l30.org/ai
Built by library people, for library people.
No spam, just books.
```

Hold 5 seconds. Fade out.

---

## CLIP REUSE MAP

| Scene | Existing Clip | Reusable? |
|-------|--------------|-----------|
| 0 Cold Open | -- | New title cards |
| 1 Homepage | `clip-031-home.mp4`, `clip-032-homescroll.mp4` | Verify styling |
| 1 About | -- | New |
| 2 AI Page | -- | New (never captured) |
| 3 Ernie Chat | -- | New (interactive) |
| 4 Catalog | `clip-034-catalog.mp4`, `clip-035-search.mp4` | Partial |
| 5 Events | `clip-033-events.mp4` | Verify data |
| 6 Admin | `clip-011-admin.mp4` | Likely yes |
| 6 Features | `clip-012-features.mp4` | Likely yes |
| 6 Staff | `clip-021-staffdash.mp4` | Likely yes |
| 7 Analytics | `clip-061-analytics.mp4`, `clip-062-staffanalytics.mp4` | Likely yes |
| 8 Close | -- | New end card |

**Verdict:** 5-6 clips reusable, 7-8 new recordings needed. /ai page and Ernie chat are the most important new captures.

---

## PRE-RECORDING CHECKLIST

### Accounts
- [ ] `sam@l30.org` (admin) -- verify login, admin dashboard loads
- [ ] Public/anonymous browsing works for catalog, events, about, ai pages

### Pages to Warm
- [ ] `https://l30.org/` -- hero renders, no broken images
- [ ] `https://l30.org/about` -- staff bios show Sam Whitmore, Janet Ruiz, Rachel Kim, David Brooks with correct titles
- [ ] `https://l30.org/ai` -- AI tools page loads, tool cards expand, privacy section visible
- [ ] `https://l30.org/catalog` -- search works, "immigration identity" returns results
- [ ] `https://l30.org/events` -- current events display, "Tech Help Tuesday" present
- [ ] Admin dashboard -- stats load with real data
- [ ] Feature flags page -- toggles display

### Chatbot Queries (test each before recording)
- [ ] "How do I get a library card?" -- expect 100% confidence
- [ ] "How do I place a hold on a book?" -- expect detailed walkthrough
- [ ] "Do you have books for kids with disabilities?" -- test response quality

### Browser Setup
- [ ] Chrome, clean profile (no extensions, no bookmarks bar)
- [ ] Viewport: 1920x1080
- [ ] Light mode (warm library aesthetic, more inviting for directors)
- [ ] Default font size (no zoom)
- [ ] Single tab, URL bar visible
- [ ] Pre-load all pages once to prime caches

### Caption Cards
- [ ] 12 quote overlays as transparent PNGs
- [ ] Warm serif font (Lora or Georgia), not the sizzle reel's Helvetica
- [ ] Bottom third positioning with semi-transparent dark strip
- [ ] 5-8 seconds visible per caption for reading comfort

---

## PRODUCTION PIPELINE

1. Generate caption cards (ImageMagick)
2. Record new browser sessions (Playwright or OBS, 1920x1080)
3. Trim dead time, normalize scroll speed (ffmpeg)
4. Overlay captions (ffmpeg drawtext)
5. Pull reusable clips from `l30-demo-video/`
6. Assemble timeline (ffmpeg concat, 0.5s crossfades)
7. Add soft acoustic music (match podcast's "warm acoustic guitar" -- NOT the sizzle reel synth)
8. Export: 1080p H.264, AAC audio, ~60MB target

---

## OPTIONAL ENHANCEMENT: PODCAST AUDIO WEAVE

If the podcast episode gets recorded as audio, an elevated version splices in
actual staff voices as narration. The viewer hears Janet/Sam/Rachel/David speaking
while seeing the system. This transforms "demo with captions" into "documentary short."

Requires:
- Editing 10-min podcast to ~6 min of highlights
- Timing screen recordings to match audio clip durations
- Audio editing (Audacity/GarageBand)
