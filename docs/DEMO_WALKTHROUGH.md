# LSC Library System - Stakeholder Demo Walkthrough

A scripted walkthrough for demonstrating the LSC Library System to library
stakeholders (board members, directors, decision-makers). Covers the full
product across patron, staff, and board/admin roles.

---

## Demo Accounts

| Role | Name | Email | Password |
|------|------|-------|----------|
| Patron (power reader) | Margaret Chen | margaret.chen@library.test | DemoPatron1! |
| Patron (parent/casual) | David Jackson | david.jackson@library.test | DemoPatron2! |
| Patron (Spanish speaker) | Elena Garcia | elena.garcia@library.test | DemoPatron3! |
| Staff (head librarian) | Sarah Mitchell | sarah.librarian@library.test | DemoStaff1! |
| Staff (built-in) | Library Staff | staff@library.test | Staff123! |
| Admin (built-in) | Admin User | admin@library.test | Admin123! |

---

## Pre-Demo Checklist

1. Seed the database:
   ```bash
   cd backend
   export DATABASE_URL='postgresql+asyncpg://...'
   python scripts/seed_demo_master.py
   ```
2. Start the backend:
   ```bash
   cd backend
   uvicorn app.main:app --reload
   ```
3. Start the frontend:
   ```bash
   cd frontend
   npm run dev
   ```
4. Open browser to **http://localhost:5173**
5. Verify: log in as `admin@library.test` / `Admin123!` -- confirm dashboard loads
6. Log out and return to homepage before starting the demo

---

## ACT 1: The Patron Experience

**Narrative**: Show what a library patron sees and can do. Demonstrate that this
is a modern, accessible, and feature-rich system.

### Scene 1.1 -- Public Homepage

**URL**: `/`

**Talking points**:
- This is the public homepage -- no login required
- Library hours, upcoming events, and quick links are front and center
- Note the language switcher in the header (7 languages supported)
- Show the catalog search bar -- patrons can search right from the homepage

**Quick demo**: Type "autism" in the search bar and press Enter to transition
to the catalog.

### Scene 1.2 -- Catalog Search & Discovery

**URL**: `/catalog`

**Talking points**:
- Full-text search across the entire collection
- Filter by item type (books, audiobooks, DVDs, games, equipment, kits)
- Filter by availability, publication year, subject
- Each result shows availability status across branches

**Actions**:
1. Search for "autism" -- results include books like "Unmasking Autism"
2. Click the **Type** filter -- show the variety: Book, Audiobook, DVD, Board Game, Equipment
3. Search for "Wingspan" to show board games in the catalog
4. Click into any catalog item to show the detail page:
   - Description, author, publication details
   - Availability by branch
   - "Place Hold" and "Add to List" buttons
   - Community reviews (if seeded)

### Scene 1.3 -- Patron Account

**URL**: `/account` (log in as **Margaret Chen**)

**Talking points**:
- Patrons manage their entire library life from one dashboard
- Active checkouts with due dates and renewal options
- Hold queue with position tracking
- Reading history and favorites
- Self-checkout option for in-library use

**Actions**:
1. Log in as `margaret.chen@library.test` / `DemoPatron1!`
2. Navigate to `/account`
3. Walk through the tabs: **Overview**, **Checkouts**, **Holds**, **History**
4. Point out the notification preferences
5. Log out when done

### Scene 1.4 -- Learning Platform

**URL**: `/learn`

**Talking points**:
- The library offers structured courses -- not just books
- Patrons can enroll in courses, complete quizzes, earn certificates
- Learning paths group related courses into guided journeys
- Progress tracking with achievements and milestones

**Actions**:
1. Navigate to `/learn` -- show the course catalog
2. Navigate to `/learning-paths` -- show curated learning paths
3. Navigate to `/learn/achievements` -- show badges and milestones
4. Navigate to `/learn/labs` -- show interactive AI literacy labs

### Scene 1.5 -- Community & Programs

**URL**: `/events`, `/programs`

**Talking points**:
- Events calendar with registration
- Reading programs with gamification
- Community resources and partnerships

