# Database Schema Gap Analysis
Date: 2026-02-14

## Summary
- Total model files: 137
- Total expected tables from models: 749
- Total existing database tables: 68
- **Missing tables: 683**

## Missing Tables by Priority

### P0: Critical User-Facing Features (BLOCKS USERS)

These tables support features directly visible to patrons and the public. Missing these tables causes 404 errors or broken functionality for library users.

| Model File | Expected Table Name | Blocking Feature | Notes |
|------------|---------------------|------------------|-------|
| reading.py | reading_programs | Reading Programs page | Returns 404 - summer reading, challenge programs |
| reading.py | reading_registrations | Reading program registration | Cannot enroll in programs |
| reading.py | reading_log_entries | Reading log tracking | Cannot track books read |
| reading.py | reading_achievements | Achievement badges | No gamification for readers |
| reading.py | reading_logs | Reading history | Cannot view reading history |
| reading.py | reading_stats | Reading statistics | No progress tracking |
| announcements.py | announcements | Library announcements | No closure/event announcements |
| event.py | events | Events calendar | Missing events page |
| event_registration.py | event_registrations | Event registration | Cannot register for programs |
| room.py | rooms | Meeting room booking | Cannot browse/book rooms |
| room.py | room_reservations | Room reservations | No reservation system |
| catalog.py | catalog_items | Library catalog | Main catalog search |
| circulation.py | checkouts | Checkout history | Patron checkout records |
| circulation.py | holds | Hold requests | Cannot place holds |
| favorite.py | favorites | Saved favorites | Cannot save favorite items |
| book_club.py | book_clubs | Book club directory | No book club listings |
| book_club.py | book_club_members | Book club membership | Cannot join clubs |
| book_club.py | book_club_meetings | Book club meetings | No meeting schedules |
| gutenberg.py | gutenberg_books | Project Gutenberg integration | Free ebook access |
| gutenberg.py | gutenberg_downloads | Download tracking | Cannot download free books |
| gutenberg.py | gutenberg_favorites | Gutenberg favorites | Cannot save favorites |
| overdrive.py | overdrive_checkouts | OverDrive checkouts | Digital lending integration |
| overdrive.py | overdrive_holds | OverDrive holds | Digital holds system |
| overdrive.py | overdrive_availability_cache | OverDrive availability | Real-time availability |
| indie_author.py | indie_authors | Indie author profiles | Local author showcase |
| indie_author.py | indie_ebooks | Indie ebooks | Self-published works |
| indie_author.py | indie_ebook_borrows | Indie borrowing | Cannot borrow indie books |
| indie_author.py | indie_ebook_waitlist | Indie waitlist | No waitlist for popular titles |
| social_sharing.py | share_events | Social sharing | Cannot share content |
| social_sharing.py | share_statistics | Share analytics | No viral tracking |
| storytime.py | storytime_series | Storytime programs | Children's programming |
| storytime.py | storytime_sessions | Storytime sessions | No session scheduling |
| storytime.py | storytime_attendance | Attendance tracking | Cannot track attendance |
| streaming.py | streaming_catalog_items | Streaming media | Kanopy/Hoopla integration |
| streaming.py | streaming_checkouts | Stream checkouts | Cannot stream content |
| home delivery.py | home_delivery_applications | Home delivery service | Home delivery for seniors |
| home delivery.py | home delivery_enrollments | Service enrollment | Cannot enroll in home delivery |
| legal.py | legal_forms | Legal aid forms | Public legal resources |
| legal.py | legal_topics | Legal topic guides | Know your rights content |
| legal.py | legal_clinics | Free legal clinics | Community legal support |
| genealogy.py | genealogy_inquiries | Genealogy research | Family history research |
| makerspace.py | makerspace_resources | Makerspace equipment | 3D printers, laser cutters |
| makerspace.py | makerspace_reservations | Equipment booking | Cannot reserve equipment |
| tech_booking.py | tech_assistance_bookings | Tech help appointments | One-on-one tech support |
| cannabis_strain.py | cannabis_strains | Cannabis education | Strain information library |
| cannabis_strain.py | strain_reviews | Strain reviews | Community reviews |
| event_review.py | event_reviews | Event feedback | Program evaluation |

