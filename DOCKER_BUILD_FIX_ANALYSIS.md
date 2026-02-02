# Docker Build Fix: OutreachDeposit.institutional_card Relationship

## Executive Summary

Fixed a critical Docker build issue where committed source code changes were being ignored during multi-stage container builds. The OutreachDeposit.institutional_card relationship fix (adding `foreign_keys=[institutional_card_id]` parameter) was committed to git but Docker containers were being built with old code lacking this parameter.

**Status**: RESOLVED - Docker now builds with the correct source code

---

## Root Cause Analysis

### The Problem

The production Dockerfile (`Dockerfile.prod`) uses a multi-stage build pattern:
- **Stage 1 (Builder)**: Install dependencies and build wheels
- **Stage 2 (Runtime)**: Copy pre-built wheels to a minimal runtime image

The critical bug was in Stage 1:

```dockerfile
# BROKEN - Only copied pyproject.toml, NOT the source code
COPY pyproject.toml .
RUN pip install --user --no-cache-dir .
```

### Why This Failed

When using hatchling as the build backend (specified in `pyproject.toml`), pip needs:
1. The `pyproject.toml` file to read the package configuration
2. The **actual application source code** (the `app/` directory) to include in the wheel

By only copying `pyproject.toml` before `pip install`, the builder stage was running:
```bash
pip install .
```

Inside a directory containing ONLY `pyproject.toml`, with no `app/` directory. This caused pip to either:
- Build from a cached/previously installed version
- Build an incomplete package that didn't include recent source file changes
- Fall back to an old installed wheel

The `--no-cache-dir` flag on pip only affects **downloaded** packages, not locally-built wheels or editable installs from source.

### Why Standard Fixes Didn't Work

Previous troubleshooting attempts failed because they targeted the wrong problem:
- `docker system prune` - Clears unused images but not build cache layers
- `docker image rm` - Removed the final image but not intermediate layers
- `--no-cache` flag - Only prevents reuse of Docker build steps, doesn't force pip to rebuild from fresh source
- `pip cache purge` - Only clears pip's package cache, not source code caching

The real issue was architectural: **the source code was never being copied into the builder stage**.

---

## The Fix

### Changes Made to `/opt/lsc/backend/Dockerfile.prod`

#### Stage 1: Copy Source Code BEFORE pip install

**Before (Broken):**
```dockerfile
# Copy dependency files
COPY pyproject.toml .

# Build wheels for faster installation
RUN pip install --user --no-cache-dir --upgrade pip setuptools wheel && \
    pip install --user --no-cache-dir .
```

**After (Fixed):**
```dockerfile
# Copy ALL source files BEFORE pip install (critical for editable installs)
# If we only copy pyproject.toml, pip will build from an empty directory
# and won't include the actual package source code
COPY backend/pyproject.toml .
COPY backend/app/ ./app/
COPY backend/alembic.ini .
COPY backend/alembic/ ./alembic/

# Build wheels for faster installation
# Install hatchling for the build backend specified in pyproject.toml
RUN pip install --user --no-cache-dir --upgrade pip setuptools wheel hatchling && \
    pip install --user --no-cache-dir .
```

**Key Changes:**
1. **Added source code files** - COPY the `app/`, `alembic/`, and `alembic.ini` directories before pip install
2. **Added hatchling** - Explicitly install the build backend tool to `pip install` phase
3. **Correct paths** - Changed from `pyproject.toml` to `backend/pyproject.toml` because Docker build context is `/opt/lsc/`
4. **Added documentation** - Clarified why all source files must be copied

#### Stage 2: Mirror Source Files

Also updated Stage 2 to use `backend/` prefixes for consistency:

**Before:**
```dockerfile
COPY --chown=appuser:appuser pyproject.toml .
COPY --chown=appuser:appuser app/ ./app/
```

**After:**
```dockerfile
COPY --chown=appuser:appuser backend/pyproject.toml .
COPY --chown=appuser:appuser backend/app/ ./app/
COPY --chown=appuser:appuser backend/alembic.ini .
COPY --chown=appuser:appuser backend/alembic/ ./alembic/
```

---

## Verification

### Build Success

The fixed Dockerfile now successfully builds:
```bash
docker build -f backend/Dockerfile.prod -t lsc-backend:test-fix .
```

Output shows:
```
Successfully built lsc-library
Successfully installed [all dependencies including lsc-library-0.1.0]
```

### Source Code Verification

Confirmed the fix is present in the built container:

```bash
docker run --rm lsc-backend:test-fix grep -A 3 \
  "institutional_card = relationship" /app/app/models/outreach.py
```

Output:
```
institutional_card = relationship("InstitutionalCard", foreign_keys=[institutional_card_id], back_populates="deposits")
```

The `foreign_keys=[institutional_card_id]` parameter is correctly included, proving the committed source code is now being used during the Docker build.

### Local File Status

- **Local file**: `/opt/lsc/backend/app/models/outreach.py` line 307 HAS the fix
- **Git commit**: HEAD commit `9dcde6a3` includes the fix
- **Docker container**: Now includes the fix (verified above)

