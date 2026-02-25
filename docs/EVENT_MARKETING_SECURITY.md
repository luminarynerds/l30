# Event Marketing Automation - Security Hardening Guide

Security best practices and implementation guide for production deployment.

## 🔐 Principles

- **Principle of Least Privilege**: Each staff member only sees events they should access
- **Encryption in Transit**: All API communication over HTTPS
- **Encryption at Rest**: Sensitive data encrypted in database
- **Audit Trail**: All actions logged for compliance
- **Rate Limiting**: Prevent abuse and DoS attacks
- **Input Validation**: Sanitize all user inputs

---

## 🛡️ API Security

### 1. Authentication & Authorization

**Current Implementation:**
```python
# backend/app/api/v1/event_marketing.py

def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin role required",
        )
    return current_user
```

**All sensitive endpoints require:**
- Valid JWT token
- Staff or Admin role
- CSRF token (configured in middleware)

### 2. Rate Limiting

**Production Configuration:**
```env
RATE_LIMIT_CAMPAIGNS_PER_MINUTE=30
RATE_LIMIT_EMAILS_PER_HOUR=1000
RATE_LIMIT_API_CALLS_PER_MINUTE=300
```

**Implementation:**
```python
@router.post("/campaigns", ...)
@limiter.limit("20/minute")
async def create_campaign(...):
    ...
```

**Monitoring Rate Limits:**
- Response headers: `X-RateLimit-Remaining`
- Logs track limit violations
- Dashboard alerts on suspicious activity

### 3. Input Validation

**Pydantic Models** validate all inputs:
```python
class EventMarketingCampaignCreate(BaseModel):
    event_id: int
    campaign_name: str = Field(..., min_length=1, max_length=300)
    channels: list[str] = Field(..., min_length=1)

    @field_validator("channels", mode="before")
    @classmethod
    def validate_channels(cls, v: list[str]) -> list[str]:
        valid = {"website", "facebook", "instagram", "nextdoor", ...}
        for ch in v:
            if ch not in valid:
                raise ValueError(f"Invalid channel: {ch}")
        return v
```

**Benefits:**
- Type safety
- Length validation
- Pattern matching
- Custom validators

---

## 🔑 API Key Security

### 1. Credential Storage

**❌ DO NOT:**
```python
# Bad - Keys in code
FACEBOOK_TOKEN = "long_token_string"
```

**✅ DO:**
```python
# Good - Keys in environment
FACEBOOK_TOKEN = os.getenv("FACEBOOK_TOKEN")
```

### 2. Encryption at Rest

**Configuration:**
```env
ENCRYPT_API_KEYS=true
ENCRYPTION_KEY=your_strong_encryption_key
```

**Implementation:**
```python
from cryptography.fernet import Fernet

def encrypt_api_key(key: str) -> str:
    cipher = Fernet(os.getenv("ENCRYPTION_KEY").encode())
    return cipher.encrypt(key.encode()).decode()

def decrypt_api_key(encrypted_key: str) -> str:
    cipher = Fernet(os.getenv("ENCRYPTION_KEY").encode())
    return cipher.decrypt(encrypted_key.encode()).decode()
```

**Storage:**
```python
class SocialMediaConfig(Base):
    api_key = Column(String(500), nullable=True)  # Encrypted column
    api_secret = Column(String(500), nullable=True)  # Encrypted column
    access_token = Column(String(1000), nullable=True)  # Encrypted column
```

### 3. API Key Rotation

**Schedule:**
- Rotate keys every 90 days
- Rotate immediately if suspected compromise
- Use multiple API keys in rotation

**Process:**
```bash
# 1. Generate new token in social media platform
# 2. Create new config entry (keep old for 7 days)
# 3. Test new token
# 4. Switch active token
# 5. Revoke old token
```

---

## 📧 Email Security

### 1. Email Validation

**Validation:**
```python
from pydantic import EmailStr

class FeedbackSubmitRequest(BaseModel):
    patron_email: EmailStr | None = None  # Validated email format
```

### 2. GDPR/CAN-SPAM Compliance

**Unsubscribe Links (REQUIRED):**
```html
<a href="{{ unsubscribe_url }}">Unsubscribe</a>
```

**Preference Center:**
```html
<a href="{{ preferences_url }}">Manage preferences</a>
```

**List Header (RFC 2369):**
```
List-Unsubscribe: <{{ unsubscribe_url }}>, <mailto:unsubscribe@library.org>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

### 3. Email Content Security

**Configuration:**
```env
EMAIL_SERVICE=sendgrid
FROM_EMAIL=events@yourlibrary.org
REPLY_TO_EMAIL=info@yourlibrary.org
```

**HTML Email Security:**
```python
# Use template rendering, not string concatenation
from jinja2 import Environment, FileSystemLoader

env = Environment(loader=FileSystemLoader('templates'))
template = env.get_template('event_notification_email.html')
html = template.render(
    event_title=event.title,  # Auto-escaped
    description=event.description,  # Auto-escaped
    ...
)
```

---

## 🔗 Social Media Security

### 1. Token Security

**Configuration:**
```env
FACEBOOK_PAGE_ACCESS_TOKEN=xxx_yyzzz
INSTAGRAM_ACCESS_TOKEN=xxx_yyzzz
NEXTDOOR_API_KEY=xxx_yyzzz
```

**Never log tokens:**
```python
# Bad - DO NOT LOG
logger.info(f"Token: {access_token}")

# Good - Mask token
masked_token = f"{access_token[:10]}...{access_token[-4:]}"
logger.info(f"Token: {masked_token}")
```

### 2. API Endpoint Validation

**Verify SSL/TLS:**
```python
import requests

