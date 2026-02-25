-- ============================================
-- LSC Full Data Seed: Circulation
-- ============================================

ALTER TABLE checkouts ALTER COLUMN last_overdue_days_processed SET DEFAULT 0;

-- Active checkouts
DO $$
DECLARE
  patron_ids INTEGER[] := ARRAY(SELECT id FROM users WHERE role = 'PATRON' AND patron_status = 'ACTIVE' ORDER BY random() LIMIT 30);
  copy_ids INTEGER[];
  p_id INTEGER;
  c_id INTEGER;
  i INTEGER;
  due DATE;
  co_status checkoutstatus;
BEGIN
  SELECT ARRAY(SELECT id FROM item_copies ORDER BY random() LIMIT 50) INTO copy_ids;

  FOR i IN 1..LEAST(50, array_length(copy_ids, 1)) LOOP
    p_id := patron_ids[1 + (i % array_length(patron_ids, 1))];
    c_id := copy_ids[i];

    CASE
      WHEN i <= 6 THEN due := CURRENT_DATE - (1 + (random() * 14)::int);
      WHEN i <= 12 THEN due := CURRENT_DATE;
      WHEN i <= 25 THEN due := CURRENT_DATE + (1 + (random() * 7)::int);
      WHEN i <= 40 THEN due := CURRENT_DATE + (8 + (random() * 14)::int);
      ELSE due := CURRENT_DATE + (15 + (random() * 6)::int);
    END CASE;

    IF due < CURRENT_DATE THEN co_status := 'overdue'; ELSE co_status := 'active'; END IF;

    INSERT INTO checkouts (user_id, item_copy_id, status, checked_out_at, due_date, renewal_count, last_overdue_days_processed)
    VALUES (p_id, c_id, co_status, due - 21, due, CASE WHEN random() > 0.7 THEN 1 ELSE 0 END, 0)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- Historical checkouts (returned)
DO $$
DECLARE
  patron_ids INTEGER[];
  copy_ids INTEGER[];
  p_id INTEGER;
  c_id INTEGER;
  i INTEGER;
  checkout_date TIMESTAMP;
  return_date TIMESTAMP;
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role IN ('PATRON', 'CHILD') AND patron_status = 'ACTIVE') INTO patron_ids;
  SELECT ARRAY(SELECT id FROM item_copies) INTO copy_ids;

  FOR i IN 1..100 LOOP
    p_id := patron_ids[1 + (random() * (array_length(patron_ids, 1) - 1))::int];
    c_id := copy_ids[1 + (random() * (array_length(copy_ids, 1) - 1))::int];
    checkout_date := NOW() - ((30 + random() * 335)::int || ' days')::interval;
    return_date := checkout_date + ((7 + random() * 28)::int || ' days')::interval;

    INSERT INTO checkouts (user_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed)
    VALUES (p_id, c_id, 'returned'::checkoutstatus, checkout_date, checkout_date + interval '21 days', return_date,
      CASE WHEN random() > 0.6 THEN (1 + (random() * 2)::int) ELSE 0 END, 0)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- Active holds
DO $$
DECLARE
  patron_ids INTEGER[];
  item_ids INTEGER[];
  p_id INTEGER;
  it_id INTEGER;
  i INTEGER;
  h_status holdstatus;
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role = 'PATRON' AND patron_status = 'ACTIVE' ORDER BY random() LIMIT 25) INTO patron_ids;
  SELECT ARRAY(SELECT id FROM catalog_items ORDER BY random() LIMIT 30) INTO item_ids;

  FOR i IN 1..25 LOOP
    p_id := patron_ids[1 + (i % array_length(patron_ids, 1))];
    it_id := item_ids[1 + (i % array_length(item_ids, 1))];

    IF i <= 5 THEN h_status := 'ready'; ELSE h_status := 'pending'; END IF;

    INSERT INTO holds (user_id, item_id, pickup_location_id, status, position, created_at)
    VALUES (p_id, it_id, (ARRAY[5, 6, 7])[1 + (random() * 2)::int], h_status,
      CASE WHEN i <= 5 THEN 1 ELSE 1 + (random() * 3)::int END,
      NOW() - ((random() * 30)::int || ' days')::interval)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- Fines
DO $$
DECLARE
  patron_ids INTEGER[];
  checkout_ids INTEGER[];
  p_id INTEGER;
  co_id INTEGER;
  i INTEGER;
  f_type finetype;
  f_status finestatus;
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role = 'PATRON' ORDER BY random() LIMIT 20) INTO patron_ids;
  SELECT ARRAY(SELECT id FROM checkouts WHERE status = 'returned' ORDER BY random() LIMIT 30) INTO checkout_ids;

  FOR i IN 1..25 LOOP
    p_id := patron_ids[1 + (i % array_length(patron_ids, 1))];
    co_id := CASE WHEN i <= array_length(checkout_ids, 1) THEN checkout_ids[i] ELSE NULL END;

    IF i <= 15 THEN f_type := 'overdue'; ELSIF i <= 20 THEN f_type := 'lost_item'; ELSIF i <= 23 THEN f_type := 'damaged_item'; ELSE f_type := 'other'; END IF;
    IF i <= 8 THEN f_status := 'paid'; ELSIF i <= 12 THEN f_status := 'waived'; ELSIF i <= 18 THEN f_status := 'unpaid'; ELSE f_status := 'partial'; END IF;

    INSERT INTO fines (user_id, checkout_id, fine_type, status, amount, amount_paid, description, created_at)
    VALUES (p_id, co_id, f_type, f_status,
      CASE WHEN i <= 15 THEN (0.50 + random() * 5)::numeric(10,2) WHEN i <= 20 THEN (15 + random() * 30)::numeric(10,2) ELSE (2 + random() * 10)::numeric(10,2) END,
      CASE WHEN i <= 8 THEN (0.50 + random() * 5)::numeric(10,2) WHEN i <= 12 THEN 0.00 WHEN i <= 18 THEN 0.00 ELSE (1 + random() * 5)::numeric(10,2) END,
      CASE WHEN i <= 15 THEN 'Overdue fine' WHEN i <= 20 THEN 'Lost item replacement cost' WHEN i <= 23 THEN 'Damaged item repair fee' ELSE 'Processing fee' END,
      NOW() - ((random() * 180)::int || ' days')::interval);
  END LOOP;
END $$;