**Actions**:
1. Navigate to `/events` -- show upcoming events (storytime, AI workshops, board game night)
2. Navigate to `/programs` -- show active reading programs
3. Navigate to `/reading-challenge` -- show the gamification layer

---

## ACT 2: Staff Operations

**Narrative**: Show how staff use the system day-to-day. Demonstrate efficiency
tools, analytics, and management capabilities.

### Scene 2.1 -- Staff Dashboard

**URL**: `/staff` (log in as **staff@library.test** / **Staff123!**)

**Talking points**:
- Staff have their own dashboard with a sidebar organizing all operations
- Real-time metrics: active checkouts, items due today, holds pending, overdue items
- Quick access to all daily operations

**Actions**:
1. Log in as `staff@library.test` / `Staff123!`
2. Navigate to `/staff`
3. Walk through the sidebar categories:
   - **Daily Operations**: Dashboard, Circulation, Fast Checkout, Patrons, Rooms
   - **Collections**: Cataloging, Acquisitions, Inventory, Lost & Damaged
   - **Patron Services**: Reading Review, Home Delivery, Staff Picks, Indie Authors
   - **Reports**: Circulation Reports, Analytics, Usage Statistics

### Scene 2.2 -- Circulation Management

**URLs**: `/staff/circulation`, `/staff/checkout/streamlined`, `/staff/holds/shelf`

**Talking points**:
- Check-in and check-out workflows
- Streamlined fast checkout (scan-and-go for high-volume periods)
- Hold shelf management -- see what's ready for pickup
- Patron lookup and account management

**Actions**:
1. Navigate to `/staff/circulation` -- show the main circulation interface
2. Navigate to `/staff/checkout/streamlined` -- show fast checkout mode
3. Navigate to `/staff/holds/shelf` -- show holds ready for pickup
4. Navigate to `/staff/patrons` -- show patron search and account management

### Scene 2.3 -- Analytics & Reporting

**URL**: `/staff/analytics`

**Talking points**:
- Visual dashboards with real data (6 months of circulation history)
- Circulation trends over time (line charts)
- Popular items and collection usage (bar charts)
- Fine collection and payment analytics
- All data is exportable for board reports

**Actions**:
1. Navigate to `/staff/analytics` -- show the main analytics page
2. Point out the chart types: trends, popular items, patron stats
3. Navigate to `/staff/reports` -- show circulation reports
4. Navigate to `/staff/usage-statistics` -- show usage statistics

**Recovery**: If charts appear empty, navigate to the Overview tab which shows
aggregate counts that are always populated.

### Scene 2.4 -- Makerspace & Specialized Services

**URLs**: `/staff/makerspace`, `/staff/home-delivery`

**Talking points**:
- Makerspace equipment tracking with certification requirements
- Equipment: 3D printers, laser cutters, CNC routers, soldering stations
- Home Delivery delivery services for patrons who can't visit

**Actions**:
1. Navigate to `/staff/makerspace` -- show equipment list and patron certifications
2. Briefly show `/staff/home-delivery` -- home delivery management

---

## ACT 3: Board & Administration

**Narrative**: Show governance tools and strategic oversight. Demonstrate
transparency, compliance, and data-driven decision-making.

### Scene 3.1 -- Public Board Pages

**URLs**: `/board`, `/board/meetings`, `/board/motions` (no login required)

**Talking points**:
- Board pages are public -- transparency by default
- Board member profiles with office hours and contact info
- Meeting calendar with past minutes and upcoming agendas
- Motion tracking with vote records
- Public comment submission

**Actions**:
1. Navigate to `/board` -- show board member profiles
2. Navigate to `/board/meetings` -- show past and upcoming meetings
3. Click into a past meeting to show recorded minutes and vote results
4. Navigate to `/board/motions` -- show motion tracking
5. Navigate to `/board/public-comments` -- show public comment form

### Scene 3.2 -- Admin Dashboard

**URL**: `/admin` (log in as **admin@library.test** / **Admin123!**)

**Talking points**:
- System health at a glance
- Audit log for accountability
- Feature flag management -- enable/disable features without code changes
- Configuration for financial, notification, and personalization settings

