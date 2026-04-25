# Print-on-Demand Integration for Indie Vault

**Date:** 2026-03-11
**Status:** Draft
**Author:** Design plan for L30 Indie Vault POD integration

---

## Overview

Add print-on-demand (POD) capability to the Indie Vault system so patrons can order physical copies of indie ebooks. The library acts as a storefront — never handling inventory. Lulu Direct prints and ships directly to patrons. Authors opt in per title and set their own list prices.

**Primary integration:** Lulu Direct API (REST, no minimums, global shipping)
**Future:** IngramSpark (wider retail distribution, more complex onboarding)

---

## Architecture

### New Files

```
backend/
  app/
    models/pod_order.py              # POD data models
    schemas/pod.py                   # Pydantic request/response schemas
    services/lulu_client.py          # Lulu Direct API client
    services/lulu_errors.py          # Lulu-specific error hierarchy
    services/pod_service.py          # Order orchestration service
    api/v1/indie/pod.py              # API endpoints

frontend/
  src/
    api/pod-api.ts                   # Typed API client
    pages/indie/components/
      OrderPrintButton.tsx           # "Order Print Copy" CTA
      PodPriceDisplay.tsx            # Price + shipping estimate
      PodOrderStatus.tsx             # Order tracking component
    pages/indie/PodOrderHistory.tsx   # Patron's POD order list
    pages/indie/author/
      PodSettings.tsx                # Author POD opt-in per title
```

### Modified Files

```
backend/
  app/models/__init__.py             # Register new models
  app/api/v1/indie/__init__.py       # Mount pod router
  app/core/config.py                 # Add Lulu env vars to Settings
  app/api/v1/indie/authors.py        # Add POD config to author dashboard

frontend/
  src/pages/indie/EbookDetail.tsx    # Add "Order Print Copy" button
  src/pages/indie/AuthorDashboard.tsx # Add POD settings tab
  src/router.tsx                     # Add POD order history route
```

---

## Data Model

### `pod_title_configs` — Author opt-in per title

```python
class PodBindingType(str, Enum):
    PAPERBACK = "paperback"
    HARDCOVER = "hardcover"

class PodTrimSize(str, Enum):
    US_TRADE = "6x9"           # 6" x 9" — most common
    US_LETTER = "8.5x11"
    POCKET = "5x8"
    SQUARE = "8.5x8.5"

class PodTitleConfig(Base):
    __tablename__ = "pod_title_configs"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, nullable=False, unique=True, index=True)
    author_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    enabled = Column(Boolean, default=False, nullable=False)

    # Print specs
    binding_type = Column(SQLEnum(PodBindingType), nullable=False, default=PodBindingType.PAPERBACK)
    trim_size = Column(SQLEnum(PodTrimSize), nullable=False, default=PodTrimSize.US_TRADE)
    interior_color = Column(String(20), default="bw")  # "bw" or "color"
    page_count = Column(Integer, nullable=True)         # Set after PDF upload

    # Cover
    cover_file_url = Column(Text, nullable=True)        # Full wrap cover (front + spine + back)
    cover_uploaded_at = Column(DateTime(timezone=True), nullable=True)

    # Pricing
    list_price_cents = Column(Integer, nullable=False)  # Author-set price in cents
    estimated_print_cost_cents = Column(Integer, nullable=True)  # From Lulu cost calculator
    currency = Column(String(3), default="USD")

    # Lulu-side reference
    lulu_printable_id = Column(String(100), nullable=True, unique=True)  # Lulu's product ID

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
```

### `pod_orders` — Patron purchase records

