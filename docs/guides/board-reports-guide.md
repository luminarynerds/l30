# Board Report Auto-Generation System Guide

## Overview

The Board Report Auto-Generation System enables month-end board preparation in 10 minutes. It provides comprehensive circulation, financial, patron, and collection metrics in professional PowerPoint and PDF formats, with period-over-period comparisons and narrative prompts for board discussion.

## Features

### Core Capabilities
- **Automated Data Aggregation**: Pulls all key metrics from circulation, financial, and patron systems
- **Professional Presentations**: Pre-formatted PowerPoint and PDF exports ready for board meetings
- **Period Comparisons**: Trend analysis showing growth/decline vs. previous period
- **Narrative Prompts**: Context prompts suggesting discussion points for board members
- **Historical Archival**: Stores all generated reports for institutional memory
- **Email Distribution**: Automatically sends reports to board members
- **Customizable Templates**: Adjust branding, colors, and included sections
- **Scheduled Generation**: Automate monthly/quarterly/annual report generation

## Quick Start

### Generate a Monthly Report (One-Click)

1. Navigate to **Board > Reports** in the staff interface
2. Click **"Generate Monthly Report"**
3. Wait for generation to complete (typically 30-60 seconds)
4. Download PowerPoint or PDF from the Reports list

### Generate a Custom Date Range

1. Go to **Board > Reports**
2. Click **"Custom Date Range"**
3. Select start and end dates
4. Choose export format (PowerPoint, PDF, or both)
5. Select whether to include comparison to previous period
6. Click **"Generate Report"**

## Report Contents

### Executive Summary
- Key metrics snapshot (checkouts, revenue, patrons, collection size)
- Status indicators and availability rates

### Circulation Metrics
- Total checkouts and completion rates
- Average checkout duration
- Active holds and new holds this period
- Comparison to previous period

### Financial Metrics
- Total revenue and breakdown by fine type
- Payment method analysis
- Outstanding fines and balances
- Collection trends

### Patron Engagement
- New patrons acquired
- Active patrons this period
- Patrons with outstanding fines
- Engagement trends

### Collection Status
- Total items and titles
- Available vs. checked-out items
- Collection availability rate
- Inventory trends

### Trend Comparisons
- Period-over-period percentage changes
- Circulation trends (↑/↓)
- Revenue trends (↑/↓)
- Patron engagement trends (↑/↓)

### Discussion Prompts
- Context-specific questions for board consideration
- Suggestions for strategic discussion points
- Areas requiring board attention

## Template Management

### Creating a Custom Template

1. Go to **Board > Report Templates**
2. Click **"New Template"**
3. Enter template name and description
4. Select which sections to include:
   - Circulation metrics
   - Financial metrics
   - Patron engagement
   - Collection status
5. Optionally customize:
   - Color scheme
   - Logo and branding
   - Font preferences
6. Click **"Create Template"**

### Available Template Sections

- **Circulation**: Checkouts, holds, availability metrics
- **Financial**: Revenue, fines, payment analysis
- **Patrons**: New patrons, engagement, active users
- **Collection**: Inventory, availability, titles

### Using a Template

When generating a report:
1. Select the template from the dropdown (if not using default)
2. The report will use that template's branding and sections

### Making Default

1. Go to **Board > Report Templates**
2. Click **"Edit"** on a template
3. Check **"Set as Default"**
4. Click **"Update Template"**

## Scheduling Automated Reports

### Create a Schedule

1. Go to **Board > Report Schedules**
2. Click **"New Schedule"**
3. Enter schedule name
4. Choose frequency:
   - **Monthly**: Runs on specified day each month
   - **Quarterly**: Runs once per quarter
   - **Annually**: Runs once per year
5. Set day and time:
   - Day of month (1-31)
   - Time of day (24-hour format, e.g., 09:00)
6. Choose report format (PowerPoint, PDF, or both)
7. Add recipient email addresses (press Enter or click Add)
8. Check **"Include comparison"** to add trend analysis
9. Click **"Create Schedule"**

### Managing Schedules

**Edit a Schedule**
1. Go to **Board > Report Schedules**
2. Click **"Edit"** on the schedule
3. Modify settings as needed
4. Click **"Update Schedule"**

**Deactivate a Schedule**
1. Edit the schedule
2. Uncheck **"Active"**
3. Click **"Update Schedule"**

**Delete a Schedule**
1. Click **"Delete"** on the schedule
2. Confirm deletion

### Schedule Monitoring

- **Last Run**: When the schedule last executed
- **Status**: Success/failed indicator
- **Next Run**: When the next report will be generated
- **Recipients**: Email addresses receiving reports

## API Endpoints

### Generate Reports

**Generate Monthly Report (Quick)**
```
GET /api/v1/board/reports/quick/monthly-report
```

