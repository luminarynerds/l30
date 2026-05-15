-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 99: Reconcile sequence values with table contents.
--
-- Every prior phase file (00-39) does:
--   ALTER SEQUENCE foo_id_seq RESTART WITH 1;
--   INSERT INTO foo (id, ...) VALUES (1, ...), (2, ...), ...;
-- ...and never bumps the sequence back up. Result: the next app-level
-- INSERT into any seeded table collides on the primary key
-- ("duplicate key value violates unique constraint foo_pkey").
--
-- This file walks every public-schema sequence that backs a column
-- (serial / IDENTITY / GENERATED) and sets it to that column's MAX,
-- so subsequent INSERTs get fresh ids. Idempotent and safe to re-run.
--
-- Load this LAST, after every other phase file.

BEGIN;

DO $$
DECLARE
  r RECORD;
  max_id BIGINT;
  seq_last BIGINT;
  is_called BOOLEAN;
  next_val BIGINT;
BEGIN
  FOR r IN
    SELECT
      pg_get_serial_sequence(
        quote_ident(c.table_schema) || '.' || quote_ident(c.table_name),
        c.column_name
      ) AS seq,
      c.table_schema,
      c.table_name,
      c.column_name
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND pg_get_serial_sequence(
            quote_ident(c.table_schema) || '.' || quote_ident(c.table_name),
            c.column_name
          ) IS NOT NULL
  LOOP
    EXECUTE format(
      'SELECT COALESCE(MAX(%I), 0) FROM %I.%I',
      r.column_name, r.table_schema, r.table_name
    ) INTO max_id;

    EXECUTE format('SELECT last_value, is_called FROM %s', r.seq)
      INTO seq_last, is_called;
    next_val := CASE WHEN is_called THEN seq_last + 1 ELSE seq_last END;

    -- Only advance the sequence; never rewind. A sequence that's already
    -- past max(id) (e.g. because the app has been inserting normally) stays
    -- where it is.
    IF max_id > 0 AND next_val <= max_id THEN
      EXECUTE format('SELECT setval(%L, %s, true)', r.seq, max_id);
    END IF;
  END LOOP;
END
$$;

COMMIT;
