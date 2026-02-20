# LSC Manga/Comics Publisher Data Check

This quick reference checks whether LSC currently supports key publisher-driven collection development workflows for manga/comics.

## Coverage matrix

| Requested capability | Current LSC support | Where in code |
|---|---|---|
| Publisher imprint hierarchy (Viz > Shonen Jump) | ✅ Supported via self-referential `Publisher.parent_publisher_id` and `Publisher.imprints` relationship. API returns imprints with publisher details. | `backend/app/models/publisher_data.py`, `backend/app/api/v1/publishers.py` |
| Publisher series tracking | ✅ Supported via `PublisherSeries` (`series_title`, `is_featured`, `books_in_library`, `total_published_books`) and `/publishers/series` API. | `backend/app/models/publisher_data.py`, `backend/app/api/v1/publishers.py` |
| Manga magazine origin notation ("originally in Weekly Shonen Jump") | ✅ Supported structurally via `MangaSerialization` linked to `MangaMagazine`; API endpoint available to fetch serializations by work. | `backend/app/models/publisher_data.py`, `backend/app/api/v1/publishers.py` |
| Publisher-specific age ratings | ✅ Supported at publisher profile level (`default_rating_system`, `content_ratings_info`) and release level (`TrackerBook.age_rating` in new-release feed). | `backend/app/models/publisher_data.py`, `backend/app/api/v1/publishers.py` |
| Out-of-print status tracking | ✅ Supported through `BibframeInstance.out_of_print_status` and aggregated in collection development endpoint. | `backend/app/api/v1/publishers.py` |
| Publisher website links | ✅ Supported as `Publisher.website_url` in create/update/list/get responses. | `backend/app/models/publisher_data.py`, `backend/app/schemas/publisher_data.py`, `backend/app/api/v1/publishers.py` |
| New releases by publisher feed | ✅ Supported via `/publishers/new-releases/{publisher_id}` endpoint from `TrackerBook` data. | `backend/app/api/v1/publishers.py` |

## Endpoints to use for collection development by publisher

- `GET /publishers`  
  Build your publisher/imprint master list and filter by type/region.
- `GET /publishers/{publisher_id}`  
  View a parent publisher with all imprints.
- `GET /publishers/series?publisher_id={id}`  
  Review tracked series, featured lines, and local holding counts.
- `GET /publishers/collection-development/{publisher_id}`  
  Get headline counts: series, titles, out-of-print, and featured series.
- `GET /publishers/new-releases/{publisher_id}`  
  Pull new/upcoming title feed for ordering workflows.
- `GET /publishers/works/{work_id}/serializations`  
  Confirm magazine-of-origin context for manga catalog records.

## Suggested librarian workflow

1. Start at `GET /publishers` and identify the parent/imprint structure used in your local practice.
2. For each high-priority imprint, call `GET /publishers/collection-development/{publisher_id}` to spot collection gaps.
3. Use `GET /publishers/series?publisher_id={id}` to prioritize featured series with low `books_in_library` counts.
4. Use `GET /publishers/new-releases/{publisher_id}` as your ordering queue for the next 60–90 days.
5. For manga records, attach `MangaSerialization` details to OPAC/public notes to show original magazine provenance.

## Data quality notes

- `recent_releases` in `collection-development` response is currently an empty list placeholder; use `new-releases` endpoint directly for now.
- `titles_in_library` is currently set equal to total publisher-linked titles in that summary endpoint and may need holdings-specific logic if copies/items diverge from title count.
