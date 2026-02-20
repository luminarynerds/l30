# MARC-to-Display Mapping Audit (Patron vs Staff)

Date: 2026-02-20
Scope: Catalog MARC mapping and current patron/staff display behavior.

## What was reviewed
- MARC extraction/import logic in `marc_acl.py`.
- MARC export logic in `catalog_marc_service.py`.
- Patron catalog item rendering in `CatalogItemPage`, `ItemOverview`, and `ItemDetailsTable`.
- Catalog search facets in `CatalogPage`.
- Staff catalog detail views and MARC access points.

## Checklist results

| Area | Current behavior | Patron display | Staff display | Verdict |
|---|---|---|---|---|
| Title (245) + subtitle | Import combines 245$a + 245$b into `title` (with `:`) | Title renders as a single friendly string | Staff sees same normalized title in item detail forms/lists | ✅ Intuitive, but subtitle is not a separate field |
| Statement of responsibility (245$c) | Export maps author into 245$c; import does not currently parse 245$c separately | Patron sees `by {author}` line | Staff sees author field, not raw 245$c in UI | ⚠️ Mostly intuitive, but not round-trip complete |
| Edition statement (250) | Export includes 250$a from `edition` | Edition is not shown in patron `ItemDetailsTable` | Staff detail modal also omits edition | ❌ Not visible where expected |
| Publisher/date (264) | Export writes 264$b publisher + 264$c year | Patron view splits as separate `Publisher` and `Publication Year` labels | Staff sees same normalized fields | ✅ Friendly, understandable |
| Physical description (300) | Export writes 300$a extent and 300$c dimensions (for kits/equipment) | Patron shows `Pages` and `Dimensions` when present | Staff detail modal currently omits these fields | ⚠️ Patron good, staff detail sparse |
| Series statement (490) | Export writes 490$a + 490$v | Patron shows linked series name and number under title | Staff detail modal does not highlight series | ⚠️ Patron good, staff not prominent |
| Summary/abstract (520) | Export writes 520$a from description | Patron shows description with show more/less | Staff modal does not emphasize summary | ✅ Patron-friendly; staff minimal |
| Subject headings (6XX) as clickable facets | Export writes 650$a headings; import reads 650$a list | Patron item page shows clickable subject chips (query links) | Search facet rail does not include subject facet group | ⚠️ Clickable, but not true facet buckets |
| Staff raw MARC vs patron-friendly view | MARC export endpoint is staff-only | Patron gets friendly metadata cards | Staff can export MARC files, but no in-app raw MARC record viewer | ❌ Requirement not fully met |

## Overall assessment
Current mapping is **partially intuitive**:
- Strong: patron-friendly rendering of title/author/summary/subjects and normalized publication details.
- Weak: missing visible edition in both patron and staff detail views, no true subject facet group in search facets, and no dedicated staff raw-MARC viewer.

## Recommended improvements (priority order)
1. Add `edition` to patron and staff detail panes.
2. Add subject (`subjects`) facet group to catalog search response + UI facet chips.
3. Add a staff-only “Raw MARC” panel (MARCXML/plain text) in staff catalog detail modal.
4. Extend import parsing for 245$c (statement of responsibility) and optionally 250/490/520 for cleaner round-trip consistency.

## Verification commands used
- `rg -n "245|250|264|300|490|520|650|MARC|series_name|edition|subjects" backend/app/services/catalog_marc_service.py backend/app/infrastructure/anti_corruption/marc/marc_acl.py frontend/src/pages/catalog frontend/src/pages/CatalogPage.tsx frontend/src/pages/staff/catalog-management -S`
- `sed -n '1,420p' backend/app/infrastructure/anti_corruption/marc/marc_acl.py`
- `sed -n '200,540p' backend/app/services/catalog_marc_service.py`
- `sed -n '1,520p' frontend/src/pages/catalog/components/ItemOverview.tsx`
- `sed -n '1,260p' frontend/src/pages/catalog/components/ItemDetailsTable.tsx`
- `sed -n '460,560p' frontend/src/pages/CatalogPage.tsx`
- `sed -n '1,260p' frontend/src/pages/staff/catalog-management/components/CatalogDetailModal.tsx`
