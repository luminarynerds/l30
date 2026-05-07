<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Docker Memory Rightsizing Proposal

**Date:** 2026-04-26
**Status:** PROPOSAL -- not yet applied
**Risk:** Low (all proposed limits are 25-100x current usage)

## Current State (measured 2026-04-26)

| Container     | Memory Limit | Reservation | Actual Usage | Utilization |
|---------------|-------------|-------------|-------------|-------------|
| l30-database  | 1G          | 256M        | 250.8 MiB   | 24.5%       |
| l30-backend   | 2.5G        | 512M        | 781.7 MiB   | 30.5%       |
| l30-redis     | 256M        | 64M         | 4.4 MiB     | 1.7%        |
| l30-frontend  | 128M        | 64M         | 5.1 MiB     | 4.0%        |
| l30-nginx     | 128M        | 64M         | 5.4 MiB     | 4.3%        |

**Host:** 15.6 GB total, 5.5 GB used, 10 GB available

**Note:** The dev compose (docker-compose.yml) frontend and nginx are already
at 128M. The production compose (docker-compose.prod.yml) has them at 512M.

## Redis Details

- `maxmemory` set to **1 GB** in prod command, **200 MB** in dev command
- Actual usage: **1.36 MB** (4 keys total)
- Container limit (prod): 512M, container limit (dev): 256M
- The `maxmemory` in prod (1 GB) **exceeds** the container memory limit (512M),
  which means Redis would be OOM-killed before it reaches its own maxmemory.
  This is a configuration bug.

Keys in Redis:
- `l30:stats:library-numbers` -- cached stats
- `l30:stats:library-numbers:stale` -- stale marker
- `LIMITS:LIMITER/...` -- rate limiting
- `ping` -- **spurious key from healthcheck** (value: 74343, see below)

## Redis Healthcheck Bug

The current healthcheck runs:

    redis-cli ... --raw incr ping

This **writes** to Redis every 10 seconds, incrementing a counter. The `ping`
key is at 74,343 (~8.6 days of writes). This is wrong for a healthcheck:

- Generates unnecessary AOF writes (disk I/O)
- Pollutes keyspace with a non-application key
- Could theoretically interfere with maxmemory eviction

Fix: replace `incr ping` with `ping` (the Redis PING command returns PONG
on success, which is the standard healthcheck approach).

## Proposed Changes

### 1. Production compose (docker-compose.prod.yml)

**Redis service:**

```yaml
# BEFORE
command: ["sh", "-c", "redis-server --appendonly yes --maxmemory 1gb --maxmemory-policy allkeys-lru --requirepass $$REDIS_PASSWORD --protected-mode yes"]
# AFTER
command: ["sh", "-c", "redis-server --appendonly yes --maxmemory 128mb --maxmemory-policy allkeys-lru --requirepass $$REDIS_PASSWORD --protected-mode yes"]
```

```yaml
# BEFORE
deploy:
  resources:
    limits:
      memory: 512M
    reservations:
      memory: 256M
# AFTER
deploy:
  resources:
    limits:
      memory: 192M
    reservations:
      memory: 64M
```

Rationale: 128 MB maxmemory is ~94x current usage. Container limit at 192M
gives Redis 64 MB overhead above maxmemory for AOF rewrite buffers, Lua VM,
and connection overhead. The previous config had maxmemory (1 GB) exceeding
the container limit (512 MB), which was a latent OOM risk.

**Redis healthcheck (both files):**

```yaml
# BEFORE
test: ["CMD-SHELL", "redis-cli -a $$REDIS_PASSWORD --no-auth-warning --raw incr ping"]
# AFTER
test: ["CMD-SHELL", "redis-cli -a $$REDIS_PASSWORD --no-auth-warning ping"]
```

After applying, delete the spurious key:

    docker exec l30-redis redis-cli -a $REDIS_PASSWORD --no-auth-warning DEL ping

**Frontend service (prod only -- dev is already at 128M):**

```yaml
# BEFORE
deploy:
  resources:
    limits:
      memory: 512M
    reservations:
      memory: 256M
# AFTER
deploy:
  resources:
    limits:
      memory: 128M
    reservations:
      memory: 64M
```

Rationale: frontend is nginx serving static files. 5 MB actual usage. 128 MB
is 25x headroom. Dev compose already uses these values.

**Nginx service (prod only -- dev is already at 128M):**

```yaml
# BEFORE
deploy:
  resources:
    limits:
      memory: 512M
    reservations:
      memory: 256M
# AFTER
deploy:
  resources:
    limits:
      memory: 128M
    reservations:
      memory: 64M
```

Rationale: same reasoning as frontend. Nginx reverse proxy using 5.4 MB.
Dev compose already uses these values.

### 2. Dev compose (docker-compose.yml)

**Redis service:**

```yaml
# BEFORE
command: ["sh", "-c", "redis-server --appendonly yes --maxmemory 200mb --maxmemory-policy allkeys-lru --requirepass $$REDIS_PASSWORD"]
# AFTER
command: ["sh", "-c", "redis-server --appendonly yes --maxmemory 128mb --maxmemory-policy allkeys-lru --requirepass $$REDIS_PASSWORD"]
```

Rationale: align with prod. 128 MB is still massive overkill for current usage.

**Redis healthcheck:** same `incr ping` -> `ping` fix as prod.

### 3. NOT changing (and why)

| Container    | Why left alone |
|-------------|----------------|
| l30-database | 250 MB / 1 GB (25%) is reasonable for Postgres with shared_buffers=256MB |
| l30-backend  | 781 MB / 2.5 GB (31%) -- Python/FastAPI with ML embeddings needs headroom |

## Total Memory Freed (prod)

| Container   | Before (limit) | After (limit) | Saved   |
|-------------|----------------|---------------|---------|
| Redis       | 512M           | 192M          | 320M    |
| Frontend    | 512M           | 128M          | 384M    |
| Nginx       | 512M           | 128M          | 384M    |
| **Total**   |                |               | **1,088M** |

~1 GB of memory limits freed, available for other containers on the host.

## How to Apply

These changes require container recreation (not just a restart). Schedule
during a maintenance window:

```bash
cd /opt/l30
# Edit the compose files with the changes above, then:
docker compose -f docker-compose.prod.yml up -d redis frontend nginx
# Delete the spurious ping key:
docker exec l30-redis redis-cli -a $REDIS_PASSWORD --no-auth-warning DEL ping
```

Expected downtime: ~10-30 seconds per container during recreation.