```python
class PodOrderStatus(str, Enum):
    PENDING_PAYMENT = "pending_payment"
    PAID = "paid"
    SUBMITTED_TO_LULU = "submitted_to_lulu"
    PRINTING = "printing"
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"
    FAILED = "failed"

class PodOrder(Base):
    __tablename__ = "pod_orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, nullable=False, index=True)  # POD-YYYYMMDD-XXXX
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    pod_config_id = Column(Integer, ForeignKey("pod_title_configs.id"), nullable=False)
    ebook_id = Column(Integer, nullable=False, index=True)

    # Pricing breakdown (all in cents)
    list_price_cents = Column(Integer, nullable=False)
    shipping_cents = Column(Integer, nullable=False)
    total_charged_cents = Column(Integer, nullable=False)    # list_price + shipping
    print_cost_cents = Column(Integer, nullable=True)        # From Lulu invoice
    stripe_fee_cents = Column(Integer, nullable=True)        # ~2.9% + 30c
    author_share_cents = Column(Integer, nullable=True)      # 50% of margin
    library_share_cents = Column(Integer, nullable=True)     # 50% of margin

    # Payment
    stripe_payment_intent_id = Column(String(100), nullable=True, index=True)
    stripe_checkout_session_id = Column(String(100), nullable=True)

    # Fulfillment
    lulu_order_id = Column(String(100), nullable=True, unique=True)
    status = Column(SQLEnum(PodOrderStatus), nullable=False, default=PodOrderStatus.PENDING_PAYMENT)
    tracking_number = Column(String(100), nullable=True)
    tracking_url = Column(Text, nullable=True)
    estimated_delivery = Column(DateTime(timezone=True), nullable=True)

    # Shipping address (encrypted at rest in production)
    ship_name = Column(String(200), nullable=False)
    ship_address_1 = Column(String(300), nullable=False)
    ship_address_2 = Column(String(300), nullable=True)
    ship_city = Column(String(100), nullable=False)
    ship_state = Column(String(100), nullable=True)
    ship_postal_code = Column(String(20), nullable=False)
    ship_country = Column(String(2), nullable=False, default="US")  # ISO 3166-1 alpha-2

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    shipped_at = Column(DateTime(timezone=True), nullable=True)
    delivered_at = Column(DateTime(timezone=True), nullable=True)
```

---

## Service Design

### `lulu_client.py` — Lulu Direct API Client

Follows the MetisLib client pattern: class-based, httpx.AsyncClient, retry logic, error hierarchy.

```python
class LuluClient:
    """Async client for Lulu Direct API (https://developers.lulu.com)."""

    def __init__(self):
        settings = get_settings()
        self._base_url = "https://api.lulu.com"
        self._sandbox_url = "https://api.sandbox.lulu.com"
        self._client_key = settings.lulu_api_key
        self._client_secret = settings.lulu_api_secret
        self._use_sandbox = settings.lulu_sandbox
        self._access_token: str | None = None
        self._token_expires_at: float = 0

    # OAuth2 client credentials flow (Lulu uses this)
    async def _authenticate(self) -> str: ...

    # Core methods:
    async def calculate_print_cost(self, page_count: int, binding: str, trim: str, color: str) -> dict: ...
    async def calculate_shipping(self, printable_id: str, address: dict, quantity: int = 1) -> dict: ...
    async def create_print_job(self, printable_id: str, shipping_address: dict, quantity: int = 1) -> dict: ...
    async def get_print_job_status(self, lulu_order_id: str) -> dict: ...
    async def create_printable(self, title: str, interior_url: str, cover_url: str, specs: dict) -> dict: ...

    async def close(self): ...

# Singleton
_lulu_client: LuluClient | None = None

def get_lulu_client() -> LuluClient:
    global _lulu_client
    if _lulu_client is None:
        _lulu_client = LuluClient()
    return _lulu_client
```

### `lulu_errors.py` — Error hierarchy

```python
class LuluError(Exception):
    def __init__(self, message: str, status_code: int | None = None): ...

class LuluUnavailable(LuluError): ...
class LuluTimeout(LuluError): ...
class LuluValidationError(LuluError): ...
class LuluAuthError(LuluError): ...
class LuluPrintError(LuluError): ...    # Print job rejected (bad file, etc.)
```

### `pod_service.py` — Order Orchestration

