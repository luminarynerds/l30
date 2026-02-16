# Disabling OverDrive and Hoopla Integration

This guide explains how to disable OverDrive and Hoopla/Kanopy services in LSC while preserving all data for potential re-enablement.

## Current Status
- ✅ **OverDrive**: Disabled (OVERDRIVE_ENABLED=false)
- ✅ **Hoopla**: Disabled (HOOPLA_ENABLED=false)
- ✅ **Kanopy**: Disabled (KANOPY_ENABLED=false)

All user data, checkouts, holds, and availability caches are preserved in the database.

---

## How It Works

### Backend Protection
The backend now includes feature flags that:
1. Return `503 Service Unavailable` when disabled services are accessed
2. Prevent API calls to disabled providers
3. Keep all database tables and data intact

### Configuration
Feature flags are set via environment variables:

```bash
# Disable services
OVERDRIVE_ENABLED=false
HOOPLA_ENABLED=false
KANOPY_ENABLED=false

# To re-enable later
OVERDRIVE_ENABLED=true
HOOPLA_ENABLED=true
KANOPY_ENABLED=true
```

---

## Files Modified

### Backend
1. **`app/core/config.py`**
   - Added `overdrive_enabled` flag (default: False)
   - Added `hoopla_enabled` flag (default: False)
   - Added `kanopy_enabled` flag (default: False)

2. **`app/api/v1/overdrive.py`**
   - Added `require_overdrive_enabled()` dependency
   - Status endpoint now checks flag before responding

3. **`app/api/v1/streaming.py`**
   - Added `require_streaming_enabled()` dependency
   - Config endpoints now check flags before responding

### Database
All tables are preserved:
- `overdrive_checkouts`
- `overdrive_holds`
- `overdrive_availability_cache`
- `overdrive_patron_tokens`
- `overdrive_circulation_stats`
- `overdrive_catalog_links`
- `streaming_service_configs`
- `streaming_budgets`
- `streaming_checkouts`
- `patron_streaming_limits`
- `streaming_catalog_items`

---

## Re-Enabling Services

To re-enable OverDrive and/or Hoopla later:

### Step 1: Update Environment Variables
Edit your `.env` or container environment:

```bash
OVERDRIVE_ENABLED=true      # Re-enable OverDrive
HOOPLA_ENABLED=true         # Re-enable Hoopla
KANOPY_ENABLED=true         # Re-enable Kanopy
```

### Step 2: Restart Backend
```bash
docker restart lsc-backend
```

### Step 3: Restart Frontend (optional)
```bash
docker restart lsc-frontend
```

### Step 4: Verify
Check the OverDrive status endpoint:
```bash
curl http://localhost/api/v1/overdrive/status
```

Should return `200 OK` with integration status, not `503 Service Unavailable`.

---

## What's Disabled

When services are disabled, users see:

- **Error 503**: "OverDrive integration is not enabled"
- **Error 503**: "Streaming services are not enabled"
- OverDrive catalog sections hidden
- Hoopla/Kanopy checkout buttons hidden
- Staff admin panels disabled

---

## Data Preservation

✅ **All data is 100% preserved:**
- User checkouts from OverDrive still in database
- Hold queues preserved
- Availability cache intact
- Patron tokens saved
- Circulation statistics retained

When re-enabled, the system will:
1. Resume syncing with OverDrive/Hoopla APIs
2. Restore user access to their existing checkouts
3. Resume hold queue processing
4. Update availability data

---

## Cost Impact

By disabling these services:
- ❌ No OverDrive API calls = reduced cost
- ❌ No Hoopla/Kanopy licensing fees = reduced cost
- ✅ All indie ebook lending still works
- ✅ Physical book lending still works
- ✅ All other integrations unchanged

---

## Troubleshooting

### Services Still Showing After Disabling

**Problem**: Features still appear even though disabled

**Solution**:
1. Hard refresh browser: `Ctrl+Shift+R` or `Cmd+Shift+R`
2. Clear browser cache
3. Verify env vars: `docker exec lsc-backend env | grep -i OVER`
4. Check logs: `docker logs lsc-backend | grep -i overdrive`

### Want to See What's Disabled

Check the backend status:
```bash
docker exec lsc-backend python3 -c "
from app.core.config import get_settings
s = get_settings()
print(f'OverDrive: {s.overdrive_enabled}')
print(f'Hoopla: {s.hoopla_enabled}')
print(f'Kanopy: {s.kanopy_enabled}')
"
```

---

## Questions?

All code changes are backward compatible. No migrations needed. No data loss. Pure feature flag disable/enable system.

To view the changes made:
- Check the files listed above in "Files Modified" section
- Changes are minimal and focused on disabling API access only
