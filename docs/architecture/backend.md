# LSC Library - Backend Architecture

## Project Structure

```
backend/
├── app/
│   ├── main.py                 # FastAPI app entry point
│   ├── api/
│   │   └── v1/                 # API v1 routes (22 modules)
│   │       ├── auth.py         # Authentication (8 endpoints)
│   │       ├── catalog.py      # Search & discovery (6 endpoints)
│   │       ├── circulation.py  # Checkouts & holds (10 endpoints)
│   │       ├── staff.py        # Staff operations (25 endpoints)
│   │       ├── reports.py      # Analytics (17 endpoints)
│   │       ├── acquisition.py  # Purchasing (20 endpoints)
│   │       └── ...13 more modules
│   ├── models/                 # SQLAlchemy ORM models (39 total)
│   │   ├── user.py             # User, UserRole
│   │   ├── circulation.py      # Checkout, Hold, CheckoutStatus
│   │   ├── fine.py             # Fine, FineStatus, FineType
│   │   ├── catalog.py          # CatalogItem, ItemStatus
│   │   └── ...more models
│   ├── schemas/                # Pydantic request/response models
│   │   ├── user.py
│   │   ├── circulation.py
│   │   └── ...more schemas
│   ├── services/               # Business logic layer
│   │   ├── analytics_service.py
│   │   ├── po_pdf.py           # PDF generation
│   │   ├── google_books_fetcher.py
│   │   └── ...more services
│   ├── core/                   # Cross-cutting concerns
│   │   ├── config.py           # Settings, environment variables
│   │   ├── database.py         # Database connection & session
│   │   ├── security.py         # Password hashing, JWT tokens
│   │   ├── rate_limit.py       # Rate limiting configuration
│   │   └── email.py            # Email sending
│   └── templates/              # Email templates
│
├── tests/                      # Test suite
│   ├── conftest.py             # Pytest fixtures & configuration
│   ├── unit/                   # Unit tests
│   │   ├── test_auth.py        # Password hashing, tokens
│   │   ├── test_models.py      # ORM model validation
│   │   └── test_validation.py  # Schema validation
│   └── integration/            # Integration tests
│       ├── test_auth_endpoints.py
│       ├── test_circulation_endpoints.py
│       └── ...more endpoint tests
│
├── alembic/                    # Database migrations
├── pyproject.toml              # Dependencies & configuration
└── Dockerfile                  # Container image
```

---

## Request Flow

```
1. Client sends HTTP request
2. Nginx routes to backend
3. FastAPI middleware processes:
   - CORS validation
   - Rate limiting
   - Request logging
4. Route handler:
   - Dependency injection (database, user)
   - Input validation (Pydantic)
   - Business logic (service layer)
   - Database queries
5. Response:
   - Serialization (Pydantic)
   - HTTP status code
   - JSON body
6. Middleware post-processing:
   - Response logging
   - Security headers
```

---

## Key Design Patterns

### Dependency Injection

```python
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    # FastAPI automatically provides db and token
```

### Async/Await Throughout
- All database operations async
- Non-blocking I/O
- Concurrent request handling

### Service Layer
- Business logic separated from routes
- Reusable across endpoints
- Easier testing

### Pydantic Validation
- Input validation at endpoint
- Type safety
- Automatic OpenAPI documentation

---

## API Design

### RESTful Principles

```
GET    /api/v1/catalog              # List items
GET    /api/v1/catalog/{id}         # Get item details
POST   /api/v1/catalog              # Create item (staff)
PUT    /api/v1/catalog/{id}         # Update item (staff)
DELETE /api/v1/catalog/{id}         # Delete item (staff)

GET    /api/v1/users/me             # Get current user
GET    /api/v1/users/{id}           # Get user details
PATCH  /api/v1/users/me             # Update profile
```

### Versioning Strategy

```
/api/v1/...     # Current version
/api/v2/...     # Future (if breaking changes needed)
```

Only one version supported at a time. Major breaking changes go to v2.

### Error Responses

```json
{
  "detail": "User not found",
  "code": "USER_NOT_FOUND",
  "status": 404
}
```

### Authentication Headers

```
Authorization: Bearer <access_token>
```

Token must be included in Authorization header for protected endpoints.

---

**Last Updated:** January 28, 2026
**See Also:**
- [Authentication](./authentication.md)
- [Database Schema](./database.md)
- [API Reference](/docs/api/)