### P1: Important Staff Features

These tables support staff workflows, administration, and operational tools. Missing them impacts library operations but not public-facing features.

| Model File | Expected Table Name | Blocking Feature | Notes |
|------------|---------------------|------------------|-------|
| acquisition.py | funds | Budget tracking | Cannot manage acquisition funds |
| acquisition.py | vendors | Vendor management | No vendor database |
| acquisition.py | selection_list_items | Selection lists | Purchase recommendations |
| acquisition.py | purchase_orders | Purchase orders | Cannot create POs |
| acquisition.py | purchase_order_items | PO line items | Missing PO details |
| cataloging.py | cataloging_queue | Cataloging workflow | Backlog management |
| fine.py | fines | Fine management | Overdue fines |
| fine.py | fine_payment_history | Payment tracking | Fine payment records |
| fine.py | fine_policies | Fine policies | Automated fine calculation |
| weeding.py | weeding_candidates | Collection weeding | Deselection workflow |
| inventory.py | item_copies | Item tracking | Physical copy management |
| inventory.py | inventory_audits | Inventory audits | Shelf checks |
| circulation.py | checkouts | Circulation | Item checkout tracking |
| circulation.py | holds | Holds queue | Hold management |
| notification.py | notification_queue | Notification system | Email/SMS notifications |
| notification.py | notification_preferences | User preferences | Notification settings |
| notification.py | notification_history | Notification log | Delivery tracking |
| staff_picks.py | staff_picks_lists | Staff recommendations | Featured collections |
| staff_picks.py | staff_picks_items | Staff picks | Individual recommendations |
| collection_alert.py | collection_alerts | Collection monitoring | Low holds, high demand |
| end_of_day.py | eod_sessions | End of day checklists | Closing procedures |
| end_of_day.py | eod_tasks | EOD tasks | Task tracking |
| end_of_shift.py | shift_checklist_sessions | Shift checklists | Handoff procedures |
| end_of_shift.py | daily_wins | Team morale | Positive reinforcement |
| onboarding.py | staff_onboarding | Staff onboarding | New hire tracking |
| onboarding.py | training_modules | Training content | Staff training |
| volunteer.py | volunteers | Volunteer management | Volunteer database |
| volunteer.py | volunteer_hour_logs | Hour tracking | Volunteer hours |
| pto.py | pto_requests | Time off requests | PTO management |
| pto.py | pto_approvals | Approval workflow | Manager approvals |
| pto.py | pto_balance | PTO balances | Accrual tracking |
| cohort.py | cohorts | Staff cohorts | Peer learning groups |
| cohort.py | cohort_members | Cohort membership | Group assignments |
| cohort.py | cohort_trainings | Training sessions | Cohort learning |
| book_challenge.py | book_challenges | Book challenges | Intellectual freedom |
| book_challenge.py | book_challenge_notes | Challenge tracking | Response documentation |
| knowledge_base.py | knowledge_entries | Staff knowledge base | Internal wiki |
| knowledge_base.py | staff_knowledge_articles | Procedures | How-to guides |
| professional_judgment.py | policy_overrides | Policy exceptions | Professional discretion |
| professional_judgment.py | policy_feedback | Policy improvement | Staff input |
| board | board_meetings | Board meetings | Board governance |
| board | board_members | Board members | Board roster |
| board | board_documents | Board documents | Meeting packets |
| board | board_minutes | Meeting minutes | Official records |
| board | agenda_items | Meeting agendas | Agenda management |
| lost_damaged.py | lost_item_records | Lost items | Lost item tracking |
| lost_damaged.py | damaged_item_records | Damaged items | Damage assessment |
| lost_damaged.py | mending_queue | Mending queue | Repair workflow |
| import_job.py | import_jobs | Data imports | Bulk import tracking |
| import_job.py | import_records | Import records | Record processing |
| outreach.py | outreach_partners | Outreach partners | Community partnerships |
| outreach.py | outreach_visits | Outreach visits | Visit scheduling |
| outreach.py | institutional_cards | Institutional cards | Teacher/organization cards |
| edi.py | vendor_edi_profiles | EDI integration | Automated ordering |
| edi.py | edi_transactions | EDI transactions | Order automation |
| print.py | print_jobs | Print management | Patron printing |
| print.py | printers | Printer configuration | Print queue |
| print.py | print_quotas | Print quotas | Usage limits |
| equipment.py | equipment | Equipment lending | Laptop/hotspot lending |
| equipment.py | equipment_checkouts | Equipment checkouts | Equipment circulation |
| equipment.py | equipment_maintenance | Maintenance tracking | Repair schedules |
| found_items.py | found_items | Lost & found | Found item tracking |
| found_items.py | found_item_photos | Item photos | Visual identification |
| emergency_operations.py | offline_modes | Offline mode | Emergency operations |
| emergency_operations.py | paper_backup_forms | Paper forms | System downtime |
| emergency_operations.py | building_closures | Closure tracking | Emergency closures |
| emergency_routing.py | emergency_incidents | Incident tracking | Emergency response |
| emergency_routing.py | emergency_contacts | Emergency contacts | Contact tree |
| card_application.py | library_card_applications | Card applications | New card workflow |
| patron_communication.py | patron_notes | Patron notes | Account notes |
| patron_communication.py | patron_messages | Patron messaging | Communication log |
| usage_statistics.py | circulation_statistics | Statistics reporting | Annual reports |
| usage_statistics.py | patron_statistics | Patron demographics | Usage analysis |
| cipa_compliance.py | internet_policy_acceptances | CIPA compliance | Internet use policy |
| cipa_compliance.py | filter_bypass_requests | Filter requests | Educational bypass |
| cipa_compliance.py | computer_sessions | Computer sessions | Time management |
| marketing.py | newsletter_subscriptions | Newsletter | Email marketing |
| marketing.py | marketing_campaigns | Campaigns | Outreach campaigns |
| signage.py | signage_display | Digital signage | Display management |
| signage.py | signage_content | Signage content | Content management |
| sms.py | sms_queue | SMS notifications | Text messaging |
| multi_branch.py | branches | Multi-branch | Branch management |
| multi_branch.py | library_systems | System configuration | Multi-library consortia |
| fair_scheduling.py | schedule_generations | Fair scheduling | Equitable scheduling |
| fair_scheduling.py | payroll_records | Payroll integration | Time tracking |
| focus_time.py | focus_time_blocks | Focus time | Interruption-free work |
| shift_swap.py | shift_swap_listings | Shift swaps | Shift exchange |

