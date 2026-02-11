# API Overview

## Introduction

The Lakeside Community Library API is a RESTful API built with FastAPI that provides comprehensive library management functionality. This API powers both patron-facing and staff-facing operations.

## Base URL

```
Production: https://api.lakesidelibrary.org/api/v1
Development: http://localhost:8000/api/v1
```

## API Design Principles

### RESTful Architecture
- Uses standard HTTP methods (GET, POST, PUT, PATCH, DELETE)
- Resource-based URLs (e.g., `/catalog/items`, `/circulation/checkouts`)
- Stateless requests with JWT authentication
- JSON request/response format

### Versioning
The API is versioned through the URL path (`/api/v1/`). Major version changes will be introduced through new paths (e.g., `/api/v2/`) to maintain backward compatibility.

### Response Format
All API responses follow a consistent structure:

**Success Response:**
```json
{
  "id": 123,
  "field1": "value1",
  "field2": "value2"
}
```

**Error Response:**
```json
{
  "detail": "Error message describing what went wrong"
}
```

**Paginated Response:**
```json
{
  "items": [...],
  "total": 150,
  "page": 1,
  "per_page": 20,
  "pages": 8
}
```

## Authentication

### Overview
The API uses JWT (JSON Web Tokens) for authentication with a dual-token system:
- **Access Token**: Short-lived (15 minutes), included in API requests
- **Refresh Token**: Long-lived (30 days), stored as httpOnly cookie for security

### Authentication Flow

1. **Login**: POST to `/auth/login` with credentials
2. **Receive Tokens**: Access token in response body, refresh token in httpOnly cookie
3. **Make Requests**: Include access token in Authorization header
4. **Refresh**: Use `/auth/refresh` to get new access token when expired
5. **Logout**: POST to `/auth/logout` to invalidate tokens

### Security Headers

All authenticated requests must include:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

### Token Security Features

- **HttpOnly Cookies**: Refresh tokens are stored in httpOnly cookies to prevent XSS attacks
- **Token Revocationing**: Logout immediately invalidates tokens using Redis
- **Automatic Expiry**: Tokens expire automatically after their lifetime
- **Account Lockout**: 5 failed login attempts lock account for 30 minutes

## Rate Limiting

The API implements rate limiting to prevent abuse:

| Endpoint Type | Rate Limit |
|--------------|------------|
| Authentication (login, register) | 5-10 requests/minute |
| Password Reset | 3 requests/minute |
| Catalog Search | 60 requests/minute |
| Checkout Operations | Standard rate |
| Staff Operations | 30 requests/minute |

Rate limit headers are included in responses:
```http
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1640995200
```

## Error Codes

### HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful GET, PUT, PATCH |
| 201 | Created | Successful POST creating resource |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid input data |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 422 | Unprocessable Entity | Validation error |
| 423 | Locked | Account locked due to failed attempts |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |

### Common Error Scenarios

**Invalid Credentials:**
```json
{
  "detail": "Incorrect email or password"
}
```

**Insufficient Permissions:**
```json
{
  "detail": "Staff or admin role required"
}
```

**Validation Error:**
```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

**Account Locked:**
```json
{
  "detail": "Your account is locked for 30 minutes due to multiple failed login attempts. You can try again after 30 minutes, or call (613) 555-1234 for immediate help."
}
```

## Pagination

List endpoints support pagination using query parameters:

```http
GET /api/v1/catalog/items?page=1&per_page=20
```

**Parameters:**
- `page`: Page number (default: 1, min: 1)
- `per_page`: Items per page (default: 20, max: 100)

**Response:**
```json
{
  "items": [...],
  "total": 150,
  "page": 1,
  "per_page": 20,
  "pages": 8
}
```

## Filtering and Search

### Query Parameters
Many endpoints support filtering through query parameters:

```http
GET /api/v1/catalog/items?q=python&item_type=book&year_min=2020
```

### Common Filters
- `q`: Search query (searches title, author, ISBN)
- `item_type`: Filter by type (book, dvd, audiobook, magazine, ebook)
- `status`: Filter by status (available, checked_out, on_hold, lost, damaged)
- `year_min`, `year_max`: Publication year range
- `location`: Physical location filter

## Caching

The API implements Redis caching for frequently accessed data:

- **Catalog Search**: 5 minutes TTL
- **Item Details**: 10 minutes TTL
- Cache invalidation on data changes

## API Clients

### cURL Examples
Throughout the documentation, you'll find cURL examples that can be copied and pasted:

```bash
curl -X POST https://api.lakesidelibrary.org/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "patron@example.com", "password": "secure123"}'
```

### Python Example
```python
import requests

BASE_URL = "https://api.lakesidelibrary.org/api/v1"

# Login
response = requests.post(
    f"{BASE_URL}/auth/login",
    data={"username": "patron@example.com", "password": "secure123"}
)
tokens = response.json()
access_token = tokens["access_token"]

# Make authenticated request
headers = {"Authorization": f"Bearer {access_token}"}
response = requests.get(f"{BASE_URL}/circulation/checkouts", headers=headers)
checkouts = response.json()
```

### JavaScript/TypeScript Example
```typescript
const BASE_URL = "https://api.lakesidelibrary.org/api/v1";

// Login
const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    username: "patron@example.com",
    password: "secure123"
  })
});
const { access_token } = await loginResponse.json();

// Make authenticated request
const checkoutsResponse = await fetch(`${BASE_URL}/circulation/checkouts`, {
  headers: { "Authorization": `Bearer ${access_token}` }
});
const checkouts = await checkoutsResponse.json();
```

## Interactive API Documentation

FastAPI provides automatic interactive API documentation:

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

These interfaces allow you to:
- Browse all available endpoints
- View request/response schemas
- Test API calls directly from the browser
- Download OpenAPI specification

## API Sections

The API is organized into the following sections:

1. **[Authentication](authentication.md)** - User registration, login, password management
2. **[Catalog](catalog.md)** - Browse and search library catalog
3. **[Circulation](circulation.md)** - Checkout, returns, holds, renewals
4. **[Staff](staff.md)** - Staff-only management operations
5. **[Schemas](schemas.md)** - Data models and validation rules

## Support

For API support, please contact:
- Technical Support: tech@lakesidelibrary.org
- API Issues: Submit to GitHub issue tracker
- Documentation: Refer to individual endpoint documentation

## Changelog

### Version 1.0 (Current)
- Initial API release
- Authentication with JWT
- Catalog search and browsing
- Circulation operations (checkout, hold, renew)
- Staff management endpoints
- Fine management
- Rate limiting and caching
