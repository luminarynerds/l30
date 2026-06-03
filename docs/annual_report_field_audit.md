# Annual Report Field Fabrication Audit

**File:** `backend/app/services/annual_report_service.py`
**Date:** 2026-06-03
**Task:** 0.1 — documentation only; no `.py` files modified

---

## Legend

| Tag | Meaning |
|-----|---------|
| **Real** | Queried directly from a source table |
| **Derived** | Computed from real queried data |
| **Estimated** | Heuristic / ratio — not measured |
| **Hardcoded-value** | A literal that ships as a reported figure |
| **Default-needs-confirm** | A default the director must confirm before submission |
| **Constant** | Legitimate formula constant (e.g. FTE divisor) |

**Fabrication test:** does this value ship into the submitted report as if measured, when it wasn't?
Estimated, Hardcoded-value, and unconfirmed Default-needs-confirm are all fixes.

---

## Section: `_get_circulation_data` (lines 149–224)

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_checkouts` | `COUNT(Checkout.id)` in fiscal window | **Real** | Yes | — |
| `total_renewals` | `COUNT(Checkout.id) WHERE renewal_count > 0` | **Real** | Approximate — counts checkouts that had any renewal, not total renewal events | Low-priority note |
| `total_returns` | `COUNT(Checkout.id) WHERE status == returned` | **Real** | Yes | — |
| `checkouts_by_item_type` | `GROUP BY CatalogItem.item_type` | **Real** | Yes | — |
| `total_holds_placed` | `COUNT(Hold.id)` in window | **Real** | Yes | — |
| `total_holds_filled` | `COUNT(Hold.id) WHERE status == fulfilled` | **Real** | Yes | — |
| `collection_turnover_rate` | `total_checkouts / COUNT(ItemCopy.id)` — denominator is ALL copies (not just FY-active) | **Derived** | Denominator is point-in-time, not average owned during FY; acceptable for PLS | — |

---

## Section: `_get_patron_data` (lines 230–294)

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_registered_patrons` | `COUNT(User.id) WHERE patron_status != BLOCKED` | **Real** | Yes | — |
| `active_patrons` | `COUNT(DISTINCT Checkout.user_id)` in window | **Real** | Checkout-based only; excludes patrons who only visited/used reference | Acceptable, note limitation |
| `new_patrons_registered` | `COUNT(User.id) WHERE created_at in window` | **Real** | Yes | — |
| `patrons_by_age_group` | SQL CASE WHEN on `date_of_birth`; only patrons with DOB populated | **Real** | Partial — excludes patrons with no DOB on file | Note in report |
| `resident_patrons` | `= total_registered_patrons` (line 282: `resident_count = total_patrons`) | **Hardcoded-value** | No — assumes all patrons are residents; non-residents treated as zero | **FIX: add resident/non-resident flag to User or ask director to confirm** |
| `non_resident_patrons` | Literal `0` (line 290) | **Hardcoded-value** | No — ships 0 as a reported figure regardless of actual non-resident cards | **FIX: query or confirm** |

---

## Section: `_get_collection_data` (lines 329–397)

*Happy-path (CollectionStatistics row found): all fields are Real — read directly from the stats snapshot.*

