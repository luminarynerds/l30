# API Documentation

This is the API documentation entry point for LSC.

## Source of truth

The **authoritative API reference** is FastAPI-generated OpenAPI:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

Static markdown in this folder provides orientation and domain context, but endpoint-level details are best validated in generated OpenAPI.

## Coverage map

Current API domains are registered in `backend/app/api/v1/registry.py` and include:

- Authentication/authorization
- Catalog and circulation
- Staff operations
- Learning systems
- Events/outreach
- Reporting/admin analytics
- Integrations (e.g. Palace Project/RFID/streaming)
- Facilities, computers, and user content

Use these docs as jumping-off points:

- [Overview](./overview.md)
- [Authentication](./authentication.md)
- [Catalog](./catalog.md)
- [Circulation](./circulation.md)
- [Staff](./staff.md)
- [Schemas](./schemas.md)

## Completeness expectations

For any new endpoint PR:

1. Endpoint appears in OpenAPI (`/docs`).
2. Request/response schema is typed and visible in OpenAPI.
3. Auth/permission behavior is explicit (401/403, required roles/scopes).
4. At least one request example exists (OpenAPI example or markdown snippet).
5. Any environment dependency is documented in [operations env docs](../operations/ENVIRONMENT_VARIABLES.md).

## Quick verification commands

```bash
# Confirm routers are wired
rg "register_.*routers" backend/app/api/v1/registry.py

# Run backend and inspect generated contract
curl -s http://localhost:8000/openapi.json | jq '.paths | keys | length'
```

**Last reviewed:** 2026-02-20
