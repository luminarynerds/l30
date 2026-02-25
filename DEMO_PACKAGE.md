# LSC Demo Video Package — "A New Chapter"

## Overview
- Title: "A New Chapter"
- Format: Teaser / product demo
- Target Runtime: 2:15 (2:35 with post-credits)
- Audience: Library boards, potential adopters, library staff, community stakeholders
- Tone: Warm, confident, quietly rebellious

## Recording Setup

### Environment
- Viewport: 1920×1080, browser chrome hidden
- Browser: Chrome, latest stable
- Theme: Light mode for patron pages, default for staff/admin
- Font rendering: Ensure Atkinson Hyperlegible loads (Google Fonts)
- Clear browser cache before recording

### OBS Studio Settings
- Resolution: 1920×1080 (canvas and output)
- FPS: 30
- Encoder: x264, CRF 18
- Audio: None (music added in post)
- Format: MKV (remux to MP4 after)

### Loom Alternative
- Resolution: 1080p
- Camera: Off
- Audio: Off (or record narration live)
- Export: MP4, highest quality

### Color Grading (Post-Production)
- Lift shadows slightly (+5-10%)
- Warm color temperature (+100K)
- Subtle film grain (5-10% opacity)
- Cream highlights, earth tone midtones

## Scene-by-Scene Breakdown

### Scene 1: The Question (0:00–0:05)
- **URL:** N/A (title card)
- **Narration:** (silence — let the text breathe)
- **Visual:** Black screen. White text types character by character: "What if a small-town library built the future?"
- **Action:** Create in post-production or use a simple HTML title card
- **Transition:** Soft crossfade to Scene 2
- **Screenshot ref:** `screenshots/01-title-card.png`

### Scene 2: Homepage Reveal (0:05–0:15)
- **URL:** `https://littleschitt.com/`
- **Narration:** "Serving our community since 1952. Now, every service under one roof — designed for everyone who walks through our doors."
- **Visual:** Hero section with logo, status banner, quick links, Community Pulse
- **Action:** Start at 200% zoom on logo, ease to 100% over 4s. Scroll down to reveal quick links and Community Pulse.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/02-homepage-hero.png`, `screenshots/02b-homepage-pulse.png`

### Scene 3: AI Semantic Search (0:15–0:30)
- **URL:** `https://littleschitt.com/catalog/search`
- **Narration:** "Ask for what you actually want. Our AI search understands natural language — not just keywords. Describe a mood, a feeling, a need. The catalog listens."
- **Visual:** Search page with mode pills visible. Click "AI Search", type: "books about grief that aren't too heavy, maybe with some humor"
- **Action:** Start tight on search bar (120% zoom). As user types, ease to 100%. Pause on confidence indicators, scroll results.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/03-catalog-search.png`, `screenshots/03b-search-results.png`

### Scene 4: AI Agents (0:30–0:42)
- **URL:** `https://littleschitt.com/ai/agents`
- **Narration:** "Meet the team. AI agents built for library work — from writing help to reading recommendations to reference questions. And yes, Ernie the cat judges silently."
- **Visual:** Agent card grid, then open Ask Ernie chat
- **Action:** Pan across agent cards (L→R, 2s). Cut to Ernie chat. Zoom into response bubble.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/04-ai-agents.png`, `screenshots/04b-ernie-chat.png`

### Scene 5: Youth Hub (0:42–0:55)
- **URL:** `https://littleschitt.com/youth`
- **Narration:** "A youth hub where kids code, build, mentor each other, and preserve their own community's history. Not a reading room with a computer in the corner."
- **Visual:** Youth landing page, then quick cuts to Coding Tracks, Makerspace, Teen Mentors
- **Action:** Smooth scroll down (3s). Hard cut to Coding Tracks detail. Quick cuts (0.5s each).
- **Transition:** Hard cuts during montage
- **Screenshot ref:** `screenshots/05-youth-hub.png`, `screenshots/05b-coding-tracks.png`

