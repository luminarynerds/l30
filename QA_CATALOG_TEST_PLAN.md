# Little Schitt Creek Regional Library System Catalog QA Test Plan

## Inputs used
- API route list: `route_analysis_report.json` (catalog, unified search, holds, auth, account, circulation, availability, hours).【F:route_analysis_report.json†L4659-L4706】【F:route_analysis_report.json†L9008-L9043】【F:route_analysis_report.json†L2799-L2836】【F:route_analysis_report.json†L2918-L2958】【F:route_analysis_report.json†L3681-L3698】【F:route_analysis_report.json†L4479-L4492】【F:route_analysis_report.json†L1898-L1912】【F:route_analysis_report.json†L10662-L10697】
- All tests below are scoped to the inputs above; any UI elements (filters, pagination, etc.) are only exercised **if present** in the catalog UI built on these routes.

---

## Test cases

| ID | Title | Steps | Expected result | Failure signals | Severity |
| --- | --- | --- | --- | --- | --- |
| SM-01 | Load catalog search entry point | Navigate to catalog search page that maps to `GET /catalog`. | Search page loads with query input and empty/default results view. | 404/500, blank page, or missing search input. | P0 |
| SM-02 | Basic catalog search | Submit a keyword search on catalog page (`GET /catalog` with query). | Results list renders within expected time. | No results render for common keyword; request errors. | P0 |
| SM-03 | Open catalog item detail | From results, open an item detail (`GET /catalog/{ebook_id}` or `GET /catalog/{item_id}`). | Item detail page renders with title, format, availability. | Detail page errors or loops. | P0 |
| SM-04 | Unified search quick query | Run a quick search against unified search (`GET /unified/quick`). | Quick results list renders. | 500 error; empty response for common keyword. | P1 |
| SM-05 | Sign-in page loads | Navigate to sign-in (`GET /login`). | Sign-in form renders. | Missing fields or 404. | P0 |
| SM-06 | Sign-out endpoint reachable | Trigger sign-out (`POST /logout` or `GET /logout`). | Session cleared and user returns to anonymous state. | User remains signed in or error response. | P0 |
| SM-07 | Holds list view (logged in) | After login, open holds view (`GET /holds/active`). | Holds list loads (even if empty). | 401 after login; blank state without messaging. | P1 |
| SM-08 | Place hold endpoint reachable | Attempt to place hold from item page (`POST /holds`). | Hold request returns success or clear error. | 500 error or no response. | P0 |
| SM-09 | Renew endpoint reachable | From account, attempt renewal (`POST /renew/{checkout_id}`). | Renewal response returns success or clear rejection. | 500 error or ambiguous state. | P1 |
| SM-10 | Fines summary loads | Open fines summary (`GET /fines/summary`). | Fines summary renders (0 or >0). | 500/401 after login. | P2 |
| SM-11 | Availability endpoint reachable | Open availability view for an item (`GET /availability/{catalog_item_id}`). | Availability shows per-branch status. | Error response or missing availability data. | P1 |
| SM-12 | Branch hours endpoint reachable | Open branch hours (`GET /{branch_id}/hours`). | Hours list renders for the branch. | Empty/500/format errors. | P1 |
| CP-SRCH-01 | Search results include relevant keyword | Search common term via `GET /catalog`. | Top results include matching keyword in title/author. | Results irrelevant to query. | P1 |
| CP-SRCH-02 | Filter by format (if present) | Apply format filter on results (e.g., book/media). | Results update to only selected format. | Filter has no effect; mixed formats remain. | P1 |
| CP-SRCH-03 | Filter by availability (if present) | Apply availability filter from results. | Only available items show. | Unavailable items remain after filter. | P1 |
| CP-SRCH-04 | Sorting results by relevance/date (if present) | Change sort order on results page. | Sort order updates and persists on pagination. | Sort resets on page change. | P2 |
| CP-SRCH-05 | Pagination preserves filters (if present) | Navigate to page 2 of results with filters active. | Filters remain active and pagination reflects filtered count. | Filters cleared or count mismatch. | P1 |
| CP-SRCH-06 | Open item detail from filtered results | Click a filtered result to item detail (`GET /catalog/{item_id}`). | Item detail matches selected record. | Mismatched item opened. | P1 |
| CP-SRCH-07 | Recommendations on item detail | Open recommendations (`GET /catalog/{ebook_id}/recommendations`). | Recommendations list loads. | Empty/500 when recommendations exist. | P3 |
| CP-SRCH-08 | Back to results maintains state | From item detail, use back button to results. | Previous results, filters, and scroll position preserved. | Search state lost. | P2 |
| CP-HOLD-LO-01 | Prompt to sign in when placing hold logged out | From item page, attempt hold while logged out (`POST /holds`). | User is prompted to sign in before hold. | Hold submitted without auth or silent failure. | P0 |
| CP-HOLD-LO-02 | Preserve requested item after sign-in | Initiate hold logged out; sign in via `POST /login`. | Return to same item with hold intent preserved. | Context lost; must re-find item. | P1 |
| CP-HOLD-LO-03 | Error state for unauthenticated hold | Attempt hold logged out. | Clear error message explaining sign-in required. | Generic error or no message. | P1 |
| CP-HOLD-LO-04 | Cancel hold flow | Start hold flow logged out; cancel sign-in. | User returns to item without hold placed. | Partial hold created. | P2 |
| CP-HOLD-LO-05 | Hold button state logged out | On item detail, observe hold button logged out. | Button indicates sign-in required. | Button looks enabled without warning. | P3 |
| CP-HOLD-LO-06 | Place hold CTA accessible | Navigate to item page with keyboard and focus hold CTA. | Hold CTA reachable and labeled. | CTA skipped or unlabeled. | P2 |
| CP-HOLD-LO-07 | Session timeout message when hold attempted | Let session expire then attempt hold. | Clear timeout message; redirect to login. | Silent failure or unexpected error. | P1 |
| CP-HOLD-LO-08 | Holds endpoint rejects unauthenticated | Verify `POST /holds` returns 401/403 when logged out. | API correctly blocks unauthenticated request. | 200 response without auth. | P0 |
| CP-HOLD-LI-01 | Place hold logged in | Login then place hold (`POST /holds`). | Hold created and confirmation shown. | 500 error or missing confirmation. | P0 |
| CP-HOLD-LI-02 | Choose pickup location | During hold placement, select pickup branch. | Selected branch saved with hold. | Pickup location ignored or changed. | P1 |
| CP-HOLD-LI-03 | Holds list reflects new hold | After placing hold, view `GET /holds/active`. | New hold appears with correct status. | Hold missing or wrong status. | P1 |
| CP-HOLD-LI-04 | Duplicate hold prevention | Attempt to place hold on same item twice. | Second attempt blocked with clear message. | Duplicate holds created. | P1 |
| CP-HOLD-LI-05 | Cancel/suspend hold (if present) | From holds list, attempt suspend (`POST /holds/{hold_id}/suspend`). | Hold status updates. | Status unchanged or error without message. | P2 |
| CP-HOLD-LI-06 | Hold limit enforcement | Place holds up to limit (if defined). | Limit enforced with message. | Allows beyond limit without warning. | P1 |
| CP-HOLD-LI-07 | Hold confirmation includes pickup hours | After hold placement, confirm branch hours shown (`GET /{branch_id}/hours`). | Hours visible for pickup branch. | No hours shown. | P3 |
| CP-HOLD-LI-08 | Hold status survives refresh | Refresh holds page. | Hold list persists without duplication. | Duplicated or cleared list. | P2 |
| CP-AUTH-01 | Successful login | Submit valid card + PIN to `POST /login`. | Session created and user redirected. | 401 with valid creds. | P0 |
| CP-AUTH-02 | Logout clears session | Use `POST /logout` then open `GET /me`. | `GET /me` returns unauthenticated. | User still authenticated. | P0 |
| CP-AUTH-03 | Session timeout handling | Idle until session expiry then open `GET /me`. | Redirect to login with timeout message. | Access granted or blank error. | P1 |
| CP-AUTH-04 | Invalid PIN error message | Submit bad PIN on `POST /login`. | Clear error message without revealing specifics. | Generic 500 or no message. | P1 |
| CP-AUTH-05 | Locked account handling | Attempt login with locked account. | Clear locked account message. | Allows login or generic error. | P0 |
| CP-AUTH-06 | Expired card handling | Attempt login with expired card. | Clear expired card message. | Allows login. | P0 |
| CP-AUTH-07 | Sign-in form validation | Submit empty fields. | Inline validation messages. | Form submits or generic error. | P2 |
| CP-AUTH-08 | Revoke other sessions | Use `POST /sessions/revoke-all-others`. | Other sessions invalidated; current stays active. | Current session revoked unexpectedly. | P2 |
| CP-ACCT-01 | Account overview loads | Access account overview via `GET /me`. | Account summary renders. | 401 or blank page. | P0 |
| CP-ACCT-02 | Holds list shows status | Open `GET /holds/active`. | Holds show pickup branch and status. | Missing status or branch. | P1 |
| CP-ACCT-03 | Checkouts list (if present) | Open checkouts list view (backed by circulation endpoints). | List renders with due dates. | Empty without message. | P1 |
| CP-ACCT-04 | Renewal success | Use `POST /renew/{checkout_id}` on renewable item. | Due date extends; confirmation shown. | No due date change. | P1 |
| CP-ACCT-05 | Renewal blocked when not allowed | Attempt renewal on non-renewable item. | Clear message explaining block. | Renewal appears successful. | P1 |
| CP-ACCT-06 | Fines summary visibility | Open `GET /fines/summary`. | Total and line items visible. | Missing total or mismatch. | P2 |
| CP-ACCT-07 | Checkout period display | Verify book shows 21-day, media shows 7-day period. | Periods match policy. | Incorrect period. | P1 |
| CP-ACCT-08 | Payment link (if present) | Attempt to pay a fine if UI exposes it. | Payment flow loads or explicitly unavailable. | Broken link/404. | P2 |
| CP-BR-01 | Branch availability from item page | Open availability (`GET /availability/{catalog_item_id}`). | Availability per branch shown. | No branch entries. | P1 |
| CP-BR-02 | Branch hours list | Open `GET /{branch_id}/hours`. | Hours list appears for each day. | Missing days. | P2 |
| CP-BR-03 | Single-day hours view | Open `GET /{branch_id}/hours/{day_of_week}`. | Specific day’s hours render. | Wrong day or 404. | P2 |
| CP-BR-04 | Hours display matches known constraints | Validate Main Branch Mon-Thu 9-8, Elmdale Mon-Fri 10-6, Jeff Chicken Annex hours present. | Hours match constraints. | Hours differ or missing location. | P1 |
| CP-BR-05 | Closed day rendering | View a closed day for branch. | Displays “Closed” clearly. | Shows blank or incorrect hours. | P2 |
| CP-BR-06 | Availability label clarity | Availability uses clear statuses (Available, Checked out, On hold). | Ambiguous or inconsistent labels. | P3 |
| CP-BR-07 | Pickup hours displayed with availability | On item page, show pickup hours next to availability (if present). | Hours visible and correct. | Hours missing. | P3 |
| CP-BR-08 | Branch sorting | Availability list sorted logically (e.g., by branch name or distance). | Sorting stable and predictable. | Random ordering. | P3 |
| EC-01 | Zero results search | Search nonsense string via `GET /catalog`. | “No results” empty state with guidance. | Empty white page. | P1 |
| EC-02 | Huge result set pagination | Search broad term (e.g., “the”). | Pagination loads and stays responsive. | Timeouts or broken pagination. | P1 |
| EC-03 | Slow network | Throttle network while loading results. | Loading state appears; no UI freeze. | White screen or repeated fetch loops. | P2 |
| EC-04 | Refresh on results page | Refresh results page with filters. | Page reloads with filters preserved. | Filters cleared. | P2 |
| EC-05 | Back button from item detail | Navigate back from item to results. | Returns to same results state. | Search state lost. | P2 |
| EC-06 | Search with emoji | Query “📚”. | Handles input; returns results or empty state gracefully. | Crash or validation error. | P2 |
| EC-07 | Search with quotes | Query ""mystery"". | Handles exact phrase or ignores quotes gracefully. | 400 error. | P2 |
| EC-08 | Unicode search | Query “naïve café”. | Handles unicode, returns results or empty state. | Encoding errors. | P2 |
| EC-09 | Long query string | Submit 512+ char query. | App truncates or returns validation message. | 500 or UI crash. | P1 |
| EC-10 | Special characters | Query “C++ & C#”. | Handles special characters and returns results. | Malformed request. | P2 |
| EC-11 | Mixed filters conflict (if present) | Apply mutually exclusive filters (e.g., Available + On order). | Shows 0 results with clear message. | Mixed results remain. | P2 |
| EC-12 | Sort + filter + pagination (if present) | Apply filters, change sort, go to page 3. | State preserved across pagination. | Sort resets. | P2 |
| EC-13 | Multiple tabs with different searches | Open two tabs with different queries. | Each tab retains its own results state. | Cross-tab state collision. | P2 |
| EC-14 | Rapid filter toggling | Toggle format filter rapidly. | UI remains responsive; final state correct. | UI freezes or wrong state. | P3 |
| EC-15 | Item detail with missing fields | Open item lacking cover/summary. | Placeholder UI without layout break. | Broken layout. | P2 |
| EC-16 | Hold queue display with large counts | View item with large hold queue. | Count formats correctly (e.g., “1,234”). | Misformatted number. | P3 |
| EC-17 | Timezone consistency | Compare due dates across pages (holds, checkouts). | Same timezone and formatting. | Different timezones/format. | P2 |
| EC-18 | Accessibility: keyboard search submit | Use keyboard only to search. | Search works without mouse. | Keyboard trap. | P1 |
| EC-19 | Accessibility: visible focus | Tab through filters and buttons. | Visible focus indicator on all controls. | Focus invisible. | P2 |
| EC-20 | Accessibility: screen reader labels | Use screen reader to read search input and hold buttons. | Labels announced correctly. | Missing or misleading labels. | P2 |
| NEG-01 | Invalid card number | Login with invalid card number on `POST /login`. | Clear error message. | 500 error. | P0 |
| NEG-02 | Invalid PIN | Login with valid card + wrong PIN. | Clear invalid PIN message. | Allows login. | P0 |
| NEG-03 | Locked account | Login with locked account. | Locked account message. | Allows login. | P0 |
| NEG-04 | Expired card | Login with expired card. | Expired card message. | Allows login. | P0 |
| NEG-05 | Missing credentials | Submit empty login form. | Field-level errors; no API call. | Submits with 500. | P2 |
| NEG-06 | SQL injection attempt | Login with `' OR 1=1 --` in card number. | Sanitized and rejected. | Auth bypass or 500. | P0 |
| NEG-07 | Place hold on non-holdable item | Attempt hold for non-holdable format. | Hold blocked with message. | Hold succeeds. | P0 |
| NEG-08 | Place hold without pickup location | Submit hold without selecting branch. | Validation error. | Hold created without location. | P1 |
| NEG-09 | Hold limit exceeded | Place holds beyond limit. | Request blocked with limit message. | Allows exceed limit. | P1 |
| NEG-10 | Renewal on overdue blocked | Renew item beyond allowable renewals. | Clear rejection. | Renewal succeeds incorrectly. | P1 |
| NEG-11 | Renewal on non-renewable | Try to renew special collection. | Clear rejection. | Renewal succeeds. | P1 |
| NEG-12 | Fines endpoint without auth | Access `GET /fines/summary` logged out. | 401/redirect to login. | Sensitive data exposed. | P0 |
| NEG-13 | Holds endpoint without auth | Access `GET /holds/active` logged out. | 401/redirect to login. | Holds data exposed. | P0 |
| NEG-14 | Availability endpoint with invalid ID | Call `GET /availability/{catalog_item_id}` with bad ID. | 404 with friendly message. | 500 error. | P2 |
| NEG-15 | Catalog detail with invalid ID | Open `GET /catalog/{item_id}` with invalid ID. | 404/empty state. | 500 error. | P2 |
| NEG-16 | Search API without query | Call `GET /catalog` without query (if required). | Returns default list or validation message. | 500 error. | P2 |
| NEG-17 | Session timeout on hold submission | Let session expire, submit hold. | Redirect to login; no hold created. | Partial hold created. | P1 |
| NEG-18 | Session timeout on renewal | Let session expire, submit renewal. | Redirect to login. | Renewal succeeds without auth. | P1 |
| NEG-19 | Multiple sessions revoked | Revoke all sessions then use old session token. | Old session denied. | Old session still valid. | P2 |
| NEG-20 | Unsupported filter value (if present) | Manually craft filter param. | Validation error or ignore param safely. | 500 error. | P2 |
| TD-01 | Capitalization of formats | Verify format labels (eBook, Audiobook, DVD) consistent across pages. | Consistent capitalization. | Inconsistent (eBook vs Ebook). | P3 |
| TD-02 | Date format consistency | Compare due dates and hold ready dates across views. | Same format and timezone. | Mixed formats. | P3 |
| TD-03 | Timezone display | Check if times include timezone or local indicator. | Clear timezone cues. | Missing or inconsistent timezone. | P3 |
| TD-04 | Button loading states | Submit search/hold/renew and observe buttons. | Loading/disabled state visible. | No visual feedback. | P2 |
| TD-05 | Disabled button clarity | Disabled buttons have reason tooltip or helper text. | Clear reason. | Disabled without explanation. | P3 |
| TD-06 | Empty states messaging | No results/empty holds/checkouts message clarity. | Guidance text present. | Empty without guidance. | P2 |
| TD-07 | Error message clarity | Error messages describe action needed. | Clear, user-friendly. | Generic or technical errors. | P2 |
| TD-08 | Field helper text | Login/search fields have helpful hints (e.g., card number). | Helper text present. | Missing. | P3 |
| TD-09 | Focus order | Tab order follows visual layout. | Logical order. | Jumps around. | P2 |
| TD-10 | Visible focus style | Focus indicator visible for all controls. | Visible on all elements. | Invisible on some. | P2 |
| TD-11 | ARIA labels | Icon-only buttons (e.g., clear search) have aria-label. | Accessible labels. | Missing labels. | P2 |
| TD-12 | Heading hierarchy | Page headings follow h1→h2 structure. | Proper hierarchy. | Missing h1 or skipped levels. | P3 |
| TD-13 | Link target clarity | Links convey destination (e.g., “View availability”). | Clear labels. | Vague link text. | P3 |
| TD-14 | Status badge colors | Availability statuses have accessible contrast. | Contrast meets WCAG. | Low contrast. | P2 |
| TD-15 | Toast/alert persistence | Success messages persist long enough to read and are dismissible. | Readable and dismissible. | Vanish too fast or no dismiss. | P3 |

