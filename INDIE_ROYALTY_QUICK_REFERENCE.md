# Indie Royalty System - Developer Quick Reference

## Files Created/Modified

### Database
- Schema: 5 new tables + 10 new columns on indie_authors
- Location: PostgreSQL at 127.0.0.1:5434/lsc_library
- Apply: Already executed

### Services (NEW)
```
/opt/lsc/backend/app/services/
├── tax_compliance_service.py          # Tax ID, W-9, 1099, withholding
├── indie_royalty_service_enhanced.py  # Decimal precision, holdback, tiers
└── payout_scheduler_service.py        # Automated payout scheduling
```

### APIs (NEW)
```
/opt/lsc/backend/app/api/v1/
└── indie_tax_compliance.py            # Tax compliance endpoints
```

### Existing APIs (UPDATED)
```
/opt/lsc/backend/app/api/v1/
├── indie_royalties.py                 # Use enhanced service
├── indie_stripe_connect.py            # Integrate withholding
└── indie_author_dashboard.py          # Show compliance status
```

---

## Key Code Examples

### 1. Creating Royalty with Tax Compliance

```python
from app.services.indie_royalty_service_enhanced import EnhancedRoyaltyCalculationService

# Create transaction (handles tax compliance, withholding, holdback)
result = await EnhancedRoyaltyCalculationService.create_royalty_transaction_with_tax_compliance(
    borrow_id=borrow.id,
    author_id=author.id,
    ebook_id=ebook.id,
    db=db,
    rate=None,  # Will use tier based on volume
    apply_withholding=True,
    notes="Auto-generated from checkout"
)

# Result includes:
# {
#     'success': True,
#     'transaction_id': 123,
#     'gross_amount': 0.15,
#     'withholding_amount': 0.04,  # 26% backup withholding
#     'available_amount': 0.09,     # After withholding
#     'holdback_amount': 0.01,      # 10% reserve
#     'withholding_applied': True,
#     'withholding_reason': 'Tax ID not verified - 26% backup withholding applies'
# }
```

### 2. Checking Tax Compliance Status

```python
from app.services.tax_compliance_service import TaxComplianceService

# Check if backup withholding required
required, reason = await TaxComplianceService.check_backup_withholding_required(
    author_id=author.id,
    db=db
)
# Returns: (True, "Tax ID not verified - 26% backup withholding applies")

# Check 1099 threshold
should_file, amount = await TaxComplianceService.check_1099_threshold(
    author_id=author.id,
    tax_year=2026,
    db=db
)
# Returns: (True, Decimal('750.00'))  # Above $600 threshold
```

### 3. Recording Tax ID Verification

```python
from app.services.tax_compliance_service import TaxComplianceService

# Record verified tax ID (hashes it)
success, msg = await TaxComplianceService.record_tax_id_verification(
    author_id=author.id,
    tax_id_type='ssn',
    tax_id='123-45-6789',  # Plain text for hashing only
    verification_method='manual',
    db=db
)
# Never logs or stores plain tax_id
```

### 4. Processing Payouts with Scheduling

```python
from app.services.payout_scheduler_service import PayoutSchedulerService

# Check if payout is due
should_process, reason = await PayoutSchedulerService.should_process_payout(
    author_id=author.id,
    db=db
)
# Returns: (True, "Due for monthly payout (35 days since last payout)")

# Auto-schedule due payouts (run daily)
result = await PayoutSchedulerService.auto_schedule_due_payouts(db)
# Returns: {
#     'success': True,
#     'scheduled': 5,
#     'skipped': 3,
#     'errors': []
# }
```

### 5. Using Decimal Precision

```python
from decimal import Decimal
from app.services.indie_royalty_service_enhanced import EnhancedRoyaltyCalculationService

# Calculate with precision
rate = Decimal('0.15')
amount = EnhancedRoyaltyCalculationService.calculate_royalty_with_precision(
    rate=rate,
    quantity=1
)
# Returns: Decimal('0.15')  - Precise, no float errors

# Calculate holdback
gross = Decimal('100.00')
holdback, available = EnhancedRoyaltyCalculationService.calculate_holdback_amount(
    gross_amount=gross
)
# holdback: Decimal('10.00')
# available: Decimal('90.00')
```

### 6. Generating 1099 Report

```python
from app.services.tax_compliance_service import TaxComplianceService

# Generate 1099-NEC report for all authors
report = await TaxComplianceService.generate_1099_report(
    tax_year=2026,
    db=db
)
# Returns: {
#     'tax_year': 2026,
#     'total_authors_needing_1099': 12,
#     'total_reportable_income': 12450.00,
#     'authors': [
#         {
#             'author_id': 1,
#             'pen_name': 'Jane Author',
#             'user_id': 42,
#             'total_earned': 750.00,
#             'threshold_met': True
#         },
#         ...
#     ]
# }
```

---

## Database Queries

### Get Author Compliance Status
```sql
SELECT
    ia.id,
    ia.pen_name,
    ia.tax_id_type,
    ia.tax_id_verified_at,
    ia.w9_signed_at,
    ia.w9_valid_until,
    ia.is_backup_withholding_applicable,
    (SELECT COALESCE(SUM(amount), 0) FROM royalty_transactions
     WHERE author_id = ia.id AND status = 'paid'
     AND EXTRACT(YEAR FROM paid_date) = EXTRACT(YEAR FROM NOW())
    ) as ytd_earned
FROM indie_authors ia
WHERE ia.id = ?;
```