**Generate Custom Report**
```
POST /api/v1/board/reports/generate
Content-Type: application/json

{
  "start_date": "2024-01-01T00:00:00Z",
  "end_date": "2024-01-31T23:59:59Z",
  "include_comparison": true,
  "export_format": "both",
  "send_to_emails": ["board@library.org"]
}
```

### Retrieve Reports

**List Reports**
```
GET /api/v1/board/reports?skip=0&limit=10
```

**Get Specific Report**
```
GET /api/v1/board/reports/{report_id}
```

**Download PowerPoint**
```
GET /api/v1/board/reports/{report_id}/powerpoint
```

**Download PDF**
```
GET /api/v1/board/reports/{report_id}/pdf
```

### Template Management

**List Templates**
```
GET /api/v1/board/reports/templates
```

**Create Template**
```
POST /api/v1/board/reports/templates
Content-Type: application/json

{
  "name": "Executive Summary",
  "is_default": false,
  "is_active": true,
  "include_sections": {
    "circulation": true,
    "financial": true,
    "patrons": true,
    "collection": true
  }
}
```

**Update Template**
```
PUT /api/v1/board/reports/templates/{template_id}
Content-Type: application/json

{
  "name": "Updated Name",
  "is_active": true
}
```

**Delete Template**
```
DELETE /api/v1/board/reports/templates/{template_id}
```

### Schedule Management

**List Schedules**
```
GET /api/v1/board/reports/schedules
```

**Create Schedule**
```
POST /api/v1/board/reports/schedules
Content-Type: application/json

{
  "name": "Monthly Report",
  "is_active": true,
  "frequency": "monthly",
  "day_of_month": 1,
  "time_of_day": "09:00",
  "recipient_emails": ["board@library.org"],
  "report_format": "both",
  "include_comparison": true
}
```

**Update Schedule**
```
PUT /api/v1/board/reports/schedules/{schedule_id}
Content-Type: application/json

{
  "is_active": false
}
```

**Delete Schedule**
```
DELETE /api/v1/board/reports/schedules/{schedule_id}
```

## Data Sources

The board reports aggregate data from:

### Circulation Data
- **Source**: `circulation.checkout` table
- **Metrics**: Checkouts, returns, renewals, checkout duration
- **Related**: `circulation.hold` for hold statistics

### Financial Data
- **Source**: `fine` and `fine_payment_history` tables
- **Metrics**: Revenue, fine types, payment methods, outstanding balances
- **Related**: Payment trends, collection analysis

### Patron Data
- **Source**: `user` table with `user_type = 'patron'`
- **Metrics**: New patrons, active users, engagement levels
- **Related**: Fine accounts, checkout activity

### Collection Data
- **Source**: `catalog.catalog_item` and `inventory.item_copy`
- **Metrics**: Total titles, item counts, availability rates
- **Related**: Checkout status, collection status

## Permissions

Only staff and admin users can:
- Generate reports
- Create/edit templates
- Configure schedules
- Download report files

Public users can only view:
- Public board meeting information (not reports)

## Performance Notes

- Report generation typically takes 30-60 seconds
- Heavy queries are cached where possible
- Large date ranges may take longer
- Scheduled jobs run asynchronously
- Report files are stored in the database (BYTEA columns)

## Troubleshooting

### Report Generation Fails

**Check:**
- Database connection is active
- User has staff/admin permissions
- Date ranges are valid (start < end)
- Sufficient database storage for BYTEA columns

### Scheduled Reports Not Running

**Check:**
- Schedule is marked as "Active"
- APScheduler job runner is running
- Recipient emails are valid
- Check application logs for scheduler errors

### Email Not Sending

**Check:**
- Email service is configured in settings
- Recipient email addresses are valid
- SMTP credentials are correct
- Check email service logs

### Reports Missing Sections

**Check:**
- Template includes desired sections
- Template was selected when generating
- Database contains data for that time period

## Best Practices

1. **Schedule Monthly Reports**: Set up automated monthly generation for consistency
2. **Use Templates**: Create templates for different board types (Executive, Full Board)
3. **Archive Reports**: Keep monthly reports for historical comparison
4. **Review Narratives**: Customize narrative prompts for your organization
5. **Test Exports**: Verify PowerPoint/PDF formatting before board meetings
6. **Monitor Schedules**: Check that scheduled reports are running successfully

## Future Enhancements

Potential improvements to the board report system:
- Chart visualizations with Recharts
- Custom metric calculations
- Custom section templates
- Multi-library report aggregation
- Board member commentary fields
- Report signing/approval workflow
- Email scheduling to specific board members
- Custom SQL metric queries

## Support

For issues or questions:
1. Check the application logs
2. Verify database connectivity
3. Ensure user has proper permissions
4. Contact system administrator

## See Also

- [API Documentation](/docs/api/board-reports.md)
- [Financial Reports Guide](/docs/guides/financial-reports-guide.md)
- [Analytics Dashboard Guide](/docs/guides/analytics-guide.md)
