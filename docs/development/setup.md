# Development Environment Setup

This guide covers setting up your development environment for contributing to the LSC Library System.

## Table of Contents

- [System Requirements](#system-requirements)
- [IDE Setup](#ide-setup)
- [Linting and Formatting](#linting-and-formatting)
- [Pre-commit Hooks](#pre-commit-hooks)
- [Environment Variables](#environment-variables)
- [Testing Setup](#testing-setup)
- [Code Style Guidelines](#code-style-guidelines)

## System Requirements

### Operating System

The LSC Library System can be developed on:
- **Linux** (Ubuntu 20.04+, Debian, Fedora, Arch)
- **macOS** (11.0 Big Sur or later)
- **Windows** (Windows 10/11 with WSL2)

### Required Software

| Software | Minimum Version | Recommended | Purpose |
|----------|----------------|-------------|---------|
| Docker | 20.10 | Latest | Container runtime |
| Docker Compose | 1.29 | Latest | Multi-container orchestration |
| Python | 3.11 | 3.11+ | Backend development |
| Node.js | 20 | 20 LTS | Frontend development |
| Git | 2.30 | Latest | Version control |

### Supported Versions

**Node.js:**
- **Required:** Node.js 20 or newer
- **Recommended:** Node.js 20 LTS (Long Term Support)
- **CI/CD Standard:** All GitHub Actions workflows use Node 20
- **Not Supported:** Node.js 18 and earlier versions
- **Installation:** Use [nvm](https://github.com/nvm-sh/nvm) for easy version management
  ```bash
  nvm install 20
  nvm use 20
  ```

**Python:**
- **Required:** Python 3.11 or newer
- **Production:** Python 3.11 is used in production environments
- **Installation:** Use [pyenv](https://github.com/pyenv/pyenv) for version management
  ```bash
  pyenv install 3.11
  pyenv local 3.11
  ```

### Recommended Tools

- **pyenv**: Python version management
- **nvm**: Node.js version management
- **VS Code**: Primary IDE (recommended)
- **iTerm2/Alacritty**: Terminal emulator
- **Postman/Insomnia**: API testing
- **DBeaver/pgAdmin**: Database management

### Hardware Requirements

**Minimum:**
- 4 GB RAM
- 10 GB free disk space
- Dual-core processor

**Recommended:**
- 8 GB+ RAM
- 20 GB+ free disk space
- Quad-core processor
- SSD for faster build times

## IDE Setup

### Visual Studio Code (Recommended)

#### Installation

Download from: https://code.visualstudio.com/

#### Required Extensions

Install these extensions for optimal development experience:

```bash
# Install via command line
code --install-extension ms-python.python
code --install-extension ms-python.vscode-pylance
code --install-extension ms-python.mypy-type-checker
code --install-extension ms-azuretools.vscode-docker
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension bradlc.vscode-tailwindcss
code --install-extension streetsidesoftware.code-spell-checker
```

**Extension List:**

1. **Python** (ms-python.python)
   - Python language support
   - IntelliSense, linting, debugging

2. **Pylance** (ms-python.vscode-pylance)
   - Fast Python language server
   - Type checking, auto-completion

3. **Mypy Type Checker** (ms-python.mypy-type-checker)
   - Static type checking for Python
   - Catches type errors early

4. **Docker** (ms-azuretools.vscode-docker)
   - Docker container management
   - Dockerfile syntax highlighting

5. **ESLint** (dbaeumer.vscode-eslint)
   - JavaScript/TypeScript linting
   - Automatic code fixes

6. **Prettier** (esbenp.prettier-vscode)
   - Code formatter
   - Consistent style

7. **Tailwind CSS IntelliSense** (bradlc.vscode-tailwindcss)
   - Tailwind class completion
   - Color previews

8. **Code Spell Checker** (streetsidesoftware.code-spell-checker)
   - Catches typos in code and comments

#### Recommended Extensions

```bash
code --install-extension eamodio.gitlens
code --install-extension ms-vscode.vscode-json
code --install-extension redhat.vscode-yaml
code --install-extension usernamehw.errorlens
code --install-extension wayou.vscode-todo-highlight
```

#### Workspace Settings

Create `.vscode/settings.json` in project root:

```json
{
  // Python
  "python.defaultInterpreterPath": "${workspaceFolder}/backend/venv/bin/python",
  "python.linting.enabled": true,
  "python.linting.flake8Enabled": true,
  "python.linting.mypyEnabled": true,
  "python.testing.pytestEnabled": true,
  "python.testing.pytestArgs": [
    "tests",
    "-v"
  ],
  "python.formatting.provider": "black",

  // JavaScript/TypeScript
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact"
  ],

  // General
  "editor.rulers": [88, 120],
  "editor.tabSize": 4,
  "editor.insertSpaces": true,
  "files.trimTrailingWhitespace": true,
  "files.insertFinalNewline": true,
  "files.exclude": {
    "**/__pycache__": true,
    "**/*.pyc": true,
    "**/.pytest_cache": true,
    "**/node_modules": true,
    "**/.next": true,
    "**/dist": true
  },

  // Docker
  "docker.commands.build": "${containerCommand} build --pull --rm -f \"${dockerfile}\" -t ${tag} \"${context}\"",

  // Tailwind
  "tailwindCSS.experimental.classRegex": [
    ["clsx\\(([^)]*)\\)", "(?:'|\"|`)([^']*)(?:'|\"|`)"]
  ],

  // Spell checker
  "cSpell.words": [
    "asyncpg",
    "alembic",
    "fastapi",
    "pydantic",
    "uvicorn",
    "psycopg",
    "pgvector"
  ]
}
```

#### Debug Configuration

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Python: FastAPI",
      "type": "python",
      "request": "launch",
      "module": "uvicorn",
      "args": [
        "app.main:app",
        "--reload",
        "--host",
        "0.0.0.0",
        "--port",
        "8000"
      ],
      "jinja": true,
      "justMyCode": false,
      "cwd": "${workspaceFolder}/backend",
      "env": {
        "PYTHONPATH": "${workspaceFolder}/backend"
      }
    },
    {
      "name": "Python: Current File",
      "type": "python",
      "request": "launch",
      "program": "${file}",
      "console": "integratedTerminal",
      "cwd": "${workspaceFolder}/backend"
    },
    {
      "name": "Python: Pytest",
      "type": "python",
      "request": "launch",
      "module": "pytest",
      "args": [
        "-v",
        "-s",
        "${file}"
      ],
      "console": "integratedTerminal",
      "cwd": "${workspaceFolder}/backend"
    },
    {
      "name": "Docker: Attach to Backend",
      "type": "python",
      "request": "attach",
      "connect": {
        "host": "localhost",
        "port": 5678
      },
      "pathMappings": [
        {
          "localRoot": "${workspaceFolder}/backend",
          "remoteRoot": "/app"
        }
      ]
    }
  ]
}
```

#### Tasks Configuration

Create `.vscode/tasks.json`:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Start Docker Services",
      "type": "shell",
      "command": "docker-compose up -d",
      "problemMatcher": []
    },
    {
      "label": "Stop Docker Services",
      "type": "shell",
      "command": "docker-compose down",
      "problemMatcher": []
    },
    {
      "label": "Backend Tests",
      "type": "shell",
      "command": "pytest tests/ -v",
      "options": {
        "cwd": "${workspaceFolder}/backend"
      },
      "group": {
        "kind": "test",
        "isDefault": true
      },
      "problemMatcher": []
    },
    {
      "label": "Frontend Tests",
      "type": "shell",
      "command": "npm test",
      "options": {
        "cwd": "${workspaceFolder}/frontend"
      },
      "group": "test",
      "problemMatcher": []
    },
    {
      "label": "Type Check",
      "type": "shell",
      "command": "mypy app",
      "options": {
        "cwd": "${workspaceFolder}/backend"
      },
      "problemMatcher": []
    }
  ]
}
```

### PyCharm / IntelliJ IDEA

If using PyCharm:

1. **Open Project**: File > Open > Select `lsc` directory
2. **Set Python Interpreter**: Settings > Project > Python Interpreter > Select `backend/venv/bin/python`
3. **Mark Directories**: Right-click `backend/app` > Mark Directory as > Sources Root
4. **Configure Test Runner**: Settings > Tools > Python Integrated Tools > Testing > pytest
5. **Enable Docker**: Settings > Build, Execution, Deployment > Docker > Add Docker configuration

## Linting and Formatting

### Backend (Python)

#### Flake8 Configuration

Create `backend/.flake8`:

```ini
[flake8]
max-line-length = 88
extend-ignore = E203, W503
exclude =
    .git,
    __pycache__,
    venv,
    .venv,
    alembic/versions,
    .pytest_cache
per-file-ignores =
    __init__.py:F401
```

#### MyPy Configuration

Create `backend/mypy.ini`:

```ini
[mypy]
python_version = 3.11
warn_return_any = True
warn_unused_configs = True
disallow_untyped_defs = True
disallow_incomplete_defs = True
check_untyped_defs = True
no_implicit_optional = True
warn_redundant_casts = True
warn_unused_ignores = True
warn_no_return = True
follow_imports = normal
ignore_missing_imports = True

[mypy-tests.*]
disallow_untyped_defs = False

[mypy-alembic.*]
ignore_errors = True
```

#### Running Linters

```bash
cd backend

# Flake8 - Linting
flake8 app tests

# MyPy - Type checking
mypy app

# Both together
flake8 app tests && mypy app
```

### Frontend (TypeScript)

#### ESLint Configuration

The project uses `eslint.config.js`. Verify it exists:

```bash
ls frontend/eslint.config.js
```

#### TypeScript Configuration

Verify `frontend/tsconfig.json` exists and includes:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

#### Running Linters

```bash
cd frontend

# ESLint
npm run lint

# ESLint with auto-fix
npm run lint -- --fix

# Type checking
npm run typecheck

# Both together
npm run typecheck && npm run lint
```

## Pre-commit Hooks

Pre-commit hooks automatically run checks before each commit to ensure code quality.

### Installation

```bash
# Install pre-commit (if not already installed)
pip install pre-commit

# Install hooks from configuration
pre-commit install
```

### Configuration

Create `.pre-commit-config.yaml` in project root:

```yaml
repos:
  # General checks
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.5.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-json
      - id: check-added-large-files
        args: ['--maxkb=1000']
      - id: check-merge-conflict
      - id: detect-private-key

  # Python - Black formatter
  - repo: https://github.com/psf/black
    rev: 23.12.1
    hooks:
      - id: black
        language_version: python3.11
        args: ['--line-length=88']
        files: ^backend/

  # Python - isort (import sorting)
  - repo: https://github.com/PyCQA/isort
    rev: 5.13.2
    hooks:
      - id: isort
        args: ['--profile=black']
        files: ^backend/

  # Python - Flake8
  - repo: https://github.com/PyCQA/flake8
    rev: 7.0.0
    hooks:
      - id: flake8
        files: ^backend/
        args: ['--config=backend/.flake8']

  # Python - MyPy
  - repo: https://github.com/pre-commit/mirrors-mypy
    rev: v1.8.0
    hooks:
      - id: mypy
        files: ^backend/app/
        args: ['--config-file=backend/mypy.ini']
        additional_dependencies: [types-all]

  # JavaScript/TypeScript - Prettier
  - repo: https://github.com/pre-commit/mirrors-prettier
    rev: v4.0.0-alpha.8
    hooks:
      - id: prettier
        files: ^frontend/
        types_or: [javascript, jsx, ts, tsx, json, css, markdown]

  # JavaScript/TypeScript - ESLint
  - repo: https://github.com/pre-commit/mirrors-eslint
    rev: v9.0.0
    hooks:
      - id: eslint
        files: ^frontend/src/.*\.[jt]sx?$
        args: ['--config', 'frontend/eslint.config.js']
```

### Usage

```bash
# Run manually on all files
pre-commit run --all-files

# Run on specific files
pre-commit run --files backend/app/main.py

# Update hooks to latest versions
pre-commit autoupdate

# Skip hooks for one commit (not recommended)
git commit -m "Message" --no-verify
```

### Troubleshooting Pre-commit

```bash
# If hooks aren't running
pre-commit install

# If hooks fail to install
pre-commit clean
pre-commit install

# View hook configuration
pre-commit run --help

# Debug specific hook
pre-commit run flake8 --verbose --all-files
```

## Environment Variables

### Required Variables

Create `.env` in project root with these required variables:

```bash
# Database (REQUIRED)
DATABASE_URL=postgresql+asyncpg://lsc:YOUR_PASSWORD@database:5432/lsc_library
DB_USER=lsc
DB_PASSWORD=YOUR_PASSWORD
DB_NAME=lsc_library

# Redis (REQUIRED)
REDIS_PASSWORD=YOUR_PASSWORD
REDIS_URL=redis://:YOUR_PASSWORD@redis:6379/0

# Authentication (REQUIRED - Generate strong secrets!)
SECRET_KEY=YOUR_SECRET_KEY_AT_LEAST_48_CHARS
JWT_SECRET=YOUR_JWT_SECRET_AT_LEAST_48_CHARS
```

### Optional Variables

```bash
# Application
DEBUG=true
ENVIRONMENT=development
APP_VERSION=0.1.0
FRONTEND_URL=http://localhost:80

# Authentication
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION_MINUTES=15
PASSWORD_MIN_LENGTH=8

# Email (optional)
SENDGRID_API_KEY=
FROM_EMAIL=noreply@littleschitt.com

# Error Tracking (optional)
SENTRY_DSN=
SENTRY_ENVIRONMENT=development
SENTRY_TRACES_SAMPLE_RATE=0.1

# Logging
LOG_LEVEL=DEBUG
LOG_FORMAT=json

# CORS
CORS_ORIGINS=http://localhost:80,http://localhost:3000,http://localhost:5173

# Database Security (production only)
DATABASE_REQUIRE_SSL=false

# PII Encryption (production only)
PII_ENCRYPTION_ENABLED=false
PII_ENCRYPTION_KEY=
```

### Generate Secrets

Use Python to generate secure secrets:

```bash
# Database password
python3 -c "import secrets; print(secrets.token_urlsafe(24))"

# Redis password
python3 -c "import secrets; print(secrets.token_urlsafe(32))"

# Secret keys
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

### Environment Variable Management

**DO:**
- Use `.env` for local development
- Use `.env.example` as template
- Generate strong random secrets
- Add `.env` to `.gitignore`
- Document all variables

**DON'T:**
- Commit `.env` to version control
- Use weak/default passwords
- Share secrets in chat or email
- Hardcode secrets in application code

## Testing Setup

### Backend Testing

#### Install Test Dependencies

```bash
cd backend
pip install -e ".[dev]"
```

#### Pytest Configuration

Configuration is in `backend/pyproject.toml`:

```toml
[tool.pytest.ini_options]
asyncio_mode = "auto"
testpaths = ["tests"]
python_files = ["test_*.py"]
python_classes = ["Test*"]
python_functions = ["test_*"]
addopts = "--strict-markers --cov=app --cov-report=term-missing --cov-report=html --cov-fail-under=70"
markers = [
    "unit: Unit tests",
    "integration: Integration tests",
    "slow: Slow running tests",
]
```

#### Run Tests

```bash
# All tests
pytest tests/ -v

# With coverage
pytest tests/ -v --cov=app --cov-report=html

# Specific test file
pytest tests/test_auth.py -v

# Specific test
pytest tests/test_auth.py::test_login -v

# With markers
pytest tests/ -m "unit" -v

# View coverage report
open htmlcov/index.html  # On Mac
xdg-open htmlcov/index.html  # On Linux
```

### Frontend Testing

#### Install Test Dependencies

```bash
cd frontend
npm install
```

#### Run Tests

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

# Accessibility tests
npm run test:a11y
```

## Code Style Guidelines

### Python (Backend)

Follow **PEP 8** with these specifics:

**Line Length:**
- Maximum 88 characters (Black default)
- Maximum 120 for comments/docstrings

**Imports:**
```python
# Standard library
import os
from datetime import datetime

# Third-party
from fastapi import FastAPI, Depends
from sqlalchemy import select

# Local
from app.models.user import User
from app.core.database import get_db
```

**Type Hints:**
```python
# Always use type hints
def get_user(user_id: int, db: AsyncSession) -> User | None:
    """Get user by ID."""
    pass

# Use modern Union syntax (|)
def process(value: str | int) -> dict[str, Any]:
    pass
```

**Naming:**
```python
# snake_case for variables, functions, modules
user_name = "John"
def get_user_by_email():
    pass

# PascalCase for classes
class UserService:
    pass

# UPPER_CASE for constants
MAX_LOGIN_ATTEMPTS = 5
```

**Docstrings:**
```python
def calculate_fine(checkout_id: int) -> Decimal:
    """Calculate overdue fine for checkout.

    Args:
        checkout_id: The ID of the checkout

    Returns:
        The calculated fine amount

    Raises:
        CheckoutNotFoundError: If checkout doesn't exist
    """
    pass
```

### TypeScript/React (Frontend)

**File Naming:**
- Components: `PascalCase.tsx` (e.g., `UserProfile.tsx`)
- Utilities: `camelCase.ts` (e.g., `formatDate.ts`)
- Constants: `UPPER_CASE.ts` (e.g., `API_ROUTES.ts`)

**Component Structure:**
```typescript
// Imports
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

// Types
interface UserProfileProps {
  userId: number;
  onUpdate?: (user: User) => void;
}

// Component
export function UserProfile({ userId, onUpdate }: UserProfileProps) {
  // Hooks
  const [isEditing, setIsEditing] = useState(false);
  const { data: user, isLoading } = useQuery(['user', userId], fetchUser);

  // Effects
  useEffect(() => {
    // ...
  }, [userId]);

  // Handlers
  const handleEdit = () => {
    setIsEditing(true);
  };

  // Render
  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      {/* JSX */}
    </div>
  );
}
```

**Naming:**
```typescript
// camelCase for variables, functions
const userName = 'John';
function getUserById() {}

// PascalCase for components, types, interfaces
interface UserProfile {}
type UserRole = 'admin' | 'patron';
function UserCard() {}

// UPPER_CASE for constants
const API_BASE_URL = 'http://localhost:8000';
```

### Git Commit Messages

Follow conventional commits:

```bash
# Format: <type>(<scope>): <subject>

# Examples:
Add: User profile page
Fix: Login redirect loop
Update: Improve error handling in auth service
Remove: Deprecated API endpoints
Refactor: Extract user service methods
Test: Add tests for checkout flow
Docs: Update API documentation
Style: Format code with black
Chore: Update dependencies
```

**Types:**
- `Add`: New feature or file
- `Fix`: Bug fix
- `Update`: Improvement to existing feature
- `Remove`: Removal of code or feature
- `Refactor`: Code restructuring
- `Test`: Adding or updating tests
- `Docs`: Documentation changes
- `Style`: Code style changes
- `Chore`: Maintenance tasks

## Next Steps

After setting up your development environment:

1. **Run the Application**: Follow [Getting Started Guide](/opt/lsc/docs/guides/getting-started.md)
2. **Read Testing Guide**: See [Testing Documentation](/opt/lsc/docs/development/testing.md)
3. **Review Architecture**: Read `/opt/lsc/docs/architecture/`
4. **Pick a Task**: Find a "good first issue" on GitHub
5. **Ask Questions**: Don't hesitate to ask the team

## Resources

- **VS Code Python**: https://code.visualstudio.com/docs/python/python-tutorial
- **PEP 8 Style Guide**: https://pep8.org/
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/
- **React Best Practices**: https://react.dev/learn
- **FastAPI Documentation**: https://fastapi.tiangolo.com/
- **Pre-commit**: https://pre-commit.com/
