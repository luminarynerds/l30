# Annual Reports UI Documentation

## Overview

The Annual Reports system provides a comprehensive interface for generating, managing, and exporting state annual reports with pre-populated statistical data from all library modules.

**Route:** `/admin/annual-reports`

## Components

### 1. AnnualReportsPage (Main Page)
- **Location:** `pages/AnnualReportsPage.tsx`
- **Purpose:** Dashboard for managing annual reports
- **Features:**
  - Quick stats (Total Reports, Validated, Needs Review)
  - Fiscal year and state filtering
  - Generate new reports button
  - Reports list view

### 2. GenerateReportModal
- **Location:** `components/annual-reports/GenerateReportModal.tsx`
- **Purpose:** Modal for creating new annual reports
- **Fields:**
  - Fiscal Year (dropdown, defaults to current year)
  - State (dropdown, supports CA, TX, NY, FL, IL)
  - Library Name (text input)
- **Features:**
  - Form validation
  - Loading state indication
  - Info box explaining auto-population

### 3. ReportsList
- **Location:** `components/annual-reports/ReportsList.tsx`
- **Purpose:** Table displaying all generated reports
- **Columns:**
  - Fiscal Year
  - State
  - Library Name
  - Status (draft, generated, validated, submitted, rejected)
  - Created Date
  - Actions (View, Export)
- **Status Indicators:**
  - Color-coded badges for each status
  - Validation status icons (checkmark for valid, warning for invalid)

### 4. ReportDetailsModal
- **Location:** `components/annual-reports/ReportDetailsModal.tsx`
- **Purpose:** Comprehensive report details and actions
- **Tabs:**

  #### Overview Tab
  - Library basic information
  - Report status and validation state
  - Action buttons:
    - Validate Report (if not submitted)
    - Export Excel
    - Export PDF

  #### Statistics Tab
  - KPIs (Checkouts, Patrons, Programs, Visits, etc.)
  - Financial Metrics (Revenue, Expenditure, Personnel Costs, etc.)
  - Operational Metrics (Staff FTE, Hours Open, Building Info, etc.)
  - All metrics formatted appropriately (numbers, currency, etc.)

  #### Year-over-Year Tab
  - Growth metrics comparison
  - Current year vs. prior year values
  - Growth percentages with color coding
  - Metrics: Checkouts, Patrons, Visits, Programs
  - Data loaded on demand

  #### Validation Tab
  - Validation status indicator
  - List of any validation errors (if present)
  - Error details with field names and messages
  - Validation can be re-run

## API Integration

The UI uses the `annual-reports-api.ts` service which provides:

### Main Functions:
- `generateAnnualReport()` - Create new report
- `listAnnualReports()` - Fetch reports with optional filters
- `getAnnualReport()` - Get full report details
- `validateAnnualReport()` - Validate report against rules
- `getYoYComparison()` - Get year-over-year data
- `exportAsExcel()` - Download Excel file
- `exportAsPdf()` - Download PDF file
- `exportAsXml()` - Download XML file

### Helper Functions:
- `formatCurrency()` - Format numbers as USD
- `formatNumber()` - Add thousands separators
- `formatPercent()` - Format as percentage
- `downloadFile()` - Trigger file download

## Authentication & Authorization

- **Required Role:** ADMIN, DIRECTOR, or STAFF
- All API calls include Authorization header with Bearer token
- Toast notifications for success/error feedback

## State Management

- Uses React hooks (useState, useEffect)
- Auth context for token and user info
- Local state for:
  - Reports list
  - Loading/refreshing states
  - Selected report (for details modal)
  - Active tab in details modal
  - Filter values

## Features

### Report Generation
1. User clicks "Generate Report"
2. Modal opens with form
3. User selects fiscal year, state, library name
4. System fetches pre-populated data from all modules
5. Report created and added to list

### Filtering
- Filter by Fiscal Year
- Filter by State Code
- Apply filters to refresh list

### Report Management
- View detailed report information
- Validate against state-specific rules
- Download in multiple formats (Excel, PDF, XML)
- See year-over-year comparisons

### Status Tracking
- Draft: Initial creation
- Generated: Data aggregated
- Validated: Passed validation rules
- Submitted: Sent to state
- Rejected: Not accepted by state

## UI Patterns

### Color Scheme
- **Blue:** Primary actions, links, information
- **Green:** Success, positive metrics, export
- **Yellow:** Warnings, needs attention
- **Red:** Errors, rejected status
- **Gray:** Secondary actions, disabled states

### Loading States
- Spinner icon when fetching data
- Disabled buttons during operations
- Toast notifications for feedback

### Data Formatting
- Numbers: 1,234,567 (thousands separator)
- Currency: $1,234.00
- Percentages: 12.5%
- Dates: Oct 5, 2025

## Performance Considerations

- Modal lazy-loads YoY and validation data on demand
- Filters apply to existing list (no re-fetch to backend)
- Export operations show loading state
- Refresh button available on main page

## Future Enhancements

1. **Scheduled Reports:** Auto-generate reports on schedule
2. **Report Templates:** Save custom report templates
3. **Multi-branch Support:** Generate reports for multiple locations
4. **Email Submission:** Auto-submit to state via email
5. **Chart Visualizations:** Add charts to YoY tab
6. **Bulk Operations:** Select multiple reports for batch actions
7. **Report History:** View all versions/changes of a report
8. **Print Functionality:** Print-friendly report view

## Troubleshooting

### "Authentication required" Error
- User is not logged in
- Token has expired
- Check AuthContext and localStorage

### "Staff access required" Error
- User role is not ADMIN, DIRECTOR, or STAFF
- Check user.role in AuthContext

### Export Fails
- Backend export endpoints need implementation
- Check console for specific error messages
- Ensure CORS is properly configured

### Validation Shows No Errors
- Report may already be valid
- Validation rules may need to be seeded in database
- Check `annual_report_validation_rules` table

## File Structure

```
frontend/src/
├── pages/
│   ├── AnnualReportsPage.tsx           # Main dashboard
│   └── ANNUAL_REPORTS_README.md        # This file
├── components/
│   └── annual-reports/
│       ├── index.ts                    # Component exports
│       ├── GenerateReportModal.tsx     # Create report form
│       ├── ReportsList.tsx             # Reports table
│       └── ReportDetailsModal.tsx      # Report details & tabs
├── services/
│   └── annual-reports-api.ts           # API client functions
```

## Testing

To test the Annual Reports feature:

1. **Generate Report:**
   - Navigate to `/admin/annual-reports`
   - Click "Generate Report"
   - Fill in form (defaults provided)
   - Click "Generate Report"
   - Should see report in list

2. **View Report:**
   - Click "View" on a report
   - Check overview information matches what was entered
   - Switch tabs to view statistics

3. **Validate Report:**
   - In details modal, go to Validation tab
   - Click "Run Validation"
   - Should show validation status

4. **YoY Comparison:**
   - In details modal, go to YoY tab
   - Click "Load Year-over-Year Comparison"
   - Should show growth metrics (if prior year data exists)

5. **Export:**
   - In details modal (Overview tab)
   - Click "Export Excel" or "Export PDF"
   - Should trigger file download

## Notes

- All data is read from the backend API
- Export formats (Excel, PDF, XML) are generated server-side
- Validation rules are configurable in the database
- Support for multiple U.S. states with customizable requirements
- Audit trail maintained for all report modifications
