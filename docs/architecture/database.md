# LSC Library - Database Schema

## Core Tables (39 total)

### Users
- `users` - Patron/staff/admin accounts
- `user_preferences` - Theme, language, display options
- `user_search_history` - Search tracking (optional)

### Catalog
- `catalog_items` - Book metadata
- `item_copies` - Individual physical items
- `item_condition` - Physical condition tracking
- `tags` - Content tagging
- `item_tags` - Tag assignment

### Circulation
- `checkouts` - Checked out items
- `holds` - Holds/requests queue
- `fines` - Late fees and other fines
- `notifications` - Email/SMS notifications

### Acquisitions
- `purchase_orders` - PO records
- `purchase_order_items` - Line items
- `vendors` - Supplier information
- `selection_lists` - Pre-purchase selections
- `funds` - Budget allocation

### Content
- `courses` - Learning courses
- `lessons` - Course lessons
- `events` - Calendar events
- `reading_programs` - Reading challenges

### Governance
- `board_members` - Board roster
- `board_meetings` - Meeting records
- `board_minutes` - Meeting minutes
- `strategic_plans` - Strategic documents

### Other
- `organization_features` - Feature flags
- `system_logs` - Audit trail
- `announcements` - System messages

---

## Key Relationships

```
User ──┬─→ Checkout ──→ CatalogItem
       ├─→ Hold ──→ CatalogItem
       ├─→ Fine
       ├─→ BoardMember
       └─→ CourseLearner

CatalogItem ──→ ItemCopy ──→ Checkout
            ├─→ Hold
            └─→ Tags

PurchaseOrder ──→ Vendor
              ├─→ Fund
              └─→ PurchaseOrderItem ──→ CatalogItem
```

---

## Indexes for Performance

```sql
-- User lookups
CREATE INDEX idx_user_email ON users(email);

-- Circulation queries
CREATE INDEX idx_checkout_user_status ON checkouts(user_id, status);
CREATE INDEX idx_checkout_due_date ON checkouts(due_date);
CREATE INDEX idx_hold_queue ON holds(item_id, position);

-- Fine queries
CREATE INDEX idx_fine_user_status ON fines(user_id, status);

-- Catalog queries
CREATE INDEX idx_catalog_title ON catalog_items(title);
CREATE INDEX idx_catalog_author ON catalog_items(author);
```

---

## Database Configuration

### Connection Pooling
- Pool size: 20 connections (configurable)
- Max overflow: 10 connections
- Pool timeout: 30 seconds
- Pool recycle: 1 hour

### Performance Settings
- `shared_buffers`: 256MB (minimum)
- `effective_cache_size`: 1GB (recommended)
- `work_mem`: 4MB
- `maintenance_work_mem`: 64MB

### Backup Strategy
- Full backup: Daily at 2 AM
- Transaction logs: Continuous archiving
- Retention: 30 days
- Offsite backup: Weekly

---

## Migrations

### Using Alembic
```bash
# Create new migration
alembic revision --autogenerate -m "Add new table"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1

# Show current version
alembic current
```

### Migration Best Practices
- Always review auto-generated migrations
- Test migrations on dev/staging first
- Create backups before production migrations
- Keep migrations small and focused
- Document breaking changes

---

## Data Integrity

### Constraints
- Foreign keys enforce referential integrity
- Unique constraints on email, ISBN, etc.
- Check constraints for valid enums
- Not null constraints on required fields

### Transactions
- All writes use transactions
- Rollback on error
- Isolation level: READ COMMITTED

### Audit Trail
- `created_at` timestamp on all tables
- `updated_at` timestamp auto-updated
- `system_logs` table for critical actions
- Soft deletes where appropriate

---

**Last Updated:** January 28, 2026
**See Also:**
- [Backend Architecture](./backend.md)
- [Backup & Recovery](/docs/operations/backup/)
