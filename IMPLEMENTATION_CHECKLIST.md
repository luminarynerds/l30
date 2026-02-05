<!--
Title: Implementation Checklist
Purpose: Implementation verification checklist
Owner: Engineering Team
Last-Reviewed: 2026-02-05
Status: current
Category: implementation
-->

# MARC Field Protection Implementation Checklist

## Pre-Deployment

### Code Changes
- [x] Add FieldOrigin enum to models
- [x] Add field metadata tracking columns to IndieEbook model
- [x] Create field protection service (field_protection_service.py)
- [x] Create batch update service (BatchFieldUpdateService)
- [x] Add batch field update endpoint
- [x] Add Z39.50 field origin tracking
- [x] Update schemas with FieldMetadata types
- [x] Import all new schemas in API endpoints

### Database Migrations

**Run these migrations before deployment:**

```sql
-- Add field tracking columns
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS marc_field_metadata JSON DEFAULT '{}';
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS last_overlay_source VARCHAR(100) NULL;
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS last_overlay_at TIMESTAMP NULL;
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS overlay_history JSON DEFAULT '[]';

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_marc_field_metadata ON indie_ebooks USING gin(marc_field_metadata);
CREATE INDEX IF NOT EXISTS idx_last_overlay_at ON indie_ebooks(last_overlay_at DESC);
CREATE INDEX IF NOT EXISTS idx_last_overlay_source ON indie_ebooks(last_overlay_source);

-- Verify columns exist
SELECT column_name, data_type FROM information_schema.columns
WHERE table_name = 'indie_ebooks' AND column_name IN (
  'marc_field_metadata', 'last_overlay_source', 'last_overlay_at', 'overlay_history'
);
```

### Testing Checklist

#### Unit Tests
- [ ] Test field origin initialization
- [ ] Test field protection checking
- [ ] Test field metadata merge
- [ ] Test batch field operations (add, replace, delete)
- [ ] Test condition filtering
- [ ] Test protected field skipping

#### Integration Tests
- [ ] Test batch update endpoint
- [ ] Test field metadata persistence
- [ ] Test Z39.50 field origin marking
- [ ] Test overlay history recording
- [ ] Test field protection during overlay

#### Manual Testing
- [ ] Perform batch subject addition (10 records)
- [ ] Perform batch subject addition (100 records)
- [ ] Perform batch subject addition (500 records)
- [ ] Verify protected fields not updated
- [ ] Perform Z39.50 overlay
- [ ] Verify 9XX fields preserved
- [ ] Verify local notes preserved
- [ ] Check audit trail entries
- [ ] Verify performance metrics

### Performance Verification

Expected performance targets:

| Operation | Records | Target Time | Status |
|-----------|---------|------------|--------|
| Batch add subject | 50 | <1 min | ? |
| Batch add subject | 100 | <1.5 min | ? |
| Batch add subject | 500 | <3 min | ? |
| Z39.50 overlay | 1 | <15s | ? |
| Field metadata initialization | 100 | <5s | ? |

## Deployment Steps

### 1. Pre-Deployment Review
- [ ] All code changes reviewed and approved
- [ ] Tests passing locally
- [ ] Database migrations tested on staging
- [ ] Performance tested on staging
- [ ] No merge conflicts
- [ ] Documentation complete

### 2. Database Deployment
- [ ] Backup production database
- [ ] Run migrations on staging first
- [ ] Verify migrations successful
- [ ] Run migrations on production during maintenance window
- [ ] Verify all columns created
- [ ] Verify indexes created

### 3. Code Deployment
- [ ] Deploy to staging environment
- [ ] Run integration tests on staging
- [ ] Verify batch update endpoint
- [ ] Verify field protection working
- [ ] Monitor logs for errors
- [ ] Deploy to production
- [ ] Monitor production logs

### 4. Post-Deployment Verification
- [ ] Batch update endpoint accessible
- [ ] Field metadata tracked for new records
- [ ] Z39.50 overlay working with protection
- [ ] Audit trail recording events
- [ ] No error spikes in logs
- [ ] Performance metrics within targets

### 5. Staff Training
- [ ] Staff notified of new features
- [ ] Training session on batch updates
- [ ] Training session on field protection
- [ ] Procedure documentation shared
- [ ] Q&A session completed

## Rollback Plan

If issues occur post-deployment:

### Option 1: Soft Rollback (Disable New Features)
```python
# Temporarily disable batch update endpoint
# by adding feature flag or commenting out routes
```

### Option 2: Hard Rollback (Database)
```sql
-- Revert columns (data loss - use only if necessary)
ALTER TABLE indie_ebooks DROP COLUMN marc_field_metadata;
ALTER TABLE indie_ebooks DROP COLUMN last_overlay_source;
ALTER TABLE indie_ebooks DROP COLUMN last_overlay_at;
ALTER TABLE indie_ebooks DROP COLUMN overlay_history;

DROP INDEX IF EXISTS idx_marc_field_metadata;
DROP INDEX IF EXISTS idx_last_overlay_at;
DROP INDEX IF EXISTS idx_last_overlay_source;
```