# Good - verifies SSL certificate
response = requests.post(
    "https://graph.facebook.com/v18.0/me/feed",
    verify=True,
    ...
)

# Bad - disabled SSL verification
response = requests.post(
    "https://graph.facebook.com/v18.0/me/feed",
    verify=False,  # DO NOT DO THIS
    ...
)
```

### 3. Rate Limiting Per Platform

**Configuration:**
```env
# Per platform, per hour
FACEBOOK_API_CALLS_PER_HOUR=5000
INSTAGRAM_API_CALLS_PER_HOUR=10000
NEXTDOOR_API_CALLS_PER_HOUR=1000
```

---

## 📝 QR Code Security

### 1. QR Code Validation

**URL Validation:**
```python
from urllib.parse import urlparse, parse_qs

def validate_qr_code_url(url: str) -> bool:
    parsed = urlparse(url)

    # Must be HTTPS
    if parsed.scheme != 'https':
        return False

    # Must be library domain
    if not parsed.netloc.endswith('yourlibrary.org'):
        return False

    # Must have valid tracking token
    params = parse_qs(parsed.query)
    if 'ref' not in params or not params['ref'][0]:
        return False

    return True
```

### 2. QR Code Content Encoding

**Safe Encoding:**
```python
import qrcode
import hashlib

def generate_secure_qr_code(tracking_token: str):
    # Create checksum to prevent tampering
    checksum = hashlib.sha256(
        f"{tracking_token}:{SECRET_KEY}".encode()
    ).hexdigest()[:8]

    url = f"{BASE_URL}/events/register?ref={tracking_token}&hash={checksum}"

    qr = qrcode.QRCode(version=1, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(url)
    qr.make()

    return qr
```

---

## 🔍 Audit & Logging

### 1. Action Logging

**Log all marketing actions:**
```python
import logging

logger = logging.getLogger(__name__)

async def create_campaign(...):
    campaign = await EventMarketingService.create_campaign(...)

    logger.info(
        f"Campaign created",
        extra={
            "campaign_id": campaign.id,
            "event_id": campaign.event_id,
            "created_by": current_user.email,
            "timestamp": datetime.now(timezone.utc),
        }
    )
```

### 2. Sensitive Action Logging

**Track:**
- Campaign creation/updates
- Social media posts
- Email dispatches
- Feedback submissions
- Configuration changes

**Format:**
```
{
  "timestamp": "2026-02-25T10:00:00Z",
  "action": "campaign_created",
  "actor": "staff@library.org",
  "resource": "campaign_1",
  "status": "success",
  "details": {
    "event_id": 5,
    "channels": ["website", "facebook"]
  }
}
```

### 3. Log Retention

**Policy:**
```env
LOG_RETENTION_DAYS=90
LOG_LEVEL=INFO
```

---

## 🌍 GDPR/Privacy Compliance

### 1. Data Minimization

**Collect only necessary data:**
```python
class FeedbackSubmitRequest(BaseModel):
    overall_rating: int  # ✓ Necessary for feedback
    patron_email: EmailStr | None = None  # ⚠️ Optional, anonymization available
    patron_name: str | None = None  # ⚠️ Optional, anonymization available
    is_anonymous: bool = False  # Allow anonymous feedback
```

### 2. Data Retention

**Policy:**
```env
# Automatically delete old feedback
FEEDBACK_RETENTION_DAYS=365

# Anonymize email addresses after campaign ends
ANONYMIZE_EMAIL_AFTER_DAYS=30
```

### 3. Right to be Forgotten

**Implementation:**
```python
async def delete_patron_data(email: str):
    """Delete all personal data for a patron."""
    await db.execute(
        update(EventFeedback)
        .where(EventFeedback.patron_email == email)
        .values(
            patron_email=None,
            patron_name=None,
            is_anonymous=True
        )
    )

    logger.info(f"Patron data deleted: {masked_email}")
```

---

## 🚨 Production Hardening Checklist

- [ ] All API keys in environment variables (not code)
- [ ] HTTPS enforced (no HTTP in production)
- [ ] CORS properly configured (not wildcards)
- [ ] Rate limiting enabled and tuned
- [ ] Database encryption enabled
- [ ] Backups configured (daily minimum)
- [ ] Monitoring/alerting set up
- [ ] Audit logging enabled
- [ ] Staff roles properly configured
- [ ] GDPR/CAN-SPAM compliance verified
- [ ] Security headers enabled
- [ ] SQL injection protection active (parameterized queries)
- [ ] CSRF tokens required for state-changing operations
- [ ] Secrets rotation schedule established
- [ ] Incident response plan documented

---

## 🔒 Security Headers

**Add to nginx/reverse proxy:**
```nginx
add_header X-Content-Type-Options "nosniff";
add_header X-Frame-Options "SAMEORIGIN";
add_header X-XSS-Protection "1; mode=block";
add_header Referrer-Policy "no-referrer";
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()";
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";
```

---

## 📞 Incident Response

If security breach suspected:

1. **Immediate (0-15 min)**
   - Identify affected data
   - Revoke compromised API keys
   - Alert security team

2. **Short term (15 min - 2 hours)**
   - Generate new API tokens
   - Rotate encryption keys
   - Review access logs
   - Check for unauthorized changes

3. **Medium term (2-24 hours)**
   - Notify affected users if needed
   - Document incident
   - File compliance reports if required

4. **Long term (1-7 days)**
   - Post-incident review
   - Update security policies
   - Implement preventive measures

---

## 📚 Additional Resources

- OWASP Top 10: https://owasp.org/Top10/
- GDPR Guidelines: https://gdpr-info.eu/
- CAN-SPAM Act: https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide
- Secure Coding: https://cheatsheetseries.owasp.org/

