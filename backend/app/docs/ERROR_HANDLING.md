# API Error Handling Guide

This document describes the standardized error response format and error handling patterns used throughout the LSC API v1.

## Table of Contents

1. [Overview](#overview)
2. [Error Response Format](#error-response-format)
3. [Error Codes](#error-codes)
4. [Exception Classes](#exception-classes)
5. [Usage Examples](#usage-examples)
6. [HTTP Status Codes](#http-status-codes)
7. [Best Practices](#best-practices)

## Overview

All API errors follow a consistent response format that includes:

- **error_code** (string): Machine-readable error identifier for programmatic handling
- **message** (string): Human-readable error message
- **status_code** (integer): HTTP status code of the error
- **timestamp** (string): ISO 8601 formatted timestamp when the error occurred
- **request_id** (string, optional): Correlation ID for tracking requests through logs
- **details** (object, optional): Additional context (field errors, nested details, etc.)

## Error Response Format

All error responses follow this structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "status_code": 400,
    "timestamp": "2026-01-28T10:30:45.123456+00:00",
    "request_id": "req_550e8400_e29b_41d4_a716",
    "details": [
      {
        "field": "email",
        "message": "Invalid format",
        "code": "INVALID_FORMAT"
      }
    ]
  }
}
```

### Response Fields

| Field | Type | Description | Required |
|-------|------|-------------|----------|
| error.code | string | Machine-readable error code | Yes |
| error.message | string | Human-readable error message | Yes |
| error.status_code | integer | HTTP status code (400-599) | Yes |
| error.timestamp | string | ISO 8601 formatted datetime | Yes |
| error.request_id | string | Correlation ID for tracking | No |
| error.details | array | Additional error context | No |

## Error Codes

Error codes follow the pattern `DOMAIN_SPECIFIC_ERROR` and are organized by domain:

### Authentication Errors (401)

| Code | Message |
|------|---------|
| UNAUTHORIZED | Authentication required |
| INVALID_CREDENTIALS | Invalid credentials provided |
| TOKEN_EXPIRED | Authentication token has expired |
| TOKEN_INVALID | Authentication token is invalid |
| TOKEN_REVOKED | Authentication token has been revoked |
| MFA_REQUIRED | Multi-factor authentication is required |
| MFA_INVALID | Multi-factor authentication code is invalid |
| SESSION_EXPIRED | Your session has expired |

### Authorization Errors (403)

| Code | Message |
|------|---------|
| INSUFFICIENT_PERMISSIONS | Insufficient permissions to perform this action |
| INSUFFICIENT_ROLE | Your role does not have permission for this operation |
| RESOURCE_FORBIDDEN | You do not have access to this resource |
| OPERATION_FORBIDDEN | This operation is not allowed |
| PATRON_BLOCKED | Patron account is blocked |
| STAFF_ONLY | This operation is restricted to staff members |
| ADMIN_ONLY | This operation is restricted to administrators |

### Validation Errors (400)

| Code | Message |
|------|---------|
| VALIDATION_FAILED | Request validation failed |
| INVALID_REQUEST_BODY | Request body is invalid |
| INVALID_PARAMETER | Invalid parameter provided |
| INVALID_EMAIL | Email format is invalid |
| INVALID_PASSWORD | Password does not meet requirements |
| INVALID_ISBN | ISBN format is invalid |
| INVALID_DATE | Date format is invalid |
| INVALID_ENUM | Invalid enumeration value provided |
| INVALID_JSON | Request body contains invalid JSON |
| MISSING_REQUIRED_FIELD | Required field is missing |
| FIELD_TOO_LONG | Field value exceeds maximum length |
| FIELD_TOO_SHORT | Field value is below minimum length |
| DUPLICATE_EMAIL | Email already exists in the system |
| DUPLICATE_ISBN | ISBN already exists in the catalog |
| DUPLICATE_BARCODE | Barcode already exists in the system |

### Resource Not Found (404)

| Code | Message |
|------|---------|
| RESOURCE_NOT_FOUND | Requested resource not found |
| USER_NOT_FOUND | User not found |
| PATRON_NOT_FOUND | Patron not found |
| CATALOG_ITEM_NOT_FOUND | Catalog item not found |
| CHECKOUT_NOT_FOUND | Checkout record not found |
| HOLD_NOT_FOUND | Hold record not found |
| FINE_NOT_FOUND | Fine record not found |
| LEARNING_PATH_NOT_FOUND | Learning path not found |
| EVENT_NOT_FOUND | Event not found |
| READING_PROGRAM_NOT_FOUND | Reading program not found |
| COLLECTION_NOT_FOUND | Collection not found |
| REPORT_NOT_FOUND | Report not found |

### Conflict Errors (409)

| Code | Message |
|------|---------|
| RESOURCE_ALREADY_EXISTS | Resource already exists |
| DUPLICATE_OPERATION | This operation has already been performed |
| INVALID_STATE | Resource is in an invalid state for this operation |
| CHECKOUT_EXISTS | Item is already checked out by this patron |
| HOLD_EXISTS | Patron already has a hold on this item |
| CANNOT_CHECKOUT | Cannot checkout this item |
| CANNOT_RETURN | Cannot return this item |
| CANNOT_PLACE_HOLD | Cannot place hold on this item |
| ITEM_NOT_AVAILABLE | Item is not available |
| ITEM_CHECKED_OUT | Item is currently checked out |
| ITEM_ON_HOLD | Item is on hold for another patron |
| PATRON_HAS_OUTSTANDING_FINE | Patron has outstanding fines |
| PATRON_ACCOUNT_SUSPENDED | Patron account is suspended |

### Business Logic Errors (422)

| Code | Message |
|------|---------|
| BUSINESS_LOGIC_ERROR | Business logic error occurred |
| OPERATION_NOT_ALLOWED | This operation is not allowed |
| INSUFFICIENT_INVENTORY | Insufficient inventory to complete operation |
| QUOTA_EXCEEDED | Quota exceeded for this operation |
| RATE_LIMIT_EXCEEDED | Too many requests, please try again later |
| INVALID_TRANSITION | Invalid state transition requested |
| CIRCULAR_DEPENDENCY | Circular dependency detected |

### System Errors (500+)

| Code | Message | Status |
|------|---------|--------|
| INTERNAL_ERROR | An internal server error occurred | 500 |
| DATABASE_ERROR | Database operation failed | 500 |
| SERVICE_UNAVAILABLE | Service is temporarily unavailable | 503 |
| TIMEOUT | Request timed out | 504 |
| EXTERNAL_SERVICE_ERROR | External service error occurred | 502 |
| CONFIGURATION_ERROR | Configuration error occurred | 500 |
| CACHE_ERROR | Cache operation failed | 500 |
| FILE_OPERATION_ERROR | File operation failed | 500 |
| EMAIL_SEND_ERROR | Failed to send email | 500 |

## Exception Classes

The API provides specialized exception classes for different error scenarios. All exception classes inherit from `APIError`.

### APIError (Base Class)

The base exception class for all API errors.

```python
from core.exceptions import APIError
from core.error_codes import ErrorCode

raise APIError(
    code=ErrorCode.USER_NOT_FOUND,
    message="Optional custom message",
    status_code=404,  # Optional, inferred from code
    details=[{"field": "id", "message": "Invalid ID"}],
    headers={"X-Custom-Header": "value"}
)
```

### ValidationError (400)

Raised for request validation failures.

```python
from core.exceptions import ValidationError
from core.error_codes import ErrorCode

raise ValidationError(
    code=ErrorCode.INVALID_EMAIL,
    details=[
        {"field": "email", "message": "Invalid format", "code": "INVALID_FORMAT"},
        {"field": "password", "message": "Too short", "code": "TOO_SHORT"}
    ]
)
```

### ResourceNotFoundError (404)

Raised when a requested resource is not found.

```python
from core.exceptions import ResourceNotFoundError
from core.error_codes import ErrorCode

raise ResourceNotFoundError(code=ErrorCode.USER_NOT_FOUND)
```

### UnauthorizedError (401)

Raised when authentication is required but not provided or invalid.

```python
from core.exceptions import UnauthorizedError
from core.error_codes import ErrorCode

raise UnauthorizedError(code=ErrorCode.TOKEN_EXPIRED)
```

### ForbiddenError (403)

Raised when the user lacks permissions.

```python
from core.exceptions import ForbiddenError
from core.error_codes import ErrorCode

raise ForbiddenError(code=ErrorCode.INSUFFICIENT_PERMISSIONS)
```

### ConflictError (409)

Raised when there's a state conflict or duplicate.

```python
from core.exceptions import ConflictError
from core.error_codes import ErrorCode

raise ConflictError(
    code=ErrorCode.DUPLICATE_EMAIL,
    message="This email is already registered"
)
```

### BusinessLogicError (422)

Raised when business logic constraints are violated.

```python
from core.exceptions import BusinessLogicError
from core.error_codes import ErrorCode

raise BusinessLogicError(
    code=ErrorCode.CANNOT_CHECKOUT,
    message="Item is not available for checkout"
)
```

### InternalServerError (500)

Raised for unexpected internal errors.

```python
from core.exceptions import InternalServerError
from core.error_codes import ErrorCode

raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
```

### ServiceUnavailableError (503)

Raised when a service or dependency is unavailable.

```python
from core.exceptions import ServiceUnavailableError
from core.error_codes import ErrorCode

raise ServiceUnavailableError(code=ErrorCode.SERVICE_UNAVAILABLE)
```

### RateLimitError (429)

Raised when rate limit is exceeded.

```python
from core.exceptions import RateLimitError

raise RateLimitError(message="Rate limit exceeded, try again in 60 seconds")
```

## Usage Examples

### Example 1: Validation Error with Details

```python
from fastapi import APIRouter
from core.exceptions import ValidationError
from core.error_codes import ErrorCode

router = APIRouter()

@router.post("/users")
async def create_user(user_data: dict):
    errors = []

    # Validate email
    if "@" not in user_data.get("email", ""):
        errors.append({
            "field": "email",
            "message": "Invalid email format",
            "code": "INVALID_FORMAT"
        })

    # Validate password
    if len(user_data.get("password", "")) < 8:
        errors.append({
            "field": "password",
            "message": "Password must be at least 8 characters",
            "code": "TOO_SHORT"
        })

    if errors:
        raise ValidationError(
            code=ErrorCode.VALIDATION_FAILED,
            details=errors
        )

    # Continue with user creation
    return {"id": 1, "email": user_data["email"]}
```

Response (400):

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed",
    "status_code": 400,
    "timestamp": "2026-01-28T10:30:45.123456+00:00",
    "request_id": "req_550e8400_e29b_41d4_a716",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format",
        "code": "INVALID_FORMAT"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters",
        "code": "TOO_SHORT"
      }
    ]
  }
}
```

### Example 2: Resource Not Found

```python
from fastapi import APIRouter
from core.exceptions import ResourceNotFoundError
from core.error_codes import ErrorCode

router = APIRouter()

@router.get("/users/{user_id}")
async def get_user(user_id: int):
    user = None  # Simulate user lookup

    if not user:
        raise ResourceNotFoundError(
            code=ErrorCode.USER_NOT_FOUND,
            message=f"User with ID {user_id} not found"
        )

    return user
```

Response (404):

```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User with ID 123 not found",
    "status_code": 404,
    "timestamp": "2026-01-28T10:30:45.123456+00:00",
    "request_id": "req_550e8400_e29b_41d4_a716"
  }
}
```

### Example 3: Business Logic Error

```python
from fastapi import APIRouter
from core.exceptions import BusinessLogicError, ConflictError
from core.error_codes import ErrorCode

router = APIRouter()

@router.post("/checkouts")
async def checkout_item(patron_id: int, item_id: int):
    # Check if patron has outstanding fines
    patron = get_patron(patron_id)
    if patron.has_outstanding_fines:
        raise BusinessLogicError(
            code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
            message="Patron must pay outstanding fines before checking out items"
        )

    # Check if item is available
    item = get_item(item_id)
    if item.status != "available":
        raise ConflictError(
            code=ErrorCode.ITEM_NOT_AVAILABLE,
            message=f"Item is currently {item.status}"
        )

    # Process checkout
    return create_checkout(patron_id, item_id)
```

### Example 4: Authorization Error

```python
from fastapi import APIRouter, Depends
from core.exceptions import ForbiddenError
from core.error_codes import ErrorCode

router = APIRouter()

async def require_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise ForbiddenError(
            code=ErrorCode.ADMIN_ONLY,
            message="This operation requires administrator privileges"
        )
    return current_user

@router.delete("/users/{user_id}")
async def delete_user(user_id: int, admin_user: User = Depends(require_admin)):
    user = get_user(user_id)
    delete_from_db(user)
    return {"message": "User deleted"}
```

## HTTP Status Codes

The API uses standard HTTP status codes:

| Code | Meaning | Examples |
|------|---------|----------|
| 400 | Bad Request | Invalid input, missing required fields |
| 401 | Unauthorized | Invalid credentials, expired token |
| 403 | Forbidden | Insufficient permissions, blocked patron |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate resource, invalid state |
| 422 | Unprocessable Entity | Business logic violation |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 502 | Bad Gateway | External service error |
| 503 | Service Unavailable | Database down, service unavailable |
| 504 | Gateway Timeout | Request timeout |

## Best Practices

### 1. Use Appropriate Exception Classes

Always use the most specific exception class that matches your error scenario:

```python
# Good - Specific exception for not found
raise ResourceNotFoundError(code=ErrorCode.USER_NOT_FOUND)

# Avoid - Generic error
raise HTTPException(status_code=404, detail="Not found")
```

### 2. Provide Meaningful Messages

Include context in error messages to help clients understand what went wrong:

```python
# Good - Specific context
raise ResourceNotFoundError(
    code=ErrorCode.CATALOG_ITEM_NOT_FOUND,
    message=f"Catalog item with ISBN {isbn} not found"
)

# Avoid - Vague message
raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)
```

### 3. Include Validation Details

For validation errors, provide detailed field-level feedback:

```python
# Good - Field-level details
raise ValidationError(
    code=ErrorCode.VALIDATION_FAILED,
    details=[
        {"field": "email", "message": "Invalid format", "code": "INVALID_FORMAT"},
        {"field": "age", "message": "Must be >= 0", "code": "OUT_OF_RANGE"}
    ]
)

# Avoid - Generic validation error
raise ValidationError()
```

### 4. Don't Expose Internal Details

Never expose internal implementation details in error messages:

```python
# Good - Safe error message
raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

# Avoid - Exposes internal details
raise InternalServerError(code=ErrorCode.DATABASE_ERROR, message="Connection to PostgreSQL server failed")
```

### 5. Use Request IDs for Tracking

The middleware automatically includes request IDs in all error responses. Use them in logs to correlate errors with requests:

```python
logger.error(
    "User creation failed",
    extra={
        "request_id": request_id,
        "user_email": user.email,
        "error_code": error.code.value
    }
)
```

### 6. Handle External Service Errors

When calling external services, convert their errors to appropriate API errors:

```python
from core.exceptions import InternalServerError
from core.error_codes import ErrorCode

try:
    result = external_service.call()
except ExternalServiceException as e:
    logger.error(f"External service failed: {e}")
    raise InternalServerError(
        code=ErrorCode.EXTERNAL_SERVICE_ERROR,
        message="Failed to complete request, please try again later"
    )
```

### 7. Document Error Responses

Document all possible error responses in endpoint docstrings:

```python
@router.get("/items/{item_id}")
async def get_item(item_id: int):
    """
    Get a catalog item by ID.

    Raises:
        ResourceNotFoundError (404): Item not found

    Returns:
        CatalogItemResponse: The requested catalog item
    """
    item = await db.get(CatalogItem, item_id)
    if not item:
        raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)

    return item
```

## Testing Error Responses

Example test for error handling:

```python
import pytest
from fastapi.testclient import TestClient

def test_user_not_found(client: TestClient):
    """Test 404 error response for missing user."""
    response = client.get("/users/999")

    assert response.status_code == 404
    data = response.json()

    assert data["error"]["code"] == "USER_NOT_FOUND"
    assert data["error"]["status_code"] == 404
    assert "timestamp" in data["error"]
    assert "request_id" in data["error"]

def test_validation_error(client: TestClient):
    """Test validation error response."""
    response = client.post("/users", json={"email": "invalid"})

    assert response.status_code == 422
    data = response.json()

    assert data["error"]["code"] == "VALIDATION_FAILED"
    assert len(data["error"]["details"]) > 0
    assert any(d["field"] == "email" for d in data["error"]["details"])
```

## Migration Guide

To migrate existing endpoints to use the new error handling:

1. **Replace HTTPException calls:**

```python
# Old
raise HTTPException(status_code=404, detail="User not found")

# New
from core.exceptions import ResourceNotFoundError
from core.error_codes import ErrorCode
raise ResourceNotFoundError(code=ErrorCode.USER_NOT_FOUND)
```

2. **Add error details for validation:**

```python
# Old
raise HTTPException(status_code=400, detail="Validation failed")

# New
from core.exceptions import ValidationError
from core.error_codes import ErrorCode
raise ValidationError(
    code=ErrorCode.VALIDATION_FAILED,
    details=[{"field": "email", "message": "Invalid format"}]
)
```

3. **Use error codes consistently:**

- Adopt error codes from the registry
- Never define error codes inline
- Use ErrorCode enum for type safety

## References

- Error codes: `/opt/lsc/backend/app/core/error_codes.py`
- Exception classes: `/opt/lsc/backend/app/core/exceptions.py`
- Exception handlers: `/opt/lsc/backend/app/main.py`
- Tests: `/opt/lsc/backend/app/tests/test_error_handling.py`