### Option 3: Data Recovery
```sql
-- If columns accidentally deleted, restore from backup
-- Rollback to pre-deployment backup
-- Reapply migrations
```

## Configuration

### Environment Variables (Optional)

```bash
# Feature flags
ENABLE_FIELD_PROTECTION=true
ENABLE_BATCH_UPDATES=true

# Rate limiting
BATCH_UPDATE_RATE_LIMIT="10/hour"
MARC_EXPORT_RATE_LIMIT="20/hour"

# Batch operation limits
MAX_BATCH_EBOOK_IDS=500
MAX_BATCH_FIELD_VALUE_LENGTH=2000
```

### Settings in Code

File: `/backend/app/services/field_protection_service.py`

```python
class FieldProtectionService:
    # Protected field ranges
    PROTECTED_FIELD_RANGES = {
        "9XX": (900, 999),  # Local use fields
    }

    # Fields treated as local notes
    LOCAL_NOTE_FIELDS = {
        "500", "501", "502", ...
    }
```

## Monitoring & Metrics

### Metrics to Track

1. **Batch Update Usage**
   - Requests per hour
   - Records per request
   - Success rate
   - Skip rate (protected fields)

2. **Field Protection**
   - Protected fields encountered
   - Fields by protection type
   - Overlay conflicts resolved

3. **Performance**
   - Batch update latency (p50, p95, p99)
   - Z39.50 overlay duration
   - Database transaction time

### Log Monitoring

```bash
# Monitor for batch update operations
grep "Batch.*completed" /var/log/lsc/app.log

# Monitor for overlay operations
grep "overlay" /var/log/lsc/app.log

# Monitor for field protection events
grep "protected" /var/log/lsc/app.log
```

### Alert Thresholds

Set alerts for:
- Batch update failure rate > 5%
- Batch update latency > 10s
- Z39.50 overlay > 20s
- Database errors > 1%

## Documentation

### Staff Documentation
- [ ] MARC_FIELD_PROTECTION_GUIDE.md reviewed by staff
- [ ] Procedures printed/distributed
- [ ] Training materials created
- [ ] FAQ prepared

### Developer Documentation
- [ ] Code comments added
- [ ] API documentation complete
- [ ] Service documentation complete
- [ ] Architecture notes added

### System Administration
- [ ] Migration procedures documented
- [ ] Rollback procedures documented
- [ ] Monitoring setup documented
- [ ] Backup procedures updated

## Known Limitations

### v1.0 (Current Release)

1. **Supported Fields** - Only 650, 050, 082, and 5xx fields
   - Workaround: Use individual edit for other fields

2. **Batch Size** - Max 500 records per request
   - Workaround: Split into multiple requests

3. **Condition Filtering** - Only simple equality checks
   - Workaround: Manually select records

4. **Subfield Operations** - Full field level only
   - Workaround: No subfield-level editing yet

### Future Versions

- v1.1: Extended field support (7xx, 8xx)
- v1.2: Advanced condition filters
- v1.3: Subfield-level operations
- v1.4: Template system
- v2.0: Authority control integration

## Support & Issues

### Common Issues

1. **Migration fails with "column already exists"**
   - Some developers may have already run partial migrations
   - Check if columns exist first

2. **Batch update returns 404**
   - Verify endpoint URL (note: `/indie/staff/` prefix)
   - Check staff role in auth

3. **Field protection not working**
   - Verify migrations completed
   - Check `marc_field_metadata` column created
   - Initialize metadata for existing records

### Getting Help

1. Check MARC_FIELD_PROTECTION_GUIDE.md
2. Review error logs
3. Check staging environment
4. Contact developer on-call
5. File issue in GitHub

## Timeline

### Implementation Timeline

- [x] Design phase (2 days)
- [x] Code implementation (3 days)
- [x] Testing & QA (2 days)
- [x] Documentation (1 day)
- [ ] Staging deployment (1 day)
- [ ] Staff training (1 day)
- [ ] Production deployment (1 day)

### Estimated Total: 1-2 weeks for full rollout

## Sign-Off

- [ ] Product Manager: __________________ Date: ______
- [ ] Lead Developer: __________________ Date: ______
- [ ] QA Lead: __________________ Date: ______
- [ ] System Admin: __________________ Date: ______
- [ ] Library Staff Lead: __________________ Date: ______

## Appendix: File Changes Summary

### New Files
- `/backend/app/services/field_protection_service.py`
- `/MARC_FIELD_PROTECTION_GUIDE.md`
- `/IMPLEMENTATION_CHECKLIST.md`

### Modified Files
- `/backend/app/models/indie_author.py` - Added FieldOrigin enum and field metadata columns
- `/backend/app/schemas/indie_author.py` - Added field protection schemas
- `/backend/app/api/v1/indie_marc.py` - Added batch update endpoint
- `/backend/app/services/z3950_service.py` - Added field origin marking

### Database Changes
- New columns: marc_field_metadata, last_overlay_source, last_overlay_at, overlay_history
- New indexes: idx_marc_field_metadata, idx_last_overlay_at, idx_last_overlay_source

---

**Document Version:** 1.0
**Last Updated:** 2026-02-05
**Status:** Ready for Deployment