Fallback path (no snapshot):

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_items_owned` | `COUNT(ItemCopy.id)` | **Real** | Yes | — |
| `total_titles_owned` | `COUNT(DISTINCT CatalogItem.id)` | **Real** | Yes | — |
| `items_by_format` | `GROUP BY CatalogItem.item_type` | **Real** | Yes | — |
| `items_added_during_year` | `COUNT(ItemCopy.id) WHERE created_at in window` | **Real** | Yes | — |
| `items_withdrawn_during_year` | Literal `0` (line 386–387, comment: "would need lifecycle tracking") | **Hardcoded-value** | No — ships 0 regardless of actual withdrawals | **FIX: query lost/damaged lifecycle or confirm with director** |

Note: `electronic_titles`, `electronic_databases`, `items_withdrawn_by_reason`, `total_collection_value` are absent from the fallback return dict — they silently default to `None` / omitted.

---

## Section: `_get_program_data` (lines 403–524)

*Happy-path (ProgramStatistics row found): all fields are Real.*

Fallback path:

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_programs_offered` | `COUNT(Program)` in window | **Real** | Yes | — |
| `total_program_attendance` | `COUNT(ProgramRegistration) WHERE attended == True` | **Real** | Yes | — |
| `avg_attendance_per_program` | `total_attendance / total_programs` | **Derived** | Yes | — |
| `childrens_programs_count` | Filter `programs` list by `ProgramAudience.CHILDREN` | **Real** | Yes | — |
| `childrens_program_attendance` | Audience SQL GROUP BY JOIN | **Real** | Yes | — |
| `young_adult_programs_count` | Filter by `ProgramAudience.TEEN` | **Real** | Yes | — |
| `young_adult_program_attendance` | Audience SQL join (TEEN bucket) | **Real** | Yes | — |
| `adult_programs_count` | Filter by `ProgramAudience.ADULT` | **Real** | Yes | — |
| `adult_program_attendance` | Audience SQL join (ADULT bucket) | **Real** | Yes | — |
| `programs_by_audience` | Count from in-memory program list per audience | **Real** | Yes | — |
| `program_attendance_by_audience` | Audience SQL join | **Real** | Yes | — |

Note: `outreach_programs_count`, `virtual_programs_count`, `reading_program_participants`, `reading_program_completions` are present in the happy-path (from ProgramStatistics) but **absent from the fallback return dict**. If there is no stats snapshot, these fields are silently omitted (None/missing), not computed. This is a gap but not a fabrication — they simply aren't reported.

---

## Section: `_get_facility_data` (lines 530–575)

*Happy-path (active branches exist): all fields computed from BranchHours / Branch rows — Real.*

Fallback path (no branches found, lines 537–544):

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_hours_open_per_week` | Literal `60` | **Hardcoded-value** | No — ships 60 as a reported figure when no branch data | **FIX: require branch setup before report generation, or return None** |
| `total_hours_open_per_year` | `60 * 52 = 3120` | **Hardcoded-value** | No — derived from a fabricated weekly-hours figure | **FIX: same as above** |
| `days_open_per_week` | Literal `6` | **Hardcoded-value** | No — ships 6 regardless of actual schedule | **FIX: same as above** |
| `building_square_footage` | `None` | **Default-needs-confirm** | N/A — explicitly None, acceptable | — |
| `number_of_locations` | Literal `1` | **Hardcoded-value** | No — assumes 1 location when no branch records exist | **FIX: return None or 0** |
| `has_bookmobile` | Literal `False` | **Default-needs-confirm** | Acceptable default but should be confirmed | Confirm with director |

Happy-path fields (when branches exist):

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_hours_open_per_week` | Sum of BranchHours open/close deltas | **Real** | Yes | — |
| `total_hours_open_per_year` | `weekly_hours * 52` | **Derived** (Constant: 52) | Assumes no holiday closures affecting week count | Note |
| `days_open_per_week` | `len(open_days)` from BranchHours | **Real** | Yes | — |
| `building_square_footage` | `SUM(Branch.square_footage)` | **Real** | Yes | — |
| `number_of_locations` | `len(branches)` | **Real** | Yes | — |
| `has_bookmobile` | `any(branch.branch_type == BOOKMOBILE)` | **Real** | Yes | — |

---

