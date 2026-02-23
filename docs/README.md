# LSC Documentation Index

This directory contains the maintained documentation set for the current `0.1.x` codebase.

## Start here by role

### New contributor
1. [Project README](../README.md)
2. [Development setup](./development/setup.md)
3. [Architecture overview](./architecture/overview.md)
4. [Contributing](./development/CONTRIBUTING.md)

### Backend/frontend developer
- [API docs index](./api/README.md)
- [Architecture docs](./architecture/)
- [Testing guide](./development/testing.md)
- [Journey instrumentation docs](../backend/docs/README.md)

### Product/help content maintainer
- [FAQ content source (frontend)](../frontend/src/data/faq/)
- [User-facing feature docs](./features/README.md)

### Operations/on-call
- [Deployment guide](./operations/DEPLOYMENT.md)
- [Runbooks](./operations/RUNBOOKS.md)
- [Environment variables](./operations/ENVIRONMENT_VARIABLES.md)
- [Monitoring docs](./operations/monitoring/)

## Documentation quality notes

- Canonical API contract is generated from FastAPI at runtime (`/docs`, `/openapi.json`).
- Some historical docs in this repo were written for earlier scopes and may be archival/reference material rather than current runbooks.
- If a conflict exists between prose docs and executable config/code, **code wins**. Please open a docs fix PR quickly.

## Maintenance checklist

Before merging docs changes:

1. Verify commands in docs against current scripts/config.
2. Validate local markdown links.
3. Check that environment variable names match `.env.example` and `backend/app/core/config.py`.
4. Update “last reviewed” date in changed operational docs.

**Last reviewed:** 2026-02-20
