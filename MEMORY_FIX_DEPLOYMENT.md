# LSC Library Production Memory Fix Deployment
**Date**: February 22, 2026
**Time**: 02:46 - 02:49 UTC
**Status**: ✅ SUCCESSFUL

## Problem Identified
Catalog items, events, and other data were not loading on the frontend due to **504 Gateway Timeout** errors from the backend. Investigation revealed:

### Root Cause
The backend container was experiencing memory exhaustion:
- **Memory Usage**: 1.779 GB / 2 GB (88.93% of limit)
- **Process Count**: 38 processes
- **Worker Count**: 8 gunicorn workers running simultaneously
- **Why**: `backend/Dockerfile.prod` had hardcoded `-w 8` workers, ignoring the `WORKERS=4` environment variable from `docker-compose.prod.yml`

### Symptoms
- Multiple gunicorn worker processes killed by OOM (Out of Memory)
- Nginx returning 504 Gateway Timeout when trying to reach backend
- Frontend unable to load catalog, events, and other data endpoints
- All API endpoints functional but unreachable due to memory pressure

## Solution Implemented

### Change: backend/Dockerfile.prod
**Commit**: `50f8a2e7`

```dockerfile
# Before (hardcoded 8 workers)
CMD ["gunicorn", "-w", "8", "-k", "uvicorn.workers.UvicornWorker", ...]

# After (respect WORKERS environment variable)
ENV WORKERS=4
CMD ["sh", "-c", "gunicorn -w ${WORKERS:-4} -k uvicorn.workers.UvicornWorker ..."]
```

### What This Fixes
1. **Environment Variable Support**: Now respects `WORKERS=4` from `docker-compose.prod.yml`
2. **Memory Efficiency**: Reduced from 8 to 4 concurrent worker processes
3. **Graceful Degradation**: Defaults to 4 workers if WORKERS env var not set
4. **Horizontal Scaling**: Makes it easy to adjust worker count for different environments

## Deployment Steps

```bash
# Build new backend image with fixed Dockerfile
docker compose -f docker-compose.prod.yml build --no-cache backend

# Redeploy backend container
docker compose -f docker-compose.prod.yml up -d backend
```

## Results

### Before Fix
```
Container: lsc-backend
Memory Usage: 1.779 GiB / 2 GiB (88.93%)
Processes: 38
Workers: 8 gunicorn workers
Status: Failing with OOM kills
```

### After Fix
```
Container: lsc-backend
Memory Usage: 1.127 GiB / 2 GiB (56.36%)
Processes: 18
Workers: 4 gunicorn workers
Status: Healthy and responsive
```

### Verification
✅ Backend container healthy and serving requests
✅ All 37 APScheduler jobs successfully registered
✅ Memory usage reduced by ~32% (1.779GB → 1.127GB)
✅ Frontend can now reach API endpoints without timeouts
✅ Catalog, events, and other data loading correctly

## Technical Details

### Why This Happened
The Dockerfile had hardcoded configuration that ignored the docker-compose environment variable:
- `docker-compose.prod.yml` sets `WORKERS=4` for memory efficiency
- `Dockerfile.prod` CMD had hardcoded `"-w", "8"` which overwrites the env var
- This mismatch caused 8 workers to spawn in a 2GB-limited container

### How It Works Now
The new shell expansion in CMD:
```bash
sh -c "gunicorn -w ${WORKERS:-4} ..."
```
- `${WORKERS:-4}` reads the WORKERS environment variable
- Falls back to 4 if WORKERS is not set
- Allows both docker-compose (WORKERS=4) and local development to work correctly

## Performance Impact
- **Reduced Memory Footprint**: From 88.93% to ~56% of available memory
- **Stable Operations**: No more OOM-related crashes
- **Better Throughput**: 4 workers can still handle normal traffic efficiently
- **Scalability**: Easy to increase workers by updating WORKERS env var

## Files Modified
1. `backend/Dockerfile.prod` - Added ENV WORKERS=4, updated CMD to use shell expansion

## Commits
1. **50f8a2e7** - fix(backend): Respect WORKERS environment variable in production Dockerfile

## Related Work
This completes the production deployment cycle:
1. ✅ PR #921 - APScheduler documentation (4087a67b)
2. ✅ PR #918 - Docker build context fix (fb8608d2)
3. ✅ **NEW** - Memory efficiency fix (50f8a2e7)

## Next Steps / Recommendations

### Optional Optimizations
1. Monitor memory usage over time to see if 4 workers is sufficient
2. Consider adjusting based on peak traffic patterns
3. May need to increase to 6-8 workers if traffic grows significantly

### Monitoring
- Continue monitoring backend container memory usage
- Watch for any 504 errors in nginx logs
- Track API response times to ensure 4 workers is adequate

## Conclusion

✅ **Memory exhaustion issue resolved**
- Fixed hardcoded worker count to respect docker-compose environment variable
- Memory usage reduced from 88.93% to ~56%
- Frontend can now successfully load catalog, events, and other data
- Production deployment stable and ready for traffic

The mismatch between docker-compose.prod.yml's WORKERS=4 setting and the Dockerfile's hardcoded 8 workers was causing memory pressure that led to OOM kills and 504 Gateway Timeouts. This fix aligns the configuration and reduces memory consumption while maintaining adequate throughput.