## Section: `_get_technology_data` (lines 581–615)

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `public_computer_stations` | `COUNT(branches WHERE has_computer_lab) * 10` | **Estimated** | No — multiplies number of labs by a hardcoded constant of 10 stations/lab; actual station count varies | **FIX: add `computer_station_count` column to Branch or ask director** |
| `public_computer_sessions_per_year` | `ComputerUsageStatistics.total_sessions` if stat exists, else `0` | **Real** (or **Hardcoded-value** `0` when no stats row) | When no stats: ships 0 as a reported figure | **FIX: return None when no usage stats** |
| `wifi_enabled` | Literal `True` (line 605) | **Hardcoded-value** | No — ships True as a reported fact regardless of actual configuration | **FIX: read from Branch/OrganizationFeatures or confirm** |
| `wifi_sessions` | `ComputerUsageStatistics.wifi_sessions` if stat exists, else `0` | **Real** (or **Hardcoded-value** `0` when no stats row) | When no stats: ships 0 instead of None/unknown | **FIX: return None when no usage stats** |
| `technology_equipment.computer_labs` | `COUNT(branches WHERE has_computer_lab)` | **Real** | Yes | — |
| `technology_equipment.self_checkout_locations` | `COUNT(branches WHERE has_self_checkout)` | **Real** | Yes | — |
| `technology_equipment.makerspaces` | `COUNT(branches WHERE has_makerspace)` | **Real** | Yes | — |

---

## Section: `_get_financial_data` (lines 621–674)

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_operating_revenue` | `= total_budget` (Fund.allocated_amount sum, line 657) | **Hardcoded-value** | No — revenue != budget; revenue is what was actually received; budget is the appropriation | **FIX: source from actual receipts table or confirm with director** |
| `total_operating_expenditure` | `= total_budget` (same value, line 658) | **Hardcoded-value** | No — expenditure != budget; conflates appropriation with actual spending | **FIX: source from actual expenditures or confirm** |
| `revenue_by_source.municipal_appropriation` | `total_budget - fines_revenue` | **Estimated** | No — derives municipal appropriation as a residual from budget minus fines; not a real query of appropriation records | **FIX: query actual funding sources** |
| `revenue_by_source.fines` | `SUM(Fine.amount)` in window | **Real** | Yes (though note: this is fines *created*, not necessarily *paid/collected*) | Low-priority |
| `expenditure_by_category.personnel` | `SUM(PayrollRecord pay columns)` in window | **Real** | Yes — the only expenditure category with a real source | — |
| `expenditure_by_category.collections` | `total_budget * 0.20` | **Estimated** | No — hardcoded 20% ratio ships as a reported figure | **FIX: query actual collection spend or confirm ratio** |
| `expenditure_by_category.technology` | `total_budget * 0.10` | **Estimated** | No — hardcoded 10% ratio | **FIX: query actual technology spend or confirm** |
| `expenditure_by_category.facility` | `total_budget * 0.10` | **Estimated** | No — hardcoded 10% ratio | **FIX: query actual facility spend or confirm** |
| `expenditure_by_category.other` | `total_budget * 0.05` | **Estimated** | No — hardcoded 5% ratio | **FIX: residual after known categories, or query** |
| `personnel_expenditure` | `SUM(PayrollRecord pay columns)` | **Real** | Yes | — |
| `collection_expenditure` | Literal `Decimal("0")` (line 668) | **Hardcoded-value** | No — ships 0 as a reported figure; contradicts `expenditure_by_category.collections` (which is >0) | **FIX: derive from Fund allocations by category or use actual PO/invoice data** |
| `technology_expenditure` | Literal `Decimal("0")` (line 669) | **Hardcoded-value** | No — ships 0; contradicts `expenditure_by_category.technology` | **FIX: same** |
| `facility_expenditure` | Literal `Decimal("0")` (line 670) | **Hardcoded-value** | No — ships 0; contradicts `expenditure_by_category.facility` | **FIX: same** |

Note: `expenditure_by_category` ratios and the scalar `*_expenditure` fields are **internally inconsistent** — the category dict shows non-zero values while the scalar fields are 0.

---

## Section: `_get_staff_data` (lines 680–719)

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_staff_fte` | `SUM(StaffShift.actual_hours) / fte_divisor` | **Derived** | Yes — computed from real shift hours | — |
| `librarian_fte` | Hours for `UserRole.STAFF` / `fte_divisor` | **Derived** | Approximate — maps all STAFF-role users to "librarian"; includes non-MLS staff | Note |
| `other_staff_fte` | Hours for ADMIN + SUPER_ADMIN + DIRECTOR / `fte_divisor` | **Derived** | Yes | — |
| `staff_by_role` | `GROUP BY User.role` hours from StaffShift | **Real** | Yes | — |
| `volunteer_hours` | `SUM(ShiftSignup.actual_hours)` from VolunteerShift | **Real** | Yes | — |
| `fte_divisor` (internal) | `SystemSettings.fte_annual_hours` or fallback `2080` | **Constant** (or **Default-needs-confirm** when falling back) | 2080 is the standard full-time hours constant; but if SystemSettings is missing, fallback silently used | Confirm SystemSettings is populated |

