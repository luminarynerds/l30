<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 + MetisLib Demo Script

**Runtime target:** 25-35 minutes
**Format:** Live walkthrough with narration

## Pre-Demo Setup

1. Four Chrome profiles open, each pre-logged-in:
   - **Window 1 (Director):** `director@l30.org` / `Director123!` on admin dashboard
   - **Window 2 (Staff):** `staff@l30.org` / `Staff123!` on staff dashboard
   - **Window 3 (Patron):** `guardian@l30.org` / `Guardian123!` on public homepage
   - **Window 4 (Author):** `margaux.vane@indie.l30.org` / `Author123!` on author dashboard
2. Browser zoom at 125-150%, bookmark bars hidden
3. All pages pre-loaded (warm caches)
4. Both Docker stacks verified running

## Fallback Phrases

- **Slow load:** "While that renders -- this is running on a single server, not a cloud fleet. In production you'd have CDN and caching in front of this."
- **Error/blank:** "Let me come at this from a different angle." [navigate to a nearby working page]
- **Data looks thin:** "This is seed data for the demo -- in production, this populates from real patron activity."

---

## Opening Hook (60 seconds)

> "How many software systems does your library run right now? If you're like most, the answer is somewhere between 8 and 15. Your ILS, your digital lending platform, your event management, your website CMS, your staff training system, your analytics dashboard, maybe an author program, maybe a makerspace booking tool. None of them talk to each other. Your staff logs into a different system for every task.
>
> What if they didn't have to?
>
> I'm going to walk you through a day at L30's Community Library. Everything you're about to see is one platform."

---

## Act 1: "Opening the Doors" (3-4 min)

[WINDOW: Director]

> "It's morning. The library director logs in."

[CLICK: Show admin dashboard]

> "This is the director's command center. System health, configuration status, recent changes -- all at a glance. But the real power is here."

[CLICK: Navigate to Feature Flags / Admin Features page]

> "Every module in this system can be turned on or off. Board governance features, gamification, training modules, patron portal, self-checkout -- the library decides what it needs."

[CLICK: Toggle OFF 'Board Features']

> "Watch what happens. I just turned off Board Features."

[CLICK: Navigate to where Board items were in admin nav -- show they 404 or are gone]

> "Gone. The board management pages, financial reports, strategic planning -- all removed. No code change, no deployment. Just a toggle."

[CLICK: Toggle Board Features back ON]

> "And back. This isn't a demo trick -- this is how the system works in production. You're not buying a monolith you can't customize. You're configuring YOUR library."

[PAUSE -- let it land]

> "This library has the Indie Platform enabled. That's the feature that lets your library support independent authors. We'll come back to that."

**Transition:** "Now let's see what the staff experience looks like."

[SWITCH TO: Window 2 -- Staff]

---

## Act 2: "Before the Rush" (4-5 min)

[WINDOW: Staff]

> "A staff member starts their shift."

[CLICK: Show staff dashboard]

> "Checkouts today, returns, holds ready, overdue items -- the morning snapshot. Activity feed showing what's happening in real time. And look -- there's a training notification."

[CLICK: Navigate to Learn section via sidebar]

> "This is the learning platform. Built in. Not a separate LMS your staff has to log into."

[CLICK: Show course catalog with courses]

> "Courses on library essentials, digital literacy, privacy and security. Each with modules, quizzes, progress tracking, and certificates."

[CLICK: Open a course -- show module structure, maybe a quiz question]

> "Your staff develops professionally inside the same system they work in every day. No separate login, no separate vendor."

[CLICK: Navigate back to sidebar, open Circulation]

> "Time for the morning rush."

[CLICK: Show circulation page with barcode input]

> "Patron lookup, barcode check-in, check-out -- keyboard-driven for speed. Watch."

[TYPE: a barcode into the search field, show patron record with checkouts]

> "Current checkouts, due dates, overdue items highlighted. Renew all with one click. And there are keyboard shortcuts for everything -- slash to search, C for checkout, I for check-in."

[CLICK: Show or mention the keyboard shortcuts help]

> "Your power users will love this."

**Transition:** "But what does a patron actually see?"

[SWITCH TO: Window 3 -- Patron]

---

## Act 3: "Discovery" (3-4 min)

[WINDOW: Patron]

> "This is the public-facing side. What your patrons see when they visit your library online."

[CLICK: Show homepage -- featured content, events section]

> "Featured collections, upcoming events, new arrivals. Clean, modern, accessible."

[CLICK: Navigate to Events page]

> "Events -- and not just one type. Classes, workshops, book clubs, social events, screenings. Each with details and registration."

[CLICK: Click into an event to show detail]

> "Every event type your library runs, managed in one place."

[CLICK: Navigate to catalog search]

> "Now here's where it gets interesting. Let's search the catalog."

[TYPE: "horror" or a term that returns mixed results]

> "Physical books, digital editions, AND indie titles from local authors -- all in one search. Your patrons don't care where the content comes from. They just want to find great stuff to read."

[CLICK: Click on Foremontation by Margaux Vane (the indie title)]

> "This one caught my eye. 'Foremontation' by Margaux Vane. An indie author, published through this library's platform. Look at that -- 4.3 stars, 18 borrows. Let's see what this is about."

