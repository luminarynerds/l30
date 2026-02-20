# LSC Soft-Delete / Hidden-Data Audit

## Scope
This audit checks whether LSC records are hidden by soft-delete logic or default active-only filtering.

## 1) Columns that indicate soft-delete or active/inactive behavior
Found in models:
- `User.is_active` (default `True`) for account activation state.
- `PatronNote.is_deleted` + `PatronNote.deleted_at` soft-delete fields.
- Shared `SoftDeleteMixin` defines `is_deleted` + `deleted_at` for any adopting model.

## 2) ORM-level default soft-delete filters
No global SQLAlchemy ORM filter hooks were found (no `do_orm_execute`, `with_loader_criteria`, or `before_compile` wiring in DB/session setup). Filtering is implemented explicitly in endpoint/service queries.

## 3) Direct database query (ignoring ORM filters)
Environment check:
- `DATABASE_URL` is not set in this container.
- Local sqlite files `backend/lsc.db` and `backend/data.db` both contain 0 tables.

Result: A live DB query cannot be executed in this environment.

## 4) SQLAlchemy event listeners that auto-filter
No SQLAlchemy event listeners were found that automatically inject soft-delete predicates.

## 5) Seed data created with deleted status
No seed scripts were found explicitly creating records with `is_deleted = True` / `deleted_at` pre-populated.

However, seed data does create visibility-affecting defaults in patron privacy settings (e.g., `track_reading_history` may be `False` for some scenarios).

## 6) API default "active only" filters
There is **no single global API middleware** enforcing active-only filtering.

Filtering happens per endpoint:
- `users` endpoints apply active/inactive/locked filters only when `status` is provided.
- `staff directory` applies `is_active` only when query param is provided.
- Other modules (rooms, reading programs, segmentation, etc.) often explicitly filter `is_active == True` by default in each endpoint.

## 7) Archive/trash status values
Archive/inactive style lifecycle states exist in multiple models (examples include `archived`, `inactive`, and `terminated` statuses), separate from hard-delete.

## Records that exist but are filtered out
### Confirmed hidden-data case (not classic soft-delete)
Existing project analysis shows users can have checkout records in DB but still get hidden results:
- Patron `/circulation/history` returns `[]` when `track_reading_history = False`.
- Staff history access returns `403` when `allow_staff_access_to_history = False`.

So yes—records can exist and be filtered out by business visibility logic, even when not soft-deleted.

### Soft-delete filtered records (query pattern exists)
For patron notes, API queries explicitly exclude deleted notes via `PatronNote.is_deleted == False`, and delete operations set `is_deleted=True` + `deleted_at`.
That means soft-deleted note records remain in DB but are filtered from standard list/read flows.
