-- LSC Library Comprehensive Item Types Verification Report
-- This script verifies all required item types are present with proper seed data

\echo '════════════════════════════════════════════════════════════════════════════════'
\echo '📊 LSC LIBRARY - COMPREHENSIVE SEED DATA VERIFICATION REPORT'
\echo '════════════════════════════════════════════════════════════════════════════════'

\echo ''
\echo '📚 ITEM COUNT BY TYPE:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    item_type,
    COUNT(*) as count,
    CASE
        WHEN item_type = 'book' THEN '✓ Books (fiction/non-fiction/large print)'
        WHEN item_type = 'audiobook' THEN '✓ Audiobooks (CD and digital)'
        WHEN item_type = 'ebook' THEN '✓ eBooks'
        WHEN item_type = 'dvd' THEN '✓ DVDs'
        WHEN item_type = 'bluray' THEN '✓ Blu-rays'
        WHEN item_type = 'cd' THEN '✓ Music CDs'
        WHEN item_type = 'vinyl' THEN '✓ Vinyl Records'
        WHEN item_type = 'magazine' THEN '✓ Magazines/Periodicals'
        WHEN item_type = 'game' THEN '✓ Games (video/board)'
        WHEN item_type = 'equipment' THEN '✓ Equipment/Devices'
        WHEN item_type = 'kit' THEN '✓ Kits (STEM, book club, baking)'
        WHEN item_type = 'other' THEN '✓ Other (maps, microfilm, microfiche)'
        ELSE '? Unknown type'
    END as description
FROM catalog_items
GROUP BY item_type
ORDER BY item_type;

\echo ''
\echo '📖 TOTAL CATALOG ITEMS:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT COUNT(*) as total_items FROM catalog_items;

\echo ''
\echo '📋 CATALOGING VERIFICATION - MARC FIELDS POPULATED:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    COUNT(*) as total_items,
    COUNT(CASE WHEN call_number IS NOT NULL THEN 1 END) as with_call_number,
    COUNT(CASE WHEN dewey_decimal IS NOT NULL THEN 1 END) as with_dewey_decimal,
    COUNT(CASE WHEN lc_classification IS NOT NULL THEN 1 END) as with_lc_classification,
    ROUND(100.0 * COUNT(CASE WHEN call_number IS NOT NULL THEN 1 END) / COUNT(*), 1) as call_number_pct,
    ROUND(100.0 * COUNT(CASE WHEN dewey_decimal IS NOT NULL THEN 1 END) / COUNT(*), 1) as dewey_pct,
    ROUND(100.0 * COUNT(CASE WHEN lc_classification IS NOT NULL THEN 1 END) / COUNT(*), 1) as lc_pct
FROM catalog_items;

\echo ''
\echo '✨ CATALOGING STATUS:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    cataloging_status,
    COUNT(*) as count
FROM catalog_items
GROUP BY cataloging_status
ORDER BY cataloging_status;

\echo ''
\echo '📚 ITEM COPIES - TOTAL BY STATUS:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    status,
    COUNT(*) as count
FROM item_copies
GROUP BY status
ORDER BY status;

\echo ''
\echo '🏢 ITEM COPIES - DISTRIBUTION BY BRANCH:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    location,
    COUNT(*) as count,
    ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM item_copies), 1) as percentage
FROM item_copies
GROUP BY location
ORDER BY location;

\echo ''
\echo '✨ ITEM COPIES - CONDITION DISTRIBUTION:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    condition,
    COUNT(*) as count,
    ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM item_copies), 1) as percentage
FROM item_copies
GROUP BY condition
ORDER BY condition;

\echo ''
\echo '📊 ITEM COPIES - TOTAL SUMMARY:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    COUNT(*) as total_copies,
    COUNT(DISTINCT catalog_item_id) as unique_items,
    ROUND(COUNT(*)::numeric / COUNT(DISTINCT catalog_item_id), 2) as avg_copies_per_item
FROM item_copies;

\echo ''
\echo '📚 ITEM TYPE DETAILS - MISSING ITEMS CHECK:'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    'Books (fiction/non-fiction/large print)' as item_type,
    COUNT(*) as count,
    CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END as status
FROM catalog_items WHERE item_type = 'book'

UNION ALL

SELECT 'Audiobooks (CD and digital)', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'audiobook'

UNION ALL

SELECT 'eBooks', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'ebook'

UNION ALL

SELECT 'DVDs', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'dvd'

UNION ALL

SELECT 'Blu-rays', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'bluray'

UNION ALL

SELECT 'Music CDs', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'cd'

UNION ALL

SELECT 'Magazines/Periodicals', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'magazine'

UNION ALL

SELECT 'Games (video/board)', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'game'

UNION ALL

SELECT 'Equipment/Devices', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'equipment'

UNION ALL

SELECT 'Kits (STEM, book club)', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'kit'

UNION ALL

SELECT 'Maps, Microfilm, etc.', COUNT(*), CASE WHEN COUNT(*) > 0 THEN '✓' ELSE '✗ MISSING' END
FROM catalog_items WHERE item_type = 'other'

ORDER BY status DESC, item_type;

\echo ''
\echo '📖 SAMPLE ITEMS BY TYPE (first 3 of each):'
\echo '─────────────────────────────────────────────────────────────────────────────'
SELECT
    item_type,
    title,
    author,
    call_number,
    dewey_decimal,
    cataloging_status
FROM (
    SELECT
        item_type, title, author, call_number, dewey_decimal, cataloging_status,
        ROW_NUMBER() OVER (PARTITION BY item_type ORDER BY id) as rn
    FROM catalog_items
) x
WHERE rn <= 3
ORDER BY item_type, rn;

\echo ''
\echo '✅ VERIFICATION COMPLETE'
\echo '════════════════════════════════════════════════════════════════════════════════'
