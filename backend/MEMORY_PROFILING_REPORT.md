# Memory Profiling Report (FastAPI)

This report documents the new request-scoped memory profiling instrumentation and
how to identify endpoints that allocate excessive memory—especially catalog search,
reports, and bulk operations.

## Enable profiling

Set the following environment variables before starting the FastAPI backend:

- `ENABLE_MEMORY_PROFILING=true`
- `MEMORY_PROFILE_SAMPLE_RATE=1.0` (adjust to reduce overhead in high-traffic environments)

## Where metrics are captured

Memory deltas and peak increases are captured per request using `tracemalloc`,
aggregated per endpoint, and exposed via the admin monitoring API.

## How to read the data

Use the admin endpoint to view the highest-memory endpoints:

```
GET /api/v1/admin/monitoring/memory-usage?limit=20&min_samples=3&sort_by=avg_delta_bytes
```

The response includes:

- `top_endpoints`: largest memory allocators across all endpoints.
- `focus_endpoints`: filtered to catalog search, reports, and bulk operations
  (catalog/search routes, reports routes, and staff/bulk workflows).

## Focus areas to inspect first

The focus filter includes the following prefixes:

- Catalog/search traffic
  - `/api/v1/catalog`
  - `/api/v1/unified_search`
  - `/api/v1/indie_discovery_search`
- Reports
  - `/api/v1/reports`
  - `/api/v1/staff_reports`
  - `/api/v1/financial_reports`
  - `/api/v1/homebound_reports`
  - `/api/v1/print_notices`
- Bulk workflows
  - `/api/v1/staff`
  - `/api/v1/outreach`
  - `/api/v1/patron_segmentation`
  - `/api/v1/users`

These prefixes cover the most common high-memory and high-cardinality request
patterns (catalog search pagination, report exports, and multi-entity bulk updates).
