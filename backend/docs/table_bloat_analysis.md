# Table Bloat and Dead Tuples Analysis

**Database**: littleschitt_library

## Summary

- **Tables Needing Vacuum**: 0

## Table Statistics

```
 schemaname |            table_name            | live_tuples | dead_tuples | dead_tuple_pct | last_vacuum | last_autovacuum |         last_analyze          | last_autoanalyze 
------------+----------------------------------+-------------+-------------+----------------+-------------+-----------------+-------------------------------+------------------
 public     | item_copies                      |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.429144+00 | 
 public     | funds                            |           0 |           0 |                |             |                 |                               | 
 public     | strategic_plans                  |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.43428+00  | 
 public     | holds                            |           4 |           0 |           0.00 |             |                 | 2026-02-11 21:30:16.935228+00 | 
 public     | password_history                 |           0 |           0 |                |             |                 |                               | 
 public     | tracker_authors                  |           0 |           0 |                |             |                 |                               | 
 public     | achievements                     |           0 |           0 |                |             |                 |                               | 
 public     | enrollments                      |           0 |           0 |                |             |                 |                               | 
 public     | user_follows                     |           0 |           0 |                |             |                 |                               | 
 public     | board_documents                  |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.423798+00 | 
 public     | indie_authors                    |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.427991+00 | 
 public     | strategic_metrics                |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.433361+00 | 
 public     | learning_labs                    |           0 |           0 |                |             |                 |                               | 
 public     | strategic_milestones             |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.433735+00 | 
 public     | reading_achievements             |           0 |           0 |                |             |                 |                               | 
 public     | strategic_goal_templates         |           0 |           0 |                |             |                 |                               | 
 public     | lessons                          |           0 |           0 |                |             |                 |                               | 
 public     | user_stats                       |           0 |           0 |                |             |                 |                               | 
 public     | role_required_skills             |           0 |           0 |                |             |                 |                               | 
 public     | strategic_notifications          |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.434026+00 | 
 public     | checkouts                        |           0 |           0 |                |             |                 | 2026-02-11 21:30:16.932923+00 | 
 public     | board_members                    |           0 |           0 |                |             |                 |                               | 
 public     | quiz_questions                   |           0 |           0 |                |             |                 |                               | 
 public     | indie_ebook_borrows              |           0 |           0 |                |             |                 |                               | 
 public     | knowledge_entries                |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.429679+00 | 
 public     | cohort_trainings                 |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.426115+00 | 
 public     | cohort_members                   |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.425868+00 | 
 public     | board_votes                      |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.425245+00 | 
 public     | quiz_attempts                    |           0 |           0 |                |             |                 |                               | 
 public     | purchase_orders                  |           0 |           0 |                |             |                 |                               | 
 public     | tracker_books                    |           0 |           0 |                |             |                 |                               | 
 public     | ebook_submission_reviews         |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.427029+00 | 
 public     | meeting_action_items             |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.430421+00 | 
 public     | fine_policies                    |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.427363+00 | 
 public     | role_settings                    |           0 |           0 |                |             |                 |                               | 
 public     | board_votes_cast                 |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.425496+00 | 
 public     | ai_tools                         |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.422183+00 | 
 public     | reading_stats                    |           0 |           0 |                |             |                 |                               | 
 public     | meeting_attendance               |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.430713+00 | 
 public     | reading_log_entries              |           0 |           0 |                |             |                 |                               | 
 public     | audit_scans                      |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.42301+00  | 
 public     | reading_exports                  |           0 |           0 |                |             |                 |                               | 
 public     | organization_features            |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.431105+00 | 
 public     | lesson_resources                 |           0 |           0 |                |             |                 |                               | 
 public     | role_permissions                 |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.431775+00 | 
 public     | favorites                        |           0 |           0 |                |             |                 |                               | 
 public     | courses                          |           0 |           0 |                |             |                 | 2026-02-11 21:30:16.937913+00 | 
 public     | user_skills                      |           0 |           0 |                |             |                 |                               | 
 public     | cookie_of_week                   |           0 |           0 |                |             |                 |                               | 
 public     | strategic_audit_logs             |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.432297+00 | 
 public     | cataloging_queue                 |           0 |           0 |                |             |                 |                               | 
 public     | certificates                     |           0 |           0 |                |             |                 |                               | 
 public     | indie_ebooks                     |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.428591+00 | 
 public     | inventory_audits                 |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.428877+00 | 
 public     | user_achievements                |           0 |           0 |                |             |                 |                               | 
 public     | board_meetings                   |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.424487+00 | 
 public     | strategic_comments               |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.43257+00  | 
 public     | lesson_variants                  |           0 |           0 |                |             |                 |                               | 
 public     | learning_paths                   |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.429845+00 | 
 public     | announcements                    |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.422491+00 | 
 public     | reading_programs                 |           0 |           0 |                |             |                 |                               | 
 public     | lesson_progress                  |           0 |           0 |                |             |                 |                               | 
 public     | indie_ebook_waitlist             |           0 |           0 |                |             |                 |                               | 
 public     | path_courses                     |           0 |           0 |                |             |                 |                               | 
 public     | user_preferences                 |           0 |           0 |                |             |                 |                               | 
 public     | catalog_items                    |          52 |           0 |           0.00 |             |                 | 2026-02-11 21:30:16.931303+00 | 
 public     | strategic_metric_history         |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.433139+00 | 
 public     | cohorts                          |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.426364+00 | 
 public     | lab_completions                  |           0 |           0 |                |             |                 |                               | 
 public     | strategic_goals                  |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.432873+00 | 
 public     | staff_bios                       |           0 |           0 |                |             |                 |                               | 
 public     | board_meeting_briefs             |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.424192+00 | 
 public     | path_enrollments                 |           0 |           0 |                |             |                 |                               | 
 public     | users                            |           0 |           0 |                |             |                 |                               | 
 public     | reading_logs                     |           0 |           0 |                |             |                 |                               | 
 public     | selection_list_items             |           0 |           0 |                |             |                 |                               | 
 public     | public_domain_hashes             |           0 |           0 |                |             |                 |                               | 
 public     | item_lifecycle_events            |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.429453+00 | 
 public     | board_minutes                    |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.424741+00 | 
 public     | training_announcements           |           0 |           0 |                |             |                 |                               | 
 public     | condition_changes                |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.426638+00 | 
 public     | training_announcement_dismissals |           0 |           0 |                |             |                 |                               | 
 public     | reading_lists                    |           0 |           0 |                |             |                 |                               | 
 public     | notification_queue               |           0 |           0 |                |             |                 |                               | 
 public     | notification_history             |           0 |           0 |                |             |                 |                               | 
 public     | permissions                      |           0 |           0 |                |             |                 |                               | 
 public     | weeding_candidates               |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.43463+00  | 
 public     | indie_ebook_versions             |           0 |           0 |                |             |                 |                               | 
 public     | skill_assessment_questions       |           0 |           0 |                |             |                 |                               | 
 public     | fines                            |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.427722+00 | 
 public     | events                           |           0 |           0 |                |             |                 | 2026-02-11 21:30:16.937415+00 | 
 public     | notification_preferences         |           0 |           0 |                |             |                 |                               | 
 public     | vendors                          |           0 |           0 |                |             |                 |                               | 
 public     | ernie_sightings                  |           0 |           0 |                |             |                 |                               | 
 public     | event_registrations              |           0 |           0 |                |             |                 |                               | 
 public     | alembic_version                  |           0 |           0 |                |             |                 |                               | 
 public     | agenda_items                     |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.421848+00 | 
 public     | refresh_tokens                   |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.431472+00 | 
 public     | strategic_attachments            |           0 |           0 |                |             |                 | 2026-02-11 21:31:59.432052+00 | 
 public     | skills                           |           0 |           0 |                |             |                 |                               | 
 public     | purchase_order_items             |           0 |           0 |                |             |                 |                               | 
 public     | reading_registrations            |           0 |           0 |                |             |                 |                               | 
 public     | modules                          |           0 |           0 |                |             |                 |                               | 
 public     | list_items                       |           0 |           0 |                |             |                 |                               | 
(104 rows)


```