---

## Tiny details audit (findings)
1. Confirm “eBook” vs “Ebook” capitalization is consistent across search results and item detail. (Formats appear in catalog endpoints.)【F:route_analysis_report.json†L4659-L4706】
2. Verify date/time formats (e.g., “Due Apr 10, 2025”) are consistent between holds and checkouts views (`/holds/active`, renewals).【F:route_analysis_report.json†L2799-L2836】
3. Ensure timezone presentation is explicit for branch hours responses (`/{branch_id}/hours`).【F:route_analysis_report.json†L1898-L1912】
4. Confirm search input has descriptive label and helper text (catalog search).【F:route_analysis_report.json†L4659-L4706】
5. Ensure hold button text changes appropriately when already on hold (`POST /holds`).【F:route_analysis_report.json†L2799-L2836】
6. Check loading indicators appear on search results and hold submissions. (Catalog + holds endpoints.)【F:route_analysis_report.json†L4659-L4706】【F:route_analysis_report.json†L2799-L2836】
7. Confirm empty states include recovery actions (e.g., “Try another search”).【F:route_analysis_report.json†L4659-L4706】
8. Validate that “Available” status labels are consistent between item detail and availability list (`/availability/{catalog_item_id}`).【F:route_analysis_report.json†L10662-L10697】
9. Verify disabled “Renew” button includes reason for non-renewable items (`/renew/{checkout_id}`).【F:route_analysis_report.json†L2918-L2958】
10. Check sign-in error messages do not leak which field was incorrect (`/login`).【F:route_analysis_report.json†L3681-L3698】
11. Confirm focus ring visibility on hold and login buttons. (Holds/login endpoints.)【F:route_analysis_report.json†L2799-L2836】【F:route_analysis_report.json†L3681-L3698】
12. Verify heading hierarchy on account pages (me/holds/fines).【F:route_analysis_report.json†L4479-L4492】【F:route_analysis_report.json†L2799-L2836】
13. Ensure pagination controls have aria-labels on search results if pagination is present (`/catalog`).【F:route_analysis_report.json†L4659-L4706】
14. Confirm branch hours list uses consistent capitalization for days (Mon, Tue).【F:route_analysis_report.json†L1898-L1912】
15. Check confirmation messages for holds include pickup branch name and hours. (`POST /holds`, `/{branch_id}/hours`).【F:route_analysis_report.json†L2799-L2836】【F:route_analysis_report.json†L1898-L1912】

