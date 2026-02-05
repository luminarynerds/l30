# Collection Management Alerts Feature

## Overview

The Collection Management Alerts system helps library staff make informed decisions about inventory management by providing real-time alerts about collection conditions. The system monitors:

1. **Last Available Copy Checkout** - Alert when the last copy is being checked out
2. **High-Demand Hold Warnings** - Warning when placing a hold on items with 3+ pending holds
3. **Copy Count Indicator** - "Only X copies in system" shown on catalog items
4. **Non-Circulating Items** - Alert for items with no checkouts in 12+ months
5. **Long Hold Queues** - Notification when popular items have 5+ items waiting
6. **Low Inventory Alerts** - For items with <3 copies or 0 available at a branch

## Architecture

### Models

#### CollectionAlert
Location: `/backend/app/models/collection_alert.py`

Stores collection management alerts with the following key fields:
- `alert_type`: Type of alert (AlertType enum)
- `severity`: Critical, Warning, or Info
- `status`: Active, Dismissed, or Resolved
- `context_data`: JSON data with alert-specific context
- `location`: Optional branch location for branch-specific alerts
- `catalog_item_id`: Reference to the affected item

### Services

#### collection_alert_service.py
Location: `/backend/app/services/collection_alert_service.py`

Core service functions for managing alerts:

**Alert Generation Functions:**
- `check_last_copy_alert()` - Detects when only 1 copy remains available
- `check_high_demand_hold_alert()` - Warns when item has 3+ pending holds
- `check_long_hold_queue_alert()` - Alerts when 5+ items are waiting
- `check_low_inventory_alerts()` - Checks both system-wide and branch-specific inventory
- `check_non_circulating_alert()` - Identifies items not checked out in 12+ months

**Inventory Query Helpers:**
- `get_available_copy_count()` - Gets available copies for an item
- `get_total_copy_count()` - Gets total copies in system
- `get_pending_hold_count()` - Gets count of waiting holds
- `get_last_checkout_date()` - Gets most recent checkout date

**Alert Management:**
- `dismiss_alert()` - Mark alert as dismissed by staff
- `resolve_alert()` - Mark alert as resolved
- `get_active_alerts_for_item()` - Get all active alerts for a specific item
- `get_all_active_alerts()` - Get paginated list of active alerts
- `get_alert_count_by_type()` - Get summary counts by alert type

### API Endpoints

#### Staff Collection Alerts API
Location: `/backend/app/api/v1/staff/collection_alerts.py`

Base URL: `/api/v1/staff/collection-alerts`

**Endpoints:**

1. **GET /collection-alerts**
   - List paginated collection alerts for staff
   - Query parameters: `alert_type`, `severity`, `location`, `page`, `per_page`
   - Returns: Paginated alerts with summary statistics

2. **GET /collection-alerts/{alert_id}**
   - Get details of a specific alert
   - Returns: Full alert details with context information

3. **POST /collection-alerts/{alert_id}/dismiss**
   - Mark an alert as dismissed
   - Records which staff member dismissed it
   - Returns: Updated alert

4. **POST /collection-alerts/{alert_id}/resolve**
   - Mark an alert as resolved (condition addressed)
   - Returns: Updated alert

5. **GET /collection-alerts/summary**
   - Get summary statistics of all active alerts
   - Returns: Counts by severity and type

### Integration Points

#### Checkout Process
Location: `/backend/app/services/checkout_service.py:175-177`

After a successful checkout:
```python
await check_last_copy_alert(db, item_id)
await check_low_inventory_alerts(db, item_id, item.location)
```

#### Hold Placement
Location: `/backend/app/api/v1/circulation.py:672-675`

After a successful hold:
```python
await check_high_demand_hold_alert(db, hold.item_id)
await check_long_hold_queue_alert(db, hold.item_id)
```

#### Catalog API
Location: `/backend/app/schemas/catalog.py:104-107`

CatalogItemResponse now includes:
```python
total_copies: int | None  # Total copies in system
available_copies: int | None  # Available for checkout
on_hold_count: int | None  # Number of pending holds
```

## Alert Types

### 1. LAST_COPY_CHECKOUT (Severity: CRITICAL)
- **Trigger**: Item has only 1 available copy
- **Context**: `available_copies`, `total_copies`, `checked_at`
- **Use Case**: Staff notification when checking out final copy

