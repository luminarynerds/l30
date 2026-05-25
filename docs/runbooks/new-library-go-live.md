# New library go-live runbook

Operator: Sam. Target: one specific partner library on its own dedicated L30 deploy.

## Pre-flight (do these before bringing the library online)

1. **Confirm the deploy is fresh.** Verify `psql ... -c "SELECT COUNT(*) FROM users WHERE role='patron'"` returns 0 and `SELECT COUNT(*) FROM catalog_items` returns 0 (or a known seed count).

2. **Confirm alembic is current.**

   ```bash
   ssh stacks 'cd /opt/<target-deploy> && docker compose exec l30-backend alembic current'
   ```

   Run `alembic upgrade head` if not. If it errors with `relation "X" already exists`, see `feedback_l30_init_db_vs_alembic_new_table`.

3. **Confirm Resend daily cap headroom.** The patron-import script throttles to 30/min by default but does not see the daily cap. If you are importing >2000 patrons and emailing them all, batch the welcome emails across days OR raise the cap first.

## Catalog import

Use the existing `/api/v1/catalog/import/*` endpoints. No new CLI needed -- they are already gated by `require_staff`.

1. **Mint a staff token in-container** (Turnstile bypass per `feedback_l30_mint_token_for_api_qa`):

   ```bash
   ssh stacks 'cd /opt/<target-deploy> && docker compose exec l30-backend python -c \
     "from app.core.security import create_access_token; \
      print(create_access_token({\"sub\": \"<staff_user_id>\"}))"'
   ```

2. **Upload the catalog file:**

   ```bash
   curl -X POST https://<host>/api/v1/catalog/import/upload \
     -H "Authorization: Bearer $TOKEN" \
     -F "file=@catalog.mrc"
   # Response: {"upload_id": "...", "total_records": N, "preview": [...], "format": "marc21"}
   ```

3. **Run the import:**

   ```bash
   curl -X POST https://<host>/api/v1/catalog/import/run \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"upload_id": "<id-from-step-2>", "skip_invalid": true}'
   # Response: {"imported": N, "skipped": K, "duplicates_merged": D, "errors": [...]}
   ```

   **IDEMPOTENCY WARNING:** `catalog_import.run_import` dedups by ISBN only. Items without ISBN (equipment, kits, periodicals, some older books) WILL DUPLICATE on re-run. Do not re-run on the same file. If a partial import failed, identify and delete the partial inserts first, then re-run on the full file.

## Patron import

1. **Place the CSV on the VPS:**

   ```bash
   scp patrons.csv stacks:/opt/<target-deploy>/imports/
   ```

   CSV columns: `email` (required), `first_name`, `last_name`, `phone`, `address`, `barcode`, `patron_type`.

2. **Dry-run first** (use `exec -T` since no tty):

   ```bash
   ssh stacks 'cd /opt/<target-deploy>/backend && docker compose exec -T l30-backend \
     python -m scripts.import_patrons_cli --csv /imports/patrons.csv --dry-run'
   # Expected: created=N skipped_existing=0 failed=0
   ```

3. **Run the real import without sending emails** (so you can stage the welcome blast separately):

   ```bash
   ssh stacks 'cd /opt/<target-deploy>/backend && docker compose exec -T l30-backend \
     python -m scripts.import_patrons_cli --csv /imports/patrons.csv'
   # Expected: created=N skipped_existing=0 failed=0
   # stdout will print TOKEN <email> <token> lines per created patron -- capture to a file.
   ```

4. **Send welcome emails when ready:**

   ```bash
   ssh stacks 'cd /opt/<target-deploy>/backend && docker compose exec -T l30-backend \
     python -m scripts.import_patrons_cli --csv /imports/patrons.csv --send-emails --rate 30'
   ```

   Re-run is idempotent -- existing-email rows are skipped. But it also re-emails. If you only want to email rows that have not been emailed yet, filter the CSV first.

## Preflight verification

```bash
ssh stacks 'cd /opt/<target-deploy>/backend && docker compose exec -T l30-backend \
  python -m scripts.preflight_new_library \
    --sample-title "<a known title from the imported catalog>" \
    --sample-email <a known patron email> \
    --min-items <expected count>'
```

Exit code 0 = green. Non-zero = do NOT cut over. Non-zero value is the sum of failed gate codes (1 = catalog count, 2 = search, 3 = patron); 4 means catalog+search both failed; 6 means search+patron; etc.

## Cutover

1. Point DNS / reverse proxy at the new instance.
2. Click through the patron flow yourself on the live URL: forgot-password -> email arrives -> reset link -> login -> search returns results -> place a hold.
3. Tail logs for the first ~10 minutes:

   ```bash
   ssh stacks 'cd /opt/<target-deploy> && docker compose logs -f l30-backend nginx'
   ```

## Rollback (if catalog import lands wrong data)

There is no production-grade rollback. Options:
- If you imported into a fresh DB and the import is wrong: drop and re-init the DB. Catalog table is the only one populated.
- If the DB has good data alongside bad: `DELETE FROM catalog_items WHERE created_at > '<import-timestamp>'` plus matching deletes from `catalog_item_subjects`. Coordinate with the engineer -- there is no audit table tying rows to import jobs from this path.

## Known limitations (do not be surprised by these)

- Wizard UI at `/staff/admin/migration` is gated by `require_migration_enabled` (off in prod) and not librarian-facing. The underlying wizard service was fixed in PR #1211 (2026-05-25); future enablement is blocked by the deferred subsystems listed in that PR, not by service-layer bugs. Until then, use the `/api/v1/catalog/import/*` endpoints documented above plus `backend/scripts/import_patrons_cli.py`.
- ContentFormat is mapped from ItemType at search time, not stored separately on `CatalogItem`. If the imported `item_type` is one of `{book, dvd, audiobook, cd}` it appears in search. Other types may not (`feedback_l30_unified_search_contentformat_dual_layer`).
- Imported patrons receive no notifications other than the welcome email this runbook triggers. They will get holds/checkout notifications once those events happen normally.
- There is no in-app "your library is in setup mode" banner. Whatever is in the DB at DNS-cutover time is what patrons see.
