# Lakeside Community Library API Documentation

## Welcome

This is the comprehensive API reference for the Lakeside Community Library system. The API is built with FastAPI and provides RESTful endpoints for library management, circulation, and patron services.

## Quick Start

1. **[API Overview](overview.md)** - Start here for API design, authentication, and basic concepts
2. **Interactive Docs** - Visit `/docs` on your API server for interactive Swagger UI
3. **Choose Your Section** - Jump to specific endpoint documentation below

## Documentation Sections

### 📚 Core Documentation

| Document | Description | Endpoints |
|----------|-------------|-----------|
| **[Overview](overview.md)** | API design principles, authentication, versioning, error handling | N/A |
| **[Authentication](authentication.md)** | User registration, login, password management, session management | 12 endpoints |
| **[Catalog](catalog.md)** | Search, browse, and manage library catalog | 10 endpoints |
| **[Circulation](circulation.md)** | Checkout, returns, holds, renewals, fines | 12 endpoints |
| **[Staff](staff.md)** | Staff operations for patron management and circulation | 13 endpoints |
| **[Schemas](schemas.md)** | Data models, request/response structures, validation rules | N/A |

### 🎯 Quick Reference

#### By User Type

**Patrons:**
- [Authentication](authentication.md) - Register, login, manage account
- [Catalog](catalog.md) - Search and browse items
- [Circulation](circulation.md) - Checkout, holds, renewals, fines

**Staff:**
- [Staff](staff.md) - Patron management and staff operations
- [Catalog](catalog.md#staff-endpoints) - Catalog management
- [Circulation](circulation.md) - Checkout/checkin operations

**Developers:**
- [Overview](overview.md) - API design and conventions
- [Schemas](schemas.md) - Type definitions and validation

#### By Function

**Account Management:**
- [Register Account](authentication.md#register)
- [Login](authentication.md#login)
- [Update Profile](authentication.md#update-profile)
- [Change Password](authentication.md#change-password)

**Catalog Operations:**
- [Search Catalog](catalog.md#search-catalog)
- [Get Item Details](catalog.md#get-item-by-id)
- [Advanced Search](catalog.md#advanced-search)
- [New Arrivals](catalog.md#new-arrivals)

**Circulation:**
- [Checkout Item](circulation.md#checkout-item)
- [Return Item](circulation.md#return-item)
- [Renew Item](circulation.md#renew-item)
- [Place Hold](circulation.md#place-hold)
- [View Fines](circulation.md#get-fines)

**Staff Operations:**
- [Search Patrons](staff.md#list-patrons)
- [Staff Checkout](staff.md#staff-checkout)
- [Staff Check-In](staff.md#staff-check-in-by-barcode)
- [Manage Lost Items](staff.md#lost-item-management)

## Authentication Quick Guide

### Getting Started

```bash
# 1. Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"Secure123!","first_name":"John","last_name":"Doe"}'

# 2. Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=user@example.com&password=Secure123!" \
  -c cookies.txt

# 3. Make authenticated request
curl -X GET http://localhost:8000/api/v1/circulation/checkouts \
  -H "Authorization: Bearer <access_token_from_step_2>"
```

See [Authentication](authentication.md) for complete details.

## API Statistics

| Category | Count | Description |
|----------|-------|-------------|
| **Authentication** | 12 | Login, registration, password management, sessions |
| **Catalog** | 10 | Search, CRUD operations, MARC export |
| **Circulation** | 12 | Checkouts, holds, renewals, fines, background jobs |
| **Staff** | 13 | Patron management, staff operations, lost items |
| **Total Endpoints** | 47 | Fully documented REST API endpoints |

## Key Features

### 🔐 Security
- JWT-based authentication with refresh tokens
- HttpOnly cookie support for XSS protection
- Token blacklisting on logout
- Account lockout after failed attempts
- Password complexity requirements
- Password history (prevents reuse)

### 📊 Performance
- Redis caching for catalog searches (5-min TTL)
- Pagination on all list endpoints
- Database query optimization with SELECT FOR UPDATE
- Eager loading to prevent N+1 queries

### 🛡️ Data Protection
- GDPR compliance (data deletion)
- COPPA compliance (parental consent)
- Reading history privacy controls
- Secure password hashing (bcrypt)

### 🔄 Reliability
- Rate limiting on sensitive endpoints
- Automatic hold expiration processing
- Automatic overdue fine calculation
- Concurrency protection with row-level locking
- Comprehensive error handling

## Common Workflows

### Patron Workflow
```
Register → Verify Email → Login → Search Catalog → Checkout/Hold → Renew → Return
```

### Staff Workflow
```
Login → Search Patron → View Details → Checkout for Patron → Manage Fines
```

## Interactive Documentation

FastAPI provides automatic interactive documentation:

- **Swagger UI**: `http://localhost:8000/docs`
  - Interactive API testing
  - Request/response examples
  - Schema documentation

- **ReDoc**: `http://localhost:8000/redoc`
  - Clean, readable documentation
  - Downloadable OpenAPI spec
  - Printable format

## Development Resources

### Code Examples

All documentation includes working code examples in:
- cURL (command line)
- Python (requests library)
- JavaScript/TypeScript (fetch API)

### Testing

Use the interactive docs at `/docs` to:
- Test API calls without writing code
- See real-time request/response
- Understand authentication flow
- Validate schema structures

### Client Libraries

Generate client libraries from OpenAPI spec:
```bash
# Download OpenAPI spec
curl http://localhost:8000/openapi.json > openapi.json

# Generate TypeScript client
npx @openapitools/openapi-generator-cli generate \
  -i openapi.json \
  -g typescript-fetch \
  -o ./client

# Generate Python client
openapi-generator generate \
  -i openapi.json \
  -g python \
  -o ./client
```

## Support and Contact

### Technical Support
- **Email**: tech@lakesidelibrary.org
- **Phone**: (613) 555-1234
- **Hours**: Monday-Friday, 9 AM - 5 PM EST

### Bug Reports
Submit issues to the GitHub repository with:
- API endpoint affected
- Request/response details
- Expected vs actual behavior
- Steps to reproduce

### Feature Requests
Contact the development team with:
- Use case description
- Expected functionality
- Impact on current operations

## Changelog

### Version 1.0 (Current - January 2024)

**Initial Release:**
- Complete authentication system with JWT
- Catalog search and management
- Circulation operations (checkout, hold, renew)
- Staff management endpoints
- Fine management system
- MARC record export
- Lost item processing
- Background job endpoints
- Comprehensive error handling
- Rate limiting and caching

## Contributing

For API improvements or bug fixes:
1. Review [Overview](overview.md) for design principles
2. Check existing endpoints for consistency
3. Follow REST conventions
4. Include request/response examples
5. Add schema documentation
6. Write comprehensive tests

## License

Copyright © 2024 Lakeside Community Library. All rights reserved.

This API documentation is provided for authorized developers and library staff.

---

**Last Updated**: January 28, 2024
**API Version**: 1.0
**Documentation Version**: 1.0

For the latest documentation, visit the interactive docs at `/docs` on your API server.