```python
class PodService:
    def __init__(self, db: AsyncSession):
        self._db = db
        self._lulu = get_lulu_client()

    # Author-facing
    async def configure_title(self, author_id: int, ebook_id: int, config: PodConfigCreate) -> PodTitleConfig: ...
    async def update_title_config(self, config_id: int, updates: PodConfigUpdate) -> PodTitleConfig: ...
    async def upload_cover(self, config_id: int, file: UploadFile) -> str: ...
    async def get_cost_estimate(self, config_id: int) -> dict: ...
    async def create_lulu_printable(self, config_id: int) -> PodTitleConfig: ...

    # Patron-facing
    async def get_price_and_shipping(self, config_id: int, address: dict) -> dict: ...
    async def create_order(self, user_id: int, config_id: int, shipping: dict) -> PodOrder: ...
    async def fulfill_order(self, order_id: int) -> PodOrder: ...  # Called after payment confirmed
    async def get_order_status(self, order_id: int) -> PodOrder: ...
    async def get_patron_orders(self, user_id: int) -> list[PodOrder]: ...

    # Webhook handlers
    async def handle_lulu_webhook(self, payload: dict) -> None: ...  # Status updates
    async def handle_stripe_webhook(self, event: dict) -> None: ...  # Payment confirmation

    # Admin
    async def get_revenue_report(self, days: int = 30) -> dict: ...

def get_pod_service(db: AsyncSession = Depends(get_db)) -> PodService:
    return PodService(db)
```

---

## API Endpoints

All under `APIRouter(prefix="/indie/pod", tags=["indie-pod"])`.

### Author Endpoints (require author role)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/config` | Create POD config for a title |
| `PUT` | `/config/{config_id}` | Update POD config (binding, trim, price) |
| `POST` | `/config/{config_id}/cover` | Upload full-wrap cover file |
| `GET` | `/config/{config_id}/cost-estimate` | Get print cost from Lulu |
| `POST` | `/config/{config_id}/publish` | Create Lulu printable, enable ordering |
| `GET` | `/my-titles` | List author's POD-enabled titles |

### Patron Endpoints (require authenticated user)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/book/{ebook_id}` | Get POD availability + price for a title |
| `POST` | `/book/{ebook_id}/shipping-estimate` | Calculate shipping for address |
| `POST` | `/order` | Create order + Stripe checkout session |
| `GET` | `/orders` | List patron's POD orders |
| `GET` | `/orders/{order_id}` | Get order detail + tracking |

### Webhook Endpoints (no auth, signature verification)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/webhooks/lulu` | Lulu status updates (printing/shipped/delivered) |
| `POST` | `/webhooks/stripe-pod` | Stripe payment confirmation for POD orders |

### Admin Endpoints (require admin role)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/admin/orders` | List all POD orders with filters |
| `GET` | `/admin/revenue` | POD revenue dashboard |

---

## Frontend Changes

### EbookDetail Page — "Order Print Copy" Button

On the book detail page, if `pod_config.enabled` is true for the title:
- Show "Order Print Copy" button below the existing "Borrow" / "Buy Digital Access" buttons
- Display binding type badge (Paperback / Hardcover)
- Show list price

### Order Flow (new modal or page)

1. Patron clicks "Order Print Copy"
2. **Address form** — shipping address fields
3. **Price summary** — list price + calculated shipping (live call to Lulu via backend)
4. **Stripe Checkout** — redirect to Stripe hosted checkout
5. **Confirmation page** — order number, estimated delivery

### PodOrderHistory Page

Route: `/indie/orders/print`
- List of patron's POD orders with status badges
- Click into order detail for tracking number / tracking URL
- Status progression: Paid -> Printing -> Shipped -> Delivered

### Author Dashboard — POD Settings Tab

New tab in author dashboard:
- Toggle POD per title
- Configure binding, trim size, interior color
- Upload full-wrap cover (with Lulu template download link)
- Set list price with minimum enforcement (system shows print cost, author must price above it)
- "Publish to Lulu" button to create the printable

---

## Configuration

Add to `app/core/config.py` Settings class and `.env`:

```env
# Lulu Direct API
LULU_API_KEY=                       # Client key from Lulu developer portal
LULU_API_SECRET=                    # Client secret
LULU_SANDBOX=true                   # Use sandbox API for dev/staging
LULU_WEBHOOK_SECRET=                # For verifying webhook signatures

# Stripe (existing, add POD-specific webhook)
STRIPE_POD_WEBHOOK_SECRET=          # Separate webhook endpoint for POD payments
```

Settings fields:

```python
# In Settings class
lulu_api_key: str = ""
lulu_api_secret: str = ""
lulu_sandbox: bool = True
lulu_webhook_secret: str = ""
stripe_pod_webhook_secret: str = ""
```

---

## Revenue Calculation Logic

