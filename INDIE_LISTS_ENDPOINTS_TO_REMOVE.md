# Indie-Lists Domain - Endpoints to Remove (Phase 3.6)

**Analysis Date**: February 22, 2026
**Status**: Ready for Removal
**Risk Level**: VERY LOW (endpoints don't exist in code)

---

## Summary

- **Total endpoints analyzed**: 7
- **Safe to remove**: 7 (100%)
- **Backend implementation files**: NONE

All 7 endpoints marked for removal are completely unimplemented features.

---

## LIST OPERATIONS (5 endpoints)

```
DELETE /api/v1/indie-lists/{list_id}
DELETE /api/v1/indie-lists/{list_id}/items/{ebook_id}
GET    /api/v1/indie-lists/{list_id}
PATCH  /api/v1/indie-lists/{list_id}
POST   /api/v1/indie-lists/{list_id}/items
```

---

## ROOT (2 endpoints)

```
GET    /api/v1/indie-lists
POST   /api/v1/indie-lists
```

---

## Verification Summary

| Check | Result |
|-------|--------|
| **Frontend UI Usage** | ✓ None (backend-only) |
| **Scheduler Job Usage** | ✓ None found |
| **Test References** | ✓ None found |
| **Migration Usage** | ✓ None found |
| **Source Code Definition** | ❌ None - not implemented |

**Confidence Level**: VERY HIGH ✓

---

## Implementation Notes

**Changes Required**:
1. Update OpenAPI schema to remove them
2. Update API documentation/specs
3. Create PR documenting the removal

**No Breaking Changes**:
- No code will be deleted
- No migrations needed
- No data loss risk
- No impact on existing functionality
