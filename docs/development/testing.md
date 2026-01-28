# Testing Guide

Comprehensive guide to writing and running tests for the LSC Library System.

## Table of Contents

- [Testing Strategy](#testing-strategy)
- [Backend Testing (Python)](#backend-testing-python)
- [Frontend Testing (TypeScript/React)](#frontend-testing-typescriptreact)
- [Test Coverage](#test-coverage)
- [CI Testing Pipeline](#ci-testing-pipeline)
- [Best Practices](#best-practices)

## Testing Strategy

The LSC Library System uses a comprehensive testing strategy:

### Testing Pyramid

```
           /\
          /  \  E2E Tests (10%)
         /____\
        /      \  Integration Tests (30%)
       /________\
      /          \  Unit Tests (60%)
     /____________\
```

**Unit Tests (60%)**
- Test individual functions and methods in isolation
- Fast execution, high coverage
- Mock external dependencies

**Integration Tests (30%)**
- Test interactions between components
- Database operations, API endpoints
- Test realistic scenarios

**E2E Tests (10%)**
- Test complete user workflows
- Browser automation (Playwright)
- Test critical paths

### Test Coverage Goals

| Component | Current Target | Long-term Goal |
|-----------|---------------|----------------|
| Backend | 70%+ | 80%+ |
| Frontend | 50%+ | 70%+ |
| Critical Paths | 95%+ | 100% |

### What to Test

**DO Test:**
- Business logic and calculations
- Data validation and transformation
- Error handling and edge cases
- API endpoints and responses
- User interactions and workflows
- Security and authentication
- Database operations

**DON'T Test:**
- Third-party libraries (they test themselves)
- Framework code (FastAPI, React)
- Simple getters/setters
- Generated code (migrations)

## Backend Testing (Python)

### Test Structure

```
backend/
├── app/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/
    ├── conftest.py           # Shared fixtures
    ├── test_auth.py          # Authentication tests
    ├── test_catalog.py       # Catalog tests
    ├── test_circulation.py   # Circulation tests
    └── test_fine_generation.py
```

### Writing Unit Tests

#### Basic Test Structure

```python
"""Test module for user authentication."""

import pytest
from datetime import datetime, timedelta

from app.models.user import User
from app.services.auth_service import (
    authenticate_user,
    create_access_token,
    verify_token
)


@pytest.mark.unit
async def test_create_user():
    """Test creating a new user."""
    user = User(
        email="test@example.com",
        username="testuser",
        hashed_password="hashed_pass"
    )

    assert user.email == "test@example.com"
    assert user.username == "testuser"
    assert user.is_active is True


@pytest.mark.unit
async def test_create_access_token():
    """Test JWT token creation."""
    data = {"sub": "user@example.com"}
    token = create_access_token(data, expires_delta=timedelta(minutes=15))

    assert isinstance(token, str)
    assert len(token) > 0

    # Verify token
    payload = verify_token(token)
    assert payload["sub"] == "user@example.com"
```

#### Testing with Database

```python
"""Test user CRUD operations."""

import pytest
from sqlalchemy import select

from app.models.user import User


@pytest.mark.integration
async def test_create_user_in_db(db):
    """Test creating user in database."""
    user = User(
        email="test@example.com",
        username="testuser",
        hashed_password="hashed_pass"
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    assert user.id is not None
    assert user.created_at is not None


@pytest.mark.integration
async def test_query_user_by_email(db):
    """Test querying user by email."""
    # Arrange
    user = User(
        email="find@example.com",
        username="finduser",
        hashed_password="hashed_pass"
    )
    db.add(user)
    await db.commit()

    # Act
    result = await db.execute(
        select(User).where(User.email == "find@example.com")
    )
    found_user = result.scalar_one_or_none()

    # Assert
    assert found_user is not None
    assert found_user.email == "find@example.com"
```

#### Testing API Endpoints

```python
"""Test authentication API endpoints."""

import pytest
from httpx import AsyncClient


@pytest.mark.integration
async def test_register_user(client: AsyncClient):
    """Test user registration endpoint."""
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "newuser@example.com",
            "username": "newuser",
            "password": "SecurePass123!",
            "full_name": "New User"
        }
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert "password" not in data


@pytest.mark.integration
async def test_login_success(client: AsyncClient, test_user):
    """Test successful login."""
    response = await client.post(
        "/api/v1/auth/login",
        data={
            "username": test_user.email,
            "password": "testpassword"
        }
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.integration
async def test_login_invalid_credentials(client: AsyncClient):
    """Test login with invalid credentials."""
    response = await client.post(
        "/api/v1/auth/login",
        data={
            "username": "nonexistent@example.com",
            "password": "wrongpassword"
        }
    )

    assert response.status_code == 401
    assert "detail" in response.json()
```

### Test Fixtures

Create reusable fixtures in `tests/conftest.py`:

```python
"""Shared test fixtures."""

import pytest
import asyncio
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    create_async_engine,
    async_sessionmaker
)
from sqlalchemy.pool import StaticPool
from httpx import AsyncClient

from app.core.database import Base, get_db
from app.main import app
from app.models.user import User
from app.core.security import get_password_hash


# Async event loop fixture
@pytest.fixture(scope="session")
def event_loop():
    """Create event loop for async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


# Database fixture
@pytest.fixture
async def db() -> AsyncGenerator[AsyncSession, None]:
    """Create test database session."""
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        poolclass=StaticPool,
        echo=False,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async_session = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    async with async_session() as session:
        yield session

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


# API client fixture
@pytest.fixture
async def client(db: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """Create test API client."""
    async def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(app=app, base_url="http://test") as client:
        yield client

    app.dependency_overrides.clear()


# Test user fixture
@pytest.fixture
async def test_user(db: AsyncSession) -> User:
    """Create test user."""
    user = User(
        email="test@example.com",
        username="testuser",
        hashed_password=get_password_hash("testpassword"),
        full_name="Test User",
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


# Authenticated client fixture
@pytest.fixture
async def authenticated_client(
    client: AsyncClient,
    test_user: User
) -> AsyncClient:
    """Create authenticated API client."""
    from app.services.auth_service import create_access_token

    token = create_access_token({"sub": test_user.email})
    client.headers["Authorization"] = f"Bearer {token}"
    return client
```

### Factory Pattern for Test Data

```python
"""Test data factories."""

from datetime import datetime, timedelta
from decimal import Decimal

from app.models.user import User, UserRole
from app.models.catalog import CatalogItem
from app.models.circulation import Checkout, CheckoutStatus


class UserFactory:
    """Factory for creating test users."""

    @staticmethod
    def create(
        email: str = "user@example.com",
        role: UserRole = UserRole.PATRON,
        **kwargs
    ) -> User:
        """Create user with defaults."""
        defaults = {
            "username": email.split("@")[0],
            "hashed_password": "hashed_pass",
            "full_name": "Test User",
            "is_active": True,
        }
        defaults.update(kwargs)
        return User(email=email, role=role, **defaults)


class CatalogItemFactory:
    """Factory for creating test catalog items."""

    @staticmethod
    def create(
        title: str = "Test Book",
        author: str = "Test Author",
        **kwargs
    ) -> CatalogItem:
        """Create catalog item with defaults."""
        defaults = {
            "isbn": "1234567890123",
            "publication_year": 2024,
            "total_copies": 5,
            "available_copies": 5,
        }
        defaults.update(kwargs)
        return CatalogItem(title=title, author=author, **defaults)


class CheckoutFactory:
    """Factory for creating test checkouts."""

    @staticmethod
    def create(
        user_id: int,
        item_id: int,
        status: CheckoutStatus = CheckoutStatus.ACTIVE,
        **kwargs
    ) -> Checkout:
        """Create checkout with defaults."""
        defaults = {
            "checkout_date": datetime.utcnow(),
            "due_date": datetime.utcnow() + timedelta(days=14),
        }
        defaults.update(kwargs)
        return Checkout(
            user_id=user_id,
            item_id=item_id,
            status=status,
            **defaults
        )
```

### Mocking Strategies

```python
"""Test with mocking external services."""

import pytest
from unittest.mock import AsyncMock, patch, MagicMock


@pytest.mark.unit
async def test_send_email_success():
    """Test email sending (mocked)."""
    with patch("app.services.email_service.send_via_sendgrid") as mock_send:
        mock_send.return_value = {"message_id": "123"}

        from app.services.email_service import send_email

        result = await send_email(
            to="user@example.com",
            subject="Test",
            body="Test message"
        )

        assert result["message_id"] == "123"
        mock_send.assert_called_once()


@pytest.mark.unit
async def test_external_api_call():
    """Test external API call (mocked)."""
    with patch("httpx.AsyncClient.get") as mock_get:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"data": "test"}
        mock_get.return_value = mock_response

        from app.services.external_service import fetch_data

        result = await fetch_data("123")

        assert result["data"] == "test"
        mock_get.assert_called_once_with("/api/endpoint/123")


@pytest.mark.unit
async def test_cache_service():
    """Test Redis cache (mocked)."""
    with patch("app.core.cache.redis_client") as mock_redis:
        mock_redis.get = AsyncMock(return_value=None)
        mock_redis.set = AsyncMock(return_value=True)

        from app.core.cache import get_cached, set_cached

        # Test cache miss
        value = await get_cached("key")
        assert value is None

        # Test cache set
        result = await set_cached("key", "value", 3600)
        assert result is True
```

### Running Tests

```bash
# All tests
pytest tests/ -v

# With coverage
pytest tests/ -v --cov=app --cov-report=html

# Specific test file
pytest tests/test_auth.py -v

# Specific test function
pytest tests/test_auth.py::test_login_success -v

# Tests matching pattern
pytest tests/ -k "auth" -v

# Tests with markers
pytest tests/ -m "unit" -v
pytest tests/ -m "integration" -v

# Run in parallel (faster)
pytest tests/ -n auto

# Stop on first failure
pytest tests/ -x

# Show print statements
pytest tests/ -v -s

# Run only failed tests
pytest --lf

# Verbose with full output
pytest tests/ -vv

# Generate JUnit XML report
pytest tests/ --junit-xml=report.xml
```

## Frontend Testing (TypeScript/React)

### Test Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Button.tsx
│   │   └── __tests__/
│   │       └── Button.test.tsx
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   └── __tests__/
│   │       └── LoginPage.test.tsx
│   └── utils/
│       ├── formatDate.ts
│       └── __tests__/
│           └── formatDate.test.ts
└── e2e/
    ├── login.spec.ts
    └── checkout.spec.ts
```

### Unit Tests (Vitest)

#### Testing Components

```typescript
/**
 * Test Button component
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../Button';


describe('Button', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>);

    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<Button onClick={handleClick}>Click me</Button>);

    await user.click(screen.getByRole('button'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>);

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('applies variant classes', () => {
    render(<Button variant="primary">Primary</Button>);

    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-blue-600');
  });
});
```

#### Testing Hooks

```typescript
/**
 * Test custom hook
 */
import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '../useAuth';


const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};


describe('useAuth', () => {
  it('returns initial auth state', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('logs in user', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await result.current.login('test@example.com', 'password');

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user).toBeDefined();
    });
  });
});
```

#### Testing Utilities

```typescript
/**
 * Test utility functions
 */
import { describe, it, expect } from 'vitest';
import { formatDate, formatCurrency, truncateText } from '../formatters';


describe('formatDate', () => {
  it('formats date correctly', () => {
    const date = new Date('2024-01-15T12:00:00Z');
    expect(formatDate(date)).toBe('January 15, 2024');
  });

  it('handles invalid date', () => {
    expect(formatDate(null)).toBe('Invalid date');
  });
});


describe('formatCurrency', () => {
  it('formats currency correctly', () => {
    expect(formatCurrency(10.5)).toBe('$10.50');
    expect(formatCurrency(1000)).toBe('$1,000.00');
  });

  it('handles negative amounts', () => {
    expect(formatCurrency(-10)).toBe('-$10.00');
  });
});


describe('truncateText', () => {
  it('truncates long text', () => {
    const text = 'This is a very long text that needs truncation';
    expect(truncateText(text, 20)).toBe('This is a very long...');
  });

  it('does not truncate short text', () => {
    const text = 'Short text';
    expect(truncateText(text, 20)).toBe('Short text');
  });
});
```

### Integration Tests

```typescript
/**
 * Test complete page with API integration
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import { LoginPage } from '../LoginPage';


// Mock API server
const server = setupServer(
  rest.post('/api/v1/auth/login', (req, res, ctx) => {
    const { username, password } = req.body as any;

    if (username === 'test@example.com' && password === 'password') {
      return res(
        ctx.json({
          access_token: 'token123',
          token_type: 'bearer',
        })
      );
    }

    return res(
      ctx.status(401),
      ctx.json({ detail: 'Invalid credentials' })
    );
  })
);


beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());


describe('LoginPage', () => {
  it('logs in successfully', async () => {
    const user = userEvent.setup();

    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/welcome/i)).toBeInTheDocument();
    });
  });

  it('shows error on invalid credentials', async () => {
    const user = userEvent.setup();

    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'wrong@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });
  });
});
```

### E2E Tests (Playwright)

```typescript
/**
 * End-to-end test for login flow
 */
import { test, expect } from '@playwright/test';


test.describe('Login Flow', () => {
  test('user can log in successfully', async ({ page }) => {
    // Navigate to login page
    await page.goto('/login');

    // Fill login form
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('testpassword');

    // Submit form
    await page.getByRole('button', { name: /log in/i }).click();

    // Wait for navigation
    await page.waitForURL('/dashboard');

    // Verify logged in
    await expect(page.getByText(/welcome/i)).toBeVisible();
  });

  test('shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email').fill('wrong@example.com');
    await page.getByLabel('Password').fill('wrongpassword');
    await page.getByRole('button', { name: /log in/i }).click();

    await expect(page.getByText(/invalid credentials/i)).toBeVisible();
  });

  test('redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page).toHaveURL(/.*login/);
  });
});


