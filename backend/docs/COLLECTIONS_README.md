# Collections System Quick Start

## Overview
The curated collections system organizes indie ebooks into themed lists like "BookTok Favorites", "New Releases", and "Hidden Gems".

## Status: ✅ COMPLETE

All components are implemented and ready to use.

---

## Quick Start

### 1. Check Implementation
```bash
# Verify all components exist
python3 /opt/lsc/backend/scripts/test_collections_endpoints.py
```

### 2. Apply Migration (if needed)
```bash
cd /opt/lsc/backend
alembic upgrade head
```

### 3. Seed Sample Data
```bash
cd /opt/lsc/backend
python3 scripts/seed_collections.py
```

### 4. Test API
```bash
# List collections
curl http://localhost:8000/api/v1/indie/collections

# Get specific collection
curl http://localhost:8000/api/v1/indie/collections/booktok-favorites
```

---

## Documentation

### 📖 Full Technical Documentation
**File**: `/opt/lsc/backend/docs/COLLECTIONS_IMPLEMENTATION_SUMMARY.md`

Complete technical reference covering:
- Database schema and migrations
- SQLAlchemy models
- Pydantic schemas
- API endpoints
- Performance optimizations
- Security implementation
- Future enhancements

### 📚 API Reference Guide
**File**: `/opt/lsc/backend/docs/COLLECTIONS_API_REFERENCE.md`

Quick reference for developers:
- All API endpoints
- Request/response examples
- Authentication details
- Error handling
- Frontend integration examples
- Best practices

### 📋 Implementation Report
**File**: `/opt/lsc/backend/COLLECTIONS_SYSTEM_COMPLETE.md`

Executive summary:
- What was delivered
- File locations
- How to use
- Production readiness
- Comparison with requirements

---

## Key Files

### Implementation
```
/opt/lsc/backend/
├── alembic/versions/def372e1ffe5_add_collections_tables.py  # Migration
├── app/models/indie_author.py                               # Models
├── app/schemas/indie_author.py                              # Schemas
└── app/api/v1/indie_authors.py                              # Endpoints
```

### Scripts
```
/opt/lsc/backend/scripts/
├── seed_collections.py              # Populate sample collections
└── test_collections_endpoints.py    # Verify implementation
```

### Documentation
```
/opt/lsc/backend/
├── docs/
│   ├── COLLECTIONS_README.md                     # This file
│   ├── COLLECTIONS_IMPLEMENTATION_SUMMARY.md     # Technical docs
│   └── COLLECTIONS_API_REFERENCE.md              # API reference
└── COLLECTIONS_SYSTEM_COMPLETE.md                # Implementation report
```

---

## API Endpoints

### Public (No Auth)
- `GET /indie/collections` - List all public collections
- `GET /indie/collections/{slug}` - Get collection details

### Admin Only (Requires Staff/Admin Role)
- `POST /indie/admin/collections` - Create collection
- `PATCH /indie/admin/collections/{id}` - Update collection
- `POST /indie/admin/collections/{id}/items` - Add book
- `DELETE /indie/admin/collections/{id}/items/{ebook_id}` - Remove book

---

## Sample Collections

The seed script creates:
1. **BookTok Favorites** - Highly rated books
2. **New Indie Releases** - Recently approved books
3. **Hidden Gems** - Low borrows but high ratings
4. **Summer Reading 2026** - Diverse genre mix

---

## Testing

### Run Test Suite
```bash
cd /opt/lsc/backend
python3 scripts/test_collections_endpoints.py
```

Tests check:
- Database schema
- Model functionality
- Data integrity
- Query performance
- API operation simulation

### Manual Testing
```bash
# Start server
uvicorn app.main:app --reload

# Test public endpoint
curl http://localhost:8000/api/v1/indie/collections

# Test detail endpoint
curl http://localhost:8000/api/v1/indie/collections/booktok-favorites
```

---

## Common Tasks

### Create a New Collection
```bash
curl -X POST "http://localhost:8000/api/v1/indie/admin/collections" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Staff Picks",
    "slug": "staff-picks",
    "description": "Our favorite reads this month",
    "is_public": true
  }'
```

### Add Book to Collection
```bash
curl -X POST "http://localhost:8000/api/v1/indie/admin/collections/1/items" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ebook_id": 42,
    "display_order": 0,
    "curator_note": "A must-read!"
  }'
```

### Update Collection
```bash
curl -X PATCH "http://localhost:8000/api/v1/indie/admin/collections/1" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Updated description"
  }'
```

---

## Troubleshooting

### Database Connection Issues
If scripts fail with connection errors:
- Ensure PostgreSQL is running
- Check DATABASE_URL in .env file
- Verify network connectivity

### No Approved Ebooks
If seed script finds no books:
- Run ebook seed script first
- Check `indie_ebooks` table for approved books
- Verify `submission_status = 'approved'`

### Permission Denied (403)
If admin endpoints fail:
- Verify JWT token is valid
- Check user role is STAFF, ADMIN, or SUPER_ADMIN
- Use `/api/v1/auth/login` to get token

### Migration Issues
If migration won't apply:
```bash
# Check current version
alembic current

# View history
alembic history

# Force upgrade
alembic upgrade head
```

---

## Architecture

### Database Schema
```
collections
├── id (PK)
├── name
├── description
├── slug (unique)
├── collection_type
├── is_public
├── created_by_id (FK → users)
├── display_order
├── cover_image_url
├── created_at
└── updated_at

collection_items
├── id (PK)
├── collection_id (FK → collections, CASCADE)
├── ebook_id (FK → indie_ebooks, CASCADE)
├── display_order
├── curator_note
├── added_at
└── UNIQUE(collection_id, ebook_id)
```

### Relationships
- Collection → User (created_by)
- Collection → CollectionItem (items)
- CollectionItem → Collection (collection)
- CollectionItem → IndieEbook (ebook)

---

## Security Features

- ✅ Admin endpoints require authentication
- ✅ Role-based access control (STAFF/ADMIN)
- ✅ Input validation on all requests
- ✅ SQL injection prevention (SQLAlchemy ORM)
- ✅ Cascade deletes properly configured
- ✅ Audit trail (created_by_id tracked)

---

## Performance Features

- ✅ Indexes on frequently queried fields
- ✅ Efficient joins (no N+1 queries)
- ✅ Selective loading with relationships
- ✅ Aggregated counts in single query
- ✅ Proper use of database constraints

---

## Support

For detailed information, refer to:
1. **Technical Details**: `docs/COLLECTIONS_IMPLEMENTATION_SUMMARY.md`
2. **API Usage**: `docs/COLLECTIONS_API_REFERENCE.md`
3. **Implementation Report**: `COLLECTIONS_SYSTEM_COMPLETE.md`

For issues:
- Check application logs: `/opt/lsc/backend/logs/`
- Run test script: `scripts/test_collections_endpoints.py`
- Review migration status: `alembic current`

---

## Next Steps

1. ✅ Review implementation in codebase
2. ✅ Run test script to verify
3. ⏳ Apply migration (if not already done)
4. ⏳ Run seed script to populate data
5. ⏳ Test API endpoints
6. ⏳ Integrate with frontend

---

**Implementation Status**: COMPLETE
**Last Updated**: January 26, 2026
**Version**: 1.0
