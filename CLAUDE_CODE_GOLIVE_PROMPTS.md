# LSC Go-Live Testing & Analysis Prompts for Claude Code

A comprehensive collection of Claude Code prompts to test, analyze, and prepare LSC for production go-live.

---

## Table of Contents

1. [Security Auditing](#1-security-auditing)
2. [Database & Data Integrity](#2-database--data-integrity)
3. [API Testing & Validation](#3-api-testing--validation)
4. [Frontend Quality & Accessibility](#4-frontend-quality--accessibility)
5. [Performance Analysis](#5-performance-analysis)
6. [Configuration & Environment](#6-configuration--environment)
7. [Code Quality & Best Practices](#7-code-quality--best-practices)
8. [Testing Coverage](#8-testing-coverage)
9. [Deployment Readiness](#9-deployment-readiness)
10. [Documentation Completeness](#10-documentation-completeness)
11. [Feature-Specific Testing](#11-feature-specific-testing)
12. [Compliance & Audit](#12-compliance--audit)
13. [Integration Testing](#13-integration-testing)
14. [Error Handling & Resilience](#14-error-handling--resilience)
15. [Go-Live Checklist Validation](#15-go-live-checklist-validation)

---

## 1. Security Auditing

### 1.1 Authentication Security Review
```
Analyze the authentication system in backend/app/core/auth.py and backend/app/api/v1/auth.py for security vulnerabilities. Check:
- JWT token generation and validation security
- Password hashing implementation (bcrypt rounds)
- Account lockout mechanism effectiveness
- Refresh token security and rotation
- Session management vulnerabilities
- Rate limiting on login endpoints
Report any security issues and provide remediation recommendations.
```

### 1.2 SQL Injection Vulnerability Scan
```
Search the entire LSC backend codebase for potential SQL injection vulnerabilities. Look for:
- Raw SQL queries using string concatenation
- Improper use of f-strings in database queries
- Missing parameterized queries
- Dynamic query building without sanitization
Provide a report with file locations and severity ratings.
```

### 1.3 API Authorization Audit
```
Review all API endpoints in backend/app/api/v1/ to ensure proper authorization is implemented. Check that:
- All sensitive endpoints require authentication (get_current_user dependency)
- Role-based access control is correctly applied
- Staff/admin endpoints cannot be accessed by patrons
- Board member endpoints are properly restricted
List any endpoints with missing or incorrect authorization.
```

### 1.4 Sensitive Data Exposure Check
```
Scan the LSC codebase for potential sensitive data exposure issues:
- Check if PII is properly encrypted in production (PII_ENCRYPTION_ENABLED)
- Verify passwords are never logged or returned in responses
- Ensure API keys and secrets are not hardcoded
- Check for sensitive data in error messages
- Verify httpOnly and secure flags on cookies
Provide findings with severity levels.
```

### 1.5 CORS Configuration Review
```
Analyze the CORS configuration in backend/app/main.py and related middleware. Verify:
- CORS_ORIGINS is properly restrictive for production
- Credentials handling is secure
- Allowed methods are minimized appropriately
- Pre-flight request handling is correct
Recommend any security improvements needed for production.
```

### 1.6 Dependency Vulnerability Scan
```
Review backend/requirements.txt and frontend/package.json for known security vulnerabilities:
- Check if any packages have known CVEs
- Identify outdated dependencies that should be updated
- Flag any packages with security advisories
- Verify cryptography libraries are up-to-date
Provide a prioritized list of dependencies to update before go-live.
```

---

## 2. Database & Data Integrity

### 2.1 Database Schema Validation
```
Analyze all SQLAlchemy models in backend/app/models/ and verify:
- All relationships are properly defined with appropriate foreign keys
- Cascading deletes are correctly configured (no orphaned records)
- Indexes are defined on frequently queried columns
- Required fields have NOT NULL constraints
- Appropriate default values are set
Report any schema issues that could cause data integrity problems.
```

### 2.2 Migration Health Check
```
Review the Alembic migrations in backend/alembic/versions/ to ensure:
- All migrations have proper downgrade paths
- No migrations use destructive operations without safeguards
- Migration order is correct with no dependency conflicts
- All models are reflected in migrations
- No pending model changes are unmigrated
Provide a migration health report.
```

### 2.3 Database Connection Pool Analysis
```
Analyze database connection pooling configuration in backend/app/core/database.py:
- Verify pool size settings (20 concurrent, 30 max overflow)
- Check connection timeout settings
- Ensure async connection handling is correct
- Verify connection cleanup on errors
Recommend optimal settings for production load.
```

### 2.4 Data Validation Review
```
Review Pydantic schemas in backend/app/schemas/ to ensure:
- All user inputs are properly validated
- Email/phone formats are validated correctly
- Numeric ranges have appropriate bounds
- String lengths have limits to prevent overflow
- Dates are validated for reasonable ranges
Identify any missing or weak validations.
```

### 2.5 Referential Integrity Check
```
Analyze the database models for referential integrity:
- Check for potential orphaned records scenarios
- Verify cascade behaviors on delete/update
- Identify missing foreign key constraints
- Check for circular dependencies
Provide recommendations for data integrity improvements.
```

---

## 3. API Testing & Validation

### 3.1 API Endpoint Coverage Analysis
```
Analyze all API endpoints in backend/app/api/v1/ and compare against tests in backend/tests/. Generate a report showing:
- Total number of endpoints
- Number of endpoints with test coverage
- Endpoints missing tests (prioritized by criticality)
- Estimated coverage percentage
Recommend which untested endpoints need immediate attention for go-live.
```

### 3.2 API Response Consistency Check
```
Review API endpoints to ensure consistent response formats:
- All endpoints return standard response structures
- Error responses include request_id and appropriate status codes
- Pagination is consistent across list endpoints
- DateTime formats are standardized (ISO 8601)
- Field naming follows consistent conventions (snake_case)
Report any inconsistencies that should be fixed before go-live.
```

### 3.3 API Error Handling Review
```
Analyze error handling across all API endpoints:
- Check for proper HTTPException usage
- Verify appropriate status codes (400 vs 422 vs 500)
- Ensure error messages are informative but not leaky
- Check for unhandled exceptions that could crash the server
- Verify global exception handlers in main.py
List any endpoints with inadequate error handling.
```

### 3.4 API Rate Limiting Verification
```
Review the rate limiting implementation using slowapi:
- Verify rate limits are applied to sensitive endpoints
- Check login endpoint has strict rate limiting
- Ensure rate limit headers are included in responses
- Verify rate limiting works across multiple workers
Report the current rate limits and recommend adjustments for production.
```

### 3.5 API Versioning Check
```
Verify API versioning is correctly implemented:
- All endpoints are under /api/v1/ prefix
- Version is consistent in OpenAPI schema
- No unversioned endpoints exist
- Backward compatibility considerations documented
Confirm API versioning is production-ready.
```

---

## 4. Frontend Quality & Accessibility

### 4.1 Accessibility Audit
```
Analyze frontend components in frontend/src/components/ and frontend/src/pages/ for accessibility compliance:
- Check for proper ARIA labels and roles
- Verify keyboard navigation support
- Ensure color contrast meets WCAG 2.1 AA standards
- Check for alt text on images
- Verify form labels are properly associated
- Check focus management in modals/dialogs
Provide an accessibility report with remediation priorities.
```

### 4.2 TypeScript Type Safety Review
```
Analyze the frontend TypeScript configuration and usage:
- Check for any 'any' types that should be properly typed
- Verify strict mode settings in tsconfig.json
- Look for type assertions that could hide bugs
- Check for missing return types on functions
- Verify API response types match backend schemas
Report type safety issues that could cause runtime errors.
```

### 4.3 React Best Practices Check
```
Review React components for best practices:
- Check for missing useCallback/useMemo on expensive operations
- Verify useEffect dependencies are correct
- Look for potential memory leaks (missing cleanup)
- Check for prop drilling that should use Context
- Verify key props on list items
- Check for inline function definitions causing re-renders
Provide performance and maintainability recommendations.
```

### 4.4 Frontend Error Handling Review
```
Analyze frontend error handling:
- Check for Error Boundaries around critical components
- Verify API error responses are properly handled
- Ensure user-friendly error messages are displayed
- Check for loading states during async operations
- Verify network error handling
Report gaps in error handling coverage.
```

### 4.5 Form Validation Consistency
```
Review all form components in the frontend to ensure:
- Client-side validation matches backend requirements
- Error messages are clear and helpful
- Required fields are properly marked
- Form submission prevents duplicates
- Validation occurs on appropriate events (blur, submit)
List forms that need validation improvements.
```

---

## 5. Performance Analysis

### 5.1 Database Query Optimization
```
Analyze the backend services for database query performance:
- Identify N+1 query patterns
- Check for missing eager loading (joinedload, selectinload)
- Look for queries without proper indexes
- Find large result sets without pagination
- Identify unnecessary queries that could be cached
Provide optimization recommendations with priority levels.
```

### 5.2 API Response Time Analysis
```
Review API endpoints for potential performance bottlenecks:
- Identify endpoints that make multiple database calls
- Check for synchronous operations that could be async
- Look for missing caching opportunities (Redis)
- Find endpoints with heavy computation
- Check for proper database connection management
Recommend performance improvements for slow endpoints.
```

### 5.3 Frontend Bundle Size Analysis
```
Analyze the frontend build configuration and bundle:
- Check Vite configuration for optimal code splitting
- Identify large dependencies that should be lazy loaded
- Look for unused dependencies in package.json
- Check for duplicate dependencies
- Verify tree shaking is working properly
Provide bundle optimization recommendations.
```

### 5.4 Caching Strategy Review
```
Analyze the caching implementation using Redis:
- Check what data is being cached
- Verify cache invalidation is implemented correctly
- Look for missing caching opportunities
- Check cache TTL settings are appropriate
- Verify cache key naming conventions
Recommend caching improvements for production performance.
```

### 5.5 Image and Asset Optimization
```
Review static asset handling:
- Check for unoptimized images
- Verify proper image formats (WebP, AVIF)
- Check for lazy loading implementation
- Verify CDN configuration in production
- Check for proper cache headers on static assets
Provide asset optimization recommendations.
```

---

## 6. Configuration & Environment

### 6.1 Environment Variable Audit
```
Compare .env.example with actual configuration requirements:
- Identify all required environment variables for production
- Check for missing variables that could cause runtime failures
- Verify sensitive defaults are not used in production
- Check for deprecated or unused environment variables
- Verify variable naming conventions are consistent
Create a production environment variable checklist.
```

### 6.2 Feature Flag Review
```
Analyze all feature flags in the codebase:
- List all feature flags (SMS_ENABLED, SIP2_ENABLED, etc.)
- Verify each flag has appropriate production defaults
- Check that feature flags are consistently implemented
- Ensure disabled features fail gracefully
- Document which flags should be enabled for go-live
Provide a feature flag configuration guide for production.
```

### 6.3 Production Configuration Validation
```
Review production configuration files:
- Analyze docker-compose.prod.yml for correct settings
- Verify resource limits are appropriate
- Check health check configurations
- Verify logging configuration for production
- Check Nginx production settings
- Verify SSL/TLS configuration
Report any configuration issues for production deployment.
```

### 6.4 Secrets Management Review
```
Analyze how secrets are managed:
- Verify no secrets are in source control
- Check .gitignore covers all secret files
- Verify SECRET_KEY and JWT_SECRET are properly generated
- Check PII_ENCRYPTION_KEY handling
- Verify database credentials management
- Check third-party API key handling (SendGrid, Twilio, Sentry)
Recommend secrets management improvements.
```

### 6.5 CORS and Security Headers Check
```
Review security headers configuration:
- Verify Content-Security-Policy is properly set
- Check X-Frame-Options, X-Content-Type-Options
- Verify HSTS is configured in production
- Check referrer policy settings
- Verify cookie security settings
Provide a security headers checklist for production.
```

---

## 7. Code Quality & Best Practices

### 7.1 Code Duplication Analysis
```
Scan the codebase for code duplication:
- Identify duplicated logic across services
- Find copy-pasted code that should be refactored
- Look for similar API endpoints that could be consolidated
- Check for duplicated validation logic
- Find repeated error handling patterns
Provide refactoring recommendations with priority.
```

### 7.2 Dead Code Detection
```
Analyze the codebase for dead code:
- Find unused imports in Python and TypeScript
- Identify unused functions and classes
- Look for unreachable code paths
- Find commented-out code that should be removed
- Identify unused API endpoints
List dead code that should be removed before go-live.
```

### 7.3 Logging Consistency Review
```
Review logging implementation across the backend:
- Verify consistent use of structured logging
- Check log levels are appropriate (DEBUG, INFO, WARNING, ERROR)
- Ensure sensitive data is not logged
- Verify request IDs are included in logs
- Check log formatting for production parsing
Recommend logging improvements for production monitoring.
```

### 7.4 Code Style Consistency
```
Check code style consistency:
- Verify Python code follows PEP 8 style
- Check TypeScript follows configured ESLint rules
- Verify consistent naming conventions
- Check for consistent import ordering
- Verify docstring/comment consistency
Report style inconsistencies that should be addressed.
```

### 7.5 Dependency Injection Review
```
Review dependency injection patterns in FastAPI:
- Verify consistent use of Depends()
- Check database session injection is correct
- Verify current_user injection works properly
- Look for tight coupling that should use DI
- Check for missing dependencies
Report DI issues and recommendations.
```

---

## 8. Testing Coverage

### 8.1 Critical Path Test Coverage
```
Analyze test coverage for critical user flows:
- Patron login and authentication flow
- Book checkout and return process
- Hold placement and notification
- Fine calculation and payment
- Staff circulation operations
Identify any critical paths with insufficient test coverage (target 95%+).
```

### 8.2 Unit Test Quality Review
```
Review unit tests in backend/tests/ for quality:
- Check tests are properly isolated
- Verify mocking is used correctly
- Look for flaky tests
- Check assertion quality and coverage
- Verify edge cases are tested
Provide test quality improvement recommendations.
```

### 8.3 Integration Test Coverage
```
Analyze integration test coverage:
- Check API endpoint integration tests
- Verify database integration tests exist
- Check Redis caching integration tests
- Verify external service mock tests
- Look for missing integration scenarios
List integration tests that should be added for go-live.
```

### 8.4 E2E Test Coverage Analysis
```
Review Playwright E2E tests in frontend/e2e/:
- Map E2E tests to user journeys
- Identify untested critical flows
- Check test stability and reliability
- Verify tests cover multiple browsers
- Check accessibility tests in E2E suite
Recommend E2E tests to add before go-live.
```

### 8.5 Test Data Quality Review
```
Analyze test fixtures and data:
- Check test fixtures are comprehensive
- Verify test data covers edge cases
- Look for hard-coded test data that should be generated
- Check for test data isolation
- Verify database cleanup between tests
Recommend test data improvements.
```

---

## 9. Deployment Readiness

### 9.1 Docker Configuration Review
```
Analyze Docker configuration for production readiness:
- Review Dockerfile.prod for both backend and frontend
- Check for security best practices (non-root user, minimal base image)
- Verify multi-stage builds are optimized
- Check health check configurations
- Verify proper layer caching
Provide Docker optimization recommendations.
```

### 9.2 CI/CD Pipeline Validation
```
Review GitHub Actions workflows in .github/workflows/:
- Verify all required checks are in place
- Check test workflows run correctly
- Verify security scans are configured
- Check deployment workflow is correct
- Verify secrets are properly configured
Report CI/CD issues that could affect go-live.
```

### 9.3 Database Migration Strategy
```
Verify database migration strategy for production:
- Check migration can run on production without downtime
- Verify rollback procedures are documented
- Check for migrations that require maintenance windows
- Verify data migration scripts are tested
- Check migration logging and monitoring
Provide migration go-live recommendations.
```

### 9.4 Rollback Procedure Review
```
Analyze rollback capabilities:
- Check if deployments can be rolled back
- Verify database migrations have downgrade paths
- Check for feature flags that enable quick rollback
- Verify backup restoration procedures
- Check for deployment versioning
Document rollback procedures for go-live.
```

### 9.5 Scaling Readiness Assessment
```
Analyze application scaling readiness:
- Check for horizontal scaling capability
- Verify session management works across instances
- Check database connection pooling for multiple instances
- Verify Redis caching works across instances
- Check for race conditions in concurrent operations
Provide scaling recommendations for production load.
```

---

## 10. Documentation Completeness

### 10.1 API Documentation Review
```
Verify API documentation completeness:
- Check OpenAPI/Swagger docs are accurate
- Verify all endpoints are documented
- Check request/response examples
- Verify authentication documentation
- Check error response documentation
List documentation gaps that need to be filled.
```

### 10.2 Deployment Documentation Check
```
Review deployment documentation in docs/operations/:
- Verify installation instructions are complete
- Check troubleshooting guides cover common issues
- Verify monitoring setup is documented
- Check backup procedures are documented
- Verify security configuration is documented
Identify missing operational documentation.
```

### 10.3 User Guide Completeness
```
Review user documentation in docs/guides/:
- Check patron user guide completeness
- Verify staff operation guides
- Check administrator documentation
- Verify troubleshooting guides
- Check feature documentation matches implementation
List user guide gaps for go-live.
```

### 10.4 Code Documentation Review
```
Analyze code documentation:
- Check for missing docstrings on public functions
- Verify complex logic is commented
- Check README files are up-to-date
- Verify architecture documentation matches code
- Check for outdated comments
Provide code documentation recommendations.
```

### 10.5 Runbook Completeness
```
Review operational runbooks:
- Check incident response procedures
- Verify monitoring alert documentation
- Check common issue resolution guides
- Verify maintenance procedures
- Check disaster recovery documentation
Identify missing runbooks for production operations.
```

---

## 11. Feature-Specific Testing

### 11.1 Circulation System Validation
```
Thoroughly test the circulation system:
- Test checkout flow with various scenarios (new patron, existing loans, holds)
- Verify return processing and fine calculation
- Test renewal limits and restrictions
- Check hold queue processing and notifications
- Verify overdue detection and processing
- Test lost item handling
Report any circulation system issues.
```

### 11.2 Authentication Flow Testing
```
Test all authentication scenarios:
- Login with valid credentials
- Login with invalid credentials (lockout behavior)
- Password reset flow
- Token refresh mechanism
- Session timeout handling
- Multi-device login behavior
- Logout and token invalidation
Report authentication issues or edge cases.
```

### 11.3 Learning System Validation
```
Test the learning system functionality:
- Course enrollment and progress tracking
- Quiz taking and scoring
- Certificate generation
- Learning path recommendations
- Accessibility features for neurodivergent users
- Video lesson playback
Report learning system issues.
```

### 11.4 Governance Module Testing
```
Validate board governance features:
- Board member directory display
- Meeting scheduling and notifications
- Agenda creation and publishing
- Meeting minutes recording
- Voting record tracking
- Document management
Report governance module issues.
```

### 11.5 Acquisitions System Validation
```
Test acquisitions workflow:
- Purchase order creation and approval
- Vendor management
- Budget/fund tracking
- Selection list processing
- EDI integration (if enabled)
Report acquisitions system issues.
```

---

## 12. Compliance & Audit

### 12.1 Audit Logging Review
```
Verify audit logging implementation:
- Check what actions are logged
- Verify user identity is captured in logs
- Check timestamp accuracy
- Verify log retention configuration
- Check for audit log tampering protection
- Verify compliance with library privacy requirements
Report audit logging gaps.
```

### 12.2 Data Privacy Compliance
```
Review data privacy implementation:
- Check patron data collection minimization
- Verify reading history privacy controls
- Check data deletion capabilities (right to be forgotten)
- Verify data export capabilities
- Check third-party data sharing controls
- Verify privacy policy alignment
Report privacy compliance issues.
```

### 12.3 Accessibility Compliance Check
```
Verify accessibility compliance:
- Check WCAG 2.1 AA compliance
- Verify screen reader compatibility
- Check keyboard navigation
- Verify color contrast ratios
- Check form accessibility
- Verify video captions/transcripts
Provide accessibility compliance report.
```

### 12.4 Security Compliance Review
```
Check security compliance requirements:
- Verify password policy enforcement
- Check session timeout configuration
- Verify encryption at rest and in transit
- Check access control implementation
- Verify audit trail completeness
- Check vulnerability management
Report security compliance status.
```

### 12.5 Data Retention Review
```
Analyze data retention policies:
- Check checkout history retention
- Verify patron data retention
- Check log retention configuration
- Verify deleted data handling
- Check backup retention
Report data retention policy implementation status.
```

---

## 13. Integration Testing

### 13.1 External Service Integration Review
```
Test all external service integrations:
- SendGrid email integration
- Twilio SMS integration (if enabled)
- Sentry error tracking
- SIP2 self-checkout integration
- Streaming services (Hoopla, Kanopy, OverDrive)
Verify integrations work correctly and fail gracefully.
```

### 13.2 Database Integration Testing
```
Test database integration scenarios:
- Connection pooling under load
- Transaction handling
- Concurrent access patterns
- Connection recovery after failures
- Large query performance
Report database integration issues.
```

### 13.3 Redis Integration Testing
```
Test Redis integration:
- Session storage and retrieval
- Cache hit/miss scenarios
- Rate limiting functionality
- Redis connection recovery
- Cache invalidation
Report Redis integration issues.
```

### 13.4 API Integration Testing
```
Test frontend-backend API integration:
- Verify all API calls work correctly
- Check error handling on API failures
- Verify authentication token handling
- Check file upload functionality
- Verify real-time updates (if applicable)
Report API integration issues.
```

### 13.5 Third-Party Library Integration
```
Verify third-party library integrations:
- pymarc MARC record handling
- reportlab PDF generation
- Project Gutenberg API integration
- All frontend component libraries
Report integration issues or version conflicts.
```

---

## 14. Error Handling & Resilience

### 14.1 Error Recovery Testing
```
Test error recovery scenarios:
- Database connection failure and recovery
- Redis connection failure and recovery
- Network timeout handling
- Invalid input handling
- Concurrent modification conflicts
Verify the system recovers gracefully from errors.
```

### 14.2 Chaos Testing Scenarios
```
Review and run chaos tests from backend/tests/:
- Database connection interruption
- Redis unavailability
- High latency scenarios
- Memory pressure
- Disk space exhaustion
Report system resilience issues.
```

### 14.3 Graceful Degradation Review
```
Check graceful degradation implementation:
- Behavior when Redis is unavailable
- Behavior when external services fail
- Behavior under high load
- Feature flag fallback behavior
- Cache miss handling
Report graceful degradation gaps.
```

### 14.4 Timeout Configuration Review
```
Review timeout configurations:
- Database query timeouts
- External API call timeouts
- Session timeouts
- Connection timeouts
- Request processing timeouts
Verify timeouts are appropriate for production.
```

### 14.5 Circuit Breaker Analysis
```
Analyze circuit breaker patterns:
- Check for circuit breakers on external services
- Verify retry logic with exponential backoff
- Check for thundering herd prevention
- Verify bulkhead patterns where needed
Recommend resilience pattern improvements.
```

---

## 15. Go-Live Checklist Validation

### 15.1 Pre-Launch Security Checklist
```
Run through security checklist:
- [ ] All secrets rotated for production
- [ ] DEBUG mode disabled
- [ ] CORS restricted to production domains
- [ ] HTTPS enforced
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Input validation complete
- [ ] SQL injection prevention verified
- [ ] XSS prevention verified
- [ ] Authentication tested
Provide pass/fail status for each item.
```

### 15.2 Pre-Launch Performance Checklist
```
Verify performance readiness:
- [ ] Database indexes optimized
- [ ] Query performance acceptable
- [ ] Caching configured
- [ ] CDN configured for static assets
- [ ] Connection pooling configured
- [ ] Resource limits set
- [ ] Load testing completed
Provide performance readiness status.
```

### 15.3 Pre-Launch Data Checklist
```
Verify data readiness:
- [ ] Production database configured
- [ ] Migrations tested on production-like data
- [ ] Backup procedures tested
- [ ] Data import/export verified
- [ ] Initial admin user configured
- [ ] Sample data removed
Provide data readiness status.
```

### 15.4 Pre-Launch Monitoring Checklist
```
Verify monitoring readiness:
- [ ] Sentry configured for error tracking
- [ ] Health check endpoints working
- [ ] Log aggregation configured
- [ ] Alerting rules configured
- [ ] Metrics collection enabled
- [ ] Dashboard set up
Provide monitoring readiness status.
```

### 15.5 Final Go-Live Validation
```
Perform final go-live validation:
1. Run all critical path tests
2. Verify production environment configuration
3. Test deployment procedure
4. Verify rollback procedure
5. Check documentation is complete
6. Verify team is ready for support
7. Check communication plan for launch
Provide final go/no-go recommendation with any blocking issues.
```

---

## Quick Start Guide

### Immediate Priority (Run First)
1. `15.1 Pre-Launch Security Checklist` - Security is critical
2. `1.1 Authentication Security Review` - Auth is the gateway
3. `3.1 API Endpoint Coverage Analysis` - Know your test gaps
4. `8.1 Critical Path Test Coverage` - Ensure core flows work

### High Priority (Run Next)
5. `6.1 Environment Variable Audit` - Config issues break production
6. `2.1 Database Schema Validation` - Data integrity is essential
7. `9.1 Docker Configuration Review` - Deployment must work
8. `5.1 Database Query Optimization` - Performance matters

### Medium Priority (Before Go-Live)
9. `4.1 Accessibility Audit` - Legal compliance
10. `12.1 Audit Logging Review` - Operational requirement
11. `10.1 API Documentation Review` - Support readiness
12. `14.1 Error Recovery Testing` - Resilience verification

### Recommended Order for Full Audit
Run sections in order: 1 → 6 → 2 → 3 → 8 → 9 → 4 → 5 → 14 → 11 → 12 → 13 → 10 → 7 → 15

---

## Usage Tips

1. **Copy and paste** any prompt directly into Claude Code
2. **Modify prompts** to focus on specific areas of concern
3. **Combine prompts** for comprehensive analysis (e.g., security + performance)
4. **Run in parallel** - use multiple Claude Code sessions for independent checks
5. **Track progress** - use the TodoWrite tool to track completed checks
6. **Document findings** - save Claude Code outputs for go-live documentation

---

## Session Attribution
https://claude.ai/code/session_01A9pSyDkzkKnN6Zv12zLT7D
