# Indie Vault Architecture Plan
## Palace Project Integration for Digital Access Cards

**Status:** Planning Phase
**Target Scope:** Founders Edition Access Card Model
**Date:** March 2026

---

## Executive Summary

The Indie Vault is LSCRL's sustainable digital acquisition model solving two crises:
1. **Unsustainable eBook licensing costs** → Replace with indie author content
2. **Out-of-county digital demand gap** → Monetize via $20 Digital Access Cards

**Core Mechanic:** When an indie book hits its "One-Copy/One-User" lending limit, out-of-county patrons can purchase a Digital Access Card to unlock immediate access via Palace Marketplace.

---

## System Architecture

### Layer 1: Lending Rules Engine (Backend)

#### 1.1 Copy Limit Tracking
**File:** `backend/app/models/indie_author.py` (new model)
```
IndieEbookCopyLimits:
  - ebook_id (FK)
  - total_available_copies: int (default: 1 for MVP)
  - current_active_borrows: int
  - county_restriction: enum ['any_county', 'home_only']
  - created_at, updated_at
```

**Endpoint:** `GET /api/v1/indie/ebooks/{id}/availability`
```json
{
  "ebook_id": 42,
  "title": "My Awesome Book",
  "total_copies": 1,
  "active_borrows": 1,
  "available_to_borrow": false,
  "copy_limit_reached": true,
  "waitlist_length": 3,
  "access_card_eligible": true
}
```

#### 1.2 Out-of-County Detection
**File:** `backend/app/services/patron_county_service.py` (new)
```python
class PatronCountyService:
  def get_patron_county(user_id) -> str
  def is_out_of_county(user_id, ebook_home_county) -> bool
  def apply_county_restrictions(user_id, ebook_id) -> bool
```

**Data Sources:**
- User profile zip code / county
- Library card address
- Ebook home county (LSCRL vs. other)

#### 1.3 Access Card Eligibility Logic
**File:** `backend/app/services/access_card_service.py` (new)
```python
class AccessCardService:
  def is_eligible_for_access_card(user_id, ebook_id) -> bool:
    # True if:
    # - Copy limit reached
    # - User is out-of-county
    # - User doesn't already own access card for this book
    # - User not suspended/blocked

  def trigger_access_card_upsell(user_id, ebook_id) -> AccessCardOffer
    # Return offer details to show in UI
```

---

### Layer 2: Digital Access Card System (Backend)

#### 2.1 Card Model & State Machine
**File:** `backend/app/models/digital_access_card.py` (new)
```
DigitalAccessCard:
  - id
  - user_id (FK)
  - ebook_id (FK)
  - order_id (FK) → DigitalAccessOrder
  - purchase_date
  - expiration_date (1 year from purchase by default)
  - access_status: enum ['active', 'expired', 'revoked']
  - palace_marketplace_id: str (sync with Palace)
  - created_at, updated_at

DigitalAccessOrder:
  - id
  - user_id (FK)
  - ebook_id (FK)
  - amount: Decimal($20.00)
  - payment_intent_id: str (Stripe)
  - payment_status: enum ['pending', 'completed', 'failed']
  - created_at, completed_at
```

#### 2.2 Access Card Endpoints
**POST** `/api/v1/indie/access-cards/{ebook_id}/purchase`
```json
Request:
{
  "ebook_id": 42
}

Response (success):
{
  "order_id": "order_xyz",
  "amount": 20.00,
  "client_secret": "pi_123456_secret_abc",
  "redirect_url": "/indie/access-cards/confirm"
}
```

**GET** `/api/v1/indie/access-cards/my-cards`
```json
Response:
{
  "cards": [
    {
      "ebook_id": 42,
      "title": "My Awesome Book",
      "author": "Jane Smith",
      "access_status": "active",
      "expiration_date": "2027-03-05",
      "palace_unlock_url": "..."
    }
  ]
}
```

---

### Layer 3: Palace Project Integration

#### 3.1 Palace Marketplace Sync
**File:** `backend/app/services/palace_marketplace_service.py` (new)

```python
class PalaceMarketplaceService:
  def sync_card_to_palace(card: DigitalAccessCard) -> dict:
    # POST to Palace API
    # Payload: user_id, ebook_isbn, card_id, expiration_date
    # Response: palace_transaction_id, access_unlock_url

  def revoke_card_in_palace(palace_transaction_id) -> bool:
    # Called if card expires or is revoked

  def get_palace_borrow_status(card_id) -> dict:
    # Check if user can still borrow via this card
    # Returns: can_borrow (bool), reason (str)
```

#### 3.2 Palace API Specifications
**Assumption:** Palace provides marketplace webhook + REST API
- Webhook on successful purchase
- REST endpoint to add patron access
- REST endpoint to revoke patron access
- Metadata sync (which card unlocks which title)

---

### Layer 4: Payment Processing (Stripe)

#### 4.1 Payment Flow
**File:** `backend/app/services/stripe_service.py` (extend existing)

```python
class StripeAccessCardManager:
  def create_payment_intent(user_id, amount=20.00) -> PaymentIntent:
    # Metadata: user_id, ebook_id, purpose='indie_access_card'

  def handle_payment_webhook(stripe_event) -> bool:
    # On successful payment: create DigitalAccessCard
    # Trigger: sync_card_to_palace()
```

#### 4.2 Test/Live Mode
- **MVP:** Stripe test mode
- **Production:** Stripe live mode with Founders Edition marketing

---

### Layer 5: Revenue Tracking & Author Payouts

