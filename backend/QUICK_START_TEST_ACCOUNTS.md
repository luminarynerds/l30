# Quick Start: Test Accounts

## Run in 2 Seconds

```bash
docker exec lsc-backend python /app/scripts/seed_test_accounts.py
```

## Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@library.test | Admin123! |
| Staff | staff@library.test | Staff123! |
| Patron | patron.reader@library.test | Patron123! |
| Patron | patron.active@library.test | Patron123! |

## Login in 30 Seconds

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@library.test", "password": "Admin123!"}'
```

Copy `access_token` from response.

## Use Token

```bash
curl -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  http://localhost:8000/api/v1/users/me
```

## Verify in Database

```bash
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "SELECT email, role, is_active FROM users WHERE email LIKE '%@library.test';"
```

## Delete Test Accounts

```bash
docker exec lsc-database psql -U lsc -d lsc_library \
  -c "DELETE FROM users WHERE email LIKE '%@library.test';"
```

## Need More?

- Full docs: `/opt/lsc/backend/TEST_CREDENTIALS.md`
- Script guide: `/opt/lsc/backend/scripts/SEED_TEST_ACCOUNTS_README.md`
- Implementation: `/opt/lsc/backend/SEED_TEST_ACCOUNTS_SUMMARY.md`

---

*API URL: http://localhost:8000/api/v1*