### Get Authors Above 1099 Threshold
```sql
SELECT DISTINCT
    ia.id,
    ia.pen_name,
    rt.author_id,
    COALESCE(SUM(rt.amount), 0) as total_earned
FROM indie_authors ia
JOIN royalty_transactions rt ON ia.id = rt.author_id
WHERE rt.status = 'paid'
    AND EXTRACT(YEAR FROM rt.paid_date) = ?
GROUP BY ia.id, rt.author_id
HAVING COALESCE(SUM(rt.amount), 0) >= 600.00
ORDER BY SUM(rt.amount) DESC;
```

### Get Pending Payouts
```sql
SELECT
    psl.id,
    psl.author_id,
    ia.pen_name,
    psl.amount_scheduled,
    psl.scheduled_for_date,
    ab.available_balance
FROM payout_schedule_log psl
JOIN indie_authors ia ON psl.author_id = ia.id
LEFT JOIN author_balances ab ON ia.id = ab.author_id
WHERE psl.execution_status = 'pending'
    AND psl.scheduled_for_date <= CURRENT_DATE
ORDER BY psl.scheduled_for_date ASC;
```

### Get Backup Withholding Activity
```sql
SELECT
    ia.id,
    ia.pen_name,
    COUNT(*) as withholding_count,
    SUM(CAST(ral.withholding_amount AS DECIMAL)) as total_withheld,
    MAX(ral.changed_at) as last_withholding
FROM indie_authors ia
JOIN royalty_audit_log ral ON ia.id = ral.author_id
WHERE ral.withholding_type = 'backup'
GROUP BY ia.id
ORDER BY total_withheld DESC;
```

---

## Testing Scenarios

### Scenario 1: Author Without Tax ID
```
1. Create royalty for author with no tax_id_verified_at
2. System should:
   - Apply 26% backup withholding
   - Log "Tax ID not verified" reason
   - Place withheld amount in escrow
   - Deduct from available balance
3. Verify result shows withholding_applied: True
```

### Scenario 2: W-9 Expired
```
1. Set author.w9_valid_until to past date
2. Create royalty transaction
3. System should:
   - Detect W-9 expired
   - Apply 26% backup withholding
   - Log "W-9 form expired" reason
4. After author updates W-9:
   - withholding should clear
   - New transactions should not withhold
```

### Scenario 3: Volume-Based Tier Advancement
```
1. Author reaches 1,000 checkouts
2. Create royalty - should use Tier 1 ($0.15)
3. Author reaches 1,001 checkouts
4. Create royalty - should use Tier 2 ($0.18)
5. Verify proper tier applied based on total_checkouts
```

### Scenario 4: 1099 Threshold Notification
```
1. Author has $550 YTD earnings
2. Create royalty for $60
3. System should:
   - Detect $610 >= $600 threshold
   - Set should_file_1099 = true
   - Log 1099 tracking record
4. Admin should see in 1099 report
```

### Scenario 5: Payout Scheduling
```
1. Set author payout_frequency = 'monthly'
2. Set last_payout_date to 35 days ago
3. Set available_balance to $50
4. Run auto_schedule_due_payouts()
5. Should schedule payout for today
6. Mark executed and verify audit trail
```

---

## Common Issues & Solutions

### Issue: Float Precision Errors
**Symptom:** Balance shows $99.999999 instead of $100.00
**Solution:** All amounts now use Decimal type with .quantize(Decimal('0.01'))

### Issue: Tax ID Appears in Logs
**Symptom:** Plain tax ID visible in application logs
**Solution:** Tax ID hashed with SHA256 before storage, never logged

### Issue: Withholding Not Applied
**Symptom:** Author without W-9 receives full payment
**Solution:** Check that apply_withholding=True in transaction creation

### Issue: Payout Never Scheduled
**Symptom:** Author eligible for payout but nothing scheduled
**Solution:** Verify payout_frequency != 'manual' and auto_schedule_due_payouts() is running

### Issue: 1099 Report Includes Authors Below Threshold
**Symptom:** Report shows authors with <$600 earnings
**Solution:** Filter uses HAVING SUM(amount) >= 600.00 in query

---

## Performance Tips

### Indexes Created
- royalty_audit_log: (author_id, transaction_id, changed_at, change_type)
- payout_schedule_log: (author_id, scheduled_for_date, execution_status)
- royalty_1099_tracking: (author_id, tax_year, should_file_1099)
- author_tax_compliance: (author_id, tax_id_verified_at)

### Query Optimization
- Use payout_schedule_log.execution_status index for pending payouts
- Use royalty_1099_tracking for 1099 queries (not calculating from transactions)
- Use author_balances for current balance (not summing transactions)

### Batch Operations
- Run `reconcile_precision_errors()` nightly
- Run `auto_schedule_due_payouts()` daily
- Generate 1099 report weekly in production

---

## Deployment Checklist

- [ ] Create all 5 new tables
- [ ] Add 10 new columns to indie_authors
- [ ] Create 2 new enum types
- [ ] Copy service files to correct locations
- [ ] Copy API endpoint file
- [ ] Update imports in existing API files
- [ ] Set environment variables
- [ ] Configure APScheduler for payout automation
- [ ] Run integration tests
- [ ] Review with accountant/tax advisor
- [ ] Deploy to staging
- [ ] Deploy to production
- [ ] Monitor first 24 hours

---

## Support & Documentation

- **Compliance Analysis:** /opt/lsc/INDIE_ROYALTY_COMPLIANCE_ANALYSIS.md
- **Implementation Details:** /opt/lsc/INDIE_ROYALTY_FIXES_COMPLETE.md
- **This Reference:** /opt/lsc/INDIE_ROYALTY_QUICK_REFERENCE.md