#### 5.1 Revenue Model
**File:** `backend/app/models/indie_revenue.py` (new)

```
IndieAccessCardRevenue:
  - order_id (FK)
  - gross_amount: Decimal (20.00)
  - stripe_fee: Decimal (auto-calculated)
  - palace_fee: Decimal (negotiated %)
  - author_royalty: Decimal (negotiated %)
  - lscrl_share: Decimal (remainder)
  - distribution_date (scheduled payout)
  - created_at
```

**Revenue Split (Example - negotiate with Palace):**
- Gross: $20.00
- Stripe fee: -$0.70 (3.5%)
- Net: $19.30
- Palace fee: -$1.93 (10%)
- Author royalty: -$9.65 (50%)
- LSCRL share: $7.72

#### 5.2 Admin Dashboard
**Page:** `/staff/indie/revenue-dashboard`
- Real-time access card sales
- Revenue by author
- Pending payouts to authors
- Palace settlement status

---

### Layer 6: Frontend - Patron Experience

#### 6.1 Upsell UI Components
**File:** `frontend/src/components/AccessCardUpsell.tsx` (new)

Trigger when patron tries to borrow unavailable indie book:
```
┌─────────────────────────────────┐
│ Copy Limit Reached              │
├─────────────────────────────────┤
│ This book is currently checked  │
│ out. Want instant access?       │
│                                 │
│ 📖 Get a Digital Access Card    │
│ $20 • 1-year access • Works on  │
│ any device via Palace Project   │
│                                 │
│ [Get Access Card] [Join Waitlist]
└─────────────────────────────────┘
```

#### 6.2 Card Purchase Flow
**Pages:**
1. `/indie/access-cards/purchase/{ebook_id}` - Confirmation page
2. `/indie/access-cards/checkout` - Stripe payment form (embedded)
3. `/indie/access-cards/confirm` - Post-purchase confirmation

#### 6.3 My Access Cards Page
**Page:** `/account/indie/my-access-cards`
- List of purchased cards
- Expiration dates
- Direct links to Palace unlock
- Renew/extend options (future)

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Create IndieEbookCopyLimits model
- [ ] Implement patron county service
- [ ] Create AccessCardService (eligibility logic)
- [ ] Build copy limit tracking in availability endpoint
- [ ] Add access card eligibility check

### Phase 2: Payment System (Week 3)
- [ ] Create DigitalAccessCard + DigitalAccessOrder models
- [ ] Integrate Stripe payment intent creation
- [ ] Build Stripe webhook handler
- [ ] Create purchase endpoints (POST /access-cards/{ebook_id}/purchase)
- [ ] Build Stripe checkout page

### Phase 3: Palace Integration (Week 4)
- [ ] Negotiate Palace API specs with Palace team
- [ ] Implement PalaceMarketplaceService
- [ ] Create sync mechanism (card created → Palace unlock)
- [ ] Test end-to-end: purchase → Palace unlock → borrow

### Phase 4: Frontend UX (Week 5)
- [ ] Build AccessCardUpsell component
- [ ] Create purchase flow pages
- [ ] Build my-access-cards dashboard
- [ ] Add upsell trigger to book detail pages

### Phase 5: Revenue & Admin (Week 6)
- [ ] Create IndieAccessCardRevenue model
- [ ] Build revenue dashboard for staff
- [ ] Implement author payout logic
- [ ] Create Palace settlement reconciliation

### Phase 6: Testing & Launch (Week 7)
- [ ] End-to-end testing (purchase → Palace → borrow)
- [ ] Load testing with simulated demand
- [ ] Pilot with 10-20 indie authors
- [ ] Marketing: Founders Edition positioning
- [ ] Public launch

---

## Critical Dependencies

### External
- **Palace Project API** (must be available & stable)
- **Stripe API** (already integrated)
- **Patron geo-data** (zip codes, county info)

### Internal
- Indie author platform (✅ mostly complete)
- Patron accounts system (✅ exists)
- Library county/location data (❓ verify coverage)

---

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Palace API delays | 3-week slip | Start with mock API; implement async sync |
| County detection inaccurate | Wrong audience | Implement manual override + feedback loop |
| Card expiration at scale | Support burden | Auto-renewal UI + proactive notifications |
| Stripe fee overhead | Lower margins | Negotiate volume discount; transparent pricing |
| Author payment complexity | Legal issues | Use third-party payout service (Stripe Connect) |

---

## Success Metrics

**Launch Targets (Pilot Phase):**
- [ ] 10+ indie authors enrolled
- [ ] $1,000+ monthly access card revenue
- [ ] 50+ patrons purchasing access cards
- [ ] <2% payment failure rate
- [ ] Palace sync success rate >99%

**Long-term Vision:**
- Sustainable revenue for indie authors (>$100/month)
- Out-of-county demand monetization
- Model replicable for other libraries
- Palace Marketplace standard use case

---

## Next Steps

1. **Schedule call with Palace Project** to confirm API availability & partnership model
2. **Finalize revenue splits** with Palace & indie author community
3. **Get county/location data audit** - ensure patron geo data quality
4. **Create technical spike** - proof of concept for Palace API integration
5. **Start Phase 1 implementation** once Palace confirms API specs

---

**Questions for Stakeholder Review:**
- What's the Palace Project partnership timeline?
- Should we start with Stripe test mode + mock Palace API?
- Is $20 access card price point validated with patrons?
- What's the author royalty % negotiated with Palace?
- Do we have accurate patron location/county data?