test.describe('Checkout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.getByLabel('Email').fill('patron@example.com');
    await page.getByLabel('Password').fill('password');
    await page.getByRole('button', { name: /log in/i }).click();
    await page.waitForURL('/dashboard');
  });

  test('user can checkout a book', async ({ page }) => {
    // Search for book
    await page.goto('/catalog');
    await page.getByPlaceholder(/search/i).fill('Test Book');
    await page.keyboard.press('Enter');

    // Click on book
    await page.getByText('Test Book').click();

    // Checkout
    await page.getByRole('button', { name: /checkout/i }).click();

    // Verify success
    await expect(page.getByText(/checkout successful/i)).toBeVisible();
  });
});
```

### Running Frontend Tests

```bash
# Unit tests (Vitest)
npm test

# Watch mode
npm test -- --watch

# Coverage
npm run test:coverage

# E2E tests (Playwright)
npm run test:e2e

# E2E with UI
npm run test:e2e:ui

# E2E headed mode (see browser)
npm run test:e2e:headed

# E2E debug mode
npm run test:e2e:debug

# Run specific test file
npm test -- src/components/__tests__/Button.test.tsx

# Run all tests
npm run test:all
```

## Test Coverage

### Viewing Coverage Reports

```bash
# Backend coverage
cd backend
pytest tests/ --cov=app --cov-report=html
open htmlcov/index.html