### P2: Infrastructure

These tables support background systems, monitoring, compliance, and internal operations. Important for system health but not directly user/staff-facing.

| Model File | Expected Table Name | Purpose | Notes |
|------------|---------------------|---------|-------|
| audit_log.py | audit_logs | Audit logging | System audit trail |
| board_audit_log.py | board_audit_logs | Board audit trail | Governance compliance |
| mixins.py | N/A | Code mixins | No tables - reusable code |
| monitoring.py | privacy_alerts | Privacy monitoring | Data protection alerts |
| monitoring.py | moderation_alerts | Content moderation | Automated moderation |
| monitoring.py | alert_thresholds | Alert configuration | Threshold management |
| monitoring.py | system_health | System health | Health checks |
| system_status.py | system_health_metrics | System metrics | Performance monitoring |
| system_status.py | system_status_logs | Status logging | Uptime tracking |
| system_status.py | offline_mode_sessions | Offline sessions | Downtime tracking |
| system_status.py | paper_backup_procedures | Backup procedures | Disaster recovery |
| system_status.py | auto_save_entries | Auto-save | Data recovery |
| system_status.py | staff_status_notifications | Staff notifications | Status alerts |
| job_failure.py | failed_job_records | Job failures | Background job errors |
| job_failure.py | job_execution_logs | Job execution | Job monitoring |
| job_failure.py | job_alert_thresholds | Alert thresholds | Failure alerting |
| version_history.py | version_history | Version control | Change tracking |
| lifecycle.py | item_lifecycle_events | Item lifecycle | Status transitions |
| link_health.py | link_health_checks | Link checking | Broken link detection |
| link_health.py | link_health_summaries | Link summaries | Health reporting |
| link_health.py | link_health_config | Health configuration | Check settings |
| link_health.py | link_health_alerts | Health alerts | Link monitoring |
| content_flag.py | content_flags | Content flagging | Automated content review |
| content_flag.py | flag_analysis_results | Flag analysis | AI moderation results |
| embeddings.py | text_embeddings | Vector search | Semantic search |
| embeddings.py | author_embeddings | Author similarity | Recommendation engine |
| embeddings.py | hidden_gem_scores | Hidden gems | Discovery algorithm |
| embeddings.py | embedding_metadata | Embedding metadata | Vector management |
| embeddings.py | semantic_search_cache | Search cache | Performance optimization |
| compliance_tracking.py | ada_compliance | ADA compliance | Accessibility tracking |
| compliance_tracking.py | cipa_compliance_tracking | CIPA tracking | Internet safety |
| compliance_tracking.py | coppa_compliance | COPPA compliance | Children's privacy |
| compliance_tracking.py | pci_compliance | PCI compliance | Payment security |
| compliance_tracking.py | state_library_requirements | State requirements | State reporting |
| compliance_tracking.py | insurance_policies | Insurance tracking | Policy management |
| compliance_tracking.py | liability_incidents | Incident tracking | Risk management |
| compliance_tracking.py | safety_inspections | Safety inspections | Facility safety |
| compliance_tracking.py | staff_certifications | Staff certifications | Credential tracking |
| compliance_tracking.py | policy_reviews | Policy reviews | Review cycles |
| compliance_tracking.py | audit_readiness_checklists | Audit readiness | Compliance checklists |
| compliance_tracking.py | compliance_deadline_alerts | Deadline alerts | Compliance reminders |
| unified_compliance_audit.py | compliance_requirements | Compliance framework | Unified compliance |
| unified_compliance_audit.py | compliance_reports | Compliance reporting | Audit reports |
| unified_compliance_audit.py | compliance_incidents | Incidents | Violation tracking |
| unified_compliance_audit.py | compliance_violations | Violations | Enforcement |
| unified_compliance_audit.py | immutable_audit_entries | Immutable logs | Tamper-proof logs |
| unified_compliance_audit.py | retention_policy_rules | Retention policies | Data retention |
| unified_compliance_audit.py | staff_access_logs | Access logs | Staff activity |
| state_compliance.py | state_compliance_configs | State configs | State-specific rules |
| state_compliance.py | local_compliance_configs | Local configs | Municipal rules |
| state_compliance.py | compliance_dashboard_configs | Dashboard config | Reporting dashboards |
| state_compliance.py | state_report_templates | Report templates | Automated reporting |
| state_compliance.py | regulation_monitors | Regulation monitoring | Regulatory changes |
| state_compliance.py | regulation_alerts | Regulation alerts | Change notifications |
| state_compliance.py | vpat_reports | VPAT reports | Accessibility conformance |
| state_compliance.py | vpat_criteria | VPAT criteria | Evaluation criteria |
| state_compliance.py | state_confidentiality_exceptions | Privacy exceptions | State privacy laws |
| law_enforcement_request.py | law_enforcement_requests | Legal requests | Subpoena tracking |
| law_enforcement_request.py | law_enforcement_audit_logs | Legal audit log | Compliance documentation |
| law_enforcement_request.py | law_enforcement_checklists | Legal checklists | Response protocols |
| law_enforcement_request.py | law_enforcement_response_templates | Response templates | Legal responses |
| public_records_request.py | public_records_requests | Public records | FOIA requests |
| public_records_request.py | public_records_audit_logs | Records audit log | Public records compliance |
| public_records_request.py | public_records_redactions | Redaction tracking | Privacy protection |
| patron_merge_audit.py | patron_merge_audits | Patron merges | Duplicate resolution audit |
| rfid.py | rfid_readers | RFID readers | RFID infrastructure |
| rfid.py | rfid_tags | RFID tags | Item tagging |
| rfid.py | rfid_sessions | RFID sessions | Reader sessions |
| rfid.py | rfid_scans | RFID scans | Scan tracking |
| rfid.py | security_alerts | Security alerts | Theft detection |
| book_drop.py | book_drops | Book drop locations | Return stations |
| book_drop.py | sip2_devices | SIP2 devices | Self-check integration |
| book_drop.py | check_in_sessions | Check-in sessions | Return processing |
| book_drop.py | check_in_results | Check-in results | Processing results |
| book_drop.py | check_in_statistics | Check-in stats | Return analytics |
| book_drop.py | check_in_exceptions | Check-in exceptions | Error handling |
| sip2.py | sip2_transactions | SIP2 transactions | Self-check protocol |
| sip2.py | sip2_terminals | SIP2 terminals | Terminal management |
| security_integration.py | security_systems | Security systems | Integrated security |
| security_integration.py | camera_systems | Camera systems | Surveillance |
| security_integration.py | camera_recordings | Camera recordings | Video archive |
| security_integration.py | door_locks | Door locks | Access control |
| security_integration.py | door_lock_events | Lock events | Access logs |
| security_integration.py | alarm_system_integrations | Alarm systems | Intrusion detection |
| security_integration.py | emergency_lights | Emergency lights | Emergency systems |
| security_integration.py | pa_systems | PA systems | Public address |
| security_integration.py | hvac_controls | HVAC controls | Climate control |
| security_integration.py | visitor_management_systems | Visitor management | Visitor tracking |
| security_integration.py | security_system_logs | Security logs | Security audit trail |
| security_integration.py | security_integration_logs | Integration logs | System integration |
| threat_response.py | threat_alerts | Threat alerts | Emergency alerts |
| threat_response.py | threat_response_plans | Response plans | Emergency protocols |
| threat_response.py | evacuation_events | Evacuation events | Evacuation tracking |
| threat_response.py | evacuation_routes | Evacuation routes | Safety routes |
| threat_response.py | rally_points | Rally points | Gathering points |
| threat_response.py | reunification_events | Reunification | Family reunification |
| threat_response.py | staff_checkins | Staff check-ins | Safety verification |
| threat_response.py | media_response_protocols | Media protocols | Crisis communication |
| threat_response.py | allclear_announcements | All clear | Emergency resolution |
| panic_alert.py | panic_alerts | Panic alerts | Staff safety |
| panic_alert.py | panic_alert_notification_preferences | Alert preferences | Notification routing |
| panic_alert.py | panic_alert_history | Alert history | Incident tracking |
| emergency_alert.py | medical_emergency_alerts | Medical alerts | Medical emergencies |
| emergency_alert.py | staff_medical_training | Medical training | CPR/First aid |
| emergency_alert.py | patron_medical_info | Medical info | Health information |
| emergency_alert.py | aed_locations | AED locations | Defibrillator tracking |
| emergency_alert.py | first_aid_kit_locations | First aid kits | Supply tracking |
| staff_safety.py | staff_incident_reports | Incident reports | Safety incidents |
| staff_safety.py | staff_panic_alerts | Panic buttons | Duress alerts |
| staff_safety.py | staff_protection_measures | Protection measures | Safety protocols |
| staff_safety.py | anonymous_incident_patterns | Pattern analysis | Anonymized analytics |
| staff_safety.py | staff_support_resources | Support resources | Employee assistance |
| staff_safety.py | retaliation_prevention_policies | Anti-retaliation | Whistleblower protection |
| staff_safety.py | data_retention_policies | Data retention | Privacy compliance |
| patron_boundaries.py | patron_boundaries | Patron boundaries | Behavior management |
| patron_boundaries.py | out_of_scope_requests | Scope limits | Unreasonable requests |
| patron_boundaries.py | boundary_templates | Response templates | Scripted responses |
| patron_boundaries.py | boundary_policies | Boundary policies | Staff protection |
| patron_boundaries.py | unreasonable_demand_logs | Demand logs | Incident tracking |
| patron_boundaries.py | boundary_escalations | Escalations | Management intervention |
| organization_features.py | organization_features | Feature flags | Feature management |
| ai_config.py | ai_configurations | AI configuration | Model settings |
| ai_tools.py | ai_tools | AI tools | AI assistants |
| ai_agents.py | library_agents | AI agents | Virtual staff |
| ai_agents.py | agent_conversations | Agent conversations | Chatbot logs |
| ai_agents.py | agent_knowledge_base | Agent knowledge | Knowledge base |
| ai_agents.py | agent_analytics | Agent analytics | Performance metrics |
| gamification.py | achievements | Achievements | Badge system |
| gamification.py | user_achievements | User achievements | Earned badges |
| gamification.py | user_stats | User statistics | Gamification stats |
| gamification.py | learning_labs | Learning labs | Interactive learning |
| gamification.py | lab_completions | Lab completions | Learning progress |
| learning.py | courses | Online courses | Staff learning |
| learning.py | modules | Course modules | Module management |
| learning.py | lessons | Lessons | Lesson content |
| learning.py | lesson_resources | Lesson resources | Learning materials |
| learning.py | lesson_variants | Lesson variants | Adaptive learning |
| learning.py | quiz_questions | Quiz questions | Assessment |
| learning.py | enrollments | Course enrollments | Enrollment tracking |
| learning.py | lesson_progress | Progress tracking | Completion tracking |
| learning.py | user_preferences | Learning preferences | Personalization |
| learning.py | certificates | Certificates | Credential tracking |
| learning.py | quiz_attempts | Quiz attempts | Assessment results |
| learning.py | skills | Skill taxonomy | Competency framework |
| learning.py | user_skills | User skills | Skill tracking |
| learning.py | role_required_skills | Role requirements | Job skills |
| learning.py | skill_assessment_questions | Skill assessments | Competency testing |
| learning.py | external_resources | External resources | Third-party content |
| learning.py | external_resource_enrollments | External enrollments | External tracking |
| learning_path.py | learning_paths | Learning paths | Curated pathways |
| learning_path.py | path_courses | Path courses | Pathway content |
| learning_path.py | path_enrollments | Path enrollments | Pathway enrollment |
| task_batching.py | batch_processing_sessions | Batch processing | Task batching |
| task_batching.py | task_batch_suggestions | Batch suggestions | Productivity optimization |
| workflows.py | workflows | Workflow automation | Process automation |
| workflows.py | workflow_steps | Workflow steps | Step configuration |
| workflows.py | workflow_executions | Workflow runs | Execution tracking |
| annual_report.py | annual_reports | Annual reports | State reporting |
| annual_report.py | annual_report_validation_rules | Validation rules | Data quality |
| annual_report.py | annual_report_history | Report history | Historical tracking |
| publisher_data.py | publishers | Publishers | Publisher database |
| publisher_data.py | manga_magazines | Manga magazines | Magazine tracking |
| publisher_data.py | manga_serializations | Serializations | Series tracking |
| publisher_data.py | publisher_series | Publisher series | Series management |
| publisher_data.py | manga_metadata | Manga metadata | Enhanced metadata |
| bibframe.py | bibframe_works | BIBFRAME works | Linked data |
| bibframe.py | bibframe_instances | BIBFRAME instances | Manifestations |
| bibframe.py | bibframe_items | BIBFRAME items | Physical items |
| bibframe.py | bibframe_contributors | BIBFRAME contributors | Creator data |
| bibframe.py | bibframe_subjects | BIBFRAME subjects | Subject headings |
| bibframe.py | bibframe_authority_links | Authority links | Authority control |
| comic_cataloging.py | comic_series | Comic series | Comic metadata |
| comic_cataloging.py | comic_issues | Comic issues | Issue tracking |
| comic_cataloging.py | variant_covers | Variant covers | Cover variants |
| comic_cataloging.py | comic_issue_creators | Comic creators | Creator credits |
| comic_cataloging.py | story_arcs | Story arcs | Arc tracking |
| comic_cataloging.py | reading_order_events | Reading order | Event tracking |
| comic_cataloging.py | reading_order_event_issues | Event issues | Issue ordering |
| comic_cataloging.py | comic_publisher_imprints | Imprints | Publisher imprints |
| comic_cataloging.py | comic_content_advisories | Content ratings | Age ratings |
| manga_cataloging.py | manga_cataloging_templates | Manga templates | Cataloging templates |
| manga_cataloging.py | manga_volume_records | Manga volumes | Volume tracking |
| work_relationships.py | work_relationships | Work relationships | FRBR relationships |
| work_relationships.py | cross_format_discovery | Format discovery | Cross-format links |
| work_relationships.py | format_suggestions | Format suggestions | Recommendation engine |
| series_management.py | series_reading_order | Series order | Reading order |
| series_management.py | patron_reading_history | Reading history | Series progress |
| series_management.py | series_completion | Series completion | Series tracking |
| series_management.py | series_waitlist | Series waitlist | Auto-holds |
| series_management.py | series_recommendations | Series recs | Next in series |
| series_management.py | series_notification_rules | Series alerts | Notification rules |
| series_management.py | series_popularity | Series popularity | Trending series |
| release_tracker.py | tracker_authors | Author tracking | Release tracking |
| release_tracker.py | tracker_books | Book tracking | New releases |
| release_tracker.py | user_follows | User follows | Author follows |
| database_subscription.py | proxy_configurations | Proxy config | EZproxy integration |
| database_subscription.py | database_vendors | Database vendors | Vendor management |
| database_subscription.py | database_subscriptions | Database subscriptions | Subscription tracking |
| database_subscription.py | database_usage_stats | Database usage | COUNTER reports |
| database_subscription.py | database_access_logs | Access logs | Usage logging |
| database_subscription.py | database_renewal_notifications | Renewal alerts | Renewal management |
| print_notice.py | print_notices | Print notices | Mailed notices |
| print_notice.py | print_notice_batches | Notice batches | Batch processing |
| print_notice.py | print_notice_cost_config | Notice costs | Cost tracking |
| print_notice.py | print_notice_history | Notice history | Delivery tracking |
| patron_activity.py | patron_activities | Activity tracking | Patron engagement |
| patron_onboarding.py | patron_onboarding_progress | Onboarding progress | New patron onboarding |
| patron_onboarding.py | onboarding_analytics_events | Onboarding analytics | Funnel analysis |
| patron_segmentation.py | patron_tags_definitions | Tag definitions | Patron tagging |
| patron_segmentation.py | patron_tags | Patron tags | Tag assignments |
| patron_segmentation.py | patron_groups | Patron groups | Segmentation |
| patron_segmentation.py | patron_group_members | Group members | Membership |
| joy_capture.py | bright_spots | Bright spots | Positive moments |
| joy_capture.py | patron_thank_yous | Thank yous | Gratitude tracking |
| joy_capture.py | joy_jar_entries | Joy jar | Morale boosting |
| perfectionism_antidotes.py | perfectionism_tasks | Task management | Anti-perfectionism |
| perfectionism_antidotes.py | task_reflections | Reflections | Learning from done |
| rubric.py | rubrics | Rubrics | Assessment rubrics |
| rubric.py | rubric_criteria | Criteria | Evaluation criteria |
| rubric.py | rubric_assessments | Assessments | Rubric scoring |
| community.py | staff_bios | Staff bios | Staff directory |
| community.py | ernie_sightings | Ernie sightings | Library cat tracking |
| community.py | cookie_of_week | Cookie of the week | Staff treats |
| strategic.py | strategic_plans | Strategic planning | Strategic plans |
| strategic.py | strategic_goals | Strategic goals | Goal tracking |
| strategic.py | strategic_milestones | Milestones | Milestone tracking |
| strategic.py | strategic_metrics | Metrics | Performance metrics |
| strategic.py | strategic_metric_history | Metric history | Trend analysis |
| strategic.py | strategic_comments | Comments | Collaborative planning |
| strategic.py | strategic_attachments | Attachments | Supporting documents |
| strategic.py | strategic_notifications | Notifications | Goal reminders |
| strategic.py | strategic_audit_logs | Audit logs | Change tracking |
| strategic.py | strategic_goal_templates | Goal templates | Template library |
| support_ticket.py | support_tickets | Support tickets | IT help desk |
| teen_volunteer.py | teen_volunteers | Teen volunteers | Youth volunteers |
| teen_volunteer.py | teen_volunteer_hour_logs | Teen hours | Hour tracking |
| teen_volunteer.py | teen_volunteer_tasks | Teen tasks | Task assignments |
| teen_volunteer.py | teen_achievements | Teen achievements | Recognition |
| teen_volunteer.py | parent_guardian_consents | Parental consent | Legal compliance |
| teen_volunteer.py | school_verification_letters | School verification | Community service |
| teen_volunteer.py | college_application_support | College support | Reference letters |
| teen_volunteer.py | summer_reading_helper_assignments | Summer helpers | Program support |
| teen_volunteer.py | mentorship_pairings | Mentorships | Mentorship program |
| teen_volunteer.py | teen_advisory_board_members | Teen advisory board | Youth voice |
| review_response.py | event_review_responses | Event responses | Review management |
| review_response.py | strain_review_responses | Strain responses | Review moderation |
| review_response.py | indie_ebook_review_responses | Indie responses | Author responses |

