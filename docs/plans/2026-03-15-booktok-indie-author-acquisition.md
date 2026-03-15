# BookTok Indie Author Acquisition Strategy

**Date:** 2026-03-15
**Status:** Design Complete — Ready for Implementation

## Problem

MetisLib has the infrastructure for indie ebook lending but faces a chicken-and-egg problem: authors won't join without library distribution, libraries won't connect without content. The catalog has 77 ebooks (76 open access, 1 indie) and 3 connected libraries.

## Strategy: Demand-Side Pull via BookTok

Use BookTok indie authors' existing audiences to pressure libraries into connecting to MetisLib. Readers request books at their local libraries, libraries connect to MetisLib to fulfill demand, growing distribution attracts more authors.

### The Flywheel

1. **Seed Supply** — Partner with 3-5 BookTok indie authors as founding authors
2. **Reader Demand** — Authors tell their audience "request my book at your library"
3. **Library Pull** — Libraries receive patron requests, connect to MetisLib to fulfill them
4. **Growth** — More libraries = more distribution = more authors join

## Licensing Model (Constants)

- **$10/copy** — flat rate, always, goes directly to author (minus Stripe fees)
- **1 copy = 1 concurrent user** — libraries buy more copies for more simultaneous borrows
- **Perpetual** — licenses never expire, library owns the copy forever
- **Irrevocable** — once purchased, the title cannot be removed by the author
- **$0.25/checkout royalty** — paid to author from the royalty pool per borrow
- **MetisLib is invisible** — patrons never see MetisLib branding, only their library

## MetisLib Sustainability (501c3 Path)

MetisLib will register as a 501(c)(3) nonprofit. Funding sources:

1. **Grants** — IMLS, NEA, state library agencies, literacy foundations
2. **Library membership tiers:**
   - Free tier — open access catalog only (Gutenberg, Standard Ebooks)
   - Indie tier — access to purchase indie titles, small annual platform fee ($100-500 based on size)
   - Sponsored tier — Friends/Foundation covers the fee for smaller libraries
3. **Ebook card fees** — per-card or per-checkout fee from libraries, feeds the royalty pool
4. **Donations** — tax-deductible via 501(c)(3) status
5. **Copy sales pass-through** — MetisLib never touches the $10; Stripe pays authors directly

## Author Value Proposition

1. **Keep your $10** — every copy sale, full price to you (minus Stripe ~3%)
2. **$0.25 per borrow** — passive royalty income on top of copy sales
3. **Irrevocable catalog presence** — your book can never be delisted
4. **Librarian advocacy** — librarians who bought your book recommend it
5. **Your audience does the selling** — BookTok readers pressure libraries to carry your book

## What Needs to Be Built

### 1. Patron Request Tool (NEW)

White-label page where BookTok authors link their audience. No MetisLib branding visible.

**Flow:**
- Author shares link (e.g., `librarians.cloud/request/book-title`)
- Patron enters their library name (autocomplete)
- If library is on MetisLib: "Great news — [Library] has this! Visit their site for an ebook card."
- If not: request is logged, library gets notified via email
- Patron sees: "We've let [Library] know you want this book."

**Technical requirements:**
- New database tables: `library_directory` (all libraries, not just connected ones), `patron_requests` (book + library + optional email + timestamp)
- API endpoints: `POST /api/v1/requests/`, `GET /api/v1/requests/stats/{library_id}`
- Email notification system for libraries receiving requests
- White-label frontend page (minimal, no MetisLib branding)
- Autocomplete library lookup

### 2. Librarian Pitch Page (NEW)

Private landing page for librarians who receive request notifications.

**Content:**
- How many patron requests their library has received
- Catalog size and available titles
- Cost model explanation (copy pricing, ebook cards)
- "Connect in 15 minutes" setup walkthrough
- Founding library testimonials

**Technical requirements:**
- Static/semi-dynamic page at `librarians.cloud/connect` or similar
- Request stats pulled from `patron_requests` table
- Library onboarding form/wizard

### 3. Stripe Connect Integration (EXISTING TODO)

Authors receive $10 directly via Stripe Connect (connected accounts).

**Technical requirements:**
- Stripe Connect onboarding for authors during signup
- Payment splitting: $10 to author's connected account on copy purchase
- Webhook handling for payment confirmation
- Dashboard showing author earnings

### 4. Author Onboarding Polish

Existing flow works but may need UX improvements for BookTok authors who aren't technical.

**Review needed:**
- Upload flow (EPUB submission)
- Profile setup
- Earnings dashboard
- How the irrevocable licensing terms are presented/accepted

## Outreach Playbook

### Week 1-2: Find Founding Authors
- Target: BookTok indie authors, 10k-100k followers, self-published on KDP
- Look for authors who complain about KDP exclusivity or OverDrive gatekeeping
- Budget: $200-500 per author as guaranteed earnings floor
- Frame as "founding author partnership"

### Week 2-3: Build Request Tool
- Patron request page (white-label)
- Library notification emails
- Ensure existing interested libraries are connected and ready

### Week 3-4: Coordinated Launch
- Each founding author posts BookTok video
- Message: "My book is in libraries. Request it at yours — takes 10 seconds."
- Connected libraries fulfill requests immediately (instant gratification)

### Week 4+: Follow Up
- Libraries with 5+ requests get direct outreach
- Librarian pitch page with real request data
- Iterate on conversion

## Implementation Priority

1. **Patron Request Tool** — this is the growth engine, build first
2. **Librarian Pitch Page** — needed before outreach begins
3. **Stripe Connect** — needed before authors can actually earn
4. **Author Onboarding Polish** — nice to have, iterate based on founding author feedback