---

## Spec gaps / ambiguities
- Authentication requirements for catalog search (`GET /catalog`) and unified search (`/unified`, `/unified/quick`) are not specified. (Assumed public but not stated.)【F:route_analysis_report.json†L4659-L4706】【F:route_analysis_report.json†L10662-L10697】
- Hold limits and policies (max holds, hold suspension rules) are not specified. (`POST /holds`, `POST /holds/{hold_id}/suspend`).【F:route_analysis_report.json†L2799-L2836】【F:route_analysis_report.json†L6883-L6891】
- Renewals policy details (max renewals, renewal blocks) are not specified. (`POST /renew/{checkout_id}`).【F:route_analysis_report.json†L2918-L2958】
- Branch identifiers and canonical list of branches are not defined in inputs; only hours endpoints exist. (`/{branch_id}/hours`).【F:route_analysis_report.json†L1898-L1912】
- Availability status taxonomy (Available, On hold, In transit, etc.) not specified for `/availability/{catalog_item_id}`. 【F:route_analysis_report.json†L10662-L10697】
- Checkout periods policy is provided, but UI enforcement source is not specified (where the policy is displayed or validated).【F:route_analysis_report.json†L2918-L2958】
- “Seed Library” age gate enforcement path not specified in routes (no explicit endpoint for seed library).【F:route_analysis_report.json†L4659-L4706】
- Digital collections (Libby/OverDrive, hoopla, Kanopy) endpoints are not clearly mapped to patron-facing routes in inputs. (Holds via overdrive mentioned but not detailed.)【F:route_analysis_report.json†L2799-L2836】
- Session timeout duration and messaging requirements are not specified. (`/sessions`, `/me`).【F:route_analysis_report.json†L3720-L3744】【F:route_analysis_report.json†L4479-L4492】
- Fines payment flow endpoints are not specified (only summary endpoint present).【F:route_analysis_report.json†L2799-L2836】
