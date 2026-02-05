# Contributing to LSC Library System

Thank you for your interest in contributing to the LSC Library System! This document provides guidelines for contributing to the project.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR-USERNAME/lsc.git`
3. Create a feature branch: `git checkout -b feature/your-feature`
4. Set up your development environment (see README.md)

## Prerequisites

Before contributing, ensure you have the following installed:

**Required:**
- Docker 20.10 or later
- Docker Compose 1.29 or later
- Python 3.11 or newer
- Node.js 20 or newer (20 LTS recommended)
- Git 2.30 or later

**Supported Versions:**
- **Node.js:** Version 20+ only (CI uses Node 20)
- **Python:** Version 3.11+ only

For detailed setup instructions, see [Development Setup Guide](/docs/development/setup.md).

## Development Setup

### Backend
```bash
cd backend
pip install -e ".[dev]"
```

### Frontend
```bash
cd frontend
npm install
```

## Making Changes

### Code Style

**Backend (Python):**
- Follow PEP 8 style guidelines
- Use type hints for function parameters and return values
- Run `mypy app` for type checking
- Run `flake8` for linting

**Frontend (TypeScript/React):**
- Follow ESLint configuration
- Use TypeScript strict mode
- Run `npm run lint` before committing

### Testing

All changes should include appropriate tests:

**Backend:**
```bash
cd backend
pytest tests/ -v --cov=app
```

**Frontend:**
```bash
cd frontend
npm test
```

### Commit Messages

- Use clear, descriptive commit messages
- Start with a verb (Add, Fix, Update, Remove, etc.)
- Keep the first line under 72 characters
- Reference issue numbers when applicable

Examples:
- `Add patron search filtering by membership status`
- `Fix checkout date calculation for holidays`
- `Update React Query to TanStack Query v5`

## Pull Request Process

1. Ensure all tests pass locally
2. Update documentation if needed
3. Push to your fork
4. Create a pull request against the main branch
5. Fill out the PR template
6. Wait for CI/CD checks to pass
7. Request review from maintainers

### PR Checklist

- [ ] Tests added/updated
- [ ] Documentation updated (if applicable)
- [ ] No linting errors
- [ ] Type checking passes
- [ ] All CI checks pass

## Reporting Issues

When reporting issues, please include:

- Clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Environment details (OS, browser, versions)
- Screenshots if applicable

## Security Vulnerabilities

For security issues, please email security@littleschitt.com instead of creating a public issue.

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Focus on the code, not the person
- Help others learn and grow

## Questions?

- Open a GitHub issue for questions
- Check existing issues and documentation first
- Join discussions in PR comments

Thank you for contributing!