# Frontend coverage
cd frontend
npm run test:coverage
open coverage/index.html
```

### Coverage Configuration

**Backend** (`pyproject.toml`):
```toml
[tool.coverage.run]
source = ["app"]
omit = [
    "*/migrations/*",
    "*/tests/*",
    "*/__init__.py",
]

[tool.coverage.report]
exclude_lines = [
    "pragma: no cover",
    "def __repr__",
    "raise AssertionError",
    "raise NotImplementedError",
    "if __name__ == .__main__.:",
    "if TYPE_CHECKING:",
]
```

**Frontend** (`vitest.config.ts`):
```typescript
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.config.{js,ts}',
        '**/*.d.ts',
      ],
      thresholds: {
        lines: 50,
        functions: 50,
        branches: 50,
        statements: 50,
      },
    },
  },
});
```

## CI Testing Pipeline

Tests run automatically on GitHub Actions for every push and pull request.

### Pipeline Configuration

See `.github/workflows/test.yml`:

```yaml
name: Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      - run: |
          cd backend
          pip install -e ".[dev]"
          pytest tests/ -v --cov=app --cov-report=xml
      - uses: codecov/codecov-action@v3

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: |
          cd frontend
          npm install
          npm test -- --run
          npm run test:e2e
```

## Best Practices

### General

1. **Write Tests First** (TDD when appropriate)
   - Define expected behavior
   - Write failing test
   - Implement code
   - Make test pass

2. **Test Behavior, Not Implementation**
   - Focus on what code does, not how
   - Tests should survive refactoring

3. **Keep Tests Simple**
   - One concept per test
   - Clear arrange/act/assert structure
   - Descriptive test names

4. **Use Descriptive Names**
   ```python
   # Good
   def test_user_cannot_checkout_when_has_overdue_books():
       pass

   # Bad
   def test_checkout():
       pass
   ```

5. **Arrange-Act-Assert Pattern**
   ```python
   def test_calculate_fine():
       # Arrange - Set up test data
       checkout = create_overdue_checkout(days_overdue=5)

       # Act - Perform action
       fine = calculate_fine(checkout)

       # Assert - Verify result
       assert fine == Decimal("2.50")
   ```

### Backend-Specific

1. **Use Async Fixtures**
   ```python
   @pytest.fixture
   async def db():
       async with create_session() as session:
           yield session
   ```

2. **Isolate Tests**
   - Use transactions that rollback
   - Create fresh database for each test
   - Don't depend on test execution order

3. **Mock External Services**
   - Don't call real APIs in tests
   - Mock email, payment processors, etc.

4. **Test Error Cases**
   ```python
   async def test_login_with_invalid_email():
       with pytest.raises(ValidationError):
           await authenticate_user("invalid-email", "password")
   ```

### Frontend-Specific

1. **Test User Interactions**
   ```typescript
   await user.click(screen.getByRole('button'));
   await user.type(screen.getByLabelText('Email'), 'test@example.com');
   ```

2. **Use Accessible Queries**
   - Prefer `getByRole`, `getByLabelText`
   - Avoid `getByTestId` unless necessary

3. **Wait for Async Changes**
   ```typescript
   await waitFor(() => {
     expect(screen.getByText('Loaded')).toBeInTheDocument();
   });
   ```

4. **Mock API Calls**
   - Use MSW for mocking
   - Don't call real backend in unit tests

## Resources

- **Pytest Documentation**: https://docs.pytest.org/
- **Testing Library**: https://testing-library.com/
- **Playwright**: https://playwright.dev/
- **Vitest**: https://vitest.dev/
- **MSW**: https://mswjs.io/
- **Coverage.py**: https://coverage.readthedocs.io/
