-- ============================================================================
-- FEATURED/TRENDING BOOKS SYSTEM - SCHEMA CHANGES
-- ============================================================================
-- This SQL shows the database changes needed to implement the featured/
-- trending books system. These changes would be applied via Alembic migration.
--
-- DO NOT RUN THIS FILE DIRECTLY - Use Alembic migrations instead!
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PHASE 1: Add featured/staff pick fields to catalog_items table
-- ----------------------------------------------------------------------------

ALTER TABLE catalog_items ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE catalog_items ADD COLUMN is_staff_pick BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE catalog_items ADD COLUMN featured_until TIMESTAMP WITH TIME ZONE NULL;
ALTER TABLE catalog_items ADD COLUMN featured_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE catalog_items ADD COLUMN featured_note VARCHAR(255) NULL;
ALTER TABLE catalog_items ADD COLUMN featured_at TIMESTAMP WITH TIME ZONE NULL;
ALTER TABLE catalog_items ADD COLUMN featured_by_id INTEGER NULL;

-- Add indexes for performance
CREATE INDEX ix_catalog_items_is_featured ON catalog_items(is_featured);
CREATE INDEX ix_catalog_items_is_staff_pick ON catalog_items(is_staff_pick);
CREATE INDEX ix_catalog_items_featured_order ON catalog_items(featured_order);

-- Add foreign key constraint
ALTER TABLE catalog_items
    ADD CONSTRAINT fk_catalog_items_featured_by_id
    FOREIGN KEY (featured_by_id) REFERENCES users(id);

-- ----------------------------------------------------------------------------
-- PHASE 2: Create collections table for curated collections
-- ----------------------------------------------------------------------------

CREATE TABLE collections (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NULL,
    collection_type VARCHAR(50) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    display_order INTEGER NOT NULL DEFAULT 0,
    icon VARCHAR(50) NULL,
    color VARCHAR(20) NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL,
    created_by_id INTEGER NOT NULL REFERENCES users(id)
);

-- Add indexes
CREATE INDEX ix_collections_id ON collections(id);
CREATE UNIQUE INDEX ix_collections_slug ON collections(slug);
CREATE INDEX ix_collections_collection_type ON collections(collection_type);
CREATE INDEX ix_collections_is_active ON collections(is_active);

-- ----------------------------------------------------------------------------
-- PHASE 3: Create collection_items junction table
-- ----------------------------------------------------------------------------

CREATE TABLE collection_items (
    id SERIAL PRIMARY KEY,
    collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    catalog_item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
    item_order INTEGER NOT NULL DEFAULT 0,
    curator_note TEXT NULL,
    added_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    added_by_id INTEGER NOT NULL REFERENCES users(id),
    CONSTRAINT uq_collection_catalog_item UNIQUE(collection_id, catalog_item_id)
);

-- Add indexes
CREATE INDEX ix_collection_items_id ON collection_items(id);
CREATE INDEX ix_collection_items_collection_id ON collection_items(collection_id);
CREATE INDEX ix_collection_items_catalog_item_id ON collection_items(catalog_item_id);

-- ============================================================================
-- EXAMPLE QUERIES - How to use the new schema
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Get all featured items (not expired)
-- ----------------------------------------------------------------------------
SELECT
    ci.*
FROM catalog_items ci
WHERE ci.is_featured = true
    AND (ci.featured_until IS NULL OR ci.featured_until > NOW())
ORDER BY ci.featured_order, ci.featured_at DESC;

-- ----------------------------------------------------------------------------
-- Get all staff picks
-- ----------------------------------------------------------------------------
SELECT
    ci.*,
    u.first_name || ' ' || u.last_name as featured_by_name
FROM catalog_items ci
LEFT JOIN users u ON ci.featured_by_id = u.id
WHERE ci.is_staff_pick = true
ORDER BY ci.featured_at DESC;

-- ----------------------------------------------------------------------------
-- Get trending ebooks (last 30 days, by checkout count)
-- ----------------------------------------------------------------------------
SELECT
    ci.id,
    ci.title,
    ci.author,
    COUNT(DISTINCT c.id) as recent_checkouts,
    COUNT(DISTINCT h.id) as active_holds,
    (COUNT(DISTINCT c.id) * 2 + COUNT(DISTINCT h.id)) as trending_score
FROM catalog_items ci
LEFT JOIN checkouts c ON c.item_id = ci.id
    AND c.checked_out_at >= NOW() - INTERVAL '30 days'
LEFT JOIN holds h ON h.item_id = ci.id
    AND h.status = 'pending'
WHERE ci.item_type = 'ebook'
GROUP BY ci.id, ci.title, ci.author
HAVING (COUNT(DISTINCT c.id) * 2 + COUNT(DISTINCT h.id)) > 0
ORDER BY trending_score DESC
LIMIT 20;

-- ----------------------------------------------------------------------------
-- Get all active public collections with item counts
-- ----------------------------------------------------------------------------
SELECT
    c.*,
    COUNT(ci.id) as item_count,
    u.first_name || ' ' || u.last_name as created_by_name
