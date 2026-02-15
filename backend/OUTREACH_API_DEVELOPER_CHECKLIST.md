# Outreach Partners REST API - Developer Checklist

## Pre-Development Setup

- [ ] Clone/access repository
- [ ] Install Python 3.10+
- [ ] Install dependencies: `pip install -r requirements.txt`
- [ ] Configure environment variables
- [ ] Initialize database with migrations
- [ ] Seed demo data (optional)
- [ ] Start development server: `uvicorn app.main:app --reload`

## API Overview

- [ ] Read OUTREACH_API_QUICK_REFERENCE.md (2 min)
- [ ] Skim OUTREACH_API_DOCUMENTATION.md (10 min)
- [ ] Review OUTREACH_API_IMPLEMENTATION_SUMMARY.md (5 min)
- [ ] Explore http://localhost:8000/docs (Swagger UI)
- [ ] Check relevant model definitions in app/models/outreach.py

## Authentication Setup

- [ ] Obtain JWT token for testing
- [ ] Store token in environment variable: `export AUTH_TOKEN=<token>`
- [ ] Test authentication with: `curl -H "Authorization: Bearer $AUTH_TOKEN" http://localhost:8000/api/v1/outreach/partners`
- [ ] Ensure user has staff-level permissions

## Basic Testing

### Partners Endpoint
- [ ] Create partner: `POST /partners`
- [ ] List partners: `GET /partners`
- [ ] Get single partner: `GET /partners/1`
- [ ] Update partner: `PATCH /partners/1`
- [ ] Delete partner: `DELETE /partners/1`
- [ ] Verify soft delete (status changed to "terminated")

### Contacts Endpoint
- [ ] Add contact: `POST /partners/1/contacts`
- [ ] List contacts: `GET /partners/1/contacts`
- [ ] Verify primary contact sorting

### Deposits Endpoint
- [ ] Collect deposit: `POST /deposits`
- [ ] List deposits: `GET /deposits`
- [ ] Refund deposit: `POST /deposits/1/refund`
- [ ] Apply deposit: `POST /deposits/1/apply`
- [ ] Verify balance calculations

### Visits Endpoint
- [ ] Schedule visit: `POST /visits`
- [ ] List visits: `GET /visits`
- [ ] Get visit details: `GET /visits/1`
- [ ] Update visit: `PATCH /visits/1`
- [ ] Complete visit: `POST /visits/1/complete`
- [ ] Cancel visit: `POST /visits/1/cancel`

### Institutional Cards Endpoint
- [ ] Create card: `POST /institutional-cards`
- [ ] List cards: `GET /institutional-cards`
- [ ] Get card details: `GET /institutional-cards/1`
- [ ] Update card: `PATCH /institutional-cards/1`
- [ ] Record checkout: `POST /institutional-cards/1/checkout`
- [ ] List checkouts: `GET /institutional-cards/1/checkouts`

### Bulk Checkouts Endpoint
- [ ] Create checkout: `POST /bulk-checkouts`
- [ ] List checkouts: `GET /bulk-checkouts`
- [ ] Get checkout details: `GET /bulk-checkouts/1`
- [ ] Add items: `POST /bulk-checkouts/1/items`
- [ ] Return item: `POST /bulk-checkouts/1/return`
- [ ] Return all items: `POST /bulk-checkouts/1/return-all`

### Reporting Endpoint
- [ ] Get dashboard: `GET /dashboard`
- [ ] Get monthly statistics: `GET /statistics/monthly`
- [ ] Generate report: `POST /reports/generate`

## Advanced Testing

### Pagination & Filtering
- [ ] Test limit parameter: `GET /partners?limit=10`
- [ ] Test offset parameter: `GET /partners?offset=20`
- [ ] Test status filter: `GET /partners?status=active`
- [ ] Test partner_type filter: `GET /partners?partner_type=school`
- [ ] Test search: `GET /partners?search=Lincoln`
- [ ] Test combined filters: `GET /partners?status=active&partner_type=school&limit=5`

### Validation Testing
- [ ] Test missing required fields (expect 400)
- [ ] Test invalid enum values (expect 400)
- [ ] Test negative amounts (expect 400)
- [ ] Test invalid email format (expect 400)
- [ ] Test string length limits (expect 400)

### Authorization Testing
- [ ] Test without token (expect 401)
- [ ] Test with invalid token (expect 401)
- [ ] Test with non-staff user (expect 403)
- [ ] Test with staff user (expect 200)

### Error Handling
- [ ] Test 404 on non-existent resource
- [ ] Test 400 on validation error
- [ ] Test 403 on permission denied
- [ ] Verify error response includes code and message

## Integration Checklist

### Frontend Integration
- [ ] Review API authentication flow with frontend team
- [ ] Confirm token refresh mechanism
- [ ] Plan error handling strategy
- [ ] Design UI for partner management
- [ ] Design UI for visit scheduling
- [ ] Design UI for deposit tracking
- [ ] Design UI for reporting/analytics