### Scene 6: Learning Labs (0:55–1:07)
- **URL:** `https://littleschitt.com/learn/labs/ai-said-what`
- **Narration:** "AI literacy labs that teach critical thinking through play. Spot hallucinations. Detect fakes. Write better prompts. Because understanding AI matters more than fearing it."
- **Visual:** AI Literacy Labs grid, then "AI Said What?" gameplay
- **Action:** Zoom into card. Cut to game interface. Show claim, user tap, checkmark animation.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/06-learning-labs.png`, `screenshots/06b-ai-said-what.png`

### Scene 7: Feature Montage (1:07–1:27)
- **URL:** Multiple pages (2.5s each)
- **Narration:** "Reading challenges with real rewards. Genealogy research. Legal document help. A platform for indie authors. Emergency operations. And accessibility that goes beyond compliance — neurodivergent-friendly by design, not by afterthought."
- **Visual:** Rapid montage of 6 features
- **Action:** Hard cuts between each (no crossfades):
  1. `/reading/gamification` — trophies, streaks, leaderboard
  2. `/genealogy` — service cards, stat cards
  3. `/legal/document-wizard` — wizard interface
  4. `/indie` — author dashboard, audiobook catalog
  5. `/emergency/dashboard` — status indicators
  6. Accessibility settings — Focus Mode, Quiet Mode, Bionic Text
- **Transition:** Hard cuts
- **Screenshot refs:** `screenshots/07a-reading.png` through `screenshots/07f-accessibility.png`

### Scene 8: Staff Transition (1:27–1:30)
- **URL:** N/A (interstitial card)
- **Narration:** (silence — 3-second breath)
- **Visual:** Dark charcoal background (#2D2D2A). Cream text: "Behind the desk."
- **Action:** Quick fade in/out (1.5s visible)
- **Transition:** Fade
- **Screenshot ref:** `screenshots/08-interstitial.png`

### Scene 9: Staff Dashboard (1:30–1:40)
- **URL:** `https://littleschitt.com/staff/dashboard`
- **Narration:** "Staff tools built for speed. Real-time circulation data. One-click actions. Everything your desk needs, nothing it doesn't."
- **Visual:** Stat cards, checkout trends, quick actions
- **Action:** Smooth reveal top-down. Pause on metrics (2s). Scroll to charts.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/09-staff-dashboard.png`

### Scene 10: Streamlined Checkout (1:40–1:50)
- **URL:** `https://littleschitt.com/staff/checkout/streamlined`
- **Narration:** "Scan. Scan. Scan. Done. Streamlined checkout with audio feedback and automatic receipt generation. Your busiest days just got faster."
- **Visual:** Three-step flow: patron scan, item scanning, completion
- **Action:** Tight on barcode input. Quick cuts as books scan. Zoom out for session summary.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/10-checkout.png`

### Scene 11: Staff Feature Montage (1:50–2:00)
- **URL:** Multiple staff pages (2-3s each)
- **Narration:** "Linked data queries for power catalogers. Silent panic alerts for safety. Patron management. Shift coordination. Tools that respect the complexity of library work."
- **Visual:** Quick cuts:
  1. `/staff/sparql` — SPARQL query interface
  2. Panic Alert button — discreet corner button
  3. Patron Management — patron detail view
  4. Shift Swap Board — scheduling
- **Transition:** Hard cuts
- **Screenshot refs:** `screenshots/11a-sparql.png` through `screenshots/11d-shifts.png`

### Scene 12: Admin Dashboard (2:00–2:10)
- **URL:** `https://littleschitt.com/admin/dashboard`
- **Narration:** "Full visibility for administrators. System health. Journey analytics. Compliance auditing. AI governance with granular controls. Because trust requires transparency."
- **Visual:** Admin dashboard with stat cards, Configuration Overview, then AI Settings
- **Action:** Wide shot (100% zoom). Slow pan right. Quick cut to AI Settings agent toggles.
- **Transition:** Soft crossfade
- **Screenshot ref:** `screenshots/12-admin-dashboard.png`, `screenshots/12b-ai-settings.png`

### Scene 13: The Promise (2:10–2:20)
- **URL:** `https://littleschitt.com/`
- **Narration:** "One system. Every patron, every staff member, every branch. Built by a small-town library that refused to wait for permission."
- **Visual:** Homepage → Staff Dashboard → Admin Overview dissolve sequence → LSC logo on dark
- **Action:** Slow scroll up homepage. Dissolve between three layers (1.5s each). Hold logo.
- **Transition:** Dissolves
- **Screenshot ref:** `screenshots/13-promise-montage.png`