FROM collections c
LEFT JOIN collection_items ci ON ci.collection_id = c.id
LEFT JOIN users u ON c.created_by_id = u.id
WHERE c.is_public = true
    AND c.is_active = true
GROUP BY c.id, u.first_name, u.last_name
ORDER BY c.display_order, c.created_at DESC;

-- ----------------------------------------------------------------------------
-- Get items in a specific collection (with curator notes)
-- ----------------------------------------------------------------------------
SELECT
    cat.*,
    ci.curator_note,
    ci.added_at as added_to_collection_at,
    u.first_name || ' ' || u.last_name as added_by_name
FROM collection_items ci
JOIN catalog_items cat ON ci.catalog_item_id = cat.id
LEFT JOIN users u ON ci.added_by_id = u.id
WHERE ci.collection_id = 1  -- Replace with actual collection ID
ORDER BY ci.item_order, ci.added_at DESC;

-- ----------------------------------------------------------------------------
-- Find which collections a specific book belongs to
-- ----------------------------------------------------------------------------
SELECT
    c.id,
    c.name,
    c.collection_type,
    ci.curator_note,
    ci.item_order
FROM collections c
JOIN collection_items ci ON ci.collection_id = c.id
WHERE ci.catalog_item_id = 123  -- Replace with actual item ID
    AND c.is_active = true
    AND c.is_public = true
ORDER BY c.display_order;

-- ============================================================================
-- EXAMPLE DATA - Initial seed data for testing
-- ============================================================================

-- Mark some items as featured (would need actual item IDs)
/*
UPDATE catalog_items
SET
    is_featured = true,
    featured_order = 1,
    featured_note = 'Gripping thriller that will keep you up all night!',
    featured_at = NOW(),
    featured_by_id = 1  -- Replace with actual staff user ID
WHERE id IN (1, 2, 3);  -- Replace with actual item IDs
*/

-- Mark some items as staff picks
/*
UPDATE catalog_items
SET
    is_staff_pick = true,
    featured_note = 'A hidden gem that deserves more attention',
    featured_at = NOW(),
    featured_by_id = 1  -- Replace with actual staff user ID
WHERE id IN (4, 5, 6);  -- Replace with actual item IDs
*/

-- Create sample collections
/*
INSERT INTO collections (name, slug, description, collection_type, display_order, created_by_id)
VALUES
    ('Staff Picks', 'staff-picks', 'Our librarians recommend these excellent reads', 'staff_picks', 1, 1),
    ('BookTok Favorites', 'booktok-favorites', 'Trending on BookTok', 'booktok', 2, 1),
    ('Award Winners 2026', 'award-winners-2026', 'Recent award-winning books', 'award_winners', 3, 1),
    ('Summer Reading', 'summer-reading-2026', 'Perfect books for summer', 'seasonal', 4, 1),
    ('Local Authors', 'local-authors', 'Books by authors in our community', 'local_authors', 5, 1);
*/

-- Add items to collections
/*
INSERT INTO collection_items (collection_id, catalog_item_id, item_order, curator_note, added_by_id)
VALUES
    (1, 1, 1, 'A masterful debut novel', 1),
    (1, 2, 2, 'Perfect for fans of literary fiction', 1),
    (2, 3, 1, 'Viral sensation with over 10M views', 1),
    (2, 4, 2, '#BookTok made me buy it', 1);
*/

-- ============================================================================
-- CLEANUP (if needed to rollback changes)
-- ============================================================================

/*
-- Drop collection tables
DROP TABLE IF EXISTS collection_items;
DROP TABLE IF EXISTS collections;

-- Remove featured fields from catalog_items
ALTER TABLE catalog_items DROP CONSTRAINT IF EXISTS fk_catalog_items_featured_by_id;
DROP INDEX IF EXISTS ix_catalog_items_featured_order;
DROP INDEX IF EXISTS ix_catalog_items_is_staff_pick;
DROP INDEX IF EXISTS ix_catalog_items_is_featured;

ALTER TABLE catalog_items DROP COLUMN IF EXISTS featured_by_id;
ALTER TABLE catalog_items DROP COLUMN IF EXISTS featured_at;
ALTER TABLE catalog_items DROP COLUMN IF EXISTS featured_note;
ALTER TABLE catalog_items DROP COLUMN IF EXISTS featured_order;
ALTER TABLE catalog_items DROP COLUMN IF EXISTS featured_until;
ALTER TABLE catalog_items DROP COLUMN IF EXISTS is_staff_pick;
ALTER TABLE catalog_items DROP COLUMN IF EXISTS is_featured;
*/

-- ============================================================================
-- PERFORMANCE NOTES
-- ============================================================================

/*
The indexes created will ensure fast queries for:
- is_featured lookups: O(log n) with index
- is_staff_pick lookups: O(log n) with index
- featured_order sorting: O(log n) with index
- collection_type filtering: O(log n) with index

The trending query joins checkout and hold tables, which should be fast
since both item_id columns are already indexed.

For large libraries (>100k items, >1M checkouts), consider:
1. Materializing trending view and refreshing periodically
2. Caching trending results for 6-12 hours
3. Partitioning checkouts table by date
*/
