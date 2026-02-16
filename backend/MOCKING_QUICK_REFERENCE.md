# External Services Mocking - Quick Reference

## TL;DR

Use these fixtures in tests to mock external services automatically:

```python
@pytest.mark.asyncio
async def test_my_feature(mock_overdrive_httpx, test_db):
    service = OverDriveService()
    service.enabled = True
    service.client_key = "key"
    service.client_secret = "secret"
    service.library_id = "lib123"

    result = await service.search_catalog("book title")
    assert result["totalItems"] > 0  # Mock returns realistic data
```

---

## Available Fixtures

| Fixture | Service | Purpose |
|---------|---------|---------|
| `mock_overdrive_httpx` | OverDrive API | Mocks HTTP calls to OverDrive endpoints |
| `mock_z3950_service` | Z3950 Cataloging | Mocks MARC record searches |
| `mock_sip2_service` | SIP2 Protocol | Mocks materials handling messages |
| `mock_email_service` | Email | Mocks SMTP, captures emails in `sent_emails` |
| `mock_sms_service` | SMS | Mocks SMS sending, captures in `sent_messages` |
| `mock_all_external_services` | All Services | Composite fixture with all mocks |

---

## Quick Examples

### Search OverDrive Catalog
```python
async def test_overdrive_search(mock_overdrive_httpx):
    service = OverDriveService()
    service.enabled = True
    service.client_key = "key"
    service.client_secret = "secret"
    service.library_id = "lib123"

    result = await service.search_catalog("harry potter")
    assert len(result["products"]) > 0
```

### Authenticate Patron
```python
async def test_patron_auth(mock_overdrive_httpx):
    service = OverDriveService()
    service.enabled = True
    service.client_key = "key"
    service.client_secret = "secret"
    service.library_id = "lib123"
    service.website_id = "site123"
    service.ils_name = "LSC"

    token = await service.authenticate_patron("card123", "pin1234")
    assert token["access_token"] is not None
```

### Get Patron Checkouts
```python
async def test_get_checkouts(mock_overdrive_httpx):
    service = OverDriveService()
    # ... configure service ...

    auth = await service.authenticate_patron("card", "pin")
    checkouts = await service.get_patron_checkouts(auth["access_token"])
    assert len(checkouts) > 0
```

### Z3950 ISBN Search
```python
async def test_z3950_search(mock_z3950_service):
    service = Z3950Service()
    service.search_by_isbn = mock_z3950_service.search_by_isbn

    results = await service.search_by_isbn("9780743273565")
    assert results[0]["title"] is not None
```

### SIP2 Message Handling
```python
async def test_sip2(mock_sip2_service, test_db):
    from app.services.sip2.service import SIP2Service, SIP2Session

    service = SIP2Service()
    service.handle_message = mock_sip2_service

    session = SIP2Session("session-id", "kiosk-1", "LSC", True)
    message = "23001...AOLSC|AA12345|"  # Patron status request

    response = await service.handle_message(message, session, test_db)
    assert response.startswith("24")  # Patron status response
```

### Capture Email Notifications
```python
async def test_email_notification(mock_email_service):
    await send_email(
        to="patron@example.com",
        subject="Hold Ready",
        html_content="<p>Your hold is ready</p>"
    )

    assert len(mock_email_service.sent_emails) == 1
    email = mock_email_service.sent_emails[0]
    assert email["to"] == "patron@example.com"
    assert email["subject"] == "Hold Ready"
```

### Capture SMS Messages
```python
async def test_sms_reminder(mock_sms_service):
    await send_sms("+1-555-1234", "Item due tomorrow")

    assert len(mock_sms_service.sent_messages) == 1
    msg = mock_sms_service.sent_messages[0]
    assert msg["phone"] == "+1-555-1234"
```

### Use Multiple Services
```python
async def test_complete_flow(mock_overdrive_httpx, mock_email_service, test_db):
    # Search OverDrive
    service = OverDriveService()
    service.enabled = True
    # ... configure ...
    result = await service.search_catalog("book")

    # Send email
    await send_email("patron@example.com", "Available", "<p>Ready</p>")

    # Verify both worked
    assert result["totalItems"] > 0
    assert len(mock_email_service.sent_emails) > 0
```

