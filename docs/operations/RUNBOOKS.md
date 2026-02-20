# Operational Runbooks

Quick operational procedures for the Docker Compose deployment.

## Fast health check

```bash
docker compose ps
curl -f http://localhost:8000/health
curl -I http://localhost:8080/
```

## Service down

```bash
# inspect status + logs
docker compose ps
docker compose logs --tail=200 <service>

# restart service
docker compose restart <service>
```

Common service names: `backend`, `frontend`, `nginx`, `database`, `redis`.

## Database connectivity issue

```bash
docker compose logs --tail=200 database
docker exec -it lsc-database psql -U "${DB_USER:-lsc}" -d "${DB_NAME:-lsc_library}" -c 'SELECT 1;'
```

## Redis issue

```bash
docker compose logs --tail=200 redis
docker exec -it lsc-redis redis-cli -a "$REDIS_PASSWORD" ping
```

## Backup snapshot (manual)

```bash
mkdir -p backups
docker exec lsc-database pg_dump -U "${DB_USER:-lsc}" "${DB_NAME:-lsc_library}" > backups/lsc_$(date +%Y%m%d_%H%M%S).sql
```

## Restore snapshot (manual)

```bash
docker compose stop backend
docker exec -i lsc-database psql -U "${DB_USER:-lsc}" "${DB_NAME:-lsc_library}" < backups/<backup-file>.sql
docker compose start backend
```

## Log filtering

```bash
docker compose logs --since=1h backend | rg -i "error|exception|traceback"
```

## Tribal knowledge (on-call tips)

- `docker-compose.yml` uses localhost-bound host ports for database/redis/nginx in production-oriented defaults.
- Backend health checks use `http://localhost:8000/health` inside the container; external checks should hit nginx (`:8080`) and API directly (`:8000`) during diagnostics.
- Backend reads environment from `.env.prod`; if only `.env` is edited, changes may not apply.

**Last reviewed:** 2026-02-20