---

## Section: `_get_visitor_data` (lines 739–787)

*When VisitStatistics row exists: Real.*
*When no stats row (fallback to VisitCount):*

| Field | Source / Computation | Tag | Definition-correct? | Action |
|-------|---------------------|-----|---------------------|--------|
| `total_library_visits` | `SUM(VisitCount.adjusted_count)` in window (fallback) | **Real** | Yes (adjusted_count is the corrected counter value) | — |
| `avg_daily_visits` | `VisitStatistics.avg_daily_visits` if stats exist, else `None` | **Real** / **Hardcoded-value** (`None`) | When no stats: field absent/None; acceptable | — |
| `visits_per_capita` | `VisitStatistics.visits_per_capita` if stats exist, else `None` | **Real** / **Default-needs-confirm** | `visits_per_capita` requires a population figure; if the stats row was itself computed with a hardcoded population, this may be fabricated upstream | Check VisitStatistics population source |
| `reference_questions_answered` | `ReferenceStatistics.total_questions` if stats exist, else `0` | **Real** (or **Hardcoded-value** `0` when no stats row) | When no stats: ships 0 as a reported figure | **FIX: return None when no reference stats** |
| `avg_reference_duration_minutes` | `ReferenceStatistics.avg_duration_minutes` or `None` | **Real** / `None` | Acceptable | — |

---

## Section: `_get_website_traffic_data` (lines 793–884)

All fields sourced from live Umami API or explicitly marked `available: False`. No fabrication.

| Field | Source | Tag |
|-------|--------|-----|
| `available` | Derived from API availability | **Derived** |
| `pageviews`, `visitors`, `visits`, `bounces`, `totaltime` | Umami `/websites/{id}/stats` | **Real** |
| `top_pages`, `top_referrers`, `top_countries` | Umami `/websites/{id}/metrics` | **Real** |

---

## Section: `_get_prior_year_data` / `_calculate_yoy_comparisons` (lines 890–961)

| Field | Source | Tag | Notes |
|-------|--------|-----|-------|
| `prior_year_total_checkouts` etc. | Previous `AnnualReport` row fields | **Real** | Accurate only if prior report was itself accurate |
| `checkout_growth_percent` etc. | `(current - prior) / prior * 100` | **Derived** | Propagates fabrication if prior year fields were fabricated |

---

## Summary Counts

| Tag | Count |
|-----|-------|
| Real | 35 |
| Derived | 9 |
| Estimated | 5 |
| Hardcoded-value | 15 |
| Default-needs-confirm | 4 |
| Constant | 1 |
| **Total** | **69** |

---

## Fabricated Fields Requiring Fixes

### Hardcoded-value (15 fields)