---

## Data Returned by Mocks

### OverDrive Search Result
```python
{
    "totalItems": 3,
    "products": [
        {
            "id": "prod-001",
            "title": "Search Result 1",
            "formats": [{"id": "ebook-epub-adobe", "name": "EPUB"}],
            "subjects": ["Fiction"]
        }
    ]
}
```

### OverDrive Availability
```python
{
    "copiesOwned": 10,
    "copiesAvailable": 3,
    "numberOfHolds": 2,
    "estimatedWaitDays": 7
}
```

### OverDrive Patron Token
```python
{
    "access_token": "mock_token_xyz",
    "token_type": "Bearer",
    "expires_in": 3600
}
```

### OverDrive Checkout
```python
{
    "id": "checkout-123",
    "title": "Book Title",
    "formatId": "ebook-epub-adobe",
    "dueDate": "2024-03-01T23:59:59Z"
}
```

### Z3950 MARC Record
```python
{
    "title": "Book Title",
    "author": "Author Name",
    "isbn": "9780743273565",
    "publisher": "Publisher",
    "publication_year": 2024,
    "call_number": "813.54",
    "dewey_decimal": "813.54",
    "subjects": ["Fiction", "Subject"]
}
```

### SIP2 Responses
```python
"24Y          BLY|AA12345|AEDoe, John|"  # Patron status
"121YN|AB67890|AH20240229235959|"        # Checkout
"101YN|AB67890|"                          # Checkin
"98YYYY...|AOLSC|"                        # ACS status
```

---

## Common Patterns

### Test Without Real External Services
All tests using these fixtures will:
- ✅ NOT make real network calls
- ✅ Run 100x faster
- ✅ Never timeout
- ✅ Return consistent data
- ✅ Be suitable for CI/CD environments

### Verify Mock Was Called
```python
async def test_verify_called(mock_overdrive_httpx):
    service = OverDriveService()
    # ... run code ...

    # Mock tracks calls internally
    # Can add assertions about call parameters if needed
```

### Add Custom Response
```python
async def test_custom_response(monkeypatch):
    # For custom behavior, use monkeypatch or MagicMock
    from unittest.mock import AsyncMock

    async def custom_mock(*args, **kwargs):
        return {"custom": "data"}

    monkeypatch.setattr(
        "app.services.overdrive_service.httpx.AsyncClient",
        custom_mock
    )
```

---

## Troubleshooting

### Issue: "fixture 'mock_overdrive_httpx' not found"
**Solution**: Ensure `pytest_plugins = ["tests.fixtures.external_services"]` is in conftest.py

### Issue: Real network calls still happening
**Solution**: Verify patch location matches import location in service code

### Issue: Mock response structure doesn't match expectations
**Solution**: Review `MockOverDriveResponses` class and adjust if needed

### Issue: Test still timing out
**Solution**: Ensure you're using fixture parameter name correctly in test function

---

## Files to Know

- **Fixtures**: `/opt/lsc/backend/tests/fixtures/external_services.py`
- **Examples**: `/opt/lsc/backend/tests/integration/test_external_services_mocked.py`
- **Full Guide**: `/opt/lsc/backend/EXTERNAL_SERVICES_MOCKING_GUIDE.md`
- **Config**: `/opt/lsc/backend/tests/conftest.py`

---

## Test It Locally

```bash
# See available fixtures
pytest tests/ --fixtures | grep mock_

# Run mock tests
pytest tests/integration/test_external_services_mocked.py -v

# Run specific fixture tests
pytest tests/integration/test_external_services_mocked.py::TestOverDriveIntegrationWithMocks -v

# Run all tests with mocks
pytest tests/ -v
```

---

## Bottom Line

1. Add fixture name to test parameters: `mock_overdrive_httpx`
2. Use services normally - they'll use mocked HTTP automatically
3. No real network calls, tests run fast and reliably
4. Verify results match expected structures
5. Done!

See `/opt/lsc/backend/EXTERNAL_SERVICES_MOCKING_GUIDE.md` for detailed documentation.