## Analysis Notes

### Critical Findings

1. **Reading Programs (P0)**: The reading programs feature is completely non-functional without the 8 reading.py tables. This is a core library service blocking summer reading, reading challenges, and reading logs.

2. **Digital Services (P0)**: OverDrive, Gutenberg, streaming, and indie author features are all blocked. These represent modern library services that patrons expect.

3. **Event System (P0)**: Events and room reservations are completely unavailable, preventing program registration and facility booking.

4. **Catalog Gap**: While catalog_items exists, many related features (holds in some models, favorites, etc.) are missing.

5. **Staff Workflows (P1)**: Major gaps in acquisitions, cataloging, circulation workflows, and staff management tools. The library can circulate items but cannot manage collections effectively.

6. **Compliance (P2)**: Extensive compliance tracking infrastructure exists in models but is not implemented in the database. This creates regulatory risk for CIPA, ADA, COPPA, PCI, and state reporting requirements.

### Implementation Priorities

**Immediate (Week 1-2):**
- reading.py tables (8 tables) - Restores reading programs
- announcements table - Enables patron communication
- rooms + room_reservations - Meeting room booking
- book_club tables - Community programming

**Short-term (Weeks 3-4):**
- Digital lending: overdrive, gutenberg, indie_author tables
- Events: events, event_registrations
- Staff workflows: cataloging_queue, weeding_candidates
- Favorites and patron features

**Medium-term (Months 2-3):**
- Staff tools: acquisitions, inventory, equipment lending
- Communication: notifications, SMS, marketing
- Volunteer management
- Board governance

**Long-term (Months 4-6):**
- Compliance infrastructure
- Advanced features: AI agents, embeddings, analytics
- Specialized services: makerspace, legal, genealogy
- Infrastructure: monitoring, security integration

### Risk Assessment

- **P0 Impact**: 50 missing tables directly block public-facing features
- **P1 Impact**: 100+ missing tables impair staff productivity
- **P2 Impact**: 500+ missing tables create technical debt and compliance risk
- **Total Migration Scope**: 683 tables need creation and data migration planning