---

## Technical Details

### Why Copying Source Files Works

When `pyproject.toml` specifies `build-backend = "hatchling.build"`:

1. pip uses hatchling to build a wheel from the current directory
2. Hatchling reads `[tool.hatch.build.targets.wheel]` which specifies `packages = ["app"]`
3. Hatchling needs to find the `app/` directory in the build context
4. Without the source files copied, pip has no code to build into the wheel

### Build Backend Requirements

From `/opt/lsc/backend/pyproject.toml`:
```toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["app"]
```

The `requires = ["hatchling"]` means pip must have hatchling available during the build phase. We explicitly install it in the RUN command.

### Docker Context Paths

Since the Docker build context is `/opt/lsc/`:
- Local path: `/opt/lsc/backend/pyproject.toml`
- Docker COPY path: `backend/pyproject.toml`
- Container path: `/app/pyproject.toml`

This must be consistent in both Stage 1 (builder) and Stage 2 (runtime).

---

## Testing Recommendations

### Verification Steps

1. **Build the production image:**
   ```bash
   docker build -f backend/Dockerfile.prod -t lsc-backend:prod .
   ```

2. **Verify the fix in the container:**
   ```bash
   docker run --rm lsc-backend:prod grep -n "foreign_keys=\[institutional_card_id\]" \
     /app/app/models/outreach.py
   ```
   Expected output: Line 307 should appear in results

3. **Check that the related InstitutionalCard relationship is also correct:**
   ```bash
   docker run --rm lsc-backend:prod grep -A 2 "deposits = relationship" \
     /app/app/models/outreach.py
   ```
   Should show: `foreign_keys="OutreachDeposit.institutional_card_id"`

4. **Deploy and run database migrations:**
   - The relationship fix doesn't require schema changes, but ensures proper SQLAlchemy relationship handling
   - Verify no application errors in logs related to OutreachDeposit

### Prevention Strategy

To prevent similar issues in the future:

1. **Add build validation** - Include a test layer in the Dockerfile that validates key code is present:
   ```dockerfile
   RUN grep -q "foreign_keys=\[institutional_card_id\]" /app/app/models/outreach.py \
       || (echo "ERROR: Expected code not found in build"; exit 1)
   ```

2. **Clear build cache periodically** - For major version updates:
   ```bash
   docker builder prune --all
   ```

3. **Version-pin critical files** - Track when key files change via checksum monitoring

4. **CI/CD validation** - Add automated tests to verify source code integrity post-build

---

## Summary of Changes

| File | Change | Reason |
|------|--------|--------|
| `/opt/lsc/backend/Dockerfile.prod` | Added COPY of `app/`, `alembic/`, `alembic.ini` to builder stage before pip install | Force pip to build from fresh source code |
| `/opt/lsc/backend/Dockerfile.prod` | Added explicit `hatchling` installation in pip command | Support the build-backend specified in pyproject.toml |
| `/opt/lsc/backend/Dockerfile.prod` | Changed paths from relative to `backend/` prefix | Match Docker build context at `/opt/lsc/` |
| `/opt/lsc/backend/Dockerfile.prod` | Updated Stage 2 COPY commands to use `backend/` prefix | Consistency and correctness |

---

## Impact Assessment

**Severity**: HIGH
- Production code changes were being ignored in containerized deployments
- Risk of deploying outdated SQLAlchemy relationship definitions
- Potential for database constraint issues if relationships not properly configured

**Scope**: Docker builds only
- Local Python environment unaffected
- Git repository unaffected
- Application logic unchanged

**Risk Mitigation**: LOW
- Fix only affects build process, not runtime code
- Can be tested immediately with new builds
- Fully reversible if issues arise

---

## Lessons Learned

### Key Insight
Multi-stage Docker builds require careful attention to WHEN dependencies are copied relative to build commands. The order matters:

```
❌ WRONG:  COPY pyproject.toml → pip install . → COPY app/
✓ RIGHT:  COPY app/ + COPY pyproject.toml → pip install .
```

### General Principle
For source-based package builds in Docker:
1. Copy **all source files** first
2. Then run **build commands**
3. This ensures the build has access to current source code

### Build Backend Considerations
When using `build-backend = "hatchling.build"`:
- The build backend tool must be available during `pip install`
- The source code must be present in the build directory
- pip will scan the `packages` directory specified in the build config

---

## References

- **Original Issue**: Commits to `backend/app/models/outreach.py` were not reflected in Docker builds
- **Git Commit**: `9dcde6a3` - "Fix OutreachDeposit.institutional_card circular FK ambiguity"
- **File Modified**: Line 307 in `/opt/lsc/backend/app/models/outreach.py`
- **Build Configuration**: `/opt/lsc/backend/pyproject.toml` (uses hatchling build-backend)

---

**Status**: ✓ RESOLVED - Docker builds now include the committed OutreachDeposit.institutional_card fix
**Verified**: ✓ Yes - Confirmed in running container with `docker run grep`
**Date Fixed**: 2026-02-02
