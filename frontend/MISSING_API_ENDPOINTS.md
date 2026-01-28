# Missing API Endpoints for Reports Enhancement

This document outlines the API endpoints that need to be implemented on the backend to fully support the new interactive drill-down and comparison features in the CirculationReportsPage.

## Required Endpoints

### 1. Daily Details Endpoint

**Endpoint:** `GET /api/v1/reports/circulation/daily-details`

**Purpose:** Provides detailed breakdown of circulation activity for a specific day, including individual checkout and return records with patron information.

**Query Parameters:**
- `date` (required): ISO date string (YYYY-MM-DD) for the specific day

**Response Format:**
```json
{
  "date": "2026-01-28",
  "checkouts": [
    {
      "checkout_id": 123,
      "item_title": "The Great Gatsby",
      "item_author": "F. Scott Fitzgerald",
      "patron_name": "John Doe",
      "checked_out_at": "2026-01-28T10:30:00Z"
    }
  ],
  "returns": [
    {
      "checkout_id": 456,
      "item_title": "To Kill a Mockingbird",
      "item_author": "Harper Lee",
      "patron_name": "Jane Smith",
      "returned_at": "2026-01-28T14:15:00Z"
    }
  ],
  "patron_count": 15
}
```

**Implementation Notes:**
- Filter checkouts by `checked_out_at` date matching the provided date
- Filter returns by `returned_at` date matching the provided date
- Include patron full name for each transaction
- Count unique patrons who had activity on that day
- Require staff authentication

---

### 2. Enhanced Trends Endpoint with Comparison Data

**Endpoint:** `GET /api/v1/reports/circulation/trends` (enhancement to existing endpoint)

**Purpose:** Extended version of the existing trends endpoint that supports comparison data for previous periods and year-over-year analysis.

**Query Parameters:**
- `days` (optional): Number of days to analyze (default: 30)
- `compare_previous_period` (optional): Boolean flag to include previous period data
- `compare_previous_year` (optional): Boolean flag to include previous year data

**Response Format (with comparisons):**
```json
{
  "period_days": 30,
  "data": [
    {
      "date": "2026-01-01",
      "checkouts": 45,
      "checkouts_previous": 38,
      "checkouts_previous_year": 42
    },
    {
      "date": "2026-01-02",
      "checkouts": 52,
      "checkouts_previous": 41,
      "checkouts_previous_year": 48
    }
  ]
}
```

**Implementation Notes:**
- When `compare_previous_period` is true, include checkout counts from the period immediately preceding the current period (e.g., if analyzing last 30 days, also fetch the 30 days before that)
- When `compare_previous_year` is true, include checkout counts from the same date range one year ago
- Align dates properly (e.g., for current date 2026-01-15, previous year would be 2025-01-15)
- Handle edge cases like leap years
- Return null/undefined for comparison fields when flags are not set

---

## Backend Implementation Guide

### Database Queries Needed

#### For Daily Details Endpoint:

```python
# Pseudo-code for daily details
def get_daily_details(date: date, db: Session):
    # Parse date to start/end of day
    day_start = datetime.combine(date, time.min)
    day_end = datetime.combine(date, time.max)

    # Fetch checkouts for the day
    checkouts = db.query(Checkout).join(CatalogItem).join(User).filter(
        Checkout.checked_out_at >= day_start,
        Checkout.checked_out_at <= day_end
    ).all()

    # Fetch returns for the day
    returns = db.query(Checkout).join(CatalogItem).join(User).filter(
        Checkout.returned_at >= day_start,
        Checkout.returned_at <= day_end
    ).all()

    # Count unique patrons
    patron_count = count unique user_ids from both checkouts and returns

    return formatted_response
```

#### For Enhanced Trends with Comparison:

```python
# Pseudo-code for comparison trends
def get_trends_with_comparison(days: int, compare_previous: bool, compare_year: bool, db: Session):
    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    # Get current period data
    current_data = get_checkout_counts_by_day(start_date, end_date)

    if compare_previous:
        # Get previous period data (same duration, immediately before)
        prev_end = start_date - timedelta(days=1)
        prev_start = prev_end - timedelta(days=days)
        previous_data = get_checkout_counts_by_day(prev_start, prev_end)
        # Align with current period dates

    if compare_year:
        # Get same period from previous year
        year_start = start_date - timedelta(days=365)
        year_end = end_date - timedelta(days=365)
        year_data = get_checkout_counts_by_day(year_start, year_end)
        # Align with current period dates

    return merged_data
```

---

## Security & Performance Considerations

1. **Authentication:** Both endpoints should require staff-level authentication
2. **Rate Limiting:** Consider rate limiting on the daily details endpoint as it may return large datasets
3. **Pagination:** For daily details, consider adding pagination if a single day could have many transactions
4. **Caching:** Implement caching for historical dates (dates before today) as that data won't change
5. **Query Optimization:** Use appropriate database indexes on `checked_out_at` and `returned_at` columns
6. **Privacy:** Ensure patron information is only visible to authorized staff members

---

## Current Implementation Status

### Frontend (Completed):
- ✅ Modal component for daily drill-down (`DailyDrillDownModal.tsx`)
- ✅ Enhanced chart with click handlers (`CheckoutTrendsChart.tsx`)
- ✅ Comparison view toggles in CirculationReportsPage
- ✅ API service functions with TypeScript types
- ✅ Client-side data processing (with mock data for comparisons)

### Backend (Required):
- ❌ `/api/v1/reports/circulation/daily-details` endpoint
- ❌ Enhanced `/api/v1/reports/circulation/trends` with comparison parameters
- ❌ Database queries for daily transaction details
- ❌ Logic for period and year-over-year comparison data alignment

---

## Temporary Workarounds

Until the backend endpoints are implemented:

1. **Daily Details:** The modal will show an error message when clicked. Users can still view the chart but won't be able to drill down into specific days.

2. **Comparison Views:** The frontend currently generates mock comparison data using a simple algorithm:
   - Previous Period: Uses the previous day's checkout count
   - Year-over-Year: Uses a random variation of the current count

   These mock implementations should be replaced with real API data once the backend is ready.

---

## Testing Recommendations

Once implemented, test the following scenarios:

1. Click on various data points in the chart to ensure drill-down works
2. Switch between comparison modes (None, Previous Period, Year-over-Year)
3. Test with different time periods (7, 30, 90 days)
4. Verify data alignment in comparison views
5. Test edge cases (leap years, timezone handling, days with no activity)
6. Verify proper authentication and authorization
7. Test responsive design on mobile devices
8. Verify accessibility with screen readers