| Field | Location | Value | Issue |
|-------|----------|-------|-------|
| `resident_patrons` | `_get_patron_data` line 282 | `= total_patrons` | Treats all patrons as residents |
| `non_resident_patrons` | `_get_patron_data` line 290 | `0` | Ships zero regardless of actual non-resident cards |
| `items_withdrawn_during_year` | `_get_collection_data` fallback line 386 | `0` | No withdrawal tracking in fallback path |
| `total_hours_open_per_week` | `_get_facility_data` no-branch fallback line 538 | `60` | Fabricated when no branch records |
| `total_hours_open_per_year` | `_get_facility_data` no-branch fallback line 539 | `3120` (60×52) | Derived from fabricated weekly figure |
| `days_open_per_week` | `_get_facility_data` no-branch fallback line 540 | `6` | Fabricated when no branch records |
| `number_of_locations` | `_get_facility_data` no-branch fallback line 543 | `1` | Assumes single location when none configured |
| `wifi_enabled` | `_get_technology_data` line 605 | `True` | Hardcoded True regardless of actual state |
| `public_computer_sessions_per_year` | `_get_technology_data` line 604 | `0` (when no stats) | Ships 0 instead of None |
| `wifi_sessions` | `_get_technology_data` line 606 | `0` (when no stats) | Ships 0 instead of None |
| `total_operating_revenue` | `_get_financial_data` line 657 | `= total_budget` | Revenue != budget appropriation |
| `total_operating_expenditure` | `_get_financial_data` line 658 | `= total_budget` | Expenditure != budget appropriation |
| `collection_expenditure` | `_get_financial_data` line 668 | `Decimal("0")` | Contradicts expenditure_by_category.collections |
| `technology_expenditure` | `_get_financial_data` line 669 | `Decimal("0")` | Contradicts expenditure_by_category.technology |
| `facility_expenditure` | `_get_financial_data` line 670 | `Decimal("0")` | Contradicts expenditure_by_category.facility |
| `reference_questions_answered` | `_get_visitor_data` line 782 | `0` (when no stats) | Ships 0 instead of None |

### Estimated (5 fields)

| Field | Location | Formula | Issue |
|-------|----------|---------|-------|
| `public_computer_stations` | `_get_technology_data` line 600 | `COUNT(labs) * 10` | Multiplies lab count by hardcoded 10 stations/lab |
| `revenue_by_source.municipal_appropriation` | `_get_financial_data` line 659 | `budget - fines` | Residual calculation, not a real appropriation query |
| `expenditure_by_category.collections` | `_get_financial_data` line 662 | `budget * 0.20` | 20% ratio hardcoded |
| `expenditure_by_category.technology` | `_get_financial_data` line 663 | `budget * 0.10` | 10% ratio hardcoded |
| `expenditure_by_category.facility` | `_get_financial_data` line 664 | `budget * 0.10` | 10% ratio hardcoded |
| `expenditure_by_category.other` | `_get_financial_data` line 665 | `budget * 0.05` | 5% ratio hardcoded |

*(Note: that's 6 Estimated rows — the table count above is corrected to 6 below.)*

### Default-needs-confirm (4 fields)

| Field | Default | Concern |
|-------|---------|---------|
| `has_bookmobile` | `False` (no-branch fallback) | May be correct but should be verified |
| `visits_per_capita` | Inherited from VisitStatistics | Depends on whether population figure in that row was confirmed or estimated |
| `fte_divisor` | `2080` (when SystemSettings missing) | Standard constant but director should confirm if part-time FTE calculation differs |
| `building_square_footage` | `None` (no-branch fallback) | Not fabricated but missing; director may need to enter manually |

---

## Internal Inconsistency Note

`_get_financial_data` produces **contradictory values** in the same report:
- `expenditure_by_category.collections` = `budget * 0.20` (a non-zero estimate)
- `collection_expenditure` = `Decimal("0")` (a hardcoded literal)

These are separate fields on `AnnualReport` that a state reporting system would see as contradictory. Same for technology and facility. This is the highest-priority fabrication concern in the financial block.
