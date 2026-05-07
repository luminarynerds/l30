<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# LSC Foreign Key Index Analysis Report

**Generated**: Wed Feb 11 21:15:58 UTC 2026

## Summary

- **Total Foreign Keys Found**: 1385
- **Foreign Keys WITH Indexes**: 469 (33.9%)
- **Foreign Keys WITHOUT Indexes**: 916 (66.1%)

## High Priority - Missing Indexes by Table

### Table: `cannabis_strains` (36 missing indexes)

- **Column**: `verified_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_verified_by_id ON cannabis_strains(verified_by_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `list_id` → References: `patron_strain_lists`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_list_id ON cannabis_strains(list_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `moderated_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_moderated_by_id ON cannabis_strains(moderated_by_id);
    ```
- **Column**: `deleted_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_deleted_by_id ON cannabis_strains(deleted_by_id);
    ```
- **Column**: `review_id` → References: `strain_reviews`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_review_id ON cannabis_strains(review_id);
    ```
- **Column**: `review_id` → References: `strain_reviews`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_review_id ON cannabis_strains(review_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `moderated_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_moderated_by_id ON cannabis_strains(moderated_by_id);
    ```
- **Column**: `thread_id` → References: `cannabis_discussion_threads`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_thread_id ON cannabis_strains(thread_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `parent_reply_id` → References: `cannabis_discussion_replies`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_parent_reply_id ON cannabis_strains(parent_reply_id);
    ```
- **Column**: `moderated_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_moderated_by_id ON cannabis_strains(moderated_by_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `answered_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_answered_by_id ON cannabis_strains(answered_by_id);
    ```
- **Column**: `event_id` → References: `cannabis_events`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_event_id ON cannabis_strains(event_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_user_id ON cannabis_strains(user_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```
- **Column**: `catalog_item_id` → References: `catalog_items`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_catalog_item_id ON cannabis_strains(catalog_item_id);
    ```
- **Column**: `resolved_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_resolved_by_id ON cannabis_strains(resolved_by_id);
    ```
- **Column**: `reporter_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_reporter_id ON cannabis_strains(reporter_id);
    ```
- **Column**: `resolved_by_id` → References: `users`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_resolved_by_id ON cannabis_strains(resolved_by_id);
    ```
- **Column**: `strain_id` → References: `cannabis_strains`
  - Model: `app/models/cannabis_strain.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_cannabis_strains_strain_id ON cannabis_strains(strain_id);
    ```

### Table: `lost_item_records` (28 missing indexes)

- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_item_copy_id ON lost_item_records(item_copy_id);
    ```
- **Column**: `checkout_id` → References: `checkouts`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_checkout_id ON lost_item_records(checkout_id);
    ```
- **Column**: `catalog_item_id` → References: `catalog_items`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_catalog_item_id ON lost_item_records(catalog_item_id);
    ```
- **Column**: `fine_id` → References: `fines`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_fine_id ON lost_item_records(fine_id);
    ```
- **Column**: `credit_fine_id` → References: `fines`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_credit_fine_id ON lost_item_records(credit_fine_id);
    ```
- **Column**: `reported_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_reported_by_id ON lost_item_records(reported_by_id);
    ```
- **Column**: `confirmed_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_confirmed_by_id ON lost_item_records(confirmed_by_id);
    ```
- **Column**: `resolved_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_resolved_by_id ON lost_item_records(resolved_by_id);
    ```
- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_item_copy_id ON lost_item_records(item_copy_id);
    ```
- **Column**: `checkout_id` → References: `checkouts`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_checkout_id ON lost_item_records(checkout_id);
    ```
- **Column**: `catalog_item_id` → References: `catalog_items`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_catalog_item_id ON lost_item_records(catalog_item_id);
    ```
- **Column**: `fine_id` → References: `fines`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_fine_id ON lost_item_records(fine_id);
    ```
- **Column**: `reported_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_reported_by_id ON lost_item_records(reported_by_id);
    ```
- **Column**: `assessed_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_assessed_by_id ON lost_item_records(assessed_by_id);
    ```
- **Column**: `repaired_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_repaired_by_id ON lost_item_records(repaired_by_id);
    ```
- **Column**: `lost_item_record_id` → References: `lost_item_records`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_lost_item_record_id ON lost_item_records(lost_item_record_id);
    ```
- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_item_copy_id ON lost_item_records(item_copy_id);
    ```
- **Column**: `checkout_id` → References: `checkouts`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_checkout_id ON lost_item_records(checkout_id);
    ```
- **Column**: `credit_fine_id` → References: `fines`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_credit_fine_id ON lost_item_records(credit_fine_id);
    ```
- **Column**: `filed_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_filed_by_id ON lost_item_records(filed_by_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_reviewed_by_id ON lost_item_records(reviewed_by_id);
    ```
- **Column**: `resolved_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_resolved_by_id ON lost_item_records(resolved_by_id);
    ```
- **Column**: `damaged_item_record_id` → References: `damaged_item_records`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_damaged_item_record_id ON lost_item_records(damaged_item_record_id);
    ```
- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_item_copy_id ON lost_item_records(item_copy_id);
    ```
- **Column**: `added_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_added_by_id ON lost_item_records(added_by_id);
    ```
- **Column**: `assigned_to_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_assigned_to_id ON lost_item_records(assigned_to_id);
    ```
- **Column**: `completed_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_completed_by_id ON lost_item_records(completed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/lost_damaged.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_lost_item_records_created_by_id ON lost_item_records(created_by_id);
    ```

### Table: `offline_modes` (28 missing indexes)

- **Column**: `activated_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_activated_by_id ON offline_modes(activated_by_id);
    ```
- **Column**: `deactivated_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_deactivated_by_id ON offline_modes(deactivated_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_created_by_id ON offline_modes(created_by_id);
    ```
- **Column**: `form_id` → References: `paper_backup_forms`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_form_id ON offline_modes(form_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_patron_id ON offline_modes(patron_id);
    ```
- **Column**: `item_id` → References: `catalog_items`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_item_id ON offline_modes(item_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_created_by_id ON offline_modes(created_by_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_reviewed_by_id ON offline_modes(reviewed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_created_by_id ON offline_modes(created_by_id);
    ```
- **Column**: `processed_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_processed_by_id ON offline_modes(processed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_created_by_id ON offline_modes(created_by_id);
    ```
- **Column**: `cascade_id` → References: `emergency_contact_cascades`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_cascade_id ON offline_modes(cascade_id);
    ```
- **Column**: `cascade_id` → References: `emergency_contact_cascades`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_cascade_id ON offline_modes(cascade_id);
    ```
- **Column**: `initiated_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_initiated_by_id ON offline_modes(initiated_by_id);
    ```
- **Column**: `execution_log_id` → References: `cascade_execution_logs`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_execution_log_id ON offline_modes(execution_log_id);
    ```
- **Column**: `contact_id` → References: `operation_contact_cascades`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_contact_id ON offline_modes(contact_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_created_by_id ON offline_modes(created_by_id);
    ```
- **Column**: `updated_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_updated_by_id ON offline_modes(updated_by_id);
    ```
- **Column**: `lead_staff_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_lead_staff_id ON offline_modes(lead_staff_id);
    ```
- **Column**: `vendor_id` → References: `vendors`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_vendor_id ON offline_modes(vendor_id);
    ```
- **Column**: `project_id` → References: `collection_recovery_projects`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_project_id ON offline_modes(project_id);
    ```
- **Column**: `item_id` → References: `item_copies`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_item_id ON offline_modes(item_id);
    ```
- **Column**: `assessed_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_assessed_by_id ON offline_modes(assessed_by_id);
    ```
- **Column**: `assigned_to_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_assigned_to_id ON offline_modes(assigned_to_id);
    ```
- **Column**: `lead_assessor_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_lead_assessor_id ON offline_modes(lead_assessor_id);
    ```
- **Column**: `branch_id` → References: `branches`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_branch_id ON offline_modes(branch_id);
    ```
- **Column**: `volunteer_coordinator_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_volunteer_coordinator_id ON offline_modes(volunteer_coordinator_id);
    ```
- **Column**: `activated_by_id` → References: `users`
  - Model: `app/models/emergency_operations.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_offline_modes_activated_by_id ON offline_modes(activated_by_id);
    ```

### Table: `makerspace_resources` (27 missing indexes)

- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_created_by_id ON makerspace_resources(created_by_id);
    ```
- **Column**: `certified_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_certified_by_id ON makerspace_resources(certified_by_id);
    ```
- **Column**: `suspended_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_suspended_by_id ON makerspace_resources(suspended_by_id);
    ```
- **Column**: `payment_id` → References: `makerspace_payments`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_payment_id ON makerspace_resources(payment_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_approved_by_id ON makerspace_resources(approved_by_id);
    ```
- **Column**: `cancelled_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_cancelled_by_id ON makerspace_resources(cancelled_by_id);
    ```
- **Column**: `payment_id` → References: `makerspace_payments`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_payment_id ON makerspace_resources(payment_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_reviewed_by_id ON makerspace_resources(reviewed_by_id);
    ```
- **Column**: `picked_up_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_picked_up_by_id ON makerspace_resources(picked_up_by_id);
    ```
- **Column**: `processed_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_processed_by_id ON makerspace_resources(processed_by_id);
    ```
- **Column**: `consumable_id` → References: `makerspace_consumables`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_consumable_id ON makerspace_resources(consumable_id);
    ```
- **Column**: `job_id` → References: `makerspace_jobs`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_job_id ON makerspace_resources(job_id);
    ```
- **Column**: `reservation_id` → References: `makerspace_reservations`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_reservation_id ON makerspace_resources(reservation_id);
    ```
- **Column**: `recorded_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_recorded_by_id ON makerspace_resources(recorded_by_id);
    ```
- **Column**: `reported_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_reported_by_id ON makerspace_resources(reported_by_id);
    ```
- **Column**: `involved_user_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_involved_user_id ON makerspace_resources(involved_user_id);
    ```
- **Column**: `investigated_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_investigated_by_id ON makerspace_resources(investigated_by_id);
    ```
- **Column**: `resolved_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_resolved_by_id ON makerspace_resources(resolved_by_id);
    ```
- **Column**: `room_id` → References: `rooms`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_room_id ON makerspace_resources(room_id);
    ```
- **Column**: `instructor_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_instructor_id ON makerspace_resources(instructor_id);
    ```
- **Column**: `parent_workshop_id` → References: `makerspace_workshops`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_parent_workshop_id ON makerspace_resources(parent_workshop_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_created_by_id ON makerspace_resources(created_by_id);
    ```
- **Column**: `payment_id` → References: `makerspace_payments`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_payment_id ON makerspace_resources(payment_id);
    ```
- **Column**: `checked_in_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_checked_in_by_id ON makerspace_resources(checked_in_by_id);
    ```
- **Column**: `certification_awarded_id` → References: `makerspace_certifications`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_certification_awarded_id ON makerspace_resources(certification_awarded_id);
    ```
- **Column**: `scheduled_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_scheduled_by_id ON makerspace_resources(scheduled_by_id);
    ```
- **Column**: `performed_by_id` → References: `users`
  - Model: `app/models/makerspace.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_makerspace_resources_performed_by_id ON makerspace_resources(performed_by_id);
    ```

### Table: `staff_onboarding` (26 missing indexes)

- **Column**: `user_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_user_id ON staff_onboarding(user_id);
    ```
- **Column**: `buddy_mentor_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_buddy_mentor_id ON staff_onboarding(buddy_mentor_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `assigned_to_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_assigned_to_id ON staff_onboarding(assigned_to_id);
    ```
- **Column**: `completed_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_completed_by_id ON staff_onboarding(completed_by_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `facilitator_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_facilitator_id ON staff_onboarding(facilitator_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `training_module_id` → References: `training_modules`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_training_module_id ON staff_onboarding(training_module_id);
    ```
- **Column**: `verified_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_verified_by_id ON staff_onboarding(verified_by_id);
    ```
- **Column**: `supersedes_policy_id` → References: `policies`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_supersedes_policy_id ON staff_onboarding(supersedes_policy_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `policy_id` → References: `policies`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_policy_id ON staff_onboarding(policy_id);
    ```
- **Column**: `acknowledged_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_acknowledged_by_id ON staff_onboarding(acknowledged_by_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `system_access_id` → References: `system_access`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_system_access_id ON staff_onboarding(system_access_id);
    ```
- **Column**: `requested_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_requested_by_id ON staff_onboarding(requested_by_id);
    ```
- **Column**: `provisioned_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_provisioned_by_id ON staff_onboarding(provisioned_by_id);
    ```
- **Column**: `revoked_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_revoked_by_id ON staff_onboarding(revoked_by_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `scheduled_with_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_scheduled_with_id ON staff_onboarding(scheduled_with_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_created_by_id ON staff_onboarding(created_by_id);
    ```
- **Column**: `published_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_published_by_id ON staff_onboarding(published_by_id);
    ```
- **Column**: `onboarding_id` → References: `staff_onboarding`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id);
    ```
- **Column**: `provided_by_id` → References: `users`
  - Model: `app/models/onboarding.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_staff_onboarding_provided_by_id ON staff_onboarding(provided_by_id);
    ```

### Table: `outreach_partners` (26 missing indexes)

- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_created_by_id ON outreach_partners(created_by_id);
    ```
- **Column**: `institutional_card_id` → References: `institutional_cards`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_institutional_card_id ON outreach_partners(institutional_card_id);
    ```
- **Column**: `collected_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_collected_by_id ON outreach_partners(collected_by_id);
    ```
- **Column**: `refunded_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_refunded_by_id ON outreach_partners(refunded_by_id);
    ```
- **Column**: `deposit_id` → References: `outreach_deposits`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_deposit_id ON outreach_partners(deposit_id);
    ```
- **Column**: `fine_id` → References: `fines`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_fine_id ON outreach_partners(fine_id);
    ```
- **Column**: `applied_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_applied_by_id ON outreach_partners(applied_by_id);
    ```
- **Column**: `cancelled_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_cancelled_by_id ON outreach_partners(cancelled_by_id);
    ```
- **Column**: `parent_visit_id` → References: `outreach_visits`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_parent_visit_id ON outreach_partners(parent_visit_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_created_by_id ON outreach_partners(created_by_id);
    ```
- **Column**: `current_deposit_id` → References: `outreach_deposits`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_current_deposit_id ON outreach_partners(current_deposit_id);
    ```
- **Column**: `issued_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_issued_by_id ON outreach_partners(issued_by_id);
    ```
- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_item_copy_id ON outreach_partners(item_copy_id);
    ```
- **Column**: `checked_out_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_checked_out_by_id ON outreach_partners(checked_out_by_id);
    ```
- **Column**: `outreach_visit_id` → References: `outreach_visits`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_outreach_visit_id ON outreach_partners(outreach_visit_id);
    ```
- **Column**: `processed_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_processed_by_id ON outreach_partners(processed_by_id);
    ```
- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_item_copy_id ON outreach_partners(item_copy_id);
    ```
- **Column**: `branch_id` → References: `branches`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_branch_id ON outreach_partners(branch_id);
    ```
- **Column**: `generated_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_generated_by_id ON outreach_partners(generated_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_created_by_id ON outreach_partners(created_by_id);
    ```
- **Column**: `updated_by_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_updated_by_id ON outreach_partners(updated_by_id);
    ```
- **Column**: `template_id` → References: `outreach_notification_templates`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_template_id ON outreach_partners(template_id);
    ```
- **Column**: `visit_id` → References: `outreach_visits`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_visit_id ON outreach_partners(visit_id);
    ```
- **Column**: `deposit_id` → References: `outreach_deposits`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_deposit_id ON outreach_partners(deposit_id);
    ```
- **Column**: `institutional_card_id` → References: `institutional_cards`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_institutional_card_id ON outreach_partners(institutional_card_id);
    ```
- **Column**: `triggered_by_user_id` → References: `users`
  - Model: `app/models/outreach.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_outreach_partners_triggered_by_user_id ON outreach_partners(triggered_by_user_id);
    ```

### Table: `signage_display` (25 missing indexes)

- **Column**: `default_content_id` → References: `signage_content`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_default_content_id ON signage_display(default_content_id);
    ```
- **Column**: `branch_id` → References: `branches`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_branch_id ON signage_display(branch_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `template_id` → References: `signage_template`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_template_id ON signage_display(template_id);
    ```
- **Column**: `reviewed_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_reviewed_by_user_id ON signage_display(reviewed_by_user_id);
    ```
- **Column**: `branch_id` → References: `branches`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_branch_id ON signage_display(branch_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `display_id` → References: `signage_display`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_display_id ON signage_display(display_id);
    ```
- **Column**: `content_id` → References: `signage_content`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_content_id ON signage_display(content_id);
    ```
- **Column**: `event_id` → References: `events`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_event_id ON signage_display(event_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `display_id` → References: `signage_display`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_display_id ON signage_display(display_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `display_id` → References: `signage_display`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_display_id ON signage_display(display_id);
    ```
- **Column**: `content_id` → References: `signage_content`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_content_id ON signage_display(content_id);
    ```
- **Column**: `event_id` → References: `events`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_event_id ON signage_display(event_id);
    ```
- **Column**: `content_id` → References: `signage_content`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_content_id ON signage_display(content_id);
    ```
- **Column**: `display_template_id` → References: `signage_template`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_display_template_id ON signage_display(display_template_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `branch_id` → References: `branches`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_branch_id ON signage_display(branch_id);
    ```
- **Column**: `content_id` → References: `signage_content`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_content_id ON signage_display(content_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```
- **Column**: `display_id` → References: `signage_display`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_display_id ON signage_display(display_id);
    ```
- **Column**: `created_by_user_id` → References: `users`
  - Model: `app/models/signage.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_signage_display_created_by_user_id ON signage_display(created_by_user_id);
    ```

### Table: `strategic_plans` (22 missing indexes)

- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_created_by_id ON strategic_plans(created_by_id);
    ```
- **Column**: `plan_id` → References: `strategic_plans`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_plan_id ON strategic_plans(plan_id);
    ```
- **Column**: `owner_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_owner_id ON strategic_plans(owner_id);
    ```
- **Column**: `parent_goal_id` → References: `strategic_goals`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_parent_goal_id ON strategic_plans(parent_goal_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_approved_by_id ON strategic_plans(approved_by_id);
    ```
- **Column**: `plan_id` → References: `strategic_plans`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_plan_id ON strategic_plans(plan_id);
    ```
- **Column**: `goal_id` → References: `strategic_goals`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_goal_id ON strategic_plans(goal_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_approved_by_id ON strategic_plans(approved_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_created_by_id ON strategic_plans(created_by_id);
    ```
- **Column**: `goal_id` → References: `strategic_goals`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_goal_id ON strategic_plans(goal_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_user_id ON strategic_plans(user_id);
    ```
- **Column**: `parent_id` → References: `strategic_comments`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_parent_id ON strategic_plans(parent_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_user_id ON strategic_plans(user_id);
    ```
- **Column**: `related_goal_id` → References: `strategic_goals`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_related_goal_id ON strategic_plans(related_goal_id);
    ```
- **Column**: `related_milestone_id` → References: `strategic_milestones`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_related_milestone_id ON strategic_plans(related_milestone_id);
    ```
- **Column**: `goal_id` → References: `strategic_goals`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_goal_id ON strategic_plans(goal_id);
    ```
- **Column**: `milestone_id` → References: `strategic_milestones`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_milestone_id ON strategic_plans(milestone_id);
    ```
- **Column**: `uploaded_by_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_uploaded_by_id ON strategic_plans(uploaded_by_id);
    ```
- **Column**: `goal_id` → References: `strategic_goals`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_goal_id ON strategic_plans(goal_id);
    ```
- **Column**: `metric_id` → References: `strategic_metrics`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_metric_id ON strategic_plans(metric_id);
    ```
- **Column**: `recorded_by_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_recorded_by_id ON strategic_plans(recorded_by_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/strategic.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_strategic_plans_user_id ON strategic_plans(user_id);
    ```

### Table: `shared_events` (22 missing indexes)

- **Column**: `lead_organizer_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_lead_organizer_id ON shared_events(lead_organizer_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_created_by_id ON shared_events(created_by_id);
    ```
- **Column**: `providing_partner_id` → References: `outreach_partners`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_providing_partner_id ON shared_events(providing_partner_id);
    ```
- **Column**: `requester_user_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_requester_user_id ON shared_events(requester_user_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_approved_by_id ON shared_events(approved_by_id);
    ```
- **Column**: `program_manager_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_program_manager_id ON shared_events(program_manager_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_created_by_id ON shared_events(created_by_id);
    ```
- **Column**: `lead_facilitator_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_lead_facilitator_id ON shared_events(lead_facilitator_id);
    ```
- **Column**: `recorded_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_recorded_by_id ON shared_events(recorded_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_created_by_id ON shared_events(created_by_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_approved_by_id ON shared_events(approved_by_id);
    ```
- **Column**: `agreement_id` → References: `partnership_agreements`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_agreement_id ON shared_events(agreement_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_approved_by_id ON shared_events(approved_by_id);
    ```
- **Column**: `grant_lead_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_grant_lead_id ON shared_events(grant_lead_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_created_by_id ON shared_events(created_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_created_by_id ON shared_events(created_by_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_reviewed_by_id ON shared_events(reviewed_by_id);
    ```
- **Column**: `report_id` → References: `partner_impact_reports`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_report_id ON shared_events(report_id);
    ```
- **Column**: `presented_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_presented_by_id ON shared_events(presented_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_created_by_id ON shared_events(created_by_id);
    ```
- **Column**: `contact_id` → References: `partner_contact_directory`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_contact_id ON shared_events(contact_id);
    ```
- **Column**: `sent_by_id` → References: `users`
  - Model: `app/models/partner_collaboration.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_shared_events_sent_by_id ON shared_events(sent_by_id);
    ```

### Table: `library_systems` (22 missing indexes)

- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_created_by_id ON library_systems(created_by_id);
    ```
- **Column**: `updated_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_updated_by_id ON library_systems(updated_by_id);
    ```
- **Column**: `home_branch_id` → References: `branches`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_home_branch_id ON library_systems(home_branch_id);
    ```
- **Column**: `last_circulated_branch_id` → References: `branches`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_last_circulated_branch_id ON library_systems(last_circulated_branch_id);
    ```
- **Column**: `hold_id` → References: `holds`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_hold_id ON library_systems(hold_id);
    ```
- **Column**: `requested_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_requested_by_id ON library_systems(requested_by_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_approved_by_id ON library_systems(approved_by_id);
    ```
- **Column**: `picked_up_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_picked_up_by_id ON library_systems(picked_up_by_id);
    ```
- **Column**: `received_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_received_by_id ON library_systems(received_by_id);
    ```
- **Column**: `cancelled_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_cancelled_by_id ON library_systems(cancelled_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_created_by_id ON library_systems(created_by_id);
    ```
- **Column**: `shipped_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_shipped_by_id ON library_systems(shipped_by_id);
    ```
- **Column**: `received_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_received_by_id ON library_systems(received_by_id);
    ```
- **Column**: `transit_request_id` → References: `transit_requests`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_transit_request_id ON library_systems(transit_request_id);
    ```
- **Column**: `scanned_in_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_scanned_in_by_id ON library_systems(scanned_in_by_id);
    ```
- **Column**: `received_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_received_by_id ON library_systems(received_by_id);
    ```
- **Column**: `liaison_user_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_liaison_user_id ON library_systems(liaison_user_id);
    ```
- **Column**: `billing_member_id` → References: `consortium_members`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_billing_member_id ON library_systems(billing_member_id);
    ```
- **Column**: `lending_member_id` → References: `consortium_members`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_lending_member_id ON library_systems(lending_member_id);
    ```
- **Column**: `patron_user_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_patron_user_id ON library_systems(patron_user_id);
    ```
- **Column**: `billing_record_id` → References: `consortium_billing`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_billing_record_id ON library_systems(billing_record_id);
    ```
- **Column**: `set_by_id` → References: `users`
  - Model: `app/models/multi_branch.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_library_systems_set_by_id ON library_systems(set_by_id);
    ```

### Table: `legal_topics` (21 missing indexes)

- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `fee_waiver_form_id` → References: `legal_forms`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_fee_waiver_form_id ON legal_topics(fee_waiver_form_id);
    ```
- **Column**: `superseded_by_id` → References: `legal_forms`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_superseded_by_id ON legal_topics(superseded_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `last_reviewed_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_last_reviewed_by_id ON legal_topics(last_reviewed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `last_reviewed_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_last_reviewed_by_id ON legal_topics(last_reviewed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `provider_id` → References: `legal_service_providers`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_provider_id ON legal_topics(provider_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_patron_id ON legal_topics(patron_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_patron_id ON legal_topics(patron_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_patron_id ON legal_topics(patron_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_patron_id ON legal_topics(patron_id);
    ```
- **Column**: `rule_id` → References: `deadline_rules`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_rule_id ON legal_topics(rule_id);
    ```
- **Column**: `staff_reviewed_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_staff_reviewed_by_id ON legal_topics(staff_reviewed_by_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_user_id ON legal_topics(user_id);
    ```
- **Column**: `catalog_item_id` → References: `catalog_items`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_catalog_item_id ON legal_topics(catalog_item_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/legal.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_legal_topics_created_by_id ON legal_topics(created_by_id);
    ```

### Table: `home_delivery_applications` (20 missing indexes)

- **Column**: `patron_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_patron_id ON home_delivery_applications(patron_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_reviewed_by_id ON home_delivery_applications(reviewed_by_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_patron_id ON home_delivery_applications(patron_id);
    ```
- **Column**: `application_id` → References: `home_delivery_applications`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_application_id ON home_delivery_applications(application_id);
    ```
- **Column**: `assigned_volunteer_id` → References: `delivery_volunteers`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_assigned_volunteer_id ON home_delivery_applications(assigned_volunteer_id);
    ```
- **Column**: `enrolled_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_enrolled_by_id ON home_delivery_applications(enrolled_by_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_user_id ON home_delivery_applications(user_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_approved_by_id ON home_delivery_applications(approved_by_id);
    ```
- **Column**: `delivery_route_id` → References: `delivery_routes`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_delivery_route_id ON home_delivery_applications(delivery_route_id);
    ```
- **Column**: `verified_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_verified_by_id ON home_delivery_applications(verified_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_created_by_id ON home_delivery_applications(created_by_id);
    ```
- **Column**: `route_id` → References: `delivery_routes`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_route_id ON home_delivery_applications(route_id);
    ```
- **Column**: `packed_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_packed_by_id ON home_delivery_applications(packed_by_id);
    ```
- **Column**: `item_id` → References: `catalog_items`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_item_id ON home_delivery_applications(item_id);
    ```
- **Column**: `item_copy_id` → References: `item_copies`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_item_copy_id ON home_delivery_applications(item_copy_id);
    ```
- **Column**: `checkout_id` → References: `checkouts`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_checkout_id ON home_delivery_applications(checkout_id);
    ```
- **Column**: `selected_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_selected_by_id ON home_delivery_applications(selected_by_id);
    ```
- **Column**: `follow_up_by_id` → References: `users`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_follow_up_by_id ON home_delivery_applications(follow_up_by_id);
    ```
- **Column**: `item_id` → References: `catalog_items`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_item_id ON home_delivery_applications(item_id);
    ```
- **Column**: `fulfilled_in_delivery_id` → References: `deliveries`
  - Model: `app/models/home-delivery.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_home_delivery_applications_fulfilled_in_delivery_id ON home_delivery_applications(fulfilled_in_delivery_id);
    ```

### Table: `courses` (20 missing indexes)

- **Column**: `course_id` → References: `courses`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_course_id ON courses(course_id);
    ```
- **Column**: `module_id` → References: `modules`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_module_id ON courses(module_id);
    ```
- **Column**: `lesson_id` → References: `lessons`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_lesson_id ON courses(lesson_id);
    ```
- **Column**: `lesson_id` → References: `lessons`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_lesson_id ON courses(lesson_id);
    ```
- **Column**: `lesson_id` → References: `lessons`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_lesson_id ON courses(lesson_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `course_id` → References: `courses`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_course_id ON courses(course_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `lesson_id` → References: `lessons`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_lesson_id ON courses(lesson_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `course_id` → References: `courses`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_course_id ON courses(course_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `lesson_id` → References: `lessons`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_lesson_id ON courses(lesson_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `skill_id` → References: `skills`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_skill_id ON courses(skill_id);
    ```
- **Column**: `skill_id` → References: `skills`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_skill_id ON courses(skill_id);
    ```
- **Column**: `skill_id` → References: `skills`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_skill_id ON courses(skill_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_user_id ON courses(user_id);
    ```
- **Column**: `external_resource_id` → References: `external_resources`
  - Model: `app/models/learning.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_courses_external_resource_id ON courses(external_resource_id);
    ```

### Table: `volunteers` (18 missing indexes)

- **Column**: `user_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_user_id ON volunteers(user_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_approved_by_id ON volunteers(approved_by_id);
    ```
- **Column**: `user_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_user_id ON volunteers(user_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_reviewed_by_id ON volunteers(reviewed_by_id);
    ```
- **Column**: `application_id` → References: `volunteer_applications`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_application_id ON volunteers(application_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_approved_by_id ON volunteers(approved_by_id);
    ```
- **Column**: `training_type_id` → References: `training_types`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_training_type_id ON volunteers(training_type_id);
    ```
- **Column**: `trainer_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_trainer_id ON volunteers(trainer_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_created_by_id ON volunteers(created_by_id);
    ```
- **Column**: `shift_id` → References: `volunteer_shifts`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_shift_id ON volunteers(shift_id);
    ```
- **Column**: `opportunity_id` → References: `skill_opportunities`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_opportunity_id ON volunteers(opportunity_id);
    ```
- **Column**: `shift_signup_id` → References: `shift_signups`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_shift_signup_id ON volunteers(shift_signup_id);
    ```
- **Column**: `verified_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_verified_by_id ON volunteers(verified_by_id);
    ```
- **Column**: `awarded_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_awarded_by_id ON volunteers(awarded_by_id);
    ```
- **Column**: `sent_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_sent_by_id ON volunteers(sent_by_id);
    ```
- **Column**: `generated_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_generated_by_id ON volunteers(generated_by_id);
    ```
- **Column**: `approved_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_approved_by_id ON volunteers(approved_by_id);
    ```
- **Column**: `given_by_id` → References: `users`
  - Model: `app/models/volunteer.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_volunteers_given_by_id ON volunteers(given_by_id);
    ```

### Table: `board_motions` (17 missing indexes)

- **Column**: `meeting_id` → References: `board_meetings`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_meeting_id ON board_motions(meeting_id);
    ```
- **Column**: `parent_motion_id` → References: `board_motions`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_parent_motion_id ON board_motions(parent_motion_id);
    ```
- **Column**: `moved_by_id` → References: `board_members`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_moved_by_id ON board_motions(moved_by_id);
    ```
- **Column**: `seconded_by_id` → References: `board_members`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_seconded_by_id ON board_motions(seconded_by_id);
    ```
- **Column**: `vote_id` → References: `board_votes`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_vote_id ON board_motions(vote_id);
    ```
- **Column**: `referred_to_committee_id` → References: `board_committees`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_referred_to_committee_id ON board_motions(referred_to_committee_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_created_by_id ON board_motions(created_by_id);
    ```
- **Column**: `originating_motion_id` → References: `board_motions`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_originating_motion_id ON board_motions(originating_motion_id);
    ```
- **Column**: `meeting_id` → References: `board_meetings`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_meeting_id ON board_motions(meeting_id);
    ```
- **Column**: `committee_id` → References: `board_committees`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_committee_id ON board_motions(committee_id);
    ```
- **Column**: `proposed_by_id` → References: `board_members`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_proposed_by_id ON board_motions(proposed_by_id);
    ```
- **Column**: `adopted_vote_id` → References: `board_votes`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_adopted_vote_id ON board_motions(adopted_vote_id);
    ```
- **Column**: `supersedes_resolution_id` → References: `board_resolutions`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_supersedes_resolution_id ON board_motions(supersedes_resolution_id);
    ```
- **Column**: `superseded_by_resolution_id` → References: `board_resolutions`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_superseded_by_resolution_id ON board_motions(superseded_by_resolution_id);
    ```
- **Column**: `rescinded_by_motion_id` → References: `board_motions`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_rescinded_by_motion_id ON board_motions(rescinded_by_motion_id);
    ```
- **Column**: `published_by_id` → References: `users`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_published_by_id ON board_motions(published_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/board/motion.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_board_motions_created_by_id ON board_motions(created_by_id);
    ```

### Table: `equipment` (16 missing indexes)

- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_created_by_id ON equipment(created_by_id);
    ```
- **Column**: `checked_out_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_checked_out_by_id ON equipment(checked_out_by_id);
    ```
- **Column**: `returned_to_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_returned_to_id ON equipment(returned_to_id);
    ```
- **Column**: `agreement_id` → References: `equipment_agreements`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_agreement_id ON equipment(agreement_id);
    ```
- **Column**: `processed_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_processed_by_id ON equipment(processed_by_id);
    ```
- **Column**: `revoked_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_revoked_by_id ON equipment(revoked_by_id);
    ```
- **Column**: `performed_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_performed_by_id ON equipment(performed_by_id);
    ```
- **Column**: `confirmed_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_confirmed_by_id ON equipment(confirmed_by_id);
    ```
- **Column**: `cancelled_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_cancelled_by_id ON equipment(cancelled_by_id);
    ```
- **Column**: `checkout_id` → References: `equipment_checkouts`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_checkout_id ON equipment(checkout_id);
    ```
- **Column**: `maintenance_id` → References: `equipment_maintenance`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_maintenance_id ON equipment(maintenance_id);
    ```
- **Column**: `recorded_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_recorded_by_id ON equipment(recorded_by_id);
    ```
- **Column**: `checkout_id` → References: `equipment_checkouts`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_checkout_id ON equipment(checkout_id);
    ```
- **Column**: `reservation_id` → References: `equipment_reservations`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_reservation_id ON equipment(reservation_id);
    ```
- **Column**: `acknowledged_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_acknowledged_by_id ON equipment(acknowledged_by_id);
    ```
- **Column**: `resolved_by_id` → References: `users`
  - Model: `app/models/equipment.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_equipment_resolved_by_id ON equipment(resolved_by_id);
    ```

### Table: `reading_logs` (16 missing indexes)

- **Column**: `program_id` → References: `reading_programs`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_program_id ON reading_logs(program_id);
    ```
- **Column**: `registration_id` → References: `reading_registrations`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_registration_id ON reading_logs(registration_id);
    ```
- **Column**: `program_id` → References: `reading_programs`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_program_id ON reading_logs(program_id);
    ```
- **Column**: `program_id` → References: `reading_programs`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_program_id ON reading_logs(program_id);
    ```
- **Column**: `updated_by_id` → References: `users`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_updated_by_id ON reading_logs(updated_by_id);
    ```
- **Column**: `reading_list_id` → References: `shared_reading_lists`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_reading_list_id ON reading_logs(reading_list_id);
    ```
- **Column**: `suggested_by_id` → References: `users`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_suggested_by_id ON reading_logs(suggested_by_id);
    ```
- **Column**: `badge_id` → References: `school_badges`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_badge_id ON reading_logs(badge_id);
    ```
- **Column**: `program_id` → References: `reading_programs`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_program_id ON reading_logs(program_id);
    ```
- **Column**: `challenge_id` → References: `family_reading_challenges`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_challenge_id ON reading_logs(challenge_id);
    ```
- **Column**: `parent_user_id` → References: `users`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_parent_user_id ON reading_logs(parent_user_id);
    ```
- **Column**: `child_user_id` → References: `users`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_child_user_id ON reading_logs(child_user_id);
    ```
- **Column**: `bundle_id` → References: `take_home_reading_bundles`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_bundle_id ON reading_logs(bundle_id);
    ```
- **Column**: `module_id` → References: `teacher_training_modules`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_module_id ON reading_logs(module_id);
    ```
- **Column**: `librarian_id` → References: `users`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_librarian_id ON reading_logs(librarian_id);
    ```
- **Column**: `slot_id` → References: `librarian_consultation_slots`
  - Model: `app/models/reading.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_reading_logs_slot_id ON reading_logs(slot_id);
    ```

### Table: `knowledge_entries` (14 missing indexes)

- **Column**: `added_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_added_by_id ON knowledge_entries(added_by_id);
    ```
- **Column**: `updated_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_updated_by_id ON knowledge_entries(updated_by_id);
    ```
- **Column**: `article_id` → References: `staff_knowledge_articles`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_article_id ON knowledge_entries(article_id);
    ```
- **Column**: `changed_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_changed_by_id ON knowledge_entries(changed_by_id);
    ```
- **Column**: `updated_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_updated_by_id ON knowledge_entries(updated_by_id);
    ```
- **Column**: `assigned_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_assigned_by_id ON knowledge_entries(assigned_by_id);
    ```
- **Column**: `related_article_id` → References: `staff_knowledge_articles`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_related_article_id ON knowledge_entries(related_article_id);
    ```
- **Column**: `answered_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_answered_by_id ON knowledge_entries(answered_by_id);
    ```
- **Column**: `article_id` → References: `staff_knowledge_articles`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_article_id ON knowledge_entries(article_id);
    ```
- **Column**: `article_id` → References: `staff_knowledge_articles`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_article_id ON knowledge_entries(article_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_reviewed_by_id ON knowledge_entries(reviewed_by_id);
    ```
- **Column**: `matched_faq_id` → References: `knowledge_entries`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_matched_faq_id ON knowledge_entries(matched_faq_id);
    ```
- **Column**: `matched_pattern_id` → References: `faq_patterns`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_matched_pattern_id ON knowledge_entries(matched_pattern_id);
    ```
- **Column**: `support_ticket_id` → References: `support_tickets`
  - Model: `app/models/knowledge_base.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_knowledge_entries_support_ticket_id ON knowledge_entries(support_ticket_id);
    ```

### Table: `threat_alerts` (13 missing indexes)

- **Column**: `all_clear_initiated_by_id` → References: `users`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_all_clear_initiated_by_id ON threat_alerts(all_clear_initiated_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_created_by_id ON threat_alerts(created_by_id);
    ```
- **Column**: `threat_alert_id` → References: `threat_alerts`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_threat_alert_id ON threat_alerts(threat_alert_id);
    ```
- **Column**: `rally_point_id` → References: `rally_points`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_rally_point_id ON threat_alerts(rally_point_id);
    ```
- **Column**: `threat_alert_id` → References: `threat_alerts`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_threat_alert_id ON threat_alerts(threat_alert_id);
    ```
- **Column**: `evacuation_route_id` → References: `evacuation_routes`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_evacuation_route_id ON threat_alerts(evacuation_route_id);
    ```
- **Column**: `rally_point_id` → References: `rally_points`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_rally_point_id ON threat_alerts(rally_point_id);
    ```
- **Column**: `threat_alert_id` → References: `threat_alerts`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_threat_alert_id ON threat_alerts(threat_alert_id);
    ```
- **Column**: `child_patron_id` → References: `users`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_child_patron_id ON threat_alerts(child_patron_id);
    ```
- **Column**: `parent_patron_id` → References: `users`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_parent_patron_id ON threat_alerts(parent_patron_id);
    ```
- **Column**: `threat_alert_id` → References: `threat_alerts`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_threat_alert_id ON threat_alerts(threat_alert_id);
    ```
- **Column**: `announced_by_id` → References: `users`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_announced_by_id ON threat_alerts(announced_by_id);
    ```
- **Column**: `reviewed_by_id` → References: `users`
  - Model: `app/models/threat_response.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_threat_alerts_reviewed_by_id ON threat_alerts(reviewed_by_id);
    ```

### Table: `print_notices` (13 missing indexes)

- **Column**: `patron_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_patron_id ON print_notices(patron_id);
    ```
- **Column**: `checkout_id` → References: `checkouts`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_checkout_id ON print_notices(checkout_id);
    ```
- **Column**: `hold_id` → References: `holds`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_hold_id ON print_notices(hold_id);
    ```
- **Column**: `fine_id` → References: `fines`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_fine_id ON print_notices(fine_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_created_by_id ON print_notices(created_by_id);
    ```
- **Column**: `printed_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_printed_by_id ON print_notices(printed_by_id);
    ```
- **Column**: `mailed_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_mailed_by_id ON print_notices(mailed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_created_by_id ON print_notices(created_by_id);
    ```
- **Column**: `closed_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_closed_by_id ON print_notices(closed_by_id);
    ```
- **Column**: `printed_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_printed_by_id ON print_notices(printed_by_id);
    ```
- **Column**: `mailed_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_mailed_by_id ON print_notices(mailed_by_id);
    ```
- **Column**: `created_by_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_created_by_id ON print_notices(created_by_id);
    ```
- **Column**: `patron_id` → References: `users`
  - Model: `app/models/print_notice.py`
  - **Recommended SQL**:
    ```sql
    CREATE INDEX idx_print_notices_patron_id ON print_notices(patron_id);
    ```

## Complete List - All Missing Indexes

| Table | Column | References | Model File | Recommended Index |
|-------|--------|------------|------------|-------------------|
| `achievements` | `achievement_id` | `achievements` | app/models/gamification.py | `idx_achievements_achievement_id` |
| `achievements` | `lab_id` | `learning_labs` | app/models/gamification.py | `idx_achievements_lab_id` |
| `achievements` | `user_id` | `users` | app/models/gamification.py | `idx_achievements_user_id` |
| `achievements` | `user_id` | `users` | app/models/gamification.py | `idx_achievements_user_id` |
| `achievements` | `user_id` | `users` | app/models/gamification.py | `idx_achievements_user_id` |
| `ada_compliance` | `ada_coordinator_id` | `users` | app/models/compliance_tracking.py | `idx_ada_compliance_ada_coordinator_id` |
| `ada_compliance` | `approved_by_id` | `users` | app/models/compliance_tracking.py | `idx_ada_compliance_approved_by_id` |
| `ada_compliance` | `owner_id` | `users` | app/models/compliance_tracking.py | `idx_ada_compliance_owner_id` |
| `ada_compliance` | `responsible_person_id` | `users` | app/models/compliance_tracking.py | `idx_ada_compliance_responsible_person_id` |
| `ada_compliance` | `verified_by_id` | `users` | app/models/compliance_tracking.py | `idx_ada_compliance_verified_by_id` |
| `agenda_items` | `created_by_id` | `users` | app/models/board/agenda.py | `idx_agenda_items_created_by_id` |
| `agenda_items` | `meeting_id` | `board_meetings` | app/models/board/agenda.py | `idx_agenda_items_meeting_id` |
| `agenda_items` | `parent_item_id` | `agenda_items` | app/models/board/agenda.py | `idx_agenda_items_parent_item_id` |
| `ai_configurations` | `updated_by_id` | `users` | app/models/ai_config.py | `idx_ai_configurations_updated_by_id` |
| `ai_tools` | `created_by_id` | `users` | app/models/ai_tools.py | `idx_ai_tools_created_by_id` |
| `ai_tools` | `updated_by_id` | `users` | app/models/ai_tools.py | `idx_ai_tools_updated_by_id` |
| `announcements` | `created_by_id` | `users` | app/models/announcements.py | `idx_announcements_created_by_id` |
| `annual_reports` | `changed_by_id` | `users` | app/models/annual_report.py | `idx_annual_reports_changed_by_id` |
| `annual_reports` | `generated_by_id` | `users` | app/models/annual_report.py | `idx_annual_reports_generated_by_id` |
| `annual_reports` | `last_modified_by_id` | `users` | app/models/annual_report.py | `idx_annual_reports_last_modified_by_id` |
| `annual_reports` | `validated_by_id` | `users` | app/models/annual_report.py | `idx_annual_reports_validated_by_id` |
| `audit_logs` | `admin_id` | `users` | app/models/audit_log.py | `idx_audit_logs_admin_id` |
| `audit_logs` | `target_user_id` | `users` | app/models/audit_log.py | `idx_audit_logs_target_user_id` |
| `bibframe_works` | `catalog_item_id` | `catalog_items` | app/models/bibframe.py | `idx_bibframe_works_catalog_item_id` |
| `bibframe_works` | `catalog_item_id` | `catalog_items` | app/models/bibframe.py | `idx_bibframe_works_catalog_item_id` |
| `bibframe_works` | `item_copy_id` | `item_copies` | app/models/bibframe.py | `idx_bibframe_works_item_copy_id` |
| `bibframe_works` | `verified_by_id` | `users` | app/models/bibframe.py | `idx_bibframe_works_verified_by_id` |
| `board_audit_logs` | `meeting_id` | `board_meetings` | app/models/board_audit_log.py | `idx_board_audit_logs_meeting_id` |
| `board_audit_logs` | `user_id` | `users` | app/models/board_audit_log.py | `idx_board_audit_logs_user_id` |
| `board_committees` | `board_member_id` | `board_members` | app/models/board/committee.py | `idx_board_committees_board_member_id` |
| `board_committees` | `committee_id` | `board_committees` | app/models/board/committee.py | `idx_board_committees_committee_id` |
| `board_committees` | `created_by_id` | `users` | app/models/board/committee.py | `idx_board_committees_created_by_id` |
| `board_committees` | `created_by_id` | `users` | app/models/board/committee.py | `idx_board_committees_created_by_id` |
| `board_committees` | `parent_committee_id` | `board_committees` | app/models/board/committee.py | `idx_board_committees_parent_committee_id` |
| `board_committees` | `removed_by_id` | `users` | app/models/board/committee.py | `idx_board_committees_removed_by_id` |
| `board_documents` | `committee_id` | `board_committees` | app/models/board/document.py | `idx_board_documents_committee_id` |
| `board_documents` | `created_by_id` | `users` | app/models/board/document.py | `idx_board_documents_created_by_id` |
| `board_documents` | `meeting_id` | `board_meetings` | app/models/board/document.py | `idx_board_documents_meeting_id` |
| `board_documents` | `previous_version_id` | `board_documents` | app/models/board/document.py | `idx_board_documents_previous_version_id` |
| `board_documents` | `published_by_id` | `users` | app/models/board/document.py | `idx_board_documents_published_by_id` |
| `board_meeting_briefs` | `created_by_id` | `users` | app/models/board/brief.py | `idx_board_meeting_briefs_created_by_id` |
| `board_meeting_briefs` | `meeting_id` | `board_meetings` | app/models/board/brief.py | `idx_board_meeting_briefs_meeting_id` |
| `board_meetings` | `agenda_published_by_id` | `users` | app/models/board/meeting.py | `idx_board_meetings_agenda_published_by_id` |
| `board_meetings` | `created_by_id` | `users` | app/models/board/meeting.py | `idx_board_meetings_created_by_id` |
| `board_meetings` | `minutes_approved_by_id` | `users` | app/models/board/meeting.py | `idx_board_meetings_minutes_approved_by_id` |
| `board_meetings` | `notice_document_id` | `board_documents` | app/models/board/meeting.py | `idx_board_meetings_notice_document_id` |
| `board_meetings` | `notice_posted_by_id` | `users` | app/models/board/meeting.py | `idx_board_meetings_notice_posted_by_id` |
| `board_members` | `user_id` | `users` | app/models/board/member.py | `idx_board_members_user_id` |
| `board_minutes` | `approved_by_id` | `users` | app/models/board/minutes.py | `idx_board_minutes_approved_by_id` |
| `board_minutes` | `created_by_id` | `users` | app/models/board/minutes.py | `idx_board_minutes_created_by_id` |
| `board_minutes` | `meeting_id` | `board_meetings` | app/models/board/minutes.py | `idx_board_minutes_meeting_id` |
| `board_minutes` | `prepared_by_id` | `users` | app/models/board/minutes.py | `idx_board_minutes_prepared_by_id` |
| `board_minutes` | `published_by_id` | `users` | app/models/board/minutes.py | `idx_board_minutes_published_by_id` |
| `board_motions` | `adopted_vote_id` | `board_votes` | app/models/board/motion.py | `idx_board_motions_adopted_vote_id` |
| `board_motions` | `committee_id` | `board_committees` | app/models/board/motion.py | `idx_board_motions_committee_id` |
| `board_motions` | `created_by_id` | `users` | app/models/board/motion.py | `idx_board_motions_created_by_id` |
| `board_motions` | `created_by_id` | `users` | app/models/board/motion.py | `idx_board_motions_created_by_id` |
| `board_motions` | `meeting_id` | `board_meetings` | app/models/board/motion.py | `idx_board_motions_meeting_id` |
| `board_motions` | `meeting_id` | `board_meetings` | app/models/board/motion.py | `idx_board_motions_meeting_id` |
| `board_motions` | `moved_by_id` | `board_members` | app/models/board/motion.py | `idx_board_motions_moved_by_id` |
| `board_motions` | `originating_motion_id` | `board_motions` | app/models/board/motion.py | `idx_board_motions_originating_motion_id` |
| `board_motions` | `parent_motion_id` | `board_motions` | app/models/board/motion.py | `idx_board_motions_parent_motion_id` |
| `board_motions` | `proposed_by_id` | `board_members` | app/models/board/motion.py | `idx_board_motions_proposed_by_id` |
| `board_motions` | `published_by_id` | `users` | app/models/board/motion.py | `idx_board_motions_published_by_id` |
| `board_motions` | `referred_to_committee_id` | `board_committees` | app/models/board/motion.py | `idx_board_motions_referred_to_committee_id` |
| `board_motions` | `rescinded_by_motion_id` | `board_motions` | app/models/board/motion.py | `idx_board_motions_rescinded_by_motion_id` |
| `board_motions` | `seconded_by_id` | `board_members` | app/models/board/motion.py | `idx_board_motions_seconded_by_id` |
| `board_motions` | `superseded_by_resolution_id` | `board_resolutions` | app/models/board/motion.py | `idx_board_motions_superseded_by_resolution_id` |
| `board_motions` | `supersedes_resolution_id` | `board_resolutions` | app/models/board/motion.py | `idx_board_motions_supersedes_resolution_id` |
| `board_motions` | `vote_id` | `board_votes` | app/models/board/motion.py | `idx_board_motions_vote_id` |
| `board_public_comments` | `agenda_item_id` | `agenda_items` | app/models/board/public_comment.py | `idx_board_public_comments_agenda_item_id` |
| `board_public_comments` | `agenda_item_id` | `agenda_items` | app/models/board/public_comment.py | `idx_board_public_comments_agenda_item_id` |
| `board_public_comments` | `created_by_id` | `users` | app/models/board/public_comment.py | `idx_board_public_comments_created_by_id` |
| `board_public_comments` | `meeting_id` | `board_meetings` | app/models/board/public_comment.py | `idx_board_public_comments_meeting_id` |
| `board_public_comments` | `meeting_id` | `board_meetings` | app/models/board/public_comment.py | `idx_board_public_comments_meeting_id` |
| `board_public_comments` | `moderated_by_id` | `users` | app/models/board/public_comment.py | `idx_board_public_comments_moderated_by_id` |
| `board_public_comments` | `read_by_id` | `users` | app/models/board/public_comment.py | `idx_board_public_comments_read_by_id` |
| `board_public_comments` | `staff_response_by_id` | `users` | app/models/board/public_comment.py | `idx_board_public_comments_staff_response_by_id` |
| `board_reports` | `created_by` | `users` | app/models/board/report.py | `idx_board_reports_created_by` |
| `board_reports` | `created_by` | `users` | app/models/board/report.py | `idx_board_reports_created_by` |
| `board_reports` | `created_by` | `users` | app/models/board/report.py | `idx_board_reports_created_by` |
| `board_reports` | `last_updated_by` | `users` | app/models/board/report.py | `idx_board_reports_last_updated_by` |
| `board_reports` | `template_id` | `board_report_templates` | app/models/board/report.py | `idx_board_reports_template_id` |
| `board_reports` | `template_id` | `board_report_templates` | app/models/board/report.py | `idx_board_reports_template_id` |
| `board_votes` | `board_member_id` | `users` | app/models/board/vote.py | `idx_board_votes_board_member_id` |
| `board_votes` | `closed_by_id` | `users` | app/models/board/vote.py | `idx_board_votes_closed_by_id` |
| `board_votes` | `created_by_id` | `users` | app/models/board/vote.py | `idx_board_votes_created_by_id` |
| `board_votes` | `meeting_id` | `board_meetings` | app/models/board/vote.py | `idx_board_votes_meeting_id` |
| `board_votes` | `vote_id` | `board_votes` | app/models/board/vote.py | `idx_board_votes_vote_id` |
| `book_challenges` | `assigned_staff_id` | `users` | app/models/book_challenge.py | `idx_book_challenges_assigned_staff_id` |
| `book_challenges` | `catalog_item_id` | `catalog_items` | app/models/book_challenge.py | `idx_book_challenges_catalog_item_id` |
| `book_challenges` | `challenge_id` | `book_challenges` | app/models/book_challenge.py | `idx_book_challenges_challenge_id` |
| `book_challenges` | `created_by_id` | `users` | app/models/book_challenge.py | `idx_book_challenges_created_by_id` |
| `book_challenges` | `resolved_by_id` | `users` | app/models/book_challenge.py | `idx_book_challenges_resolved_by_id` |
| `book_clubs` | `discussion_guide_id` | `discussion_guides` | app/models/book_club.py | `idx_book_clubs_discussion_guide_id` |
| `book_clubs` | `requested_by_id` | `users` | app/models/book_club.py | `idx_book_clubs_requested_by_id` |
| `book_drops` | `check_in_result_id` | `check_in_results` | app/models/book_drop.py | `idx_book_drops_check_in_result_id` |
| `book_drops` | `checkout_id` | `checkouts` | app/models/book_drop.py | `idx_book_drops_checkout_id` |
| `book_drops` | `created_by_id` | `users` | app/models/book_drop.py | `idx_book_drops_created_by_id` |
| `book_drops` | `hold_id` | `holds` | app/models/book_drop.py | `idx_book_drops_hold_id` |
| `book_drops` | `hold_patron_id` | `users` | app/models/book_drop.py | `idx_book_drops_hold_patron_id` |
| `book_drops` | `item_copy_id` | `item_copies` | app/models/book_drop.py | `idx_book_drops_item_copy_id` |
| `book_drops` | `item_copy_id` | `item_copies` | app/models/book_drop.py | `idx_book_drops_item_copy_id` |
| `book_drops` | `patron_id` | `users` | app/models/book_drop.py | `idx_book_drops_patron_id` |
| `book_drops` | `resolved_by_id` | `users` | app/models/book_drop.py | `idx_book_drops_resolved_by_id` |
| `book_drops` | `resolved_by_id` | `users` | app/models/book_drop.py | `idx_book_drops_resolved_by_id` |
| `book_drops` | `sip2_device_id` | `sip2_devices` | app/models/book_drop.py | `idx_book_drops_sip2_device_id` |
| `building_status_logs` | `assigned_to_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_assigned_to_id` |
| `building_status_logs` | `changed_by_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_changed_by_id` |
| `building_status_logs` | `contact_id` | `emergency_contacts` | app/models/emergency_routing.py | `idx_building_status_logs_contact_id` |
| `building_status_logs` | `manager_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_manager_id` |
| `building_status_logs` | `reported_by_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_reported_by_id` |
| `building_status_logs` | `resolved_by_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_resolved_by_id` |
| `building_status_logs` | `user_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_user_id` |
| `building_status_logs` | `verified_by_id` | `users` | app/models/emergency_routing.py | `idx_building_status_logs_verified_by_id` |
| `cannabis_strains` | `answered_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_answered_by_id` |
| `cannabis_strains` | `catalog_item_id` | `catalog_items` | app/models/cannabis_strain.py | `idx_cannabis_strains_catalog_item_id` |
| `cannabis_strains` | `deleted_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_deleted_by_id` |
| `cannabis_strains` | `event_id` | `cannabis_events` | app/models/cannabis_strain.py | `idx_cannabis_strains_event_id` |
| `cannabis_strains` | `list_id` | `patron_strain_lists` | app/models/cannabis_strain.py | `idx_cannabis_strains_list_id` |
| `cannabis_strains` | `moderated_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_moderated_by_id` |
| `cannabis_strains` | `moderated_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_moderated_by_id` |
| `cannabis_strains` | `moderated_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_moderated_by_id` |
| `cannabis_strains` | `parent_reply_id` | `cannabis_discussion_replies` | app/models/cannabis_strain.py | `idx_cannabis_strains_parent_reply_id` |
| `cannabis_strains` | `reporter_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_reporter_id` |
| `cannabis_strains` | `resolved_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_resolved_by_id` |
| `cannabis_strains` | `resolved_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_resolved_by_id` |
| `cannabis_strains` | `review_id` | `strain_reviews` | app/models/cannabis_strain.py | `idx_cannabis_strains_review_id` |
| `cannabis_strains` | `review_id` | `strain_reviews` | app/models/cannabis_strain.py | `idx_cannabis_strains_review_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `strain_id` | `cannabis_strains` | app/models/cannabis_strain.py | `idx_cannabis_strains_strain_id` |
| `cannabis_strains` | `thread_id` | `cannabis_discussion_threads` | app/models/cannabis_strain.py | `idx_cannabis_strains_thread_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `user_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_user_id` |
| `cannabis_strains` | `verified_by_id` | `users` | app/models/cannabis_strain.py | `idx_cannabis_strains_verified_by_id` |
| `cataloging_queue` | `catalog_item_id` | `catalog_items` | app/models/cataloging.py | `idx_cataloging_queue_catalog_item_id` |
| `cataloging_queue` | `purchase_order_item_id` | `purchase_order_items` | app/models/cataloging.py | `idx_cataloging_queue_purchase_order_item_id` |
| `checkouts` | `item_copy_id` | `item_copies` | app/models/circulation.py | `idx_checkouts_item_copy_id` |
| `checkouts` | `pickup_location_id` | `branches` | app/models/circulation.py | `idx_checkouts_pickup_location_id` |
| `circulation_statistics` | `added_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_added_by_id` |
| `circulation_statistics` | `answered_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_answered_by_id` |
| `circulation_statistics` | `created_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_created_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `generated_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_generated_by_id` |
| `circulation_statistics` | `imported_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_imported_by_id` |
| `circulation_statistics` | `recorded_by_id` | `users` | app/models/usage_statistics.py | `idx_circulation_statistics_recorded_by_id` |
| `cohorts` | `cohort_id` | `cohorts` | app/models/cohort.py | `idx_cohorts_cohort_id` |
| `cohorts` | `cohort_id` | `cohorts` | app/models/cohort.py | `idx_cohorts_cohort_id` |
| `cohorts` | `course_id` | `courses` | app/models/cohort.py | `idx_cohorts_course_id` |
| `cohorts` | `created_by` | `users` | app/models/cohort.py | `idx_cohorts_created_by` |
| `cohorts` | `user_id` | `users` | app/models/cohort.py | `idx_cohorts_user_id` |
| `collection_alerts` | `catalog_item_id` | `catalog_items` | app/models/collection_alert.py | `idx_collection_alerts_catalog_item_id` |
| `collection_alerts` | `dismissed_by_id` | `users` | app/models/collection_alert.py | `idx_collection_alerts_dismissed_by_id` |
| `comic_series` | `added_by_id` | `users` | app/models/comic_cataloging.py | `idx_comic_series_added_by_id` |
| `comic_series` | `catalog_item_id` | `catalog_items` | app/models/comic_cataloging.py | `idx_comic_series_catalog_item_id` |
| `comic_series` | `sequel_to_arc_id` | `story_arcs` | app/models/comic_cataloging.py | `idx_comic_series_sequel_to_arc_id` |
| `compliance_requirements` | `approved_by_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_approved_by_id` |
| `compliance_requirements` | `approved_by_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_approved_by_id` |
| `compliance_requirements` | `assigned_to_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_assigned_to_id` |
| `compliance_requirements` | `assigned_to_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_assigned_to_id` |
| `compliance_requirements` | `generated_by_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_generated_by_id` |
| `compliance_requirements` | `implementation_owner_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_implementation_owner_id` |
| `compliance_requirements` | `incident_commander_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_incident_commander_id` |
| `compliance_requirements` | `last_verified_by_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_last_verified_by_id` |
| `compliance_requirements` | `reported_by_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_reported_by_id` |
| `compliance_requirements` | `requirement_id` | `compliance_requirements` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_requirement_id` |
| `compliance_requirements` | `reviewed_by_id` | `users` | app/models/unified_compliance_audit.py | `idx_compliance_requirements_reviewed_by_id` |
| `content_flags` | `content_flag_id` | `content_flags` | app/models/content_flag.py | `idx_content_flags_content_flag_id` |
| `courses` | `course_id` | `courses` | app/models/learning.py | `idx_courses_course_id` |
| `courses` | `course_id` | `courses` | app/models/learning.py | `idx_courses_course_id` |
| `courses` | `course_id` | `courses` | app/models/learning.py | `idx_courses_course_id` |
| `courses` | `external_resource_id` | `external_resources` | app/models/learning.py | `idx_courses_external_resource_id` |
| `courses` | `lesson_id` | `lessons` | app/models/learning.py | `idx_courses_lesson_id` |
| `courses` | `lesson_id` | `lessons` | app/models/learning.py | `idx_courses_lesson_id` |
| `courses` | `lesson_id` | `lessons` | app/models/learning.py | `idx_courses_lesson_id` |
| `courses` | `lesson_id` | `lessons` | app/models/learning.py | `idx_courses_lesson_id` |
| `courses` | `lesson_id` | `lessons` | app/models/learning.py | `idx_courses_lesson_id` |
| `courses` | `module_id` | `modules` | app/models/learning.py | `idx_courses_module_id` |
| `courses` | `skill_id` | `skills` | app/models/learning.py | `idx_courses_skill_id` |
| `courses` | `skill_id` | `skills` | app/models/learning.py | `idx_courses_skill_id` |
| `courses` | `skill_id` | `skills` | app/models/learning.py | `idx_courses_skill_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `courses` | `user_id` | `users` | app/models/learning.py | `idx_courses_user_id` |
| `eod_templates` | `assigned_to_id` | `users` | app/models/end_of_day.py | `idx_eod_templates_assigned_to_id` |
| `eod_templates` | `checked_by_id` | `users` | app/models/end_of_day.py | `idx_eod_templates_checked_by_id` |
| `eod_templates` | `completed_by_id` | `users` | app/models/end_of_day.py | `idx_eod_templates_completed_by_id` |
| `eod_templates` | `created_by_id` | `users` | app/models/end_of_day.py | `idx_eod_templates_created_by_id` |
| `eod_templates` | `template_id` | `eod_templates` | app/models/end_of_day.py | `idx_eod_templates_template_id` |
| `equipment` | `acknowledged_by_id` | `users` | app/models/equipment.py | `idx_equipment_acknowledged_by_id` |
| `equipment` | `agreement_id` | `equipment_agreements` | app/models/equipment.py | `idx_equipment_agreement_id` |
| `equipment` | `cancelled_by_id` | `users` | app/models/equipment.py | `idx_equipment_cancelled_by_id` |
| `equipment` | `checked_out_by_id` | `users` | app/models/equipment.py | `idx_equipment_checked_out_by_id` |
| `equipment` | `checkout_id` | `equipment_checkouts` | app/models/equipment.py | `idx_equipment_checkout_id` |
| `equipment` | `checkout_id` | `equipment_checkouts` | app/models/equipment.py | `idx_equipment_checkout_id` |
| `equipment` | `confirmed_by_id` | `users` | app/models/equipment.py | `idx_equipment_confirmed_by_id` |
| `equipment` | `created_by_id` | `users` | app/models/equipment.py | `idx_equipment_created_by_id` |
| `equipment` | `maintenance_id` | `equipment_maintenance` | app/models/equipment.py | `idx_equipment_maintenance_id` |
| `equipment` | `performed_by_id` | `users` | app/models/equipment.py | `idx_equipment_performed_by_id` |
| `equipment` | `processed_by_id` | `users` | app/models/equipment.py | `idx_equipment_processed_by_id` |
| `equipment` | `recorded_by_id` | `users` | app/models/equipment.py | `idx_equipment_recorded_by_id` |
| `equipment` | `reservation_id` | `equipment_reservations` | app/models/equipment.py | `idx_equipment_reservation_id` |
| `equipment` | `resolved_by_id` | `users` | app/models/equipment.py | `idx_equipment_resolved_by_id` |
| `equipment` | `returned_to_id` | `users` | app/models/equipment.py | `idx_equipment_returned_to_id` |
| `equipment` | `revoked_by_id` | `users` | app/models/equipment.py | `idx_equipment_revoked_by_id` |
| `event_registrations` | `event_id` | `events` | app/models/event_registration.py | `idx_event_registrations_event_id` |
| `event_review_responses` | `author_id` | `users` | app/models/review_response.py | `idx_event_review_responses_author_id` |
| `event_review_responses` | `author_id` | `users` | app/models/review_response.py | `idx_event_review_responses_author_id` |
| `event_review_responses` | `author_id` | `users` | app/models/review_response.py | `idx_event_review_responses_author_id` |
| `event_review_responses` | `borrow_id` | `indie_ebook_borrows` | app/models/review_response.py | `idx_event_review_responses_borrow_id` |
| `event_review_responses` | `moderated_by_id` | `users` | app/models/review_response.py | `idx_event_review_responses_moderated_by_id` |
| `event_review_responses` | `moderated_by_id` | `users` | app/models/review_response.py | `idx_event_review_responses_moderated_by_id` |
| `event_review_responses` | `moderated_by_id` | `users` | app/models/review_response.py | `idx_event_review_responses_moderated_by_id` |
| `event_review_responses` | `review_id` | `event_reviews` | app/models/review_response.py | `idx_event_review_responses_review_id` |
| `event_review_responses` | `review_id` | `strain_reviews` | app/models/review_response.py | `idx_event_review_responses_review_id` |
| `favorites` | `catalog_item_id` | `catalog_items` | app/models/favorite.py | `idx_favorites_catalog_item_id` |
| `favorites` | `user_id` | `users` | app/models/favorite.py | `idx_favorites_user_id` |
| `fines` | `checkout_id` | `checkouts` | app/models/fine.py | `idx_fines_checkout_id` |
| `fines` | `created_by_id` | `users` | app/models/fine.py | `idx_fines_created_by_id` |
| `fines` | `created_by_id` | `users` | app/models/fine.py | `idx_fines_created_by_id` |
| `fines` | `fine_id` | `fines` | app/models/fine.py | `idx_fines_fine_id` |
| `fines` | `processed_by_id` | `users` | app/models/fine.py | `idx_fines_processed_by_id` |
| `fines` | `user_id` | `users` | app/models/fine.py | `idx_fines_user_id` |
| `fines` | `user_id` | `users` | app/models/fine.py | `idx_fines_user_id` |
| `fines` | `user_id` | `users` | app/models/fine.py | `idx_fines_user_id` |
| `fines` | `waived_by_id` | `users` | app/models/fine.py | `idx_fines_waived_by_id` |
| `focus_time_blocks` | `backup_contact_id` | `users` | app/models/focus_time.py | `idx_focus_time_blocks_backup_contact_id` |
| `focus_time_blocks` | `escalated_to_id` | `users` | app/models/focus_time.py | `idx_focus_time_blocks_escalated_to_id` |
| `focus_time_blocks` | `overridden_by_id` | `users` | app/models/focus_time.py | `idx_focus_time_blocks_overridden_by_id` |
| `focus_time_blocks` | `recurrence_parent_id` | `focus_time_blocks` | app/models/focus_time.py | `idx_focus_time_blocks_recurrence_parent_id` |
| `found_items` | `confirmed_by_id` | `users` | app/models/found_items.py | `idx_found_items_confirmed_by_id` |
| `found_items` | `logged_by_id` | `users` | app/models/found_items.py | `idx_found_items_logged_by_id` |
| `found_items` | `picked_up_by_id` | `users` | app/models/found_items.py | `idx_found_items_picked_up_by_id` |
| `found_items` | `reviewed_by_id` | `users` | app/models/found_items.py | `idx_found_items_reviewed_by_id` |
| `found_items` | `storage_location_id` | `found_item_storage_locations` | app/models/found_items.py | `idx_found_items_storage_location_id` |
| `found_items` | `uploaded_by_id` | `users` | app/models/found_items.py | `idx_found_items_uploaded_by_id` |
| `funds` | `purchase_order_id` | `purchase_orders` | app/models/acquisition.py | `idx_funds_purchase_order_id` |
| `genealogy_inquiries` | `responded_by` | `users` | app/models/genealogy.py | `idx_genealogy_inquiries_responded_by` |
| `genealogy_inquiries` | `reviewed_by` | `users` | app/models/genealogy.py | `idx_genealogy_inquiries_reviewed_by` |
| `genealogy_research_projects` | `completed_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_completed_by` |
| `genealogy_research_projects` | `created_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_created_by` |
| `genealogy_research_projects` | `created_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_created_by` |
| `genealogy_research_projects` | `created_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_created_by` |
| `genealogy_research_projects` | `created_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_created_by` |
| `genealogy_research_projects` | `created_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_created_by` |
| `genealogy_research_projects` | `created_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_created_by` |
| `genealogy_research_projects` | `invited_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_invited_by` |
| `genealogy_research_projects` | `reviewed_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_reviewed_by` |
| `genealogy_research_projects` | `uploaded_by` | `users` | app/models/genealogy_research.py | `idx_genealogy_research_projects_uploaded_by` |
| `home_delivery_applications` | `application_id` | `home_delivery_applications` | app/models/home-delivery.py | `idx_home_delivery_applications_application_id` |
| `home_delivery_applications` | `approved_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_approved_by_id` |
| `home_delivery_applications` | `assigned_volunteer_id` | `delivery_volunteers` | app/models/home-delivery.py | `idx_home_delivery_applications_assigned_volunteer_id` |
| `home_delivery_applications` | `checkout_id` | `checkouts` | app/models/home-delivery.py | `idx_home_delivery_applications_checkout_id` |
| `home_delivery_applications` | `created_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_created_by_id` |
| `home_delivery_applications` | `delivery_route_id` | `delivery_routes` | app/models/home-delivery.py | `idx_home_delivery_applications_delivery_route_id` |
| `home_delivery_applications` | `enrolled_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_enrolled_by_id` |
| `home_delivery_applications` | `follow_up_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_follow_up_by_id` |
| `home_delivery_applications` | `fulfilled_in_delivery_id` | `deliveries` | app/models/home-delivery.py | `idx_home_delivery_applications_fulfilled_in_delivery_id` |
| `home_delivery_applications` | `item_copy_id` | `item_copies` | app/models/home-delivery.py | `idx_home_delivery_applications_item_copy_id` |
| `home_delivery_applications` | `item_id` | `catalog_items` | app/models/home-delivery.py | `idx_home_delivery_applications_item_id` |
| `home_delivery_applications` | `item_id` | `catalog_items` | app/models/home-delivery.py | `idx_home_delivery_applications_item_id` |
| `home_delivery_applications` | `packed_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_packed_by_id` |
| `home_delivery_applications` | `patron_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_patron_id` |
| `home_delivery_applications` | `patron_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_patron_id` |
| `home_delivery_applications` | `reviewed_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_reviewed_by_id` |
| `home_delivery_applications` | `route_id` | `delivery_routes` | app/models/home-delivery.py | `idx_home_delivery_applications_route_id` |
| `home_delivery_applications` | `selected_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_selected_by_id` |
| `home_delivery_applications` | `user_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_user_id` |
| `home_delivery_applications` | `verified_by_id` | `users` | app/models/home-delivery.py | `idx_home_delivery_applications_verified_by_id` |
| `indie_authors` | `cataloged_by_id` | `users` | app/models/indie_author.py | `idx_indie_authors_cataloged_by_id` |
| `indie_authors` | `review_deleted_by_id` | `users` | app/models/indie_author.py | `idx_indie_authors_review_deleted_by_id` |
| `indie_authors` | `reviewer_id` | `users` | app/models/indie_author.py | `idx_indie_authors_reviewer_id` |
| `indie_authors` | `staff_reviewer_id` | `users` | app/models/indie_author.py | `idx_indie_authors_staff_reviewer_id` |
| `indie_authors` | `verified_by_id` | `users` | app/models/indie_author.py | `idx_indie_authors_verified_by_id` |
| `indie_reading_lists` | `ebook_id` | `indie_ebooks` | app/models/indie_reading_list.py | `idx_indie_reading_lists_ebook_id` |
| `indie_reading_lists` | `list_id` | `indie_reading_lists` | app/models/indie_reading_list.py | `idx_indie_reading_lists_list_id` |
| `indie_reading_lists` | `user_id` | `users` | app/models/indie_reading_list.py | `idx_indie_reading_lists_user_id` |
| `internet_policy_acceptances` | `active_bypass_id` | `filter_bypass_requests` | app/models/cipa_compliance.py | `idx_internet_policy_acceptances_active_bypass_id` |
| `internet_policy_acceptances` | `approved_by_id` | `users` | app/models/cipa_compliance.py | `idx_internet_policy_acceptances_approved_by_id` |
| `internet_policy_acceptances` | `generated_by_id` | `users` | app/models/cipa_compliance.py | `idx_internet_policy_acceptances_generated_by_id` |
| `internet_policy_acceptances` | `policy_acceptance_id` | `internet_policy_acceptances` | app/models/cipa_compliance.py | `idx_internet_policy_acceptances_policy_acceptance_id` |
| `internet_policy_acceptances` | `revoked_by_id` | `users` | app/models/cipa_compliance.py | `idx_internet_policy_acceptances_revoked_by_id` |
| `internet_policy_acceptances` | `terminated_by_id` | `users` | app/models/cipa_compliance.py | `idx_internet_policy_acceptances_terminated_by_id` |
| `item_copies` | `audit_id` | `inventory_audits` | app/models/inventory.py | `idx_item_copies_audit_id` |
| `item_copies` | `catalog_item_id` | `catalog_items` | app/models/inventory.py | `idx_item_copies_catalog_item_id` |
| `item_copies` | `created_by_id` | `users` | app/models/inventory.py | `idx_item_copies_created_by_id` |
| `item_copies` | `item_copy_id` | `item_copies` | app/models/inventory.py | `idx_item_copies_item_copy_id` |
| `item_copies` | `item_copy_id` | `item_copies` | app/models/inventory.py | `idx_item_copies_item_copy_id` |
| `item_copies` | `purchase_order_item_id` | `purchase_order_items` | app/models/inventory.py | `idx_item_copies_purchase_order_item_id` |
| `item_copies` | `reported_by_id` | `users` | app/models/inventory.py | `idx_item_copies_reported_by_id` |
| `item_copies` | `scanned_by_id` | `users` | app/models/inventory.py | `idx_item_copies_scanned_by_id` |
| `item_lifecycle_events` | `item_copy_id` | `item_copies` | app/models/lifecycle.py | `idx_item_lifecycle_events_item_copy_id` |
| `item_lifecycle_events` | `performed_by_id` | `users` | app/models/lifecycle.py | `idx_item_lifecycle_events_performed_by_id` |
| `item_lifecycle_events` | `related_audit_id` | `inventory_audits` | app/models/lifecycle.py | `idx_item_lifecycle_events_related_audit_id` |
| `item_lifecycle_events` | `related_checkout_id` | `checkouts` | app/models/lifecycle.py | `idx_item_lifecycle_events_related_checkout_id` |
| `item_lifecycle_events` | `related_po_id` | `purchase_orders` | app/models/lifecycle.py | `idx_item_lifecycle_events_related_po_id` |
| `item_lifecycle_events` | `related_weeding_id` | `weeding_candidates` | app/models/lifecycle.py | `idx_item_lifecycle_events_related_weeding_id` |
| `knowledge_entries` | `added_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_added_by_id` |
| `knowledge_entries` | `answered_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_answered_by_id` |
| `knowledge_entries` | `article_id` | `staff_knowledge_articles` | app/models/knowledge_base.py | `idx_knowledge_entries_article_id` |
| `knowledge_entries` | `article_id` | `staff_knowledge_articles` | app/models/knowledge_base.py | `idx_knowledge_entries_article_id` |
| `knowledge_entries` | `article_id` | `staff_knowledge_articles` | app/models/knowledge_base.py | `idx_knowledge_entries_article_id` |
| `knowledge_entries` | `assigned_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_assigned_by_id` |
| `knowledge_entries` | `changed_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_changed_by_id` |
| `knowledge_entries` | `matched_faq_id` | `knowledge_entries` | app/models/knowledge_base.py | `idx_knowledge_entries_matched_faq_id` |
| `knowledge_entries` | `matched_pattern_id` | `faq_patterns` | app/models/knowledge_base.py | `idx_knowledge_entries_matched_pattern_id` |
| `knowledge_entries` | `related_article_id` | `staff_knowledge_articles` | app/models/knowledge_base.py | `idx_knowledge_entries_related_article_id` |
| `knowledge_entries` | `reviewed_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_reviewed_by_id` |
| `knowledge_entries` | `support_ticket_id` | `support_tickets` | app/models/knowledge_base.py | `idx_knowledge_entries_support_ticket_id` |
| `knowledge_entries` | `updated_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_updated_by_id` |
| `knowledge_entries` | `updated_by_id` | `users` | app/models/knowledge_base.py | `idx_knowledge_entries_updated_by_id` |
| `law_enforcement_requests` | `completed_by_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_completed_by_id` |
| `law_enforcement_requests` | `created_by_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_created_by_id` |
| `law_enforcement_requests` | `created_by_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_created_by_id` |
| `law_enforcement_requests` | `legal_reviewer_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_legal_reviewer_id` |
| `law_enforcement_requests` | `patron_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_patron_id` |
| `law_enforcement_requests` | `performed_by_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_performed_by_id` |
| `law_enforcement_requests` | `responding_staff_id` | `users` | app/models/law_enforcement_request.py | `idx_law_enforcement_requests_responding_staff_id` |
| `learning_paths` | `course_id` | `courses` | app/models/learning_path.py | `idx_learning_paths_course_id` |
| `learning_paths` | `created_by_id` | `users` | app/models/learning_path.py | `idx_learning_paths_created_by_id` |
| `learning_paths` | `learning_path_id` | `learning_paths` | app/models/learning_path.py | `idx_learning_paths_learning_path_id` |
| `learning_paths` | `learning_path_id` | `learning_paths` | app/models/learning_path.py | `idx_learning_paths_learning_path_id` |
| `learning_paths` | `user_id` | `users` | app/models/learning_path.py | `idx_learning_paths_user_id` |
| `legal_topics` | `catalog_item_id` | `catalog_items` | app/models/legal.py | `idx_legal_topics_catalog_item_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `created_by_id` | `users` | app/models/legal.py | `idx_legal_topics_created_by_id` |
| `legal_topics` | `fee_waiver_form_id` | `legal_forms` | app/models/legal.py | `idx_legal_topics_fee_waiver_form_id` |
| `legal_topics` | `last_reviewed_by_id` | `users` | app/models/legal.py | `idx_legal_topics_last_reviewed_by_id` |
| `legal_topics` | `last_reviewed_by_id` | `users` | app/models/legal.py | `idx_legal_topics_last_reviewed_by_id` |
| `legal_topics` | `patron_id` | `users` | app/models/legal.py | `idx_legal_topics_patron_id` |
| `legal_topics` | `patron_id` | `users` | app/models/legal.py | `idx_legal_topics_patron_id` |
| `legal_topics` | `patron_id` | `users` | app/models/legal.py | `idx_legal_topics_patron_id` |
| `legal_topics` | `patron_id` | `users` | app/models/legal.py | `idx_legal_topics_patron_id` |
| `legal_topics` | `provider_id` | `legal_service_providers` | app/models/legal.py | `idx_legal_topics_provider_id` |
| `legal_topics` | `rule_id` | `deadline_rules` | app/models/legal.py | `idx_legal_topics_rule_id` |
| `legal_topics` | `staff_reviewed_by_id` | `users` | app/models/legal.py | `idx_legal_topics_staff_reviewed_by_id` |
| `legal_topics` | `superseded_by_id` | `legal_forms` | app/models/legal.py | `idx_legal_topics_superseded_by_id` |
| `legal_topics` | `user_id` | `users` | app/models/legal.py | `idx_legal_topics_user_id` |
| `library_agents` | `agent_id` | `library_agents` | app/models/ai_agents.py | `idx_library_agents_agent_id` |
| `library_agents` | `agent_id` | `library_agents` | app/models/ai_agents.py | `idx_library_agents_agent_id` |
| `library_agents` | `created_by_id` | `users` | app/models/ai_agents.py | `idx_library_agents_created_by_id` |
| `library_agents` | `user_id` | `users` | app/models/ai_agents.py | `idx_library_agents_user_id` |
| `library_card_applications` | `reviewed_by_id` | `users` | app/models/card_application.py | `idx_library_card_applications_reviewed_by_id` |
| `library_card_applications` | `user_id` | `users` | app/models/card_application.py | `idx_library_card_applications_user_id` |
| `library_systems` | `approved_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_approved_by_id` |
| `library_systems` | `billing_member_id` | `consortium_members` | app/models/multi_branch.py | `idx_library_systems_billing_member_id` |
| `library_systems` | `billing_record_id` | `consortium_billing` | app/models/multi_branch.py | `idx_library_systems_billing_record_id` |
| `library_systems` | `cancelled_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_cancelled_by_id` |
| `library_systems` | `created_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_created_by_id` |
| `library_systems` | `created_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_created_by_id` |
| `library_systems` | `hold_id` | `holds` | app/models/multi_branch.py | `idx_library_systems_hold_id` |
| `library_systems` | `home_branch_id` | `branches` | app/models/multi_branch.py | `idx_library_systems_home_branch_id` |
| `library_systems` | `last_circulated_branch_id` | `branches` | app/models/multi_branch.py | `idx_library_systems_last_circulated_branch_id` |
| `library_systems` | `lending_member_id` | `consortium_members` | app/models/multi_branch.py | `idx_library_systems_lending_member_id` |
| `library_systems` | `liaison_user_id` | `users` | app/models/multi_branch.py | `idx_library_systems_liaison_user_id` |
| `library_systems` | `patron_user_id` | `users` | app/models/multi_branch.py | `idx_library_systems_patron_user_id` |
| `library_systems` | `picked_up_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_picked_up_by_id` |
| `library_systems` | `received_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_received_by_id` |
| `library_systems` | `received_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_received_by_id` |
| `library_systems` | `received_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_received_by_id` |
| `library_systems` | `requested_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_requested_by_id` |
| `library_systems` | `scanned_in_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_scanned_in_by_id` |
| `library_systems` | `set_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_set_by_id` |
| `library_systems` | `shipped_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_shipped_by_id` |
| `library_systems` | `transit_request_id` | `transit_requests` | app/models/multi_branch.py | `idx_library_systems_transit_request_id` |
| `library_systems` | `updated_by_id` | `users` | app/models/multi_branch.py | `idx_library_systems_updated_by_id` |
| `lost_item_records` | `added_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_added_by_id` |
| `lost_item_records` | `assessed_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_assessed_by_id` |
| `lost_item_records` | `assigned_to_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_assigned_to_id` |
| `lost_item_records` | `catalog_item_id` | `catalog_items` | app/models/lost_damaged.py | `idx_lost_item_records_catalog_item_id` |
| `lost_item_records` | `catalog_item_id` | `catalog_items` | app/models/lost_damaged.py | `idx_lost_item_records_catalog_item_id` |
| `lost_item_records` | `checkout_id` | `checkouts` | app/models/lost_damaged.py | `idx_lost_item_records_checkout_id` |
| `lost_item_records` | `checkout_id` | `checkouts` | app/models/lost_damaged.py | `idx_lost_item_records_checkout_id` |
| `lost_item_records` | `checkout_id` | `checkouts` | app/models/lost_damaged.py | `idx_lost_item_records_checkout_id` |
| `lost_item_records` | `completed_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_completed_by_id` |
| `lost_item_records` | `confirmed_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_confirmed_by_id` |
| `lost_item_records` | `created_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_created_by_id` |
| `lost_item_records` | `credit_fine_id` | `fines` | app/models/lost_damaged.py | `idx_lost_item_records_credit_fine_id` |
| `lost_item_records` | `credit_fine_id` | `fines` | app/models/lost_damaged.py | `idx_lost_item_records_credit_fine_id` |
| `lost_item_records` | `damaged_item_record_id` | `damaged_item_records` | app/models/lost_damaged.py | `idx_lost_item_records_damaged_item_record_id` |
| `lost_item_records` | `filed_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_filed_by_id` |
| `lost_item_records` | `fine_id` | `fines` | app/models/lost_damaged.py | `idx_lost_item_records_fine_id` |
| `lost_item_records` | `fine_id` | `fines` | app/models/lost_damaged.py | `idx_lost_item_records_fine_id` |
| `lost_item_records` | `item_copy_id` | `item_copies` | app/models/lost_damaged.py | `idx_lost_item_records_item_copy_id` |
| `lost_item_records` | `item_copy_id` | `item_copies` | app/models/lost_damaged.py | `idx_lost_item_records_item_copy_id` |
| `lost_item_records` | `item_copy_id` | `item_copies` | app/models/lost_damaged.py | `idx_lost_item_records_item_copy_id` |
| `lost_item_records` | `item_copy_id` | `item_copies` | app/models/lost_damaged.py | `idx_lost_item_records_item_copy_id` |
| `lost_item_records` | `lost_item_record_id` | `lost_item_records` | app/models/lost_damaged.py | `idx_lost_item_records_lost_item_record_id` |
| `lost_item_records` | `repaired_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_repaired_by_id` |
| `lost_item_records` | `reported_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_reported_by_id` |
| `lost_item_records` | `reported_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_reported_by_id` |
| `lost_item_records` | `resolved_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_resolved_by_id` |
| `lost_item_records` | `resolved_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_resolved_by_id` |
| `lost_item_records` | `reviewed_by_id` | `users` | app/models/lost_damaged.py | `idx_lost_item_records_reviewed_by_id` |
| `makerspace_resources` | `approved_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_approved_by_id` |
| `makerspace_resources` | `cancelled_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_cancelled_by_id` |
| `makerspace_resources` | `certification_awarded_id` | `makerspace_certifications` | app/models/makerspace.py | `idx_makerspace_resources_certification_awarded_id` |
| `makerspace_resources` | `certified_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_certified_by_id` |
| `makerspace_resources` | `checked_in_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_checked_in_by_id` |
| `makerspace_resources` | `consumable_id` | `makerspace_consumables` | app/models/makerspace.py | `idx_makerspace_resources_consumable_id` |
| `makerspace_resources` | `created_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_created_by_id` |
| `makerspace_resources` | `created_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_created_by_id` |
| `makerspace_resources` | `instructor_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_instructor_id` |
| `makerspace_resources` | `investigated_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_investigated_by_id` |
| `makerspace_resources` | `involved_user_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_involved_user_id` |
| `makerspace_resources` | `job_id` | `makerspace_jobs` | app/models/makerspace.py | `idx_makerspace_resources_job_id` |
| `makerspace_resources` | `parent_workshop_id` | `makerspace_workshops` | app/models/makerspace.py | `idx_makerspace_resources_parent_workshop_id` |
| `makerspace_resources` | `payment_id` | `makerspace_payments` | app/models/makerspace.py | `idx_makerspace_resources_payment_id` |
| `makerspace_resources` | `payment_id` | `makerspace_payments` | app/models/makerspace.py | `idx_makerspace_resources_payment_id` |
| `makerspace_resources` | `payment_id` | `makerspace_payments` | app/models/makerspace.py | `idx_makerspace_resources_payment_id` |
| `makerspace_resources` | `performed_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_performed_by_id` |
| `makerspace_resources` | `picked_up_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_picked_up_by_id` |
| `makerspace_resources` | `processed_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_processed_by_id` |
| `makerspace_resources` | `recorded_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_recorded_by_id` |
| `makerspace_resources` | `reported_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_reported_by_id` |
| `makerspace_resources` | `reservation_id` | `makerspace_reservations` | app/models/makerspace.py | `idx_makerspace_resources_reservation_id` |
| `makerspace_resources` | `resolved_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_resolved_by_id` |
| `makerspace_resources` | `reviewed_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_reviewed_by_id` |
| `makerspace_resources` | `room_id` | `rooms` | app/models/makerspace.py | `idx_makerspace_resources_room_id` |
| `makerspace_resources` | `scheduled_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_scheduled_by_id` |
| `makerspace_resources` | `suspended_by_id` | `users` | app/models/makerspace.py | `idx_makerspace_resources_suspended_by_id` |
| `manga_cataloging_templates` | `created_by_id` | `users` | app/models/manga_cataloging.py | `idx_manga_cataloging_templates_created_by_id` |
| `manga_cataloging_templates` | `previous_volume_id` | `manga_volume_records` | app/models/manga_cataloging.py | `idx_manga_cataloging_templates_previous_volume_id` |
| `manga_cataloging_templates` | `template_id` | `manga_cataloging_templates` | app/models/manga_cataloging.py | `idx_manga_cataloging_templates_template_id` |
| `medical_emergency_alerts` | `aed_location_id` | `aed_locations` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_aed_location_id` |
| `medical_emergency_alerts` | `branch_id` | `branches` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_branch_id` |
| `medical_emergency_alerts` | `branch_id` | `branches` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_branch_id` |
| `medical_emergency_alerts` | `branch_id` | `branches` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_branch_id` |
| `medical_emergency_alerts` | `caller_id` | `users` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_caller_id` |
| `medical_emergency_alerts` | `created_by_id` | `users` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_created_by_id` |
| `medical_emergency_alerts` | `first_aid_kit_location_id` | `first_aid_kit_locations` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_first_aid_kit_location_id` |
| `medical_emergency_alerts` | `patron_id` | `users` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_patron_id` |
| `medical_emergency_alerts` | `patron_id` | `users` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_patron_id` |
| `medical_emergency_alerts` | `resolved_by_id` | `users` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_resolved_by_id` |
| `medical_emergency_alerts` | `staff_id` | `users` | app/models/emergency_alert.py | `idx_medical_emergency_alerts_staff_id` |
| `meeting_action_items` | `agenda_item_id` | `agenda_items` | app/models/board/action_item.py | `idx_meeting_action_items_agenda_item_id` |
| `meeting_action_items` | `assigned_by_id` | `users` | app/models/board/action_item.py | `idx_meeting_action_items_assigned_by_id` |
| `meeting_action_items` | `assigned_to_id` | `users` | app/models/board/action_item.py | `idx_meeting_action_items_assigned_to_id` |
| `meeting_action_items` | `board_update_meeting_id` | `board_meetings` | app/models/board/action_item.py | `idx_meeting_action_items_board_update_meeting_id` |
| `meeting_action_items` | `created_by_id` | `users` | app/models/board/action_item.py | `idx_meeting_action_items_created_by_id` |
| `meeting_action_items` | `meeting_id` | `board_meetings` | app/models/board/action_item.py | `idx_meeting_action_items_meeting_id` |
| `meeting_attendance` | `created_by_id` | `users` | app/models/board/attendance.py | `idx_meeting_attendance_created_by_id` |
| `meeting_attendance` | `excused_by_id` | `users` | app/models/board/attendance.py | `idx_meeting_attendance_excused_by_id` |
| `meeting_attendance` | `meeting_id` | `board_meetings` | app/models/board/attendance.py | `idx_meeting_attendance_meeting_id` |
| `newsletter_subscriptions` | `category_id` | `interest_categories` | app/models/marketing.py | `idx_newsletter_subscriptions_category_id` |
| `newsletter_subscriptions` | `category_id` | `interest_categories` | app/models/marketing.py | `idx_newsletter_subscriptions_category_id` |
| `newsletter_subscriptions` | `created_by_id` | `users` | app/models/marketing.py | `idx_newsletter_subscriptions_created_by_id` |
| `newsletter_subscriptions` | `parent_id` | `interest_categories` | app/models/marketing.py | `idx_newsletter_subscriptions_parent_id` |
| `newsletter_subscriptions` | `subscription_id` | `newsletter_subscriptions` | app/models/marketing.py | `idx_newsletter_subscriptions_subscription_id` |
| `newsletter_subscriptions` | `subscription_id` | `newsletter_subscriptions` | app/models/marketing.py | `idx_newsletter_subscriptions_subscription_id` |
| `notification_preferences` | `announcement_id` | `training_announcements` | app/models/notification.py | `idx_notification_preferences_announcement_id` |
| `notification_preferences` | `course_id` | `courses` | app/models/notification.py | `idx_notification_preferences_course_id` |
| `notification_preferences` | `patron_id` | `users` | app/models/notification.py | `idx_notification_preferences_patron_id` |
| `notification_preferences` | `user_id` | `users` | app/models/notification.py | `idx_notification_preferences_user_id` |
| `notification_preferences` | `user_id` | `users` | app/models/notification.py | `idx_notification_preferences_user_id` |
| `notification_preferences` | `user_id` | `users` | app/models/notification.py | `idx_notification_preferences_user_id` |
| `notification_preferences` | `user_id` | `users` | app/models/notification.py | `idx_notification_preferences_user_id` |
| `offline_modes` | `activated_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_activated_by_id` |
| `offline_modes` | `activated_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_activated_by_id` |
| `offline_modes` | `assessed_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_assessed_by_id` |
| `offline_modes` | `assigned_to_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_assigned_to_id` |
| `offline_modes` | `branch_id` | `branches` | app/models/emergency_operations.py | `idx_offline_modes_branch_id` |
| `offline_modes` | `cascade_id` | `emergency_contact_cascades` | app/models/emergency_operations.py | `idx_offline_modes_cascade_id` |
| `offline_modes` | `cascade_id` | `emergency_contact_cascades` | app/models/emergency_operations.py | `idx_offline_modes_cascade_id` |
| `offline_modes` | `contact_id` | `operation_contact_cascades` | app/models/emergency_operations.py | `idx_offline_modes_contact_id` |
| `offline_modes` | `created_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_created_by_id` |
| `offline_modes` | `created_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_created_by_id` |
| `offline_modes` | `created_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_created_by_id` |
| `offline_modes` | `created_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_created_by_id` |
| `offline_modes` | `created_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_created_by_id` |
| `offline_modes` | `deactivated_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_deactivated_by_id` |
| `offline_modes` | `execution_log_id` | `cascade_execution_logs` | app/models/emergency_operations.py | `idx_offline_modes_execution_log_id` |
| `offline_modes` | `form_id` | `paper_backup_forms` | app/models/emergency_operations.py | `idx_offline_modes_form_id` |
| `offline_modes` | `initiated_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_initiated_by_id` |
| `offline_modes` | `item_id` | `catalog_items` | app/models/emergency_operations.py | `idx_offline_modes_item_id` |
| `offline_modes` | `item_id` | `item_copies` | app/models/emergency_operations.py | `idx_offline_modes_item_id` |
| `offline_modes` | `lead_assessor_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_lead_assessor_id` |
| `offline_modes` | `lead_staff_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_lead_staff_id` |
| `offline_modes` | `patron_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_patron_id` |
| `offline_modes` | `processed_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_processed_by_id` |
| `offline_modes` | `project_id` | `collection_recovery_projects` | app/models/emergency_operations.py | `idx_offline_modes_project_id` |
| `offline_modes` | `reviewed_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_reviewed_by_id` |
| `offline_modes` | `updated_by_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_updated_by_id` |
| `offline_modes` | `vendor_id` | `vendors` | app/models/emergency_operations.py | `idx_offline_modes_vendor_id` |
| `offline_modes` | `volunteer_coordinator_id` | `users` | app/models/emergency_operations.py | `idx_offline_modes_volunteer_coordinator_id` |
| `organization_features` | `updated_by_id` | `users` | app/models/organization_features.py | `idx_organization_features_updated_by_id` |
| `outreach_partners` | `applied_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_applied_by_id` |
| `outreach_partners` | `branch_id` | `branches` | app/models/outreach.py | `idx_outreach_partners_branch_id` |
| `outreach_partners` | `cancelled_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_cancelled_by_id` |
| `outreach_partners` | `checked_out_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_checked_out_by_id` |
| `outreach_partners` | `collected_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_collected_by_id` |
| `outreach_partners` | `created_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_created_by_id` |
| `outreach_partners` | `created_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_created_by_id` |
| `outreach_partners` | `created_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_created_by_id` |
| `outreach_partners` | `current_deposit_id` | `outreach_deposits` | app/models/outreach.py | `idx_outreach_partners_current_deposit_id` |
| `outreach_partners` | `deposit_id` | `outreach_deposits` | app/models/outreach.py | `idx_outreach_partners_deposit_id` |
| `outreach_partners` | `deposit_id` | `outreach_deposits` | app/models/outreach.py | `idx_outreach_partners_deposit_id` |
| `outreach_partners` | `fine_id` | `fines` | app/models/outreach.py | `idx_outreach_partners_fine_id` |
| `outreach_partners` | `generated_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_generated_by_id` |
| `outreach_partners` | `institutional_card_id` | `institutional_cards` | app/models/outreach.py | `idx_outreach_partners_institutional_card_id` |
| `outreach_partners` | `institutional_card_id` | `institutional_cards` | app/models/outreach.py | `idx_outreach_partners_institutional_card_id` |
| `outreach_partners` | `issued_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_issued_by_id` |
| `outreach_partners` | `item_copy_id` | `item_copies` | app/models/outreach.py | `idx_outreach_partners_item_copy_id` |
| `outreach_partners` | `item_copy_id` | `item_copies` | app/models/outreach.py | `idx_outreach_partners_item_copy_id` |
| `outreach_partners` | `outreach_visit_id` | `outreach_visits` | app/models/outreach.py | `idx_outreach_partners_outreach_visit_id` |
| `outreach_partners` | `parent_visit_id` | `outreach_visits` | app/models/outreach.py | `idx_outreach_partners_parent_visit_id` |
| `outreach_partners` | `processed_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_processed_by_id` |
| `outreach_partners` | `refunded_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_refunded_by_id` |
| `outreach_partners` | `template_id` | `outreach_notification_templates` | app/models/outreach.py | `idx_outreach_partners_template_id` |
| `outreach_partners` | `triggered_by_user_id` | `users` | app/models/outreach.py | `idx_outreach_partners_triggered_by_user_id` |
| `outreach_partners` | `updated_by_id` | `users` | app/models/outreach.py | `idx_outreach_partners_updated_by_id` |
| `outreach_partners` | `visit_id` | `outreach_visits` | app/models/outreach.py | `idx_outreach_partners_visit_id` |
| `overdrive_checkouts` | `catalog_item_id` | `catalog_items` | app/models/overdrive.py | `idx_overdrive_checkouts_catalog_item_id` |
| `panic_alerts` | `acknowledged_by_user_id` | `users` | app/models/panic_alert.py | `idx_panic_alerts_acknowledged_by_user_id` |
| `panic_alerts` | `branch_id` | `branches` | app/models/panic_alert.py | `idx_panic_alerts_branch_id` |
| `panic_alerts` | `triggered_by_user_id` | `users` | app/models/panic_alert.py | `idx_panic_alerts_triggered_by_user_id` |
| `panic_alerts` | `user_id` | `users` | app/models/panic_alert.py | `idx_panic_alerts_user_id` |
| `patron_activities` | `checkout_id` | `checkouts` | app/models/patron_activity.py | `idx_patron_activities_checkout_id` |
| `patron_activities` | `fine_id` | `fines` | app/models/patron_activity.py | `idx_patron_activities_fine_id` |
| `patron_activities` | `hold_id` | `holds` | app/models/patron_activity.py | `idx_patron_activities_hold_id` |
| `patron_activities` | `item_id` | `catalog_items` | app/models/patron_activity.py | `idx_patron_activities_item_id` |
| `patron_activities` | `staff_id` | `users` | app/models/patron_activity.py | `idx_patron_activities_staff_id` |
| `patron_boundaries` | `approved_by_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_approved_by_id` |
| `patron_boundaries` | `created_by_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_created_by_id` |
| `patron_boundaries` | `created_by_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_created_by_id` |
| `patron_boundaries` | `escalated_by_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_escalated_by_id` |
| `patron_boundaries` | `escalated_to_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_escalated_to_id` |
| `patron_boundaries` | `staff_member_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_staff_member_id` |
| `patron_boundaries` | `staff_member_id` | `users` | app/models/patron_boundaries.py | `idx_patron_boundaries_staff_member_id` |
| `patron_merge_audits` | `merged_by_id` | `users` | app/models/patron_merge_audit.py | `idx_patron_merge_audits_merged_by_id` |
| `patron_merge_audits` | `primary_patron_id` | `users` | app/models/patron_merge_audit.py | `idx_patron_merge_audits_primary_patron_id` |
| `patron_notes` | `author_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_author_id` |
| `patron_notes` | `changed_by_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_changed_by_id` |
| `patron_notes` | `created_by_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_created_by_id` |
| `patron_notes` | `deleted_by_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_deleted_by_id` |
| `patron_notes` | `note_id` | `patron_notes` | app/models/patron_communication.py | `idx_patron_notes_note_id` |
| `patron_notes` | `patron_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_patron_id` |
| `patron_notes` | `patron_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_patron_id` |
| `patron_notes` | `patron_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_patron_id` |
| `patron_notes` | `sender_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_sender_id` |
| `patron_notes` | `set_by_id` | `users` | app/models/patron_communication.py | `idx_patron_notes_set_by_id` |
| `patron_tags_definitions` | `added_by_id` | `users` | app/models/patron_segmentation.py | `idx_patron_tags_definitions_added_by_id` |
| `patron_tags_definitions` | `assigned_by_id` | `users` | app/models/patron_segmentation.py | `idx_patron_tags_definitions_assigned_by_id` |
| `patron_tags_definitions` | `created_by_id` | `users` | app/models/patron_segmentation.py | `idx_patron_tags_definitions_created_by_id` |
| `patron_tags_definitions` | `created_by_id` | `users` | app/models/patron_segmentation.py | `idx_patron_tags_definitions_created_by_id` |
| `permissions` | `permission_id` | `permissions` | app/models/permission.py | `idx_permissions_permission_id` |
| `policy_overrides` | `approved_by_id` | `users` | app/models/professional_judgment.py | `idx_policy_overrides_approved_by_id` |
| `policy_overrides` | `proposed_by_id` | `users` | app/models/professional_judgment.py | `idx_policy_overrides_proposed_by_id` |
| `policy_overrides` | `recognized_by_id` | `users` | app/models/professional_judgment.py | `idx_policy_overrides_recognized_by_id` |
| `policy_overrides` | `reviewed_by_id` | `users` | app/models/professional_judgment.py | `idx_policy_overrides_reviewed_by_id` |
| `policy_overrides` | `reviewed_by_id` | `users` | app/models/professional_judgment.py | `idx_policy_overrides_reviewed_by_id` |
| `policy_overrides` | `submitted_by_id` | `users` | app/models/professional_judgment.py | `idx_policy_overrides_submitted_by_id` |
| `print_jobs` | `approved_by_id` | `users` | app/models/print.py | `idx_print_jobs_approved_by_id` |
| `print_jobs` | `completed_by_id` | `users` | app/models/print.py | `idx_print_jobs_completed_by_id` |
| `print_jobs` | `created_by_id` | `users` | app/models/print.py | `idx_print_jobs_created_by_id` |
| `print_jobs` | `print_job_id` | `print_jobs` | app/models/print.py | `idx_print_jobs_print_job_id` |
| `print_jobs` | `release_station_id` | `print_release_stations` | app/models/print.py | `idx_print_jobs_release_station_id` |
| `print_jobs` | `resolved_by_id` | `users` | app/models/print.py | `idx_print_jobs_resolved_by_id` |
| `print_notices` | `checkout_id` | `checkouts` | app/models/print_notice.py | `idx_print_notices_checkout_id` |
| `print_notices` | `closed_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_closed_by_id` |
| `print_notices` | `created_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_created_by_id` |
| `print_notices` | `created_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_created_by_id` |
| `print_notices` | `created_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_created_by_id` |
| `print_notices` | `fine_id` | `fines` | app/models/print_notice.py | `idx_print_notices_fine_id` |
| `print_notices` | `hold_id` | `holds` | app/models/print_notice.py | `idx_print_notices_hold_id` |
| `print_notices` | `mailed_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_mailed_by_id` |
| `print_notices` | `mailed_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_mailed_by_id` |
| `print_notices` | `patron_id` | `users` | app/models/print_notice.py | `idx_print_notices_patron_id` |
| `print_notices` | `patron_id` | `users` | app/models/print_notice.py | `idx_print_notices_patron_id` |
| `print_notices` | `printed_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_printed_by_id` |
| `print_notices` | `printed_by_id` | `users` | app/models/print_notice.py | `idx_print_notices_printed_by_id` |
| `privacy_alerts` | `acknowledged_by_id` | `users` | app/models/monitoring.py | `idx_privacy_alerts_acknowledged_by_id` |
| `privacy_alerts` | `resolved_by_id` | `users` | app/models/monitoring.py | `idx_privacy_alerts_resolved_by_id` |
| `proxy_configurations` | `created_by_id` | `users` | app/models/database_subscription.py | `idx_proxy_configurations_created_by_id` |
| `proxy_configurations` | `created_by_id` | `users` | app/models/database_subscription.py | `idx_proxy_configurations_created_by_id` |
| `proxy_configurations` | `proxy_config_id` | `proxy_configurations` | app/models/database_subscription.py | `idx_proxy_configurations_proxy_config_id` |
| `proxy_configurations` | `user_id` | `users` | app/models/database_subscription.py | `idx_proxy_configurations_user_id` |
| `proxy_configurations` | `vendor_id` | `database_vendors` | app/models/database_subscription.py | `idx_proxy_configurations_vendor_id` |
| `pto_requests` | `approved_by` | `users` | app/models/pto.py | `idx_pto_requests_approved_by` |
| `pto_requests` | `approver_id` | `users` | app/models/pto.py | `idx_pto_requests_approver_id` |
| `pto_requests` | `coverage_manager_assigned` | `users` | app/models/pto.py | `idx_pto_requests_coverage_manager_assigned` |
| `pto_requests` | `pto_request_id` | `pto_requests` | app/models/pto.py | `idx_pto_requests_pto_request_id` |
| `pto_requests` | `pto_request_id` | `pto_requests` | app/models/pto.py | `idx_pto_requests_pto_request_id` |
| `public_records_requests` | `created_by_id` | `users` | app/models/public_records_request.py | `idx_public_records_requests_created_by_id` |
| `public_records_requests` | `performed_by_id` | `users` | app/models/public_records_request.py | `idx_public_records_requests_performed_by_id` |
| `public_records_requests` | `redacted_by_id` | `users` | app/models/public_records_request.py | `idx_public_records_requests_redacted_by_id` |
| `public_records_requests` | `reviewed_by_id` | `users` | app/models/public_records_request.py | `idx_public_records_requests_reviewed_by_id` |
| `reading_lists` | `catalog_item_id` | `catalog_items` | app/models/reading_list.py | `idx_reading_lists_catalog_item_id` |
| `reading_lists` | `list_id` | `reading_lists` | app/models/reading_list.py | `idx_reading_lists_list_id` |
| `reading_lists` | `user_id` | `users` | app/models/reading_list.py | `idx_reading_lists_user_id` |
| `reading_logs` | `badge_id` | `school_badges` | app/models/reading.py | `idx_reading_logs_badge_id` |
| `reading_logs` | `bundle_id` | `take_home_reading_bundles` | app/models/reading.py | `idx_reading_logs_bundle_id` |
| `reading_logs` | `challenge_id` | `family_reading_challenges` | app/models/reading.py | `idx_reading_logs_challenge_id` |
| `reading_logs` | `child_user_id` | `users` | app/models/reading.py | `idx_reading_logs_child_user_id` |
| `reading_logs` | `librarian_id` | `users` | app/models/reading.py | `idx_reading_logs_librarian_id` |
| `reading_logs` | `module_id` | `teacher_training_modules` | app/models/reading.py | `idx_reading_logs_module_id` |
| `reading_logs` | `parent_user_id` | `users` | app/models/reading.py | `idx_reading_logs_parent_user_id` |
| `reading_logs` | `program_id` | `reading_programs` | app/models/reading.py | `idx_reading_logs_program_id` |
| `reading_logs` | `program_id` | `reading_programs` | app/models/reading.py | `idx_reading_logs_program_id` |
| `reading_logs` | `program_id` | `reading_programs` | app/models/reading.py | `idx_reading_logs_program_id` |
| `reading_logs` | `program_id` | `reading_programs` | app/models/reading.py | `idx_reading_logs_program_id` |
| `reading_logs` | `reading_list_id` | `shared_reading_lists` | app/models/reading.py | `idx_reading_logs_reading_list_id` |
| `reading_logs` | `registration_id` | `reading_registrations` | app/models/reading.py | `idx_reading_logs_registration_id` |
| `reading_logs` | `slot_id` | `librarian_consultation_slots` | app/models/reading.py | `idx_reading_logs_slot_id` |
| `reading_logs` | `suggested_by_id` | `users` | app/models/reading.py | `idx_reading_logs_suggested_by_id` |
| `reading_logs` | `updated_by_id` | `users` | app/models/reading.py | `idx_reading_logs_updated_by_id` |
| `rfid_readers` | `inventory_audit_id` | `inventory_audits` | app/models/rfid.py | `idx_rfid_readers_inventory_audit_id` |
| `rfid_readers` | `operator_id` | `users` | app/models/rfid.py | `idx_rfid_readers_operator_id` |
| `rfid_readers` | `patron_id` | `users` | app/models/rfid.py | `idx_rfid_readers_patron_id` |
| `rfid_readers` | `programmed_by_id` | `users` | app/models/rfid.py | `idx_rfid_readers_programmed_by_id` |
| `rfid_readers` | `programmed_by_reader_id` | `rfid_readers` | app/models/rfid.py | `idx_rfid_readers_programmed_by_reader_id` |
| `rfid_readers` | `resolved_by_id` | `users` | app/models/rfid.py | `idx_rfid_readers_resolved_by_id` |
| `rfid_readers` | `rfid_tag_id` | `rfid_tags` | app/models/rfid.py | `idx_rfid_readers_rfid_tag_id` |
| `rooms` | `approved_by` | `users` | app/models/room.py | `idx_rooms_approved_by` |
| `rooms` | `cancelled_by` | `users` | app/models/room.py | `idx_rooms_cancelled_by` |
| `rooms` | `completed_by` | `users` | app/models/room.py | `idx_rooms_completed_by` |
| `rooms` | `parent_reservation_id` | `room_reservations` | app/models/room.py | `idx_rooms_parent_reservation_id` |
| `rooms` | `released_early_by` | `users` | app/models/room.py | `idx_rooms_released_early_by` |
| `rooms` | `reservation_id` | `room_reservations` | app/models/room.py | `idx_rooms_reservation_id` |
| `rooms` | `reservation_id` | `room_reservations` | app/models/room.py | `idx_rooms_reservation_id` |
| `rubrics` | `created_by_id` | `users` | app/models/rubric.py | `idx_rubrics_created_by_id` |
| `rubrics` | `rubric_id` | `rubrics` | app/models/rubric.py | `idx_rubrics_rubric_id` |
| `rubrics` | `rubric_id` | `rubrics` | app/models/rubric.py | `idx_rubrics_rubric_id` |
| `rubrics` | `user_id` | `users` | app/models/rubric.py | `idx_rubrics_user_id` |
| `schedule_generations` | `approved_by_id` | `users` | app/models/fair_scheduling.py | `idx_schedule_generations_approved_by_id` |
| `schedule_generations` | `covering_shift_id` | `staff_shifts` | app/models/fair_scheduling.py | `idx_schedule_generations_covering_shift_id` |
| `schedule_generations` | `covering_staff_id` | `users` | app/models/fair_scheduling.py | `idx_schedule_generations_covering_staff_id` |
| `schedule_generations` | `exported_by_id` | `users` | app/models/fair_scheduling.py | `idx_schedule_generations_exported_by_id` |
| `schedule_generations` | `generated_by_id` | `users` | app/models/fair_scheduling.py | `idx_schedule_generations_generated_by_id` |
| `schedule_generations` | `handled_by_id` | `users` | app/models/fair_scheduling.py | `idx_schedule_generations_handled_by_id` |
| `schedule_generations` | `original_shift_id` | `staff_shifts` | app/models/fair_scheduling.py | `idx_schedule_generations_original_shift_id` |
| `schedule_generations` | `published_by_id` | `users` | app/models/fair_scheduling.py | `idx_schedule_generations_published_by_id` |
| `security_systems` | `camera_system_id` | `camera_systems` | app/models/security_integration.py | `idx_security_systems_camera_system_id` |
| `security_systems` | `door_lock_id` | `door_locks` | app/models/security_integration.py | `idx_security_systems_door_lock_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `security_system_id` | `security_systems` | app/models/security_integration.py | `idx_security_systems_security_system_id` |
| `security_systems` | `triggered_by_id` | `users` | app/models/security_integration.py | `idx_security_systems_triggered_by_id` |
| `series_reading_order` | `bibframe_work_id` | `bibframe_works` | app/models/series_management.py | `idx_series_reading_order_bibframe_work_id` |
| `series_reading_order` | `bibframe_work_id` | `bibframe_works` | app/models/series_management.py | `idx_series_reading_order_bibframe_work_id` |
| `series_reading_order` | `created_by_id` | `users` | app/models/series_management.py | `idx_series_reading_order_created_by_id` |
| `series_reading_order` | `created_by_id` | `users` | app/models/series_management.py | `idx_series_reading_order_created_by_id` |
| `series_reading_order` | `first_book_bibframe_work_id` | `bibframe_works` | app/models/series_management.py | `idx_series_reading_order_first_book_bibframe_work_id` |
| `series_reading_order` | `fulfilled_by_bibframe_work_id` | `bibframe_works` | app/models/series_management.py | `idx_series_reading_order_fulfilled_by_bibframe_work_id` |
| `series_reading_order` | `verified_by_id` | `users` | app/models/series_management.py | `idx_series_reading_order_verified_by_id` |
| `shared_events` | `agreement_id` | `partnership_agreements` | app/models/partner_collaboration.py | `idx_shared_events_agreement_id` |
| `shared_events` | `approved_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_approved_by_id` |
| `shared_events` | `approved_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_approved_by_id` |
| `shared_events` | `approved_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_approved_by_id` |
| `shared_events` | `contact_id` | `partner_contact_directory` | app/models/partner_collaboration.py | `idx_shared_events_contact_id` |
| `shared_events` | `created_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_created_by_id` |
| `shared_events` | `created_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_created_by_id` |
| `shared_events` | `created_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_created_by_id` |
| `shared_events` | `created_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_created_by_id` |
| `shared_events` | `created_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_created_by_id` |
| `shared_events` | `created_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_created_by_id` |
| `shared_events` | `grant_lead_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_grant_lead_id` |
| `shared_events` | `lead_facilitator_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_lead_facilitator_id` |
| `shared_events` | `lead_organizer_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_lead_organizer_id` |
| `shared_events` | `presented_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_presented_by_id` |
| `shared_events` | `program_manager_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_program_manager_id` |
| `shared_events` | `providing_partner_id` | `outreach_partners` | app/models/partner_collaboration.py | `idx_shared_events_providing_partner_id` |
| `shared_events` | `recorded_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_recorded_by_id` |
| `shared_events` | `report_id` | `partner_impact_reports` | app/models/partner_collaboration.py | `idx_shared_events_report_id` |
| `shared_events` | `requester_user_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_requester_user_id` |
| `shared_events` | `reviewed_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_reviewed_by_id` |
| `shared_events` | `sent_by_id` | `users` | app/models/partner_collaboration.py | `idx_shared_events_sent_by_id` |
| `shift_swap_listings` | `approved_by_id` | `users` | app/models/shift_swap.py | `idx_shift_swap_listings_approved_by_id` |
| `shift_swap_listings` | `claim_id` | `shift_swap_claims` | app/models/shift_swap.py | `idx_shift_swap_listings_claim_id` |
| `shift_swap_listings` | `giver_listing_id` | `shift_swap_listings` | app/models/shift_swap.py | `idx_shift_swap_listings_giver_listing_id` |
| `shift_swap_listings` | `match_id` | `shift_swap_matches` | app/models/shift_swap.py | `idx_shift_swap_listings_match_id` |
| `shift_swap_listings` | `taker_listing_id` | `shift_swap_listings` | app/models/shift_swap.py | `idx_shift_swap_listings_taker_listing_id` |
| `shift_swap_listings` | `withdrawn_by_id` | `users` | app/models/shift_swap.py | `idx_shift_swap_listings_withdrawn_by_id` |
| `signage_display` | `branch_id` | `branches` | app/models/signage.py | `idx_signage_display_branch_id` |
| `signage_display` | `branch_id` | `branches` | app/models/signage.py | `idx_signage_display_branch_id` |
| `signage_display` | `branch_id` | `branches` | app/models/signage.py | `idx_signage_display_branch_id` |
| `signage_display` | `content_id` | `signage_content` | app/models/signage.py | `idx_signage_display_content_id` |
| `signage_display` | `content_id` | `signage_content` | app/models/signage.py | `idx_signage_display_content_id` |
| `signage_display` | `content_id` | `signage_content` | app/models/signage.py | `idx_signage_display_content_id` |
| `signage_display` | `content_id` | `signage_content` | app/models/signage.py | `idx_signage_display_content_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `created_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_created_by_user_id` |
| `signage_display` | `default_content_id` | `signage_content` | app/models/signage.py | `idx_signage_display_default_content_id` |
| `signage_display` | `display_id` | `signage_display` | app/models/signage.py | `idx_signage_display_display_id` |
| `signage_display` | `display_id` | `signage_display` | app/models/signage.py | `idx_signage_display_display_id` |
| `signage_display` | `display_id` | `signage_display` | app/models/signage.py | `idx_signage_display_display_id` |
| `signage_display` | `display_id` | `signage_display` | app/models/signage.py | `idx_signage_display_display_id` |
| `signage_display` | `display_template_id` | `signage_template` | app/models/signage.py | `idx_signage_display_display_template_id` |
| `signage_display` | `event_id` | `events` | app/models/signage.py | `idx_signage_display_event_id` |
| `signage_display` | `event_id` | `events` | app/models/signage.py | `idx_signage_display_event_id` |
| `signage_display` | `reviewed_by_user_id` | `users` | app/models/signage.py | `idx_signage_display_reviewed_by_user_id` |
| `signage_display` | `template_id` | `signage_template` | app/models/signage.py | `idx_signage_display_template_id` |
| `signage_weather_trigger` | `content_id` | `signage_content` | app/models/signage_advanced.py | `idx_signage_weather_trigger_content_id` |
| `signage_weather_trigger` | `content_id` | `signage_content` | app/models/signage_advanced.py | `idx_signage_weather_trigger_content_id` |
| `signage_weather_trigger` | `content_id` | `signage_content` | app/models/signage_advanced.py | `idx_signage_weather_trigger_content_id` |
| `signage_weather_trigger` | `created_by_user_id` | `users` | app/models/signage_advanced.py | `idx_signage_weather_trigger_created_by_user_id` |
| `signage_weather_trigger` | `created_by_user_id` | `users` | app/models/signage_advanced.py | `idx_signage_weather_trigger_created_by_user_id` |
| `signage_weather_trigger` | `created_by_user_id` | `users` | app/models/signage_advanced.py | `idx_signage_weather_trigger_created_by_user_id` |
| `signage_weather_trigger` | `occupancy_sensor_id` | `signage_occupancy_sensor` | app/models/signage_advanced.py | `idx_signage_weather_trigger_occupancy_sensor_id` |
| `sip2_transactions` | `catalog_item_id` | `catalog_items` | app/models/sip2.py | `idx_sip2_transactions_catalog_item_id` |
| `sip2_transactions` | `checkout_id` | `checkouts` | app/models/sip2.py | `idx_sip2_transactions_checkout_id` |
| `sip2_transactions` | `user_id` | `users` | app/models/sip2.py | `idx_sip2_transactions_user_id` |
| `sms_queue` | `created_by_user_id` | `users` | app/models/sms.py | `idx_sms_queue_created_by_user_id` |
| `sms_queue` | `initiated_by_user_id` | `users` | app/models/sms.py | `idx_sms_queue_initiated_by_user_id` |
| `sms_queue` | `sms_queue_id` | `sms_queue` | app/models/sms.py | `idx_sms_queue_sms_queue_id` |
| `sms_queue` | `updated_by_user_id` | `users` | app/models/sms.py | `idx_sms_queue_updated_by_user_id` |
| `staff_onboarding` | `acknowledged_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_acknowledged_by_id` |
| `staff_onboarding` | `assigned_to_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_assigned_to_id` |
| `staff_onboarding` | `buddy_mentor_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_buddy_mentor_id` |
| `staff_onboarding` | `completed_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_completed_by_id` |
| `staff_onboarding` | `created_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_created_by_id` |
| `staff_onboarding` | `facilitator_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_facilitator_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `onboarding_id` | `staff_onboarding` | app/models/onboarding.py | `idx_staff_onboarding_onboarding_id` |
| `staff_onboarding` | `policy_id` | `policies` | app/models/onboarding.py | `idx_staff_onboarding_policy_id` |
| `staff_onboarding` | `provided_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_provided_by_id` |
| `staff_onboarding` | `provisioned_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_provisioned_by_id` |
| `staff_onboarding` | `published_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_published_by_id` |
| `staff_onboarding` | `requested_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_requested_by_id` |
| `staff_onboarding` | `revoked_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_revoked_by_id` |
| `staff_onboarding` | `scheduled_with_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_scheduled_with_id` |
| `staff_onboarding` | `supersedes_policy_id` | `policies` | app/models/onboarding.py | `idx_staff_onboarding_supersedes_policy_id` |
| `staff_onboarding` | `system_access_id` | `system_access` | app/models/onboarding.py | `idx_staff_onboarding_system_access_id` |
| `staff_onboarding` | `training_module_id` | `training_modules` | app/models/onboarding.py | `idx_staff_onboarding_training_module_id` |
| `staff_onboarding` | `user_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_user_id` |
| `staff_onboarding` | `verified_by_id` | `users` | app/models/onboarding.py | `idx_staff_onboarding_verified_by_id` |
| `staff_panic_alerts` | `approved_by_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_approved_by_id` |
| `staff_panic_alerts` | `created_by_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_created_by_id` |
| `staff_panic_alerts` | `created_by_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_created_by_id` |
| `staff_panic_alerts` | `incident_report_id` | `staff_incident_reports` | app/models/staff_safety.py | `idx_staff_panic_alerts_incident_report_id` |
| `staff_panic_alerts` | `reporting_staff_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_reporting_staff_id` |
| `staff_panic_alerts` | `responded_by_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_responded_by_id` |
| `staff_panic_alerts` | `responder_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_responder_id` |
| `staff_panic_alerts` | `staff_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_staff_id` |
| `staff_panic_alerts` | `staff_id` | `users` | app/models/staff_safety.py | `idx_staff_panic_alerts_staff_id` |
| `staff_picks_lists` | `added_by_id` | `users` | app/models/staff_picks.py | `idx_staff_picks_lists_added_by_id` |
| `staff_picks_lists` | `catalog_item_id` | `catalog_items` | app/models/staff_picks.py | `idx_staff_picks_lists_catalog_item_id` |
| `staff_picks_lists` | `created_by_id` | `users` | app/models/staff_picks.py | `idx_staff_picks_lists_created_by_id` |
| `staff_picks_lists` | `list_id` | `staff_picks_lists` | app/models/staff_picks.py | `idx_staff_picks_lists_list_id` |
| `staff_shifts` | `affected_shift_id` | `staff_shifts` | app/models/staff_schedule_fairness.py | `idx_staff_shifts_affected_shift_id` |
| `staff_shifts` | `affected_shift_id` | `staff_shifts` | app/models/staff_schedule_fairness.py | `idx_staff_shifts_affected_shift_id` |
| `staff_shifts` | `approved_by_id` | `users` | app/models/staff_schedule_fairness.py | `idx_staff_shifts_approved_by_id` |
| `staff_shifts` | `created_by_id` | `users` | app/models/staff_schedule_fairness.py | `idx_staff_shifts_created_by_id` |
| `storytime_series` | `assigned_leader_id` | `users` | app/models/storytime.py | `idx_storytime_series_assigned_leader_id` |
| `storytime_series` | `caregiver_contact_id` | `caregiver_contacts` | app/models/storytime.py | `idx_storytime_series_caregiver_contact_id` |
| `storytime_series` | `primary_leader_id` | `users` | app/models/storytime.py | `idx_storytime_series_primary_leader_id` |
| `storytime_series` | `sub_leader_id` | `storytime_sub_leaders` | app/models/storytime.py | `idx_storytime_series_sub_leader_id` |
| `storytime_series` | `sub_leader_id` | `storytime_sub_leaders` | app/models/storytime.py | `idx_storytime_series_sub_leader_id` |
| `storytime_series` | `theme_id` | `storytime_themes` | app/models/storytime.py | `idx_storytime_series_theme_id` |
| `strategic_plans` | `approved_by_id` | `users` | app/models/strategic.py | `idx_strategic_plans_approved_by_id` |
| `strategic_plans` | `approved_by_id` | `users` | app/models/strategic.py | `idx_strategic_plans_approved_by_id` |
| `strategic_plans` | `created_by_id` | `users` | app/models/strategic.py | `idx_strategic_plans_created_by_id` |
| `strategic_plans` | `created_by_id` | `users` | app/models/strategic.py | `idx_strategic_plans_created_by_id` |
| `strategic_plans` | `goal_id` | `strategic_goals` | app/models/strategic.py | `idx_strategic_plans_goal_id` |
| `strategic_plans` | `goal_id` | `strategic_goals` | app/models/strategic.py | `idx_strategic_plans_goal_id` |
| `strategic_plans` | `goal_id` | `strategic_goals` | app/models/strategic.py | `idx_strategic_plans_goal_id` |
| `strategic_plans` | `goal_id` | `strategic_goals` | app/models/strategic.py | `idx_strategic_plans_goal_id` |
| `strategic_plans` | `metric_id` | `strategic_metrics` | app/models/strategic.py | `idx_strategic_plans_metric_id` |
| `strategic_plans` | `milestone_id` | `strategic_milestones` | app/models/strategic.py | `idx_strategic_plans_milestone_id` |
| `strategic_plans` | `owner_id` | `users` | app/models/strategic.py | `idx_strategic_plans_owner_id` |
| `strategic_plans` | `parent_goal_id` | `strategic_goals` | app/models/strategic.py | `idx_strategic_plans_parent_goal_id` |
| `strategic_plans` | `parent_id` | `strategic_comments` | app/models/strategic.py | `idx_strategic_plans_parent_id` |
| `strategic_plans` | `plan_id` | `strategic_plans` | app/models/strategic.py | `idx_strategic_plans_plan_id` |
| `strategic_plans` | `plan_id` | `strategic_plans` | app/models/strategic.py | `idx_strategic_plans_plan_id` |
| `strategic_plans` | `recorded_by_id` | `users` | app/models/strategic.py | `idx_strategic_plans_recorded_by_id` |
| `strategic_plans` | `related_goal_id` | `strategic_goals` | app/models/strategic.py | `idx_strategic_plans_related_goal_id` |
| `strategic_plans` | `related_milestone_id` | `strategic_milestones` | app/models/strategic.py | `idx_strategic_plans_related_milestone_id` |
| `strategic_plans` | `uploaded_by_id` | `users` | app/models/strategic.py | `idx_strategic_plans_uploaded_by_id` |
| `strategic_plans` | `user_id` | `users` | app/models/strategic.py | `idx_strategic_plans_user_id` |
| `strategic_plans` | `user_id` | `users` | app/models/strategic.py | `idx_strategic_plans_user_id` |
| `strategic_plans` | `user_id` | `users` | app/models/strategic.py | `idx_strategic_plans_user_id` |
| `streaming_service_configs` | `streaming_item_id` | `streaming_catalog_items` | app/models/streaming.py | `idx_streaming_service_configs_streaming_item_id` |
| `support_tickets` | `assigned_to_id` | `users` | app/models/support_ticket.py | `idx_support_tickets_assigned_to_id` |
| `system_status_logs` | `issue_id` | `system_status_logs` | app/models/system_status.py | `idx_system_status_logs_issue_id` |
| `system_status_logs` | `reported_by_id` | `users` | app/models/system_status.py | `idx_system_status_logs_reported_by_id` |
| `system_status_logs` | `resolved_by_id` | `users` | app/models/system_status.py | `idx_system_status_logs_resolved_by_id` |
| `system_status_logs` | `reviewed_by_id` | `users` | app/models/system_status.py | `idx_system_status_logs_reviewed_by_id` |
| `system_status_logs` | `started_by_id` | `users` | app/models/system_status.py | `idx_system_status_logs_started_by_id` |
| `system_status_logs` | `trigger_issue_id` | `system_status_logs` | app/models/system_status.py | `idx_system_status_logs_trigger_issue_id` |
| `system_status_logs` | `user_id` | `users` | app/models/system_status.py | `idx_system_status_logs_user_id` |
| `task_batch_suggestions` | `accepted_by_id` | `users` | app/models/task_batching.py | `idx_task_batch_suggestions_accepted_by_id` |
| `task_batch_suggestions` | `created_by_id` | `users` | app/models/task_batching.py | `idx_task_batch_suggestions_created_by_id` |
| `tech_assistance_staff` | `approved_by` | `users` | app/models/tech_booking.py | `idx_tech_assistance_staff_approved_by` |
| `tech_assistance_staff` | `assigned_coordinator_id` | `tech_assistance_staff` | app/models/tech_booking.py | `idx_tech_assistance_staff_assigned_coordinator_id` |
| `tech_assistance_staff` | `booking_id` | `tech_assistance_bookings` | app/models/tech_booking.py | `idx_tech_assistance_staff_booking_id` |
| `tech_assistance_staff` | `booking_id` | `tech_assistance_bookings` | app/models/tech_booking.py | `idx_tech_assistance_staff_booking_id` |
| `tech_assistance_staff` | `booking_id` | `tech_assistance_bookings` | app/models/tech_booking.py | `idx_tech_assistance_staff_booking_id` |
| `tech_assistance_staff` | `cancelled_by` | `users` | app/models/tech_booking.py | `idx_tech_assistance_staff_cancelled_by` |
| `tech_assistance_staff` | `created_by` | `users` | app/models/tech_booking.py | `idx_tech_assistance_staff_created_by` |
| `tech_assistance_staff` | `follow_up_booking_id` | `tech_assistance_bookings` | app/models/tech_booking.py | `idx_tech_assistance_staff_follow_up_booking_id` |
| `tech_assistance_staff` | `original_booking_id` | `tech_assistance_bookings` | app/models/tech_booking.py | `idx_tech_assistance_staff_original_booking_id` |
| `tech_assistance_staff` | `volunteer_id` | `users` | app/models/tech_booking.py | `idx_tech_assistance_staff_volunteer_id` |
| `teen_volunteers` | `approved_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_approved_by_id` |
| `teen_volunteers` | `assigned_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_assigned_by_id` |
| `teen_volunteers` | `assigned_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_assigned_by_id` |
| `teen_volunteers` | `branch_id` | `branches` | app/models/teen_volunteer.py | `idx_teen_volunteers_branch_id` |
| `teen_volunteers` | `letter_of_recommendation_written_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_letter_of_recommendation_written_by_id` |
| `teen_volunteers` | `paired_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_paired_by_id` |
| `teen_volunteers` | `picked_up_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_picked_up_by_id` |
| `teen_volunteers` | `requested_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_requested_by_id` |
| `teen_volunteers` | `signed_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_signed_by_id` |
| `teen_volunteers` | `supervised_by_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_supervised_by_id` |
| `teen_volunteers` | `task_id` | `teen_volunteer_tasks` | app/models/teen_volunteer.py | `idx_teen_volunteers_task_id` |
| `teen_volunteers` | `user_id` | `users` | app/models/teen_volunteer.py | `idx_teen_volunteers_user_id` |
| `threat_alerts` | `all_clear_initiated_by_id` | `users` | app/models/threat_response.py | `idx_threat_alerts_all_clear_initiated_by_id` |
| `threat_alerts` | `announced_by_id` | `users` | app/models/threat_response.py | `idx_threat_alerts_announced_by_id` |
| `threat_alerts` | `child_patron_id` | `users` | app/models/threat_response.py | `idx_threat_alerts_child_patron_id` |
| `threat_alerts` | `created_by_id` | `users` | app/models/threat_response.py | `idx_threat_alerts_created_by_id` |
| `threat_alerts` | `evacuation_route_id` | `evacuation_routes` | app/models/threat_response.py | `idx_threat_alerts_evacuation_route_id` |
| `threat_alerts` | `parent_patron_id` | `users` | app/models/threat_response.py | `idx_threat_alerts_parent_patron_id` |
| `threat_alerts` | `rally_point_id` | `rally_points` | app/models/threat_response.py | `idx_threat_alerts_rally_point_id` |
| `threat_alerts` | `rally_point_id` | `rally_points` | app/models/threat_response.py | `idx_threat_alerts_rally_point_id` |
| `threat_alerts` | `reviewed_by_id` | `users` | app/models/threat_response.py | `idx_threat_alerts_reviewed_by_id` |
| `threat_alerts` | `threat_alert_id` | `threat_alerts` | app/models/threat_response.py | `idx_threat_alerts_threat_alert_id` |
| `threat_alerts` | `threat_alert_id` | `threat_alerts` | app/models/threat_response.py | `idx_threat_alerts_threat_alert_id` |
| `threat_alerts` | `threat_alert_id` | `threat_alerts` | app/models/threat_response.py | `idx_threat_alerts_threat_alert_id` |
| `threat_alerts` | `threat_alert_id` | `threat_alerts` | app/models/threat_response.py | `idx_threat_alerts_threat_alert_id` |
| `tracker_authors` | `user_id` | `users` | app/models/release_tracker.py | `idx_tracker_authors_user_id` |
| `users` | `home_branch_id` | `branches` | app/models/user.py | `idx_users_home_branch_id` |
| `users` | `home_library_system_id` | `library_systems` | app/models/user.py | `idx_users_home_library_system_id` |
| `users` | `user_id` | `users` | app/models/user.py | `idx_users_user_id` |
| `users` | `user_id` | `users` | app/models/user.py | `idx_users_user_id` |
| `users` | `work_branch_id` | `branches` | app/models/user.py | `idx_users_work_branch_id` |
| `vendor_edi_profiles` | `approved_by_id` | `users` | app/models/edi.py | `idx_vendor_edi_profiles_approved_by_id` |
| `vendor_edi_profiles` | `edi_transaction_id` | `edi_transactions` | app/models/edi.py | `idx_vendor_edi_profiles_edi_transaction_id` |
| `vendor_edi_profiles` | `edi_transaction_id` | `edi_transactions` | app/models/edi.py | `idx_vendor_edi_profiles_edi_transaction_id` |
| `vendor_edi_profiles` | `edi_transaction_id` | `edi_transactions` | app/models/edi.py | `idx_vendor_edi_profiles_edi_transaction_id` |
| `vendor_edi_profiles` | `purchase_order_id` | `purchase_orders` | app/models/edi.py | `idx_vendor_edi_profiles_purchase_order_id` |
| `vendor_edi_profiles` | `purchase_order_id` | `purchase_orders` | app/models/edi.py | `idx_vendor_edi_profiles_purchase_order_id` |
| `vendor_edi_profiles` | `purchase_order_id` | `purchase_orders` | app/models/edi.py | `idx_vendor_edi_profiles_purchase_order_id` |
| `vendor_edi_profiles` | `purchase_order_id` | `purchase_orders` | app/models/edi.py | `idx_vendor_edi_profiles_purchase_order_id` |
| `vendor_edi_profiles` | `vendor_edi_profile_id` | `vendor_edi_profiles` | app/models/edi.py | `idx_vendor_edi_profiles_vendor_edi_profile_id` |
| `vendor_edi_profiles` | `vendor_id` | `vendors` | app/models/edi.py | `idx_vendor_edi_profiles_vendor_id` |
| `vendor_edi_profiles` | `vendor_id` | `vendors` | app/models/edi.py | `idx_vendor_edi_profiles_vendor_id` |
| `vendor_edi_profiles` | `vendor_id` | `vendors` | app/models/edi.py | `idx_vendor_edi_profiles_vendor_id` |
| `vendor_edi_profiles` | `vendor_id` | `vendors` | app/models/edi.py | `idx_vendor_edi_profiles_vendor_id` |
| `version_history` | `changed_by_user_id` | `users` | app/models/version_history.py | `idx_version_history_changed_by_user_id` |
| `version_history` | `deleted_by_user_id` | `users` | app/models/version_history.py | `idx_version_history_deleted_by_user_id` |
| `version_history` | `deleted_by_user_id` | `users` | app/models/version_history.py | `idx_version_history_deleted_by_user_id` |
| `volunteers` | `application_id` | `volunteer_applications` | app/models/volunteer.py | `idx_volunteers_application_id` |
| `volunteers` | `approved_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_approved_by_id` |
| `volunteers` | `approved_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_approved_by_id` |
| `volunteers` | `approved_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_approved_by_id` |
| `volunteers` | `awarded_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_awarded_by_id` |
| `volunteers` | `created_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_created_by_id` |
| `volunteers` | `generated_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_generated_by_id` |
| `volunteers` | `given_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_given_by_id` |
| `volunteers` | `opportunity_id` | `skill_opportunities` | app/models/volunteer.py | `idx_volunteers_opportunity_id` |
| `volunteers` | `reviewed_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_reviewed_by_id` |
| `volunteers` | `sent_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_sent_by_id` |
| `volunteers` | `shift_id` | `volunteer_shifts` | app/models/volunteer.py | `idx_volunteers_shift_id` |
| `volunteers` | `shift_signup_id` | `shift_signups` | app/models/volunteer.py | `idx_volunteers_shift_signup_id` |
| `volunteers` | `trainer_id` | `users` | app/models/volunteer.py | `idx_volunteers_trainer_id` |
| `volunteers` | `training_type_id` | `training_types` | app/models/volunteer.py | `idx_volunteers_training_type_id` |
| `volunteers` | `user_id` | `users` | app/models/volunteer.py | `idx_volunteers_user_id` |
| `volunteers` | `user_id` | `users` | app/models/volunteer.py | `idx_volunteers_user_id` |
| `volunteers` | `verified_by_id` | `users` | app/models/volunteer.py | `idx_volunteers_verified_by_id` |
| `weeding_candidates` | `approved_by_id` | `users` | app/models/weeding.py | `idx_weeding_candidates_approved_by_id` |
| `weeding_candidates` | `created_by_id` | `users` | app/models/weeding.py | `idx_weeding_candidates_created_by_id` |
| `weeding_candidates` | `item_copy_id` | `item_copies` | app/models/weeding.py | `idx_weeding_candidates_item_copy_id` |
| `weeding_candidates` | `rejected_by_id` | `users` | app/models/weeding.py | `idx_weeding_candidates_rejected_by_id` |
| `weeding_candidates` | `reviewed_by_id` | `users` | app/models/weeding.py | `idx_weeding_candidates_reviewed_by_id` |
| `work_relationships` | `created_by_id` | `users` | app/models/work_relationships.py | `idx_work_relationships_created_by_id` |
| `work_relationships` | `created_by_id` | `users` | app/models/work_relationships.py | `idx_work_relationships_created_by_id` |
| `work_relationships` | `primary_work_id` | `bibframe_works` | app/models/work_relationships.py | `idx_work_relationships_primary_work_id` |
| `work_relationships` | `verified_by_id` | `users` | app/models/work_relationships.py | `idx_work_relationships_verified_by_id` |

## SQL Script - Create All Missing Indexes (Deduplicated)

```sql
-- LSC Missing Foreign Key Indexes
-- Generated: Wed Feb 11 21:15:58 UTC 2026
-- Total foreign keys analyzed: 1385
-- Missing indexes (raw count): 916

-- Unique indexes to create: 692

CREATE INDEX IF NOT EXISTS idx_achievements_achievement_id ON achievements(achievement_id); -- References achievements
CREATE INDEX IF NOT EXISTS idx_achievements_lab_id ON achievements(lab_id); -- References learning_labs
CREATE INDEX IF NOT EXISTS idx_achievements_user_id ON achievements(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ada_compliance_ada_coordinator_id ON ada_compliance(ada_coordinator_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ada_compliance_approved_by_id ON ada_compliance(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ada_compliance_owner_id ON ada_compliance(owner_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ada_compliance_responsible_person_id ON ada_compliance(responsible_person_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ada_compliance_verified_by_id ON ada_compliance(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_agenda_items_created_by_id ON agenda_items(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_agenda_items_meeting_id ON agenda_items(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_agenda_items_parent_item_id ON agenda_items(parent_item_id); -- References agenda_items
CREATE INDEX IF NOT EXISTS idx_ai_configurations_updated_by_id ON ai_configurations(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ai_tools_created_by_id ON ai_tools(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_ai_tools_updated_by_id ON ai_tools(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_announcements_created_by_id ON announcements(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_annual_reports_changed_by_id ON annual_reports(changed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_annual_reports_generated_by_id ON annual_reports(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_annual_reports_last_modified_by_id ON annual_reports(last_modified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_annual_reports_validated_by_id ON annual_reports(validated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON audit_logs(admin_id); -- References users
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_user_id ON audit_logs(target_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_bibframe_works_catalog_item_id ON bibframe_works(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_bibframe_works_item_copy_id ON bibframe_works(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_bibframe_works_verified_by_id ON bibframe_works(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_audit_logs_meeting_id ON board_audit_logs(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_audit_logs_user_id ON board_audit_logs(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_committees_board_member_id ON board_committees(board_member_id); -- References board_members
CREATE INDEX IF NOT EXISTS idx_board_committees_committee_id ON board_committees(committee_id); -- References board_committees
CREATE INDEX IF NOT EXISTS idx_board_committees_created_by_id ON board_committees(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_committees_parent_committee_id ON board_committees(parent_committee_id); -- References board_committees
CREATE INDEX IF NOT EXISTS idx_board_committees_removed_by_id ON board_committees(removed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_documents_committee_id ON board_documents(committee_id); -- References board_committees
CREATE INDEX IF NOT EXISTS idx_board_documents_created_by_id ON board_documents(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_documents_meeting_id ON board_documents(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_documents_previous_version_id ON board_documents(previous_version_id); -- References board_documents
CREATE INDEX IF NOT EXISTS idx_board_documents_published_by_id ON board_documents(published_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_meeting_briefs_created_by_id ON board_meeting_briefs(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_meeting_briefs_meeting_id ON board_meeting_briefs(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_meetings_agenda_published_by_id ON board_meetings(agenda_published_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_meetings_created_by_id ON board_meetings(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_meetings_minutes_approved_by_id ON board_meetings(minutes_approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_meetings_notice_document_id ON board_meetings(notice_document_id); -- References board_documents
CREATE INDEX IF NOT EXISTS idx_board_meetings_notice_posted_by_id ON board_meetings(notice_posted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_members_user_id ON board_members(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_minutes_approved_by_id ON board_minutes(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_minutes_created_by_id ON board_minutes(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_minutes_meeting_id ON board_minutes(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_minutes_prepared_by_id ON board_minutes(prepared_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_minutes_published_by_id ON board_minutes(published_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_motions_adopted_vote_id ON board_motions(adopted_vote_id); -- References board_votes
CREATE INDEX IF NOT EXISTS idx_board_motions_committee_id ON board_motions(committee_id); -- References board_committees
CREATE INDEX IF NOT EXISTS idx_board_motions_created_by_id ON board_motions(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_motions_meeting_id ON board_motions(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_motions_moved_by_id ON board_motions(moved_by_id); -- References board_members
CREATE INDEX IF NOT EXISTS idx_board_motions_originating_motion_id ON board_motions(originating_motion_id); -- References board_motions
CREATE INDEX IF NOT EXISTS idx_board_motions_parent_motion_id ON board_motions(parent_motion_id); -- References board_motions
CREATE INDEX IF NOT EXISTS idx_board_motions_proposed_by_id ON board_motions(proposed_by_id); -- References board_members
CREATE INDEX IF NOT EXISTS idx_board_motions_published_by_id ON board_motions(published_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_motions_referred_to_committee_id ON board_motions(referred_to_committee_id); -- References board_committees
CREATE INDEX IF NOT EXISTS idx_board_motions_rescinded_by_motion_id ON board_motions(rescinded_by_motion_id); -- References board_motions
CREATE INDEX IF NOT EXISTS idx_board_motions_seconded_by_id ON board_motions(seconded_by_id); -- References board_members
CREATE INDEX IF NOT EXISTS idx_board_motions_superseded_by_resolution_id ON board_motions(superseded_by_resolution_id); -- References board_resolutions
CREATE INDEX IF NOT EXISTS idx_board_motions_supersedes_resolution_id ON board_motions(supersedes_resolution_id); -- References board_resolutions
CREATE INDEX IF NOT EXISTS idx_board_motions_vote_id ON board_motions(vote_id); -- References board_votes
CREATE INDEX IF NOT EXISTS idx_board_public_comments_agenda_item_id ON board_public_comments(agenda_item_id); -- References agenda_items
CREATE INDEX IF NOT EXISTS idx_board_public_comments_created_by_id ON board_public_comments(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_public_comments_meeting_id ON board_public_comments(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_public_comments_moderated_by_id ON board_public_comments(moderated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_public_comments_read_by_id ON board_public_comments(read_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_public_comments_staff_response_by_id ON board_public_comments(staff_response_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_reports_created_by ON board_reports(created_by); -- References users
CREATE INDEX IF NOT EXISTS idx_board_reports_last_updated_by ON board_reports(last_updated_by); -- References users
CREATE INDEX IF NOT EXISTS idx_board_reports_template_id ON board_reports(template_id); -- References board_report_templates
CREATE INDEX IF NOT EXISTS idx_board_votes_board_member_id ON board_votes(board_member_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_votes_closed_by_id ON board_votes(closed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_votes_created_by_id ON board_votes(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_board_votes_meeting_id ON board_votes(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_board_votes_vote_id ON board_votes(vote_id); -- References board_votes
CREATE INDEX IF NOT EXISTS idx_book_challenges_assigned_staff_id ON book_challenges(assigned_staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_challenges_catalog_item_id ON book_challenges(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_book_challenges_challenge_id ON book_challenges(challenge_id); -- References book_challenges
CREATE INDEX IF NOT EXISTS idx_book_challenges_created_by_id ON book_challenges(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_challenges_resolved_by_id ON book_challenges(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_clubs_discussion_guide_id ON book_clubs(discussion_guide_id); -- References discussion_guides
CREATE INDEX IF NOT EXISTS idx_book_clubs_requested_by_id ON book_clubs(requested_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_drops_check_in_result_id ON book_drops(check_in_result_id); -- References check_in_results
CREATE INDEX IF NOT EXISTS idx_book_drops_checkout_id ON book_drops(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_book_drops_created_by_id ON book_drops(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_drops_hold_id ON book_drops(hold_id); -- References holds
CREATE INDEX IF NOT EXISTS idx_book_drops_hold_patron_id ON book_drops(hold_patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_drops_item_copy_id ON book_drops(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_book_drops_patron_id ON book_drops(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_drops_resolved_by_id ON book_drops(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_book_drops_sip2_device_id ON book_drops(sip2_device_id); -- References sip2_devices
CREATE INDEX IF NOT EXISTS idx_building_status_logs_assigned_to_id ON building_status_logs(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_building_status_logs_changed_by_id ON building_status_logs(changed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_building_status_logs_contact_id ON building_status_logs(contact_id); -- References emergency_contacts
CREATE INDEX IF NOT EXISTS idx_building_status_logs_manager_id ON building_status_logs(manager_id); -- References users
CREATE INDEX IF NOT EXISTS idx_building_status_logs_reported_by_id ON building_status_logs(reported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_building_status_logs_resolved_by_id ON building_status_logs(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_building_status_logs_user_id ON building_status_logs(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_building_status_logs_verified_by_id ON building_status_logs(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_answered_by_id ON cannabis_strains(answered_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_catalog_item_id ON cannabis_strains(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_deleted_by_id ON cannabis_strains(deleted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_event_id ON cannabis_strains(event_id); -- References cannabis_events
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_list_id ON cannabis_strains(list_id); -- References patron_strain_lists
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_moderated_by_id ON cannabis_strains(moderated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_parent_reply_id ON cannabis_strains(parent_reply_id); -- References cannabis_discussion_replies
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_reporter_id ON cannabis_strains(reporter_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_resolved_by_id ON cannabis_strains(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_review_id ON cannabis_strains(review_id); -- References strain_reviews
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_strain_id ON cannabis_strains(strain_id); -- References cannabis_strains
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_thread_id ON cannabis_strains(thread_id); -- References cannabis_discussion_threads
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_user_id ON cannabis_strains(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cannabis_strains_verified_by_id ON cannabis_strains(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cataloging_queue_catalog_item_id ON cataloging_queue(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_cataloging_queue_purchase_order_item_id ON cataloging_queue(purchase_order_item_id); -- References purchase_order_items
CREATE INDEX IF NOT EXISTS idx_checkouts_item_copy_id ON checkouts(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_checkouts_pickup_location_id ON checkouts(pickup_location_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_circulation_statistics_added_by_id ON circulation_statistics(added_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_circulation_statistics_answered_by_id ON circulation_statistics(answered_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_circulation_statistics_created_by_id ON circulation_statistics(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_circulation_statistics_generated_by_id ON circulation_statistics(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_circulation_statistics_imported_by_id ON circulation_statistics(imported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_circulation_statistics_recorded_by_id ON circulation_statistics(recorded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_cohorts_cohort_id ON cohorts(cohort_id); -- References cohorts
CREATE INDEX IF NOT EXISTS idx_cohorts_course_id ON cohorts(course_id); -- References courses
CREATE INDEX IF NOT EXISTS idx_cohorts_created_by ON cohorts(created_by); -- References users
CREATE INDEX IF NOT EXISTS idx_cohorts_user_id ON cohorts(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_collection_alerts_catalog_item_id ON collection_alerts(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_collection_alerts_dismissed_by_id ON collection_alerts(dismissed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_comic_series_added_by_id ON comic_series(added_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_comic_series_catalog_item_id ON comic_series(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_comic_series_sequel_to_arc_id ON comic_series(sequel_to_arc_id); -- References story_arcs
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_approved_by_id ON compliance_requirements(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_assigned_to_id ON compliance_requirements(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_generated_by_id ON compliance_requirements(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_implementation_owner_id ON compliance_requirements(implementation_owner_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_incident_commander_id ON compliance_requirements(incident_commander_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_last_verified_by_id ON compliance_requirements(last_verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_reported_by_id ON compliance_requirements(reported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_requirement_id ON compliance_requirements(requirement_id); -- References compliance_requirements
CREATE INDEX IF NOT EXISTS idx_compliance_requirements_reviewed_by_id ON compliance_requirements(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_content_flags_content_flag_id ON content_flags(content_flag_id); -- References content_flags
CREATE INDEX IF NOT EXISTS idx_courses_course_id ON courses(course_id); -- References courses
CREATE INDEX IF NOT EXISTS idx_courses_external_resource_id ON courses(external_resource_id); -- References external_resources
CREATE INDEX IF NOT EXISTS idx_courses_lesson_id ON courses(lesson_id); -- References lessons
CREATE INDEX IF NOT EXISTS idx_courses_module_id ON courses(module_id); -- References modules
CREATE INDEX IF NOT EXISTS idx_courses_skill_id ON courses(skill_id); -- References skills
CREATE INDEX IF NOT EXISTS idx_courses_user_id ON courses(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_eod_templates_assigned_to_id ON eod_templates(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_eod_templates_checked_by_id ON eod_templates(checked_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_eod_templates_completed_by_id ON eod_templates(completed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_eod_templates_created_by_id ON eod_templates(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_eod_templates_template_id ON eod_templates(template_id); -- References eod_templates
CREATE INDEX IF NOT EXISTS idx_equipment_acknowledged_by_id ON equipment(acknowledged_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_agreement_id ON equipment(agreement_id); -- References equipment_agreements
CREATE INDEX IF NOT EXISTS idx_equipment_cancelled_by_id ON equipment(cancelled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_checked_out_by_id ON equipment(checked_out_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_checkout_id ON equipment(checkout_id); -- References equipment_checkouts
CREATE INDEX IF NOT EXISTS idx_equipment_confirmed_by_id ON equipment(confirmed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_created_by_id ON equipment(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_maintenance_id ON equipment(maintenance_id); -- References equipment_maintenance
CREATE INDEX IF NOT EXISTS idx_equipment_performed_by_id ON equipment(performed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_processed_by_id ON equipment(processed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_recorded_by_id ON equipment(recorded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_reservation_id ON equipment(reservation_id); -- References equipment_reservations
CREATE INDEX IF NOT EXISTS idx_equipment_resolved_by_id ON equipment(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_returned_to_id ON equipment(returned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_equipment_revoked_by_id ON equipment(revoked_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON event_registrations(event_id); -- References events
CREATE INDEX IF NOT EXISTS idx_event_review_responses_author_id ON event_review_responses(author_id); -- References users
CREATE INDEX IF NOT EXISTS idx_event_review_responses_borrow_id ON event_review_responses(borrow_id); -- References indie_ebook_borrows
CREATE INDEX IF NOT EXISTS idx_event_review_responses_moderated_by_id ON event_review_responses(moderated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_event_review_responses_review_id ON event_review_responses(review_id); -- References event_reviews
CREATE INDEX IF NOT EXISTS idx_favorites_catalog_item_id ON favorites(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_fines_checkout_id ON fines(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_fines_created_by_id ON fines(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_fines_fine_id ON fines(fine_id); -- References fines
CREATE INDEX IF NOT EXISTS idx_fines_processed_by_id ON fines(processed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_fines_user_id ON fines(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_fines_waived_by_id ON fines(waived_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_focus_time_blocks_backup_contact_id ON focus_time_blocks(backup_contact_id); -- References users
CREATE INDEX IF NOT EXISTS idx_focus_time_blocks_escalated_to_id ON focus_time_blocks(escalated_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_focus_time_blocks_overridden_by_id ON focus_time_blocks(overridden_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_focus_time_blocks_recurrence_parent_id ON focus_time_blocks(recurrence_parent_id); -- References focus_time_blocks
CREATE INDEX IF NOT EXISTS idx_found_items_confirmed_by_id ON found_items(confirmed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_found_items_logged_by_id ON found_items(logged_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_found_items_picked_up_by_id ON found_items(picked_up_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_found_items_reviewed_by_id ON found_items(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_found_items_storage_location_id ON found_items(storage_location_id); -- References found_item_storage_locations
CREATE INDEX IF NOT EXISTS idx_found_items_uploaded_by_id ON found_items(uploaded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_funds_purchase_order_id ON funds(purchase_order_id); -- References purchase_orders
CREATE INDEX IF NOT EXISTS idx_genealogy_inquiries_responded_by ON genealogy_inquiries(responded_by); -- References users
CREATE INDEX IF NOT EXISTS idx_genealogy_inquiries_reviewed_by ON genealogy_inquiries(reviewed_by); -- References users
CREATE INDEX IF NOT EXISTS idx_genealogy_research_projects_completed_by ON genealogy_research_projects(completed_by); -- References users
CREATE INDEX IF NOT EXISTS idx_genealogy_research_projects_created_by ON genealogy_research_projects(created_by); -- References users
CREATE INDEX IF NOT EXISTS idx_genealogy_research_projects_invited_by ON genealogy_research_projects(invited_by); -- References users
CREATE INDEX IF NOT EXISTS idx_genealogy_research_projects_reviewed_by ON genealogy_research_projects(reviewed_by); -- References users
CREATE INDEX IF NOT EXISTS idx_genealogy_research_projects_uploaded_by ON genealogy_research_projects(uploaded_by); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_application_id ON home_delivery_applications(application_id); -- References home_delivery_applications
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_approved_by_id ON home_delivery_applications(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_assigned_volunteer_id ON home_delivery_applications(assigned_volunteer_id); -- References delivery_volunteers
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_checkout_id ON home_delivery_applications(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_created_by_id ON home_delivery_applications(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_delivery_route_id ON home_delivery_applications(delivery_route_id); -- References delivery_routes
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_enrolled_by_id ON home_delivery_applications(enrolled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_follow_up_by_id ON home_delivery_applications(follow_up_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_fulfilled_in_delivery_id ON home_delivery_applications(fulfilled_in_delivery_id); -- References deliveries
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_item_copy_id ON home_delivery_applications(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_item_id ON home_delivery_applications(item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_packed_by_id ON home_delivery_applications(packed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_patron_id ON home_delivery_applications(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_reviewed_by_id ON home_delivery_applications(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_route_id ON home_delivery_applications(route_id); -- References delivery_routes
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_selected_by_id ON home_delivery_applications(selected_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_user_id ON home_delivery_applications(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_home_delivery_applications_verified_by_id ON home_delivery_applications(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_indie_authors_cataloged_by_id ON indie_authors(cataloged_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_indie_authors_review_deleted_by_id ON indie_authors(review_deleted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_indie_authors_reviewer_id ON indie_authors(reviewer_id); -- References users
CREATE INDEX IF NOT EXISTS idx_indie_authors_staff_reviewer_id ON indie_authors(staff_reviewer_id); -- References users
CREATE INDEX IF NOT EXISTS idx_indie_authors_verified_by_id ON indie_authors(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_indie_reading_lists_ebook_id ON indie_reading_lists(ebook_id); -- References indie_ebooks
CREATE INDEX IF NOT EXISTS idx_indie_reading_lists_list_id ON indie_reading_lists(list_id); -- References indie_reading_lists
CREATE INDEX IF NOT EXISTS idx_indie_reading_lists_user_id ON indie_reading_lists(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_internet_policy_acceptances_active_bypass_id ON internet_policy_acceptances(active_bypass_id); -- References filter_bypass_requests
CREATE INDEX IF NOT EXISTS idx_internet_policy_acceptances_approved_by_id ON internet_policy_acceptances(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_internet_policy_acceptances_generated_by_id ON internet_policy_acceptances(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_internet_policy_acceptances_policy_acceptance_id ON internet_policy_acceptances(policy_acceptance_id); -- References internet_policy_acceptances
CREATE INDEX IF NOT EXISTS idx_internet_policy_acceptances_revoked_by_id ON internet_policy_acceptances(revoked_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_internet_policy_acceptances_terminated_by_id ON internet_policy_acceptances(terminated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_item_copies_audit_id ON item_copies(audit_id); -- References inventory_audits
CREATE INDEX IF NOT EXISTS idx_item_copies_catalog_item_id ON item_copies(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_item_copies_created_by_id ON item_copies(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_item_copies_item_copy_id ON item_copies(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_item_copies_purchase_order_item_id ON item_copies(purchase_order_item_id); -- References purchase_order_items
CREATE INDEX IF NOT EXISTS idx_item_copies_reported_by_id ON item_copies(reported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_item_copies_scanned_by_id ON item_copies(scanned_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_item_lifecycle_events_item_copy_id ON item_lifecycle_events(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_item_lifecycle_events_performed_by_id ON item_lifecycle_events(performed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_item_lifecycle_events_related_audit_id ON item_lifecycle_events(related_audit_id); -- References inventory_audits
CREATE INDEX IF NOT EXISTS idx_item_lifecycle_events_related_checkout_id ON item_lifecycle_events(related_checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_item_lifecycle_events_related_po_id ON item_lifecycle_events(related_po_id); -- References purchase_orders
CREATE INDEX IF NOT EXISTS idx_item_lifecycle_events_related_weeding_id ON item_lifecycle_events(related_weeding_id); -- References weeding_candidates
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_added_by_id ON knowledge_entries(added_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_answered_by_id ON knowledge_entries(answered_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_article_id ON knowledge_entries(article_id); -- References staff_knowledge_articles
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_assigned_by_id ON knowledge_entries(assigned_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_changed_by_id ON knowledge_entries(changed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_matched_faq_id ON knowledge_entries(matched_faq_id); -- References knowledge_entries
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_matched_pattern_id ON knowledge_entries(matched_pattern_id); -- References faq_patterns
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_related_article_id ON knowledge_entries(related_article_id); -- References staff_knowledge_articles
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_reviewed_by_id ON knowledge_entries(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_support_ticket_id ON knowledge_entries(support_ticket_id); -- References support_tickets
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_updated_by_id ON knowledge_entries(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_law_enforcement_requests_completed_by_id ON law_enforcement_requests(completed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_law_enforcement_requests_created_by_id ON law_enforcement_requests(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_law_enforcement_requests_legal_reviewer_id ON law_enforcement_requests(legal_reviewer_id); -- References users
CREATE INDEX IF NOT EXISTS idx_law_enforcement_requests_patron_id ON law_enforcement_requests(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_law_enforcement_requests_performed_by_id ON law_enforcement_requests(performed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_law_enforcement_requests_responding_staff_id ON law_enforcement_requests(responding_staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_learning_paths_course_id ON learning_paths(course_id); -- References courses
CREATE INDEX IF NOT EXISTS idx_learning_paths_created_by_id ON learning_paths(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_learning_paths_learning_path_id ON learning_paths(learning_path_id); -- References learning_paths
CREATE INDEX IF NOT EXISTS idx_learning_paths_user_id ON learning_paths(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_legal_topics_catalog_item_id ON legal_topics(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_legal_topics_created_by_id ON legal_topics(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_legal_topics_fee_waiver_form_id ON legal_topics(fee_waiver_form_id); -- References legal_forms
CREATE INDEX IF NOT EXISTS idx_legal_topics_last_reviewed_by_id ON legal_topics(last_reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_legal_topics_patron_id ON legal_topics(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_legal_topics_provider_id ON legal_topics(provider_id); -- References legal_service_providers
CREATE INDEX IF NOT EXISTS idx_legal_topics_rule_id ON legal_topics(rule_id); -- References deadline_rules
CREATE INDEX IF NOT EXISTS idx_legal_topics_staff_reviewed_by_id ON legal_topics(staff_reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_legal_topics_superseded_by_id ON legal_topics(superseded_by_id); -- References legal_forms
CREATE INDEX IF NOT EXISTS idx_legal_topics_user_id ON legal_topics(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_agents_agent_id ON library_agents(agent_id); -- References library_agents
CREATE INDEX IF NOT EXISTS idx_library_agents_created_by_id ON library_agents(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_agents_user_id ON library_agents(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_card_applications_reviewed_by_id ON library_card_applications(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_card_applications_user_id ON library_card_applications(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_approved_by_id ON library_systems(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_billing_member_id ON library_systems(billing_member_id); -- References consortium_members
CREATE INDEX IF NOT EXISTS idx_library_systems_billing_record_id ON library_systems(billing_record_id); -- References consortium_billing
CREATE INDEX IF NOT EXISTS idx_library_systems_cancelled_by_id ON library_systems(cancelled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_created_by_id ON library_systems(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_hold_id ON library_systems(hold_id); -- References holds
CREATE INDEX IF NOT EXISTS idx_library_systems_home_branch_id ON library_systems(home_branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_library_systems_last_circulated_branch_id ON library_systems(last_circulated_branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_library_systems_lending_member_id ON library_systems(lending_member_id); -- References consortium_members
CREATE INDEX IF NOT EXISTS idx_library_systems_liaison_user_id ON library_systems(liaison_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_patron_user_id ON library_systems(patron_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_picked_up_by_id ON library_systems(picked_up_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_received_by_id ON library_systems(received_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_requested_by_id ON library_systems(requested_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_scanned_in_by_id ON library_systems(scanned_in_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_set_by_id ON library_systems(set_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_shipped_by_id ON library_systems(shipped_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_library_systems_transit_request_id ON library_systems(transit_request_id); -- References transit_requests
CREATE INDEX IF NOT EXISTS idx_library_systems_updated_by_id ON library_systems(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_added_by_id ON lost_item_records(added_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_assessed_by_id ON lost_item_records(assessed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_assigned_to_id ON lost_item_records(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_catalog_item_id ON lost_item_records(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_lost_item_records_checkout_id ON lost_item_records(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_lost_item_records_completed_by_id ON lost_item_records(completed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_confirmed_by_id ON lost_item_records(confirmed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_created_by_id ON lost_item_records(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_credit_fine_id ON lost_item_records(credit_fine_id); -- References fines
CREATE INDEX IF NOT EXISTS idx_lost_item_records_damaged_item_record_id ON lost_item_records(damaged_item_record_id); -- References damaged_item_records
CREATE INDEX IF NOT EXISTS idx_lost_item_records_filed_by_id ON lost_item_records(filed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_fine_id ON lost_item_records(fine_id); -- References fines
CREATE INDEX IF NOT EXISTS idx_lost_item_records_item_copy_id ON lost_item_records(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_lost_item_records_lost_item_record_id ON lost_item_records(lost_item_record_id); -- References lost_item_records
CREATE INDEX IF NOT EXISTS idx_lost_item_records_repaired_by_id ON lost_item_records(repaired_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_reported_by_id ON lost_item_records(reported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_resolved_by_id ON lost_item_records(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_lost_item_records_reviewed_by_id ON lost_item_records(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_approved_by_id ON makerspace_resources(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_cancelled_by_id ON makerspace_resources(cancelled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_certification_awarded_id ON makerspace_resources(certification_awarded_id); -- References makerspace_certifications
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_certified_by_id ON makerspace_resources(certified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_checked_in_by_id ON makerspace_resources(checked_in_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_consumable_id ON makerspace_resources(consumable_id); -- References makerspace_consumables
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_created_by_id ON makerspace_resources(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_instructor_id ON makerspace_resources(instructor_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_investigated_by_id ON makerspace_resources(investigated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_involved_user_id ON makerspace_resources(involved_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_job_id ON makerspace_resources(job_id); -- References makerspace_jobs
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_parent_workshop_id ON makerspace_resources(parent_workshop_id); -- References makerspace_workshops
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_payment_id ON makerspace_resources(payment_id); -- References makerspace_payments
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_performed_by_id ON makerspace_resources(performed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_picked_up_by_id ON makerspace_resources(picked_up_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_processed_by_id ON makerspace_resources(processed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_recorded_by_id ON makerspace_resources(recorded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_reported_by_id ON makerspace_resources(reported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_reservation_id ON makerspace_resources(reservation_id); -- References makerspace_reservations
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_resolved_by_id ON makerspace_resources(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_reviewed_by_id ON makerspace_resources(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_room_id ON makerspace_resources(room_id); -- References rooms
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_scheduled_by_id ON makerspace_resources(scheduled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_makerspace_resources_suspended_by_id ON makerspace_resources(suspended_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_manga_cataloging_templates_created_by_id ON manga_cataloging_templates(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_manga_cataloging_templates_previous_volume_id ON manga_cataloging_templates(previous_volume_id); -- References manga_volume_records
CREATE INDEX IF NOT EXISTS idx_manga_cataloging_templates_template_id ON manga_cataloging_templates(template_id); -- References manga_cataloging_templates
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_aed_location_id ON medical_emergency_alerts(aed_location_id); -- References aed_locations
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_branch_id ON medical_emergency_alerts(branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_caller_id ON medical_emergency_alerts(caller_id); -- References users
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_created_by_id ON medical_emergency_alerts(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_first_aid_kit_location_id ON medical_emergency_alerts(first_aid_kit_location_id); -- References first_aid_kit_locations
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_patron_id ON medical_emergency_alerts(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_resolved_by_id ON medical_emergency_alerts(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_medical_emergency_alerts_staff_id ON medical_emergency_alerts(staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_agenda_item_id ON meeting_action_items(agenda_item_id); -- References agenda_items
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_assigned_by_id ON meeting_action_items(assigned_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_assigned_to_id ON meeting_action_items(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_board_update_meeting_id ON meeting_action_items(board_update_meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_created_by_id ON meeting_action_items(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_meeting_id ON meeting_action_items(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_meeting_attendance_created_by_id ON meeting_attendance(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_meeting_attendance_excused_by_id ON meeting_attendance(excused_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_meeting_attendance_meeting_id ON meeting_attendance(meeting_id); -- References board_meetings
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriptions_category_id ON newsletter_subscriptions(category_id); -- References interest_categories
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriptions_created_by_id ON newsletter_subscriptions(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriptions_parent_id ON newsletter_subscriptions(parent_id); -- References interest_categories
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriptions_subscription_id ON newsletter_subscriptions(subscription_id); -- References newsletter_subscriptions
CREATE INDEX IF NOT EXISTS idx_notification_preferences_announcement_id ON notification_preferences(announcement_id); -- References training_announcements
CREATE INDEX IF NOT EXISTS idx_notification_preferences_course_id ON notification_preferences(course_id); -- References courses
CREATE INDEX IF NOT EXISTS idx_notification_preferences_patron_id ON notification_preferences(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON notification_preferences(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_activated_by_id ON offline_modes(activated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_assessed_by_id ON offline_modes(assessed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_assigned_to_id ON offline_modes(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_branch_id ON offline_modes(branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_offline_modes_cascade_id ON offline_modes(cascade_id); -- References emergency_contact_cascades
CREATE INDEX IF NOT EXISTS idx_offline_modes_contact_id ON offline_modes(contact_id); -- References operation_contact_cascades
CREATE INDEX IF NOT EXISTS idx_offline_modes_created_by_id ON offline_modes(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_deactivated_by_id ON offline_modes(deactivated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_execution_log_id ON offline_modes(execution_log_id); -- References cascade_execution_logs
CREATE INDEX IF NOT EXISTS idx_offline_modes_form_id ON offline_modes(form_id); -- References paper_backup_forms
CREATE INDEX IF NOT EXISTS idx_offline_modes_initiated_by_id ON offline_modes(initiated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_item_id ON offline_modes(item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_offline_modes_lead_assessor_id ON offline_modes(lead_assessor_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_lead_staff_id ON offline_modes(lead_staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_patron_id ON offline_modes(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_processed_by_id ON offline_modes(processed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_project_id ON offline_modes(project_id); -- References collection_recovery_projects
CREATE INDEX IF NOT EXISTS idx_offline_modes_reviewed_by_id ON offline_modes(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_updated_by_id ON offline_modes(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_offline_modes_vendor_id ON offline_modes(vendor_id); -- References vendors
CREATE INDEX IF NOT EXISTS idx_offline_modes_volunteer_coordinator_id ON offline_modes(volunteer_coordinator_id); -- References users
CREATE INDEX IF NOT EXISTS idx_organization_features_updated_by_id ON organization_features(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_applied_by_id ON outreach_partners(applied_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_branch_id ON outreach_partners(branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_outreach_partners_cancelled_by_id ON outreach_partners(cancelled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_checked_out_by_id ON outreach_partners(checked_out_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_collected_by_id ON outreach_partners(collected_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_created_by_id ON outreach_partners(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_current_deposit_id ON outreach_partners(current_deposit_id); -- References outreach_deposits
CREATE INDEX IF NOT EXISTS idx_outreach_partners_deposit_id ON outreach_partners(deposit_id); -- References outreach_deposits
CREATE INDEX IF NOT EXISTS idx_outreach_partners_fine_id ON outreach_partners(fine_id); -- References fines
CREATE INDEX IF NOT EXISTS idx_outreach_partners_generated_by_id ON outreach_partners(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_institutional_card_id ON outreach_partners(institutional_card_id); -- References institutional_cards
CREATE INDEX IF NOT EXISTS idx_outreach_partners_issued_by_id ON outreach_partners(issued_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_item_copy_id ON outreach_partners(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_outreach_partners_outreach_visit_id ON outreach_partners(outreach_visit_id); -- References outreach_visits
CREATE INDEX IF NOT EXISTS idx_outreach_partners_parent_visit_id ON outreach_partners(parent_visit_id); -- References outreach_visits
CREATE INDEX IF NOT EXISTS idx_outreach_partners_processed_by_id ON outreach_partners(processed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_refunded_by_id ON outreach_partners(refunded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_template_id ON outreach_partners(template_id); -- References outreach_notification_templates
CREATE INDEX IF NOT EXISTS idx_outreach_partners_triggered_by_user_id ON outreach_partners(triggered_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_updated_by_id ON outreach_partners(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_outreach_partners_visit_id ON outreach_partners(visit_id); -- References outreach_visits
CREATE INDEX IF NOT EXISTS idx_overdrive_checkouts_catalog_item_id ON overdrive_checkouts(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_panic_alerts_acknowledged_by_user_id ON panic_alerts(acknowledged_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_panic_alerts_branch_id ON panic_alerts(branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_panic_alerts_triggered_by_user_id ON panic_alerts(triggered_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_panic_alerts_user_id ON panic_alerts(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_activities_checkout_id ON patron_activities(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_patron_activities_fine_id ON patron_activities(fine_id); -- References fines
CREATE INDEX IF NOT EXISTS idx_patron_activities_hold_id ON patron_activities(hold_id); -- References holds
CREATE INDEX IF NOT EXISTS idx_patron_activities_item_id ON patron_activities(item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_patron_activities_staff_id ON patron_activities(staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_boundaries_approved_by_id ON patron_boundaries(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_boundaries_created_by_id ON patron_boundaries(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_boundaries_escalated_by_id ON patron_boundaries(escalated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_boundaries_escalated_to_id ON patron_boundaries(escalated_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_boundaries_staff_member_id ON patron_boundaries(staff_member_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_merge_audits_merged_by_id ON patron_merge_audits(merged_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_merge_audits_primary_patron_id ON patron_merge_audits(primary_patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_author_id ON patron_notes(author_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_changed_by_id ON patron_notes(changed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_created_by_id ON patron_notes(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_deleted_by_id ON patron_notes(deleted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_note_id ON patron_notes(note_id); -- References patron_notes
CREATE INDEX IF NOT EXISTS idx_patron_notes_patron_id ON patron_notes(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_sender_id ON patron_notes(sender_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_notes_set_by_id ON patron_notes(set_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_tags_definitions_added_by_id ON patron_tags_definitions(added_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_tags_definitions_assigned_by_id ON patron_tags_definitions(assigned_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_patron_tags_definitions_created_by_id ON patron_tags_definitions(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_permissions_permission_id ON permissions(permission_id); -- References permissions
CREATE INDEX IF NOT EXISTS idx_policy_overrides_approved_by_id ON policy_overrides(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_policy_overrides_proposed_by_id ON policy_overrides(proposed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_policy_overrides_recognized_by_id ON policy_overrides(recognized_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_policy_overrides_reviewed_by_id ON policy_overrides(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_policy_overrides_submitted_by_id ON policy_overrides(submitted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_jobs_approved_by_id ON print_jobs(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_jobs_completed_by_id ON print_jobs(completed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_jobs_created_by_id ON print_jobs(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_jobs_print_job_id ON print_jobs(print_job_id); -- References print_jobs
CREATE INDEX IF NOT EXISTS idx_print_jobs_release_station_id ON print_jobs(release_station_id); -- References print_release_stations
CREATE INDEX IF NOT EXISTS idx_print_jobs_resolved_by_id ON print_jobs(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_notices_checkout_id ON print_notices(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_print_notices_closed_by_id ON print_notices(closed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_notices_created_by_id ON print_notices(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_notices_fine_id ON print_notices(fine_id); -- References fines
CREATE INDEX IF NOT EXISTS idx_print_notices_hold_id ON print_notices(hold_id); -- References holds
CREATE INDEX IF NOT EXISTS idx_print_notices_mailed_by_id ON print_notices(mailed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_notices_patron_id ON print_notices(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_print_notices_printed_by_id ON print_notices(printed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_privacy_alerts_acknowledged_by_id ON privacy_alerts(acknowledged_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_privacy_alerts_resolved_by_id ON privacy_alerts(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_proxy_configurations_created_by_id ON proxy_configurations(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_proxy_configurations_proxy_config_id ON proxy_configurations(proxy_config_id); -- References proxy_configurations
CREATE INDEX IF NOT EXISTS idx_proxy_configurations_user_id ON proxy_configurations(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_proxy_configurations_vendor_id ON proxy_configurations(vendor_id); -- References database_vendors
CREATE INDEX IF NOT EXISTS idx_pto_requests_approved_by ON pto_requests(approved_by); -- References users
CREATE INDEX IF NOT EXISTS idx_pto_requests_approver_id ON pto_requests(approver_id); -- References users
CREATE INDEX IF NOT EXISTS idx_pto_requests_coverage_manager_assigned ON pto_requests(coverage_manager_assigned); -- References users
CREATE INDEX IF NOT EXISTS idx_pto_requests_pto_request_id ON pto_requests(pto_request_id); -- References pto_requests
CREATE INDEX IF NOT EXISTS idx_public_records_requests_created_by_id ON public_records_requests(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_public_records_requests_performed_by_id ON public_records_requests(performed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_public_records_requests_redacted_by_id ON public_records_requests(redacted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_public_records_requests_reviewed_by_id ON public_records_requests(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_reading_lists_catalog_item_id ON reading_lists(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_reading_lists_list_id ON reading_lists(list_id); -- References reading_lists
CREATE INDEX IF NOT EXISTS idx_reading_lists_user_id ON reading_lists(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_reading_logs_badge_id ON reading_logs(badge_id); -- References school_badges
CREATE INDEX IF NOT EXISTS idx_reading_logs_bundle_id ON reading_logs(bundle_id); -- References take_home_reading_bundles
CREATE INDEX IF NOT EXISTS idx_reading_logs_challenge_id ON reading_logs(challenge_id); -- References family_reading_challenges
CREATE INDEX IF NOT EXISTS idx_reading_logs_child_user_id ON reading_logs(child_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_reading_logs_librarian_id ON reading_logs(librarian_id); -- References users
CREATE INDEX IF NOT EXISTS idx_reading_logs_module_id ON reading_logs(module_id); -- References teacher_training_modules
CREATE INDEX IF NOT EXISTS idx_reading_logs_parent_user_id ON reading_logs(parent_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_reading_logs_program_id ON reading_logs(program_id); -- References reading_programs
CREATE INDEX IF NOT EXISTS idx_reading_logs_reading_list_id ON reading_logs(reading_list_id); -- References shared_reading_lists
CREATE INDEX IF NOT EXISTS idx_reading_logs_registration_id ON reading_logs(registration_id); -- References reading_registrations
CREATE INDEX IF NOT EXISTS idx_reading_logs_slot_id ON reading_logs(slot_id); -- References librarian_consultation_slots
CREATE INDEX IF NOT EXISTS idx_reading_logs_suggested_by_id ON reading_logs(suggested_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_reading_logs_updated_by_id ON reading_logs(updated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_rfid_readers_inventory_audit_id ON rfid_readers(inventory_audit_id); -- References inventory_audits
CREATE INDEX IF NOT EXISTS idx_rfid_readers_operator_id ON rfid_readers(operator_id); -- References users
CREATE INDEX IF NOT EXISTS idx_rfid_readers_patron_id ON rfid_readers(patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_rfid_readers_programmed_by_id ON rfid_readers(programmed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_rfid_readers_programmed_by_reader_id ON rfid_readers(programmed_by_reader_id); -- References rfid_readers
CREATE INDEX IF NOT EXISTS idx_rfid_readers_resolved_by_id ON rfid_readers(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_rfid_readers_rfid_tag_id ON rfid_readers(rfid_tag_id); -- References rfid_tags
CREATE INDEX IF NOT EXISTS idx_rooms_approved_by ON rooms(approved_by); -- References users
CREATE INDEX IF NOT EXISTS idx_rooms_cancelled_by ON rooms(cancelled_by); -- References users
CREATE INDEX IF NOT EXISTS idx_rooms_completed_by ON rooms(completed_by); -- References users
CREATE INDEX IF NOT EXISTS idx_rooms_parent_reservation_id ON rooms(parent_reservation_id); -- References room_reservations
CREATE INDEX IF NOT EXISTS idx_rooms_released_early_by ON rooms(released_early_by); -- References users
CREATE INDEX IF NOT EXISTS idx_rooms_reservation_id ON rooms(reservation_id); -- References room_reservations
CREATE INDEX IF NOT EXISTS idx_rubrics_created_by_id ON rubrics(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_rubrics_rubric_id ON rubrics(rubric_id); -- References rubrics
CREATE INDEX IF NOT EXISTS idx_rubrics_user_id ON rubrics(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_schedule_generations_approved_by_id ON schedule_generations(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_schedule_generations_covering_shift_id ON schedule_generations(covering_shift_id); -- References staff_shifts
CREATE INDEX IF NOT EXISTS idx_schedule_generations_covering_staff_id ON schedule_generations(covering_staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_schedule_generations_exported_by_id ON schedule_generations(exported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_schedule_generations_generated_by_id ON schedule_generations(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_schedule_generations_handled_by_id ON schedule_generations(handled_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_schedule_generations_original_shift_id ON schedule_generations(original_shift_id); -- References staff_shifts
CREATE INDEX IF NOT EXISTS idx_schedule_generations_published_by_id ON schedule_generations(published_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_security_systems_camera_system_id ON security_systems(camera_system_id); -- References camera_systems
CREATE INDEX IF NOT EXISTS idx_security_systems_door_lock_id ON security_systems(door_lock_id); -- References door_locks
CREATE INDEX IF NOT EXISTS idx_security_systems_security_system_id ON security_systems(security_system_id); -- References security_systems
CREATE INDEX IF NOT EXISTS idx_security_systems_triggered_by_id ON security_systems(triggered_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_series_reading_order_bibframe_work_id ON series_reading_order(bibframe_work_id); -- References bibframe_works
CREATE INDEX IF NOT EXISTS idx_series_reading_order_created_by_id ON series_reading_order(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_series_reading_order_first_book_bibframe_work_id ON series_reading_order(first_book_bibframe_work_id); -- References bibframe_works
CREATE INDEX IF NOT EXISTS idx_series_reading_order_fulfilled_by_bibframe_work_id ON series_reading_order(fulfilled_by_bibframe_work_id); -- References bibframe_works
CREATE INDEX IF NOT EXISTS idx_series_reading_order_verified_by_id ON series_reading_order(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_agreement_id ON shared_events(agreement_id); -- References partnership_agreements
CREATE INDEX IF NOT EXISTS idx_shared_events_approved_by_id ON shared_events(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_contact_id ON shared_events(contact_id); -- References partner_contact_directory
CREATE INDEX IF NOT EXISTS idx_shared_events_created_by_id ON shared_events(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_grant_lead_id ON shared_events(grant_lead_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_lead_facilitator_id ON shared_events(lead_facilitator_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_lead_organizer_id ON shared_events(lead_organizer_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_presented_by_id ON shared_events(presented_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_program_manager_id ON shared_events(program_manager_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_providing_partner_id ON shared_events(providing_partner_id); -- References outreach_partners
CREATE INDEX IF NOT EXISTS idx_shared_events_recorded_by_id ON shared_events(recorded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_report_id ON shared_events(report_id); -- References partner_impact_reports
CREATE INDEX IF NOT EXISTS idx_shared_events_requester_user_id ON shared_events(requester_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_reviewed_by_id ON shared_events(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shared_events_sent_by_id ON shared_events(sent_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shift_swap_listings_approved_by_id ON shift_swap_listings(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_shift_swap_listings_claim_id ON shift_swap_listings(claim_id); -- References shift_swap_claims
CREATE INDEX IF NOT EXISTS idx_shift_swap_listings_giver_listing_id ON shift_swap_listings(giver_listing_id); -- References shift_swap_listings
CREATE INDEX IF NOT EXISTS idx_shift_swap_listings_match_id ON shift_swap_listings(match_id); -- References shift_swap_matches
CREATE INDEX IF NOT EXISTS idx_shift_swap_listings_taker_listing_id ON shift_swap_listings(taker_listing_id); -- References shift_swap_listings
CREATE INDEX IF NOT EXISTS idx_shift_swap_listings_withdrawn_by_id ON shift_swap_listings(withdrawn_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_signage_display_branch_id ON signage_display(branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_signage_display_content_id ON signage_display(content_id); -- References signage_content
CREATE INDEX IF NOT EXISTS idx_signage_display_created_by_user_id ON signage_display(created_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_signage_display_default_content_id ON signage_display(default_content_id); -- References signage_content
CREATE INDEX IF NOT EXISTS idx_signage_display_display_id ON signage_display(display_id); -- References signage_display
CREATE INDEX IF NOT EXISTS idx_signage_display_display_template_id ON signage_display(display_template_id); -- References signage_template
CREATE INDEX IF NOT EXISTS idx_signage_display_event_id ON signage_display(event_id); -- References events
CREATE INDEX IF NOT EXISTS idx_signage_display_reviewed_by_user_id ON signage_display(reviewed_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_signage_display_template_id ON signage_display(template_id); -- References signage_template
CREATE INDEX IF NOT EXISTS idx_signage_weather_trigger_content_id ON signage_weather_trigger(content_id); -- References signage_content
CREATE INDEX IF NOT EXISTS idx_signage_weather_trigger_created_by_user_id ON signage_weather_trigger(created_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_signage_weather_trigger_occupancy_sensor_id ON signage_weather_trigger(occupancy_sensor_id); -- References signage_occupancy_sensor
CREATE INDEX IF NOT EXISTS idx_sip2_transactions_catalog_item_id ON sip2_transactions(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_sip2_transactions_checkout_id ON sip2_transactions(checkout_id); -- References checkouts
CREATE INDEX IF NOT EXISTS idx_sip2_transactions_user_id ON sip2_transactions(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_sms_queue_created_by_user_id ON sms_queue(created_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_sms_queue_initiated_by_user_id ON sms_queue(initiated_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_sms_queue_sms_queue_id ON sms_queue(sms_queue_id); -- References sms_queue
CREATE INDEX IF NOT EXISTS idx_sms_queue_updated_by_user_id ON sms_queue(updated_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_acknowledged_by_id ON staff_onboarding(acknowledged_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_assigned_to_id ON staff_onboarding(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_buddy_mentor_id ON staff_onboarding(buddy_mentor_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_completed_by_id ON staff_onboarding(completed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_created_by_id ON staff_onboarding(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_facilitator_id ON staff_onboarding(facilitator_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_onboarding_id ON staff_onboarding(onboarding_id); -- References staff_onboarding
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_policy_id ON staff_onboarding(policy_id); -- References policies
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_provided_by_id ON staff_onboarding(provided_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_provisioned_by_id ON staff_onboarding(provisioned_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_published_by_id ON staff_onboarding(published_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_requested_by_id ON staff_onboarding(requested_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_revoked_by_id ON staff_onboarding(revoked_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_scheduled_with_id ON staff_onboarding(scheduled_with_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_supersedes_policy_id ON staff_onboarding(supersedes_policy_id); -- References policies
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_system_access_id ON staff_onboarding(system_access_id); -- References system_access
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_training_module_id ON staff_onboarding(training_module_id); -- References training_modules
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_user_id ON staff_onboarding(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_onboarding_verified_by_id ON staff_onboarding(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_approved_by_id ON staff_panic_alerts(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_created_by_id ON staff_panic_alerts(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_incident_report_id ON staff_panic_alerts(incident_report_id); -- References staff_incident_reports
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_reporting_staff_id ON staff_panic_alerts(reporting_staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_responded_by_id ON staff_panic_alerts(responded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_responder_id ON staff_panic_alerts(responder_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_panic_alerts_staff_id ON staff_panic_alerts(staff_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_picks_lists_added_by_id ON staff_picks_lists(added_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_picks_lists_catalog_item_id ON staff_picks_lists(catalog_item_id); -- References catalog_items
CREATE INDEX IF NOT EXISTS idx_staff_picks_lists_created_by_id ON staff_picks_lists(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_picks_lists_list_id ON staff_picks_lists(list_id); -- References staff_picks_lists
CREATE INDEX IF NOT EXISTS idx_staff_shifts_affected_shift_id ON staff_shifts(affected_shift_id); -- References staff_shifts
CREATE INDEX IF NOT EXISTS idx_staff_shifts_approved_by_id ON staff_shifts(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_staff_shifts_created_by_id ON staff_shifts(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_storytime_series_assigned_leader_id ON storytime_series(assigned_leader_id); -- References users
CREATE INDEX IF NOT EXISTS idx_storytime_series_caregiver_contact_id ON storytime_series(caregiver_contact_id); -- References caregiver_contacts
CREATE INDEX IF NOT EXISTS idx_storytime_series_primary_leader_id ON storytime_series(primary_leader_id); -- References users
CREATE INDEX IF NOT EXISTS idx_storytime_series_sub_leader_id ON storytime_series(sub_leader_id); -- References storytime_sub_leaders
CREATE INDEX IF NOT EXISTS idx_storytime_series_theme_id ON storytime_series(theme_id); -- References storytime_themes
CREATE INDEX IF NOT EXISTS idx_strategic_plans_approved_by_id ON strategic_plans(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_strategic_plans_created_by_id ON strategic_plans(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_strategic_plans_goal_id ON strategic_plans(goal_id); -- References strategic_goals
CREATE INDEX IF NOT EXISTS idx_strategic_plans_metric_id ON strategic_plans(metric_id); -- References strategic_metrics
CREATE INDEX IF NOT EXISTS idx_strategic_plans_milestone_id ON strategic_plans(milestone_id); -- References strategic_milestones
CREATE INDEX IF NOT EXISTS idx_strategic_plans_owner_id ON strategic_plans(owner_id); -- References users
CREATE INDEX IF NOT EXISTS idx_strategic_plans_parent_goal_id ON strategic_plans(parent_goal_id); -- References strategic_goals
CREATE INDEX IF NOT EXISTS idx_strategic_plans_parent_id ON strategic_plans(parent_id); -- References strategic_comments
CREATE INDEX IF NOT EXISTS idx_strategic_plans_plan_id ON strategic_plans(plan_id); -- References strategic_plans
CREATE INDEX IF NOT EXISTS idx_strategic_plans_recorded_by_id ON strategic_plans(recorded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_strategic_plans_related_goal_id ON strategic_plans(related_goal_id); -- References strategic_goals
CREATE INDEX IF NOT EXISTS idx_strategic_plans_related_milestone_id ON strategic_plans(related_milestone_id); -- References strategic_milestones
CREATE INDEX IF NOT EXISTS idx_strategic_plans_uploaded_by_id ON strategic_plans(uploaded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_strategic_plans_user_id ON strategic_plans(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_streaming_service_configs_streaming_item_id ON streaming_service_configs(streaming_item_id); -- References streaming_catalog_items
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to_id ON support_tickets(assigned_to_id); -- References users
CREATE INDEX IF NOT EXISTS idx_system_status_logs_issue_id ON system_status_logs(issue_id); -- References system_status_logs
CREATE INDEX IF NOT EXISTS idx_system_status_logs_reported_by_id ON system_status_logs(reported_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_system_status_logs_resolved_by_id ON system_status_logs(resolved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_system_status_logs_reviewed_by_id ON system_status_logs(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_system_status_logs_started_by_id ON system_status_logs(started_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_system_status_logs_trigger_issue_id ON system_status_logs(trigger_issue_id); -- References system_status_logs
CREATE INDEX IF NOT EXISTS idx_system_status_logs_user_id ON system_status_logs(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_task_batch_suggestions_accepted_by_id ON task_batch_suggestions(accepted_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_task_batch_suggestions_created_by_id ON task_batch_suggestions(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_approved_by ON tech_assistance_staff(approved_by); -- References users
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_assigned_coordinator_id ON tech_assistance_staff(assigned_coordinator_id); -- References tech_assistance_staff
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_booking_id ON tech_assistance_staff(booking_id); -- References tech_assistance_bookings
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_cancelled_by ON tech_assistance_staff(cancelled_by); -- References users
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_created_by ON tech_assistance_staff(created_by); -- References users
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_follow_up_booking_id ON tech_assistance_staff(follow_up_booking_id); -- References tech_assistance_bookings
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_original_booking_id ON tech_assistance_staff(original_booking_id); -- References tech_assistance_bookings
CREATE INDEX IF NOT EXISTS idx_tech_assistance_staff_volunteer_id ON tech_assistance_staff(volunteer_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_approved_by_id ON teen_volunteers(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_assigned_by_id ON teen_volunteers(assigned_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_branch_id ON teen_volunteers(branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_letter_of_recommendation_written_by_id ON teen_volunteers(letter_of_recommendation_written_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_paired_by_id ON teen_volunteers(paired_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_picked_up_by_id ON teen_volunteers(picked_up_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_requested_by_id ON teen_volunteers(requested_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_signed_by_id ON teen_volunteers(signed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_supervised_by_id ON teen_volunteers(supervised_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_task_id ON teen_volunteers(task_id); -- References teen_volunteer_tasks
CREATE INDEX IF NOT EXISTS idx_teen_volunteers_user_id ON teen_volunteers(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_all_clear_initiated_by_id ON threat_alerts(all_clear_initiated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_announced_by_id ON threat_alerts(announced_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_child_patron_id ON threat_alerts(child_patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_created_by_id ON threat_alerts(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_evacuation_route_id ON threat_alerts(evacuation_route_id); -- References evacuation_routes
CREATE INDEX IF NOT EXISTS idx_threat_alerts_parent_patron_id ON threat_alerts(parent_patron_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_rally_point_id ON threat_alerts(rally_point_id); -- References rally_points
CREATE INDEX IF NOT EXISTS idx_threat_alerts_reviewed_by_id ON threat_alerts(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_threat_alerts_threat_alert_id ON threat_alerts(threat_alert_id); -- References threat_alerts
CREATE INDEX IF NOT EXISTS idx_tracker_authors_user_id ON tracker_authors(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_users_home_branch_id ON users(home_branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_users_home_library_system_id ON users(home_library_system_id); -- References library_systems
CREATE INDEX IF NOT EXISTS idx_users_user_id ON users(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_users_work_branch_id ON users(work_branch_id); -- References branches
CREATE INDEX IF NOT EXISTS idx_vendor_edi_profiles_approved_by_id ON vendor_edi_profiles(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_vendor_edi_profiles_edi_transaction_id ON vendor_edi_profiles(edi_transaction_id); -- References edi_transactions
CREATE INDEX IF NOT EXISTS idx_vendor_edi_profiles_purchase_order_id ON vendor_edi_profiles(purchase_order_id); -- References purchase_orders
CREATE INDEX IF NOT EXISTS idx_vendor_edi_profiles_vendor_edi_profile_id ON vendor_edi_profiles(vendor_edi_profile_id); -- References vendor_edi_profiles
CREATE INDEX IF NOT EXISTS idx_vendor_edi_profiles_vendor_id ON vendor_edi_profiles(vendor_id); -- References vendors
CREATE INDEX IF NOT EXISTS idx_version_history_changed_by_user_id ON version_history(changed_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_version_history_deleted_by_user_id ON version_history(deleted_by_user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_application_id ON volunteers(application_id); -- References volunteer_applications
CREATE INDEX IF NOT EXISTS idx_volunteers_approved_by_id ON volunteers(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_awarded_by_id ON volunteers(awarded_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_created_by_id ON volunteers(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_generated_by_id ON volunteers(generated_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_given_by_id ON volunteers(given_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_opportunity_id ON volunteers(opportunity_id); -- References skill_opportunities
CREATE INDEX IF NOT EXISTS idx_volunteers_reviewed_by_id ON volunteers(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_sent_by_id ON volunteers(sent_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_shift_id ON volunteers(shift_id); -- References volunteer_shifts
CREATE INDEX IF NOT EXISTS idx_volunteers_shift_signup_id ON volunteers(shift_signup_id); -- References shift_signups
CREATE INDEX IF NOT EXISTS idx_volunteers_trainer_id ON volunteers(trainer_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_training_type_id ON volunteers(training_type_id); -- References training_types
CREATE INDEX IF NOT EXISTS idx_volunteers_user_id ON volunteers(user_id); -- References users
CREATE INDEX IF NOT EXISTS idx_volunteers_verified_by_id ON volunteers(verified_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_weeding_candidates_approved_by_id ON weeding_candidates(approved_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_weeding_candidates_created_by_id ON weeding_candidates(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_weeding_candidates_item_copy_id ON weeding_candidates(item_copy_id); -- References item_copies
CREATE INDEX IF NOT EXISTS idx_weeding_candidates_rejected_by_id ON weeding_candidates(rejected_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_weeding_candidates_reviewed_by_id ON weeding_candidates(reviewed_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_work_relationships_created_by_id ON work_relationships(created_by_id); -- References users
CREATE INDEX IF NOT EXISTS idx_work_relationships_primary_work_id ON work_relationships(primary_work_id); -- References bibframe_works
CREATE INDEX IF NOT EXISTS idx_work_relationships_verified_by_id ON work_relationships(verified_by_id); -- References users
```

**Note**: Total unique indexes to create: **692**

## Tables with Good Index Coverage

- `library_systems`: 36 foreign keys with indexes
- `genealogy_research_projects`: 31 foreign keys with indexes
- `reading_logs`: 20 foreign keys with indexes
- `book_clubs`: 16 foreign keys with indexes
- `makerspace_resources`: 16 foreign keys with indexes
- `legal_topics`: 16 foreign keys with indexes
- `indie_authors`: 15 foreign keys with indexes
- `outreach_partners`: 14 foreign keys with indexes
- `schedule_generations`: 13 foreign keys with indexes
- `staff_shifts`: 12 foreign keys with indexes