### Scene 14: Title Card (2:20–2:30)
- **URL:** N/A (title card)
- **Narration:** (silence, then softly) "A new chapter."
- **Visual:** Dark background (#2D2D2A). Sequential text fade-in:
  - Line 1: **Little Schitt Regional Library System** (large, cream)
  - Line 2: *Serving our community since 1952* (small, muted gold, italic)
  - Line 3: **A New Chapter** (medium, cream)
  - Line 4: **Coming Spring 2026** (small, sage green)
  - Line 5: littleschitt.com (smallest, cream/60% opacity)
- **Action:** Static. Each line fades in with 0.5–1s stagger. Hold final frame 3s.
- **Transition:** Fade
- **Screenshot ref:** `screenshots/14-title-card.png`

### Scene 15: The Kicker (2:30–2:35)
- **URL:** N/A (post-credits)
- **Narration:** (silence)
- **Visual:** Black screen. Cream text: "A fictional library with very real problems." + tiny orange paw print
- **Action:** Text fades in. Paw print pops in after 1s.
- **Transition:** Hard cut to black
- **Screenshot ref:** `screenshots/15-kicker.png`

## Continuous Narration Script

For recording in a single session (~280 words, ~125 WPM):

> [0:05] "Serving our community since 1952. Now, every service under one roof — designed for everyone who walks through our doors."
>
> [0:15] "Ask for what you actually want. Our AI search understands natural language — not just keywords. Describe a mood, a feeling, a need. The catalog listens."
>
> [0:30] "Meet the team. AI agents built for library work — from writing help to reading recommendations to reference questions. And yes, Ernie the cat judges silently."
>
> [0:42] "A youth hub where kids code, build, mentor each other, and preserve their own community's history. Not a reading room with a computer in the corner."
>
> [0:55] "AI literacy labs that teach critical thinking through play. Spot hallucinations. Detect fakes. Write better prompts. Because understanding AI matters more than fearing it."
>
> [1:07] "Reading challenges with real rewards. Genealogy research. Legal document help. A platform for indie authors. Emergency operations. And accessibility that goes beyond compliance — neurodivergent-friendly by design, not by afterthought."
>
> [1:30] "Staff tools built for speed. Real-time circulation data. One-click actions. Everything your desk needs, nothing it doesn't."
>
> [1:40] "Scan. Scan. Scan. Done. Streamlined checkout with audio feedback and automatic receipt generation. Your busiest days just got faster."
>
> [1:50] "Linked data queries for power catalogers. Silent panic alerts for safety. Patron management. Shift coordination. Tools that respect the complexity of library work."
>
> [2:00] "Full visibility for administrators. System health. Journey analytics. Compliance auditing. AI governance with granular controls. Because trust requires transparency."
>
> [2:10] "One system. Every patron, every staff member, every branch. Built by a small-town library that refused to wait for permission."
>
> [2:22] *(softly)* "A new chapter."

## Voice Direction
- Warm, mid-range, unhurried. "Local radio host who reads a lot."
- Conversational, not corporate. Allow natural pauses.
- Emphasis words: "everyone," "natural language," "play," "speed," "transparency," "refused to wait."
- Avoid: Sales pitch energy. Hype. Superlatives.

## Music Direction
- Single continuous track, acoustic guitar build to strings
- Warm fingerpicking opening → subtle synthesizer pad → percussion builds during montages → full arrangement for closing
- "Hopeful documentary" feel
- Resolves to warm final chord with gentle decay

## Export Checklist

### Final Video
- [ ] Format: MP4 (H.264)
- [ ] Resolution: 1920×1080
- [ ] FPS: 30
- [ ] Audio: 48kHz, stereo
- [ ] Bitrate: 8-12 Mbps for quality
- [ ] Duration: 2:15 main / 2:35 with kicker

### Thumbnail
- [ ] 1920×1080 PNG
- [ ] Homepage hero or title card frame
- [ ] Text overlay: "A New Chapter"

### Social Cuts
- [ ] 60s highlight reel (patron features)
- [ ] 30s staff tools teaser
- [ ] 15s title card + tagline for social

## Screenshot Capture Checklist

Pages to capture at 1920×1080, light mode:

1. [ ] Homepage (`/`) — full hero and quick links
2. [ ] Homepage scrolled — Community Pulse section
3. [ ] Semantic Search (`/catalog/search`) — AI Search mode with query
4. [ ] Search Results — populated results with confidence scores
5. [ ] AI Tools (`/ai/agents`) — agent grid
6. [ ] Ask Ernie Chat — chat interface with response
7. [ ] Youth Hub (`/youth`) — landing page
8. [ ] Coding Tracks (`/youth/coding-tracks`) — pathway cards
9. [ ] AI Said What? (`/learn/labs/ai-said-what`) — gameplay
10. [ ] Reading Gamification (`/reading/gamification`) — streaks, leaderboard
11. [ ] Genealogy (`/genealogy`) — service cards
12. [ ] Legal Document Wizard (`/legal/document-wizard`) — wizard flow
13. [ ] Indie Author Platform (`/indie`) — discover page
14. [ ] Emergency Dashboard (`/emergency/dashboard`) — status overview
15. [ ] Accessibility Settings — Focus Mode, Quiet Mode toggles
16. [ ] Staff Dashboard (`/staff/dashboard`) — metrics and charts
17. [ ] Streamlined Checkout (`/staff/checkout/streamlined`) — scan flow
18. [ ] Staff Cataloging (`/staff/cataloging`) — item table
19. [ ] Staff Acquisitions (`/staff/acquisition`) — budget funds
20. [ ] SPARQL Interface (`/staff/sparql`) — query and results
21. [ ] Admin Dashboard (`/admin/dashboard`) — system health overview
22. [ ] AI Settings (`/admin/ai-settings`) — agent management

## Brand Reference

| Token | Value | Usage |
|-------|-------|-------|
| Cream | #FAFAF8 | Primary background, text on dark |
| Charcoal | #2D2D2A | Dark backgrounds, headings |
| Gold Muted | #7C6545 | Accents, feature labels |
| Gold Soft | #C9A86E | Highlights, CTAs |
| Sage | #5C6B5E | Status indicators, nature elements |
| Rust | #C15A31 | Logo accent, alerts |
| Background Dark | #232221 | Video/teaser backgrounds |
| Font | Atkinson Hyperlegible | All text |

## HTML Presentation

An auto-playing HTML presentation is available at `littleschitt.com/demo.html` that recreates the video flow with timed slides, transitions, and subtitle overlays. Use it for:
- Quick stakeholder previews without video editing
- Embedding in presentations
- Screenshot reference for final video assembly