### 2. HIGH_DEMAND_HOLD (Severity: WARNING)
- **Trigger**: Placing hold on item with 3+ pending holds
- **Context**: `pending_holds`, `available_copies`, `checked_at`
- **Use Case**: Inform patron/staff about high demand

### 3. LOW_INVENTORY (Severity: WARNING/CRITICAL)
- **Trigger**: <3 total copies OR 0 available at a branch
- **Context**: `available_copies`, `total_copies`, `branch`, `checked_at`
- **Use Case**: Suggest procurement or weeding decisions

### 4. NON_CIRCULATING (Severity: INFO)
- **Trigger**: No checkouts in 12+ months
- **Context**: `last_checkout_date`, `months_since_checkout`, `threshold_months`, `checked_at`
- **Use Case**: Identify candidates for weeding or promotion

### 5. LONG_HOLD_QUEUE (Severity: WARNING)
- **Trigger**: 5+ pending holds on an item
- **Context**: `pending_holds`, `available_copies`, `total_copies`, `checked_at`
- **Use Case**: Suggest adding copies of popular items

## Database

### Migration
Location: `/backend/alembic/versions/col001_add_collection_alerts.py`

Creates:
- `collection_alerts` table with appropriate indexes
- Three enum types: `alert_type_enum`, `alert_severity_enum`, `alert_status_enum`

### Indexes
- `ix_collection_alerts_catalog_item_id` - For querying alerts by item
- `ix_collection_alerts_alert_type` - For filtering by type
- `ix_collection_alerts_status` - For active/dismissed/resolved queries
- `ix_collection_alerts_location` - For branch-specific queries
- `ix_collection_alerts_created_at` - For temporal queries

## Visual Indicators (Frontend)

The following visual indicators should be added to staff interfaces:

### Catalog View
- **Red Badge**: Last copy available (CRITICAL severity)
- **Yellow Badge**: Low inventory warning (WARNING severity)
- **Blue Badge**: Long hold queue (INFO severity)
- **Gray Badge**: Non-circulating item (INFO severity)

### Dashboard
- Collection alerts panel showing:
  - Active alert count
  - Breakdown by severity
  - Quick filters by alert type

### Checkout/Hold Screens
- Inline warnings when:
  - Checking out last copy
  - Placing hold on high-demand item
  - Copy counts displayed next to each item

### Staff Reports
- Filter options for each alert type
- Ability to bulk dismiss/resolve alerts
- Export alerts for collection development meetings

## Future Enhancements

1. **Background Jobs**: Scheduled tasks to check for non-circulating items
2. **Email Notifications**: Alert staff about critical items
3. **Threshold Configuration**: Allow libraries to customize alert thresholds
4. **Historical Trending**: Track alert patterns over time
5. **Automation**: Auto-trigger procurement suggestions for high-demand items
6. **Integration**: Connect with acquisitions workflow

## Testing

### Unit Tests
- Alert generation logic
- Query functions (copy counts, hold counts, circulation dates)
- Alert creation and deduplication

### Integration Tests
- Alerts triggered during checkout/hold
- Alert API endpoints
- Alert management (dismiss/resolve)

### E2E Tests
- Complete workflows from checkout to alert viewing
- Staff dashboard alert display
- Bulk alert operations

## Performance Considerations

1. **Alert Deduplication**: Service checks for existing active alerts before creating duplicates
2. **Indexing**: Multiple indexes for common query patterns
3. **Pagination**: API endpoints support pagination (default 20, max 100 per page)
4. **Lazy Loading**: Context data stored as JSON to avoid joins
5. **Query Optimization**: Uses count() aggregations instead of loading full datasets

## Configuration

No special configuration needed. The system uses hardcoded thresholds:
- Last copy: 1 remaining
- High-demand: 3+ pending holds
- Long queue: 5+ pending holds
- Low inventory: <3 total or 0 at location
- Non-circulating: 12+ months without checkout

These can be made configurable in future versions if needed.

## Related Documents

- [Inventory Management Guide](../docs/inventory-management.md)
- [Collection Development Best Practices](../docs/collection-development.md)
- [Circulation Policies](../docs/circulation-policies.md)