### Backend Integration
- [ ] Verify database migrations are up-to-date
- [ ] Confirm user model supports roles
- [ ] Test with actual database (not in-memory)
- [ ] Verify cascading deletes work correctly
- [ ] Test foreign key constraints

### API Documentation
- [ ] Verify all endpoints have OpenAPI docs
- [ ] Check Swagger UI at /docs
- [ ] Check ReDoc at /redoc
- [ ] Update documentation with any custom changes
- [ ] Document any non-standard behavior

## Deployment Checklist

- [ ] Database migrations applied
- [ ] Environment variables configured
- [ ] API keys/secrets secured
- [ ] CORS properly configured
- [ ] Rate limiting configured (if using Redis)
- [ ] Logging configured
- [ ] Error monitoring configured (e.g., Sentry)
- [ ] Performance monitoring configured
- [ ] Database backups configured
- [ ] API running on correct port (8000)

## Code Review Checklist

- [ ] Code follows PEP 8 style guide
- [ ] Error messages are clear and helpful
- [ ] All endpoints have authentication
- [ ] All endpoints have authorization checks
- [ ] Input validation is comprehensive
- [ ] Database queries are optimized
- [ ] Error handling is consistent
- [ ] Logging is appropriate
- [ ] No hardcoded values/secrets
- [ ] Documentation is complete

## Performance Testing

- [ ] Load test with 100 concurrent requests
- [ ] Test large result sets with pagination
- [ ] Monitor memory usage
- [ ] Check database query performance
- [ ] Verify response times < 500ms (95th percentile)
- [ ] Test with slow network (throttle)

## Security Testing

- [ ] SQL injection attempts fail
- [ ] XSS attempts fail
- [ ] CSRF protection (if applicable)
- [ ] Authentication bypass attempts fail
- [ ] Authorization bypass attempts fail
- [ ] Sensitive data not exposed in errors
- [ ] Passwords/tokens not logged
- [ ] Rate limiting works (if configured)

## Documentation Review

- [ ] OUTREACH_API_QUICK_REFERENCE.md is accurate
- [ ] OUTREACH_API_DOCUMENTATION.md is complete
- [ ] OUTREACH_API_CURL_EXAMPLES.sh works without modification
- [ ] Code comments are clear and helpful
- [ ] README includes API setup instructions

## Testing the Test Suite

- [ ] Run curl examples script
- [ ] Verify all curl commands execute successfully
- [ ] Check response formats match documentation
- [ ] Verify pagination works
- [ ] Verify filtering works
- [ ] Verify error handling works

## Common Tasks

### Create Test Partner
```bash
curl -X POST http://localhost:8000/api/v1/outreach/partners \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -d '{
    "name": "Test Elementary School",
    "partner_type": "school",
    "status": "active",
    "primary_contact_name": "Principal Smith",
    "primary_contact_email": "smith@test.edu"
  }'
```

### Get All Partners
```bash
curl -X GET http://localhost:8000/api/v1/outreach/partners \
  -H "Authorization: Bearer $AUTH_TOKEN"
```

### Check Database Tables
```bash
sqlite3 /opt/lsc/backend/data.db ".tables" | grep outreach
```

### View API Logs
```bash
tail -f /var/log/app.log  # Adjust path as needed
```

## Troubleshooting

| Problem | Solution |
|---|---|
| 401 on all requests | Check AUTH_TOKEN is set: `echo $AUTH_TOKEN` |
| 404 on partners endpoint | Verify URL is correct: `/api/v1/outreach/partners` |
| Database not found | Initialize database with migrations |
| Server won't start | Check port 8000 is not in use: `lsof -i :8000` |
| Import errors | Install dependencies: `pip install -r requirements.txt` |

## Notes

- All endpoints require valid JWT token
- All endpoints require staff-level permissions
- Database tables are automatically created by ORM
- Soft deletes mean records are not actually deleted (status changed)
- Pagination defaults to limit=50, max=200
- All dates must be ISO 8601 format (YYYY-MM-DD)

## Additional Resources

- FastAPI Documentation: https://fastapi.tiangolo.com/
- SQLAlchemy Documentation: https://docs.sqlalchemy.org/
- Pydantic Documentation: https://docs.pydantic.dev/
- API Endpoint Reference: `/opt/lsc/backend/OUTREACH_API_DOCUMENTATION.md`

## Sign-Off

- [ ] All tests passing
- [ ] Documentation complete
- [ ] Code reviewed
- [ ] Ready for production
- [ ] Date: _______________
- [ ] Signed by: _______________

---

For help, consult:
1. OUTREACH_API_QUICK_REFERENCE.md
2. OUTREACH_API_DOCUMENTATION.md
3. http://localhost:8000/docs (Swagger UI)
