# Third-Party License Information

This document provides license clarifications for third-party dependencies used in this project.

## Production Dependencies

### DOMPurify

- **Package**: `dompurify`
- **License**: Dual-licensed under MPL-2.0 OR Apache-2.0
- **Selected License**: Apache-2.0

This project uses DOMPurify under the Apache-2.0 license option.

### Lucide React

- **Package**: `lucide-react`
- **License**: ISC
- **Usage**: Icon library used throughout the frontend

### React and React DOM

- **Package**: `react`, `react-dom`
- **License**: MIT
- **Usage**: Core UI framework

### TanStack React Query

- **Package**: `@tanstack/react-query`
- **License**: MIT
- **Usage**: Server state management and data fetching

### Recharts

- **Package**: `recharts`
- **License**: MIT
- **Usage**: Data visualization and charting

### date-fns

- **Package**: `date-fns`
- **License**: MIT
- **Usage**: Date formatting and manipulation

### Sentry

- **Package**: `@sentry/browser`
- **License**: MIT
- **Usage**: Error monitoring and reporting

### Additional Frontend Production Dependencies

- **Package**: `react-router-dom`
- **License**: MIT
- **Usage**: Client-side routing

- **Package**: `openapi-fetch`
- **License**: MIT
- **Usage**: Type-safe API client generation

- **Package**: `@tanstack/react-virtual`
- **License**: MIT
- **Usage**: Virtualized list rendering

- **Package**: `clsx`
- **License**: MIT
- **Usage**: Conditional CSS class utility

- **Package**: `focus-trap-react`
- **License**: MIT
- **Usage**: Accessible focus management for modals and dialogs

- **Package**: `react-hot-toast`
- **License**: MIT
- **Usage**: Toast notification system

## Backend Production Dependencies (Python)

### FastAPI and Server

- **Package**: `fastapi`
- **License**: MIT
- **Usage**: Web framework for REST API

- **Package**: `uvicorn`
- **License**: BSD-3-Clause
- **Usage**: ASGI server

- **Package**: `gunicorn`
- **License**: MIT
- **Usage**: WSGI/ASGI process manager

### Database and Storage

- **Package**: `sqlalchemy`
- **License**: MIT
- **Usage**: ORM and database toolkit

- **Package**: `asyncpg`
- **License**: Apache-2.0
- **Usage**: PostgreSQL async driver

- **Package**: `redis`
- **License**: MIT
- **Usage**: Cache and session storage

### Authentication and Security

- **Package**: `PyJWT`
- **License**: MIT
- **Usage**: JSON Web Token handling

- **Package**: `passlib`, `bcrypt`
- **License**: BSD-3-Clause (passlib), Apache-2.0 (bcrypt)
- **Usage**: Password hashing

- **Package**: `cryptography`
- **License**: Apache-2.0 OR BSD-3-Clause
- **Usage**: Cryptographic operations

### Data Validation

- **Package**: `pydantic`
- **License**: MIT
- **Usage**: Data validation and settings management

### Monitoring

- **Package**: `sentry-sdk`
- **License**: MIT
- **Usage**: Error monitoring and reporting (backend)

- **Package**: `opentelemetry-api`, `opentelemetry-sdk`, and related instrumentation packages
- **License**: Apache-2.0
- **Usage**: Distributed tracing and performance monitoring

### Infrastructure

- **Package**: `paramiko`
- **License**: LGPL-2.1
- **Usage**: SSH/SFTP file transfer
- **Note**: LGPL-2.1 requires that the library remain dynamically linkable. LSC uses paramiko as a standard Python import (dynamic linking), which is compliant with LGPL-2.1 requirements.

### Document Processing

- **Package**: `reportlab`
- **License**: BSD-3-Clause
- **Usage**: PDF generation

- **Package**: `openpyxl`
- **License**: MIT
- **Usage**: Excel file processing

- **Package**: `pypdf`
- **License**: BSD-3-Clause
- **Usage**: PDF reading and manipulation

- **Package**: `pillow`
- **License**: HPND (Historical Permission Notice and Disclaimer)
- **Usage**: Image processing

### Data Processing

- **Package**: `rapidfuzz`
- **License**: MIT
- **Usage**: Fuzzy string matching

- **Package**: `pymarc`
- **License**: MIT
- **Usage**: MARC record processing

- **Package**: `numpy`
- **License**: BSD-3-Clause
- **Usage**: Numerical computing

### Scheduling

- **Package**: `apscheduler`
- **License**: MIT
- **Usage**: Task scheduling (retention automation, notifications)

### HTTP Client

- **Package**: `httpx`
- **License**: BSD-3-Clause
- **Usage**: Async HTTP client

## Development Dependencies

### Axe-Core Packages

The following packages are licensed under MPL-2.0:
- `@axe-core/playwright`
- `@axe-core/react`

These are development and testing dependencies only and are not included in production builds.

### Sharp

- **Package**: `sharp`
- **License**: Apache-2.0
- **Usage**: Image processing (development/build only)