**Actions**:
1. Log in as `admin@library.test` / `Admin123!`
2. Navigate to `/admin` -- show the admin dashboard
3. Navigate to `/admin/features` -- show feature flag management
4. Navigate to `/admin/users` -- show user management (roles, statuses)

### Scene 3.3 -- Strategic Plan & Financial Oversight

**URLs**: `/strategic-plan`, `/admin/financial`, `/admin/board-treasurer`

**Talking points**:
- Strategic plan with mission, vision, goals, and KPIs
- Progress bars on milestones -- track against the plan
- Financial reporting: fund balances, fine collection, budget tracking
- Treasurer dashboard for board-level financial oversight

**Actions**:
1. Navigate to `/strategic-plan` -- show the 2025-2028 Strategic Plan
2. Point out: goals with progress indicators, KPIs, milestones
3. Navigate to `/admin/financial` -- show financial reports
4. Navigate to `/admin/board-treasurer` -- show treasurer dashboard

### Scene 3.4 -- Compliance & Governance

**URLs**: `/admin/unified-compliance`, `/staff/audit-logs`

**Talking points**:
- CIPA compliance monitoring
- State compliance tracking
- Comprehensive audit logs for accountability
- Law enforcement request tracking (privacy protection)

**Actions**:
1. Navigate to `/admin/unified-compliance` -- show compliance dashboard
2. Briefly show `/staff/audit-logs` -- audit trail

---

## ACT 4: Advanced Features Showcase

**Narrative**: Quick tour of features that differentiate LSC from other library
systems. Keep this fast-paced.

### Scene 4.1 -- Indie Author Platform

**URL**: `/indie`

**Talking points**:
- Local and indie authors can publish and distribute through the library
- Audiobook lending with streaming support
- Staff review queue for quality control

**Actions**:
1. Navigate to `/indie` -- show the indie catalog
2. Navigate to `/indie/audiobooks` -- show indie audiobooks

### Scene 4.2 -- Multi-Language Support

**Talking points**:
- 7 languages: English, Spanish, French, German, Arabic, Russian, Chinese
- Full UI translation -- not just catalog metadata
- RTL support for Arabic

**Actions**:
1. Click the language switcher in the header
2. Switch to **Spanish** -- show the entire UI translates
3. Switch to **Arabic** -- show RTL layout support
4. Switch back to **English**

### Scene 4.3 -- Accessibility

**URL**: `/accessibility`

**Talking points**:
- WCAG 2.1 AA compliant throughout
- Keyboard navigation works on every page
- Adjustable font sizes, high contrast mode, reduced motion
- Neurodivergent-friendly design patterns

**Actions**:
1. Navigate to `/accessibility` -- show the accessibility settings
2. Toggle high contrast mode briefly
3. Point out the reduced motion option

### Scene 4.4 -- AI & Digital Resources

**URLs**: `/ai`, `/learn/labs`, `/digital`

**Talking points**:
- AI literacy tools help patrons understand AI
- Interactive labs: "AI Said What?", "Who Wrote This?", "Real or Fake?"
- Digital resources: databases, streaming, e-books, Project Gutenberg

**Actions**:
1. Navigate to `/ai` -- show AI tools overview
2. Navigate to `/learn/labs` -- show interactive AI literacy labs
3. Navigate to `/digital` -- show digital resources

---

## Appendix: Troubleshooting

| Issue | Fix |
|-------|-----|
| Login redirects to onboarding wizard | Demo personas have onboarding pre-completed. Use the accounts from the credentials table above. |
| Analytics charts show empty | Verify `seed_authentic_circulation.py` ran successfully. Re-run: `python scripts/seed_authentic_circulation.py` |
| Board meetings show no upcoming dates | Board meeting seeds use relative dates. Re-run: `python scripts/seed_board_meetings.py` |
| Strategic plan page is empty | Re-run: `python scripts/seed_strategic_leadership.py` |
| Catalog shows no items | Re-run: `python scripts/seed_comprehensive.py` |
| "Database connection" errors | Check that DATABASE_URL is set and the database is running |
| Frontend won't start | Run `cd frontend && npm install` then `npm run dev` |