**Transition:** "This is where things get really interesting. This library has the Indie Vault."

---

## Act 4: "The Indie Vault" (5-7 min)

[WINDOW: Patron -- continuing from book detail]

> "The Indie Vault is what happens when your library becomes a publishing platform."

[CLICK: Show the ebook detail page -- cover art, author bio, ratings, edition options]

> "Book details, author profile, reader reviews. But look at the editions -- Standard, Limited, Signed, Founders. This isn't a traditional library checkout. This is patron-supported indie publishing, powered by your library."

> "When a patron purchases an edition, two things happen behind the scenes. First, L30 talks to MetisLib -- that's our ebook distribution engine. MetisLib handles the DRM, the licensing, the encrypted file delivery. Your library doesn't manage any of that. Second, the patron gets permanent access. Not a 14-day loan that expires. Not a waitlist. They own it."

[CLICK: Navigate to /indie/my-cards (My Cards page)]

> "Here's what the patron receives. Vault access cards -- each one grants permanent reading access to a purchased ebook."

[CLICK: Point out card numbers, issued dates, read counts]

> "Card number, date issued, number of reads. Click 'Read' and the ebook opens. Permanent. No expiration."

[SCROLL: Down to collectible cards section]

> "And this -- this is the part that makes patrons come back. Every purchase comes with a unique collectible card. Serial numbers, edition badges, custom artwork."

[CLICK: Point out the Founders Edition card with gold badge]

> "Founders Edition. Limited runs. Signed editions. Each one unique."

[CLICK: Navigate to /indie/cards (public gallery)]

> "And here's the public gallery. Every collectible card in the library's collection."

[HOVER: Move mouse over cards to show 3D tilt effect]

> "Hover over them. Subtle, tactile. These aren't just digital receipts -- they're keepsakes. They're a reason for patrons to engage with your library's platform, to support indie authors, to collect something meaningful."

[PAUSE -- let the visual speak]

> "Your library just became a platform that supports independent creators, gives patrons real ownership, and creates a collecting experience that keeps them coming back. And the DRM, the licensing, the file delivery -- that's all MetisLib, running underneath, invisible to everyone."

**Transition:** "We just saw the patron's experience. Now let's see what the author sees."

[SWITCH TO: Window 4 -- Author]

---

## Act 5: "The Author's Side" (3-4 min)

[WINDOW: Author]

> "Margaux Vane. Indie horror author. Three published titles. Let's see her dashboard."

[CLICK: Show author dashboard -- stat cards, ebook list]

> "Published titles with status badges, borrow counts, ratings. She can see everything at a glance."

[CLICK: Show or scroll to ebook list -- Foremontation, The Vanishing Stacks, Quiet Rot]

> "Three books in her catalog. Foremontation is her breakout -- 18 borrows, 4.3 stars. The Vanishing Stacks picking up momentum. Quiet Rot just launched."

[CLICK: Navigate to Author Earnings page]

> "Earnings. Total, pending, paid. Every royalty transaction tracked. Margaux can see exactly what she's earned and when she'll be paid."

[CLICK: Navigate to Author Analytics page]

> "Analytics. Borrows trending up. Reader growth accelerating. Completion rates healthy. She knows which books are performing, where readers are finding her work, and how engaged they are."

[PAUSE]

> "Think about what this means. An indie author in your community has a distribution channel through an institution their community already trusts. They get transparency they'd never get from Amazon. And your library gets unique content your patrons can't find anywhere else.
>
> That's the Indie Vault. A two-sided marketplace inside your library."

**Transition:** "The day's winding down. Let's check back in as the director."

[SWITCH TO: Window 1 -- Director]

---

## Act 6: "Closing Time" (3-4 min)

[WINDOW: Director]

> "End of day. The director wants to know what happened."

[CLICK: Navigate to Analytics Dashboard]

> "Everything. Circulation stats -- checkouts, returns, holds. Collection health. Patron engagement. Reading trends. Fines. All in one dashboard, all filterable by time period."

[CLICK: Show different tabs -- Circulation, Patrons, etc.]

> "This isn't pulling from 5 different vendor APIs. This is one data model. One source of truth."

[CLICK: Navigate to Admin Indie Analytics]

> "And the Indie Vault metrics. Total authors, published ebooks, borrows, revenue. Top performing books. Top earning authors."

[CLICK: Point out metrics]

> "Your indie publishing program, measured. You can report to your board exactly how many local creators you're supporting, how many patrons are engaging, and what the financial impact looks like."

[CLICK: Navigate to Staff Analytics]

> "Staff activity. Training completion. Circulation performance. You know what your team accomplished today without asking a single person."

[PAUSE -- callback to Act 1]

> "Remember at the beginning -- we toggled modules on and off? Every metric you see here comes from modules this library chose to enable. A different library might enable different modules and see different numbers. Same platform. Infinite configurations."

---

## Closing (30 seconds)

> "One platform. Physical and digital. Staff and patrons. Authors and readers. Circulation and publishing. Training and analytics.
>
> Your library, your way. This is L30."

[PAUSE]

> "Questions?"