```
INPUTS:
  list_price      = author-set price (e.g., $18.99)
  shipping_cost   = from Lulu shipping estimate (e.g., $5.99)
  print_cost      = from Lulu cost calculator (e.g., $6.50)

PATRON PAYS:
  total_charged   = list_price + shipping_cost           = $24.98

STRIPE TAKES:
  stripe_fee      = (total_charged * 0.029) + 0.30       = $1.02

LULU TAKES (at fulfillment):
  lulu_cost       = print_cost + shipping_cost            = $12.49
  (Lulu invoices the library for this; patron's Stripe payment goes to library)

MARGIN:
  margin          = list_price - print_cost - stripe_fee  = $18.99 - $6.50 - $1.02 = $11.47

SPLIT:
  author_share    = margin * 0.50                         = $5.74
  library_share   = margin * 0.50                         = $5.73

MINIMUM PRICE ENFORCEMENT:
  min_list_price  = print_cost * 1.4                      # 40% above print cost
  (Ensures meaningful margin even after Stripe fees)
```

**Important:** Shipping cost is pass-through. The patron pays it, Lulu charges it. It does not factor into the revenue split. Only the list price margin is split.

---

## Testing Approach

### Unit Tests

- `tests/services/test_pod_service.py` — Order creation, revenue calculation, status transitions
- `tests/services/test_lulu_client.py` — API client with mocked httpx responses
- `tests/api/v1/indie/test_pod.py` — Endpoint auth, validation, response schemas

### Key Test Cases

1. **Revenue math** — Verify author/library split for various price points
2. **Minimum price enforcement** — Reject list prices below print cost threshold
3. **Order state machine** — Valid transitions only (cannot go from SHIPPED back to PRINTING)
4. **Webhook signature verification** — Reject tampered payloads
5. **Lulu API failures** — Graceful degradation (show "Print unavailable" if Lulu is down)
6. **Shipping to unsupported countries** — Return clear error

### Integration Tests (Lulu Sandbox)

- Create a printable with test PDF + cover
- Calculate print cost and shipping
- Submit a print job
- Verify webhook delivery (use ngrok in dev)

### Manual Testing Checklist

- [ ] Author enables POD for a title from dashboard
- [ ] Author uploads cover, sets price, publishes to Lulu
- [ ] Patron sees "Order Print Copy" on book detail
- [ ] Patron completes checkout flow end-to-end (Stripe test mode)
- [ ] Order status updates via Lulu webhook
- [ ] Admin revenue report shows correct splits

---

## Migration Notes

### Database Migration

Create a single Alembic migration (or direct SQL if following current pattern):

```sql
CREATE TYPE pod_binding_type AS ENUM ('paperback', 'hardcover');
CREATE TYPE pod_trim_size AS ENUM ('6x9', '8.5x11', '5x8', '8.5x8.5');
CREATE TYPE pod_order_status AS ENUM (
    'pending_payment', 'paid', 'submitted_to_lulu',
    'printing', 'shipped', 'delivered',
    'cancelled', 'refunded', 'failed'
);

CREATE TABLE pod_title_configs ( ... );  -- As defined above
CREATE TABLE pod_orders ( ... );         -- As defined above

CREATE INDEX ix_pod_orders_user_id ON pod_orders(user_id);
CREATE INDEX ix_pod_orders_ebook_id ON pod_orders(ebook_id);
CREATE INDEX ix_pod_orders_status ON pod_orders(status);
CREATE INDEX ix_pod_orders_lulu_order_id ON pod_orders(lulu_order_id);
CREATE INDEX ix_pod_title_configs_ebook_id ON pod_title_configs(ebook_id);
```

### Rollout Plan

1. **Phase 1:** Backend models + Lulu client + sandbox testing (no frontend)
2. **Phase 2:** Author dashboard POD settings (internal authors only)
3. **Phase 3:** Patron-facing order flow with Stripe test mode
4. **Phase 4:** Production launch — switch `LULU_SANDBOX=false`, real Stripe

### Future: IngramSpark

The `pod_title_configs` table is provider-agnostic by design. To add IngramSpark:
- Add `provider` column (default "lulu")
- Create `ingram_client.py` following the same interface as `lulu_client.py`
- `pod_service.py` dispatches to the correct client based on provider
- IngramSpark requires a publisher account and has title setup fees ($49/title) — different economics
