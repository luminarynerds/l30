---
active: true
iteration: 1
max_iterations: 25
completion_promise: "DATABASE CLEANUP COMPLETE"
started_at: "2026-02-11T21:35:11Z"
---

Perform comprehensive database investigation and cleanup for LSC. Tasks: 1) Find and document N+1 query patterns in all 209 services, 2) Detect orphaned records (FKs pointing to non-existent parents), 3) Analyze table bloat and dead tuples, 4) Find unused columns referenced nowhere in code, 5) Check for missing indexes on frequently queried columns (non-FK). Generate detailed reports with SQL fixes for each issue. Output <promise>DATABASE CLEANUP COMPLETE</promise> when all 5 investigations are done with reports and SQL scripts ready.
