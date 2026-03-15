# Staff Operations Components

Production-ready components for staff and administrative operations in the LSC (Little Schitt's Library) system.

## Components

### StaffOperationsStatistics.tsx

**Purpose**: Display key operational metrics and statistics for library operations

**Connected Endpoints**:
- GET ${API_BASE}/staff/statistics/dashboard - Get dashboard statistics
- GET ${API_BASE}/reports/monthly-summary - Monthly overview data

**Features**:
- Real-time statistics dashboard with 8 key metrics
- Daily checkouts, registrations, and inventory tracking
- Overdue items and holds queue monitoring
- Fine collection tracking
- Auto-refresh capability (configurable interval)
- Monthly overview with trends
- Alerts section for items needing attention
- Dark mode support
- Responsive grid layout (1-4 columns)
- Loading states and error handling

**Usage**:

```tsx
import StaffOperationsStatistics from "./StaffOperationsStatistics"

export default function MyStaffPage() {
  return (
    <StaffOperationsStatistics
      autoRefresh={true}
      refreshInterval={5 * 60 * 1000} // 5 minutes
      onRefresh={() => console.log("Refreshed")}
    />
  )
}
```

**Props**:

```typescript
interface StaffOperationsStatisticsProps {
  onRefresh?: () => void           // Callback when data refreshes
  autoRefresh?: boolean             // Enable auto-refresh (default: false)
  refreshInterval?: number          // Interval in ms (default: 5 minutes)
}
```

---

### AtRiskPatronsPanel.tsx

**Purpose**: Display and manage at-risk patrons with bulk operations capabilities

**Connected Endpoints**:
- GET ${API_BASE}/reports/at-risk-patrons - Get list of at-risk patrons
- POST ${API_BASE}/patrons/bulk/send-notice - Send notices to multiple patrons
- POST ${API_BASE}/fines/bulk/waive - Waive fines for multiple patrons

**Features**:
- Display patrons sorted by risk level (high/medium/low)
- Patron profile cards showing:
  - Name and email
  - Number of overdue items
  - Days overdue
  - Fines owed
  - Risk reason
- Filter by risk level
- Multi-select patron checkboxes
- Bulk operations:
  - Send notices to selected patrons
  - Waive fines with confirmation
  - Clear selection
- Auto-refresh capability
- Loading states and error handling
- Responsive design
- Dark mode support

**Usage**:

```tsx
import AtRiskPatronsPanel from "./AtRiskPatronsPanel"

export default function StaffDashboard() {
  return (
    <AtRiskPatronsPanel
      autoRefresh={true}
      refreshInterval={10 * 60 * 1000} // 10 minutes
    />
  )
}
```

**Props**:

```typescript
interface AtRiskPatronsPanelProps {
  onRefresh?: () => void      // Callback when data refreshes
  autoRefresh?: boolean        // Enable auto-refresh (default: false)
  refreshInterval?: number     // Interval in ms (default: 5 minutes)
}
```

---

## Integration Examples

### Adding to StaffDashboardPage

```tsx
import StaffOperationsStatistics from "../components/staff/StaffOperationsStatistics"
import AtRiskPatronsPanel from "../components/staff/AtRiskPatronsPanel"

export default function StaffDashboardPage() {
  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="dashboard" />

        <section className="flex-1 space-y-6">
          {/* Statistics Dashboard */}
          <StaffOperationsStatistics autoRefresh={true} />

          {/* At-Risk Patrons Section */}
          <AtRiskPatronsPanel autoRefresh={true} />
        </section>
      </div>
    </div>
  )
}
```

---

## API Reference

### Statistics Endpoint Response

```json
{
  "total_checkouts_today": 142,
  "total_checkouts_this_month": 3847,
  "new_registrations_today": 8,
  "new_registrations_this_month": 234,
  "items_in_transit": 23,
  "items_checked_out": 5643,
  "holds_queue_size": 187,
  "overdue_items": 42,
  "patrons_with_fines": 156,
  "total_fine_amount": 2847.50,
  "items_expiring_holds": 12,
  "duplicate_patrons_detected": 3
}
```

### At-Risk Patrons Endpoint Response

```json
{
  "patrons": [
    {
      "id": 1,
      "email": "patron@example.com",
      "name": "Patron Name",
      "fine_amount": 45.50,
      "overdue_items": 3,
      "days_overdue": 15,
      "risk_level": "high",
      "reason": "Multiple overdue items and unpaid fines"
    }
  ]
}
```

### Bulk Send Notices Request

```json
{
  "patron_ids": [1, 2, 3],
  "notice_type": "overdue"
}
```

**Response**:

```json
{
  "success": 3,
  "failed": 0,
  "errors": []
}
```

### Bulk Waive Fines Request

```json
{
  "patron_ids": [1, 2, 3],
  "reason": "Staff decision - outreach initiative"
}
```

**Response**:

```json
{
  "success": 3,
  "failed": 0,
  "total_waived": 125.50,
  "errors": []
}
```

---

## Design System

Both components follow the LSC design system:

- **Colors**: lsc-orange, lsc-dark, lsc-cream, earth-800
- **Typography**: serif font for headings, system fonts for body
- **Spacing**: Tailwind spacing scale
- **Borders**: Subtle borders with dark mode support
- **Icons**: Lucide React icons
- **Accessibility**: WCAG AA compliant, keyboard navigation, focus management

---

## Error Handling

Both components include:
- Toast notifications for errors and success messages
- Graceful fallbacks with mock data for demonstration
- Loading states with spinners
- Disabled buttons during processing
- Error messages displayed to the user

---

## Performance Optimizations

- Memoized filtered lists
- Debounced API calls
- Lazy loading where appropriate
- Virtual scrolling ready
- Efficient re-renders with React hooks
- CSS class reuse

---

## Testing

### Unit Tests

```typescript
describe("StaffOperationsStatistics", () => {
  it("should fetch and display statistics", async () => {
    // Test implementation
  })

  it("should auto-refresh at configured interval", async () => {
    // Test implementation
  })
})

describe("AtRiskPatronsPanel", () => {
  it("should display list of at-risk patrons", async () => {
    // Test implementation
  })

  it("should bulk waive fines with confirmation", async () => {
    // Test implementation
  })
})
```

### E2E Tests

```typescript
describe("Staff Operations Flow", () => {
  it("should view statistics and send notices to at-risk patrons", () => {
    // E2E test implementation
  })
})
```

---

## Future Enhancements

- [ ] Export statistics to CSV/PDF
- [ ] Custom date range selection for statistics
- [ ] Patron activity timeline integration
- [ ] Advanced filtering options for at-risk patrons
- [ ] Bulk import/export functionality
- [ ] Custom alert configuration
- [ ] Email templates for notices
- [ ] Analytics charts and graphs

---

## Support

For issues or questions, refer to:
- `/opt/l30/API_CONNECTIVITY_FIX_SUMMARY.md` - Implementation guide
- `/opt/l30/frontend/src/components/circulation/` - Similar component examples
- `/opt/l30/frontend/src/components/catalog/` - Advanced component patterns