## Table Sizes (Top 30)

```
 schemaname |       tablename       | total_size | table_size | index_size 
------------+-----------------------+------------+------------+------------
 public     | catalog_items         | 176 kB     | 8192 bytes | 168 kB
 public     | purchase_orders       | 144 kB     | 8192 bytes | 136 kB
 public     | holds                 | 104 kB     | 8192 bytes | 96 kB
 public     | indie_ebooks          | 104 kB     | 0 bytes    | 104 kB
 public     | meeting_action_items  | 96 kB      | 0 bytes    | 96 kB
 public     | users                 | 96 kB      | 8192 bytes | 88 kB
 public     | board_documents       | 88 kB      | 0 bytes    | 88 kB
 public     | item_lifecycle_events | 88 kB      | 0 bytes    | 88 kB
 public     | funds                 | 80 kB      | 8192 bytes | 72 kB
 public     | board_votes           | 72 kB      | 0 bytes    | 72 kB
 public     | weeding_candidates    | 72 kB      | 0 bytes    | 72 kB
 public     | board_minutes         | 64 kB      | 0 bytes    | 64 kB
 public     | board_meetings        | 64 kB      | 0 bytes    | 64 kB
 public     | vendors               | 64 kB      | 8192 bytes | 56 kB
 public     | meeting_attendance    | 64 kB      | 0 bytes    | 64 kB
 public     | checkouts             | 64 kB      | 0 bytes    | 64 kB
 public     | strategic_goals       | 56 kB      | 0 bytes    | 56 kB
 public     | cataloging_queue      | 56 kB      | 0 bytes    | 56 kB
 public     | item_copies           | 56 kB      | 0 bytes    | 56 kB
 public     | fines                 | 56 kB      | 0 bytes    | 56 kB
 public     | knowledge_entries     | 56 kB      | 0 bytes    | 56 kB
 public     | notification_queue    | 56 kB      | 0 bytes    | 56 kB
 public     | strategic_milestones  | 56 kB      | 0 bytes    | 56 kB
 public     | tracker_books         | 56 kB      | 0 bytes    | 56 kB
 public     | indie_authors         | 56 kB      | 0 bytes    | 56 kB
 public     | certificates          | 48 kB      | 0 bytes    | 48 kB
 public     | notification_history  | 48 kB      | 0 bytes    | 48 kB
 public     | path_courses          | 48 kB      | 0 bytes    | 48 kB
 public     | agenda_items          | 48 kB      | 0 bytes    | 48 kB
 public     | ai_tools              | 48 kB      | 0 bytes    | 48 kB
(30 rows)


```

## Recommendations

### Immediate Actions

✅ No immediate action needed - tables are healthy!

### Maintenance Script

See `migrations/vacuum_maintenance.sql` for generated VACUUM commands.
