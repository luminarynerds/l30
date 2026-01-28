# PII Encryption and Compliance Documentation

## Overview

This document describes the PII (Personally Identifiable Information) encryption implementation in the LSC Library System, which is required for GDPR and CCPA compliance.

## Compliance Requirements

- **GDPR (General Data Protection Regulation)**: Requires encryption of personal data at rest
- **CCPA (California Consumer Privacy Act)**: Requires reasonable security measures to protect personal information
- **COPPA (Children's Online Privacy Protection Act)**: Requires protection of data for users under 13

This system implements field-level encryption for sensitive PII using Fernet (AES-128 with HMAC) symmetric encryption.

## Architecture

### Encryption Implementation

The encryption system is located in `/opt/lsc/backend/app/core/encryption.py` and provides:

- **Encrypt/Decrypt Functions**: `encrypt_pii()` and `decrypt_pii()` functions
- **Transparent Field Access**: `EncryptedPIIField` descriptor for seamless encryption/decryption
- **Key Validation**: Ensures encryption keys are properly configured
- **Graceful Fallback**: Returns plaintext if encryption is not enabled

### Protected Fields

The following fields in the User model are protected PII:

- `phone` - Phone number
- `address` - Physical address
- `date_of_birth` - Date of birth (for age verification)
- `parental_consent_email` - Parent/guardian email address

Additional PII fields across the system can be protected by using the `encrypt_pii()` function or `EncryptedPIIField` descriptor.

## Configuration

### Production Configuration

In production (ENVIRONMENT=production), PII encryption is REQUIRED:

```env
# .env.prod or container environment variables
ENVIRONMENT=production
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=<your-secure-key>
```

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PII_ENCRYPTION_ENABLED` | Yes (prod) | `false` | Enable/disable field-level encryption |
| `PII_ENCRYPTION_KEY` | Yes (if enabled) | "" | Base64-encoded Fernet key |
| `ENVIRONMENT` | Yes | "development" | Set to "production" to enforce encryption |

### Generating a New Encryption Key

Generate a new Fernet encryption key:

```bash
python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

This will output a base64-encoded key like:
```
ja7ajf4KZ9RuciZFTTz3YJnIhtJcV9MmXkybV1twiso=
```

## Production Deployment

### Initial Setup

1. Generate a new encryption key (see above)
2. Store the key in your secrets management system (AWS Secrets Manager, Vault, etc.)
3. Set environment variables:
   - `PII_ENCRYPTION_ENABLED=true`
   - `PII_ENCRYPTION_KEY=<generated-key>`

### Key Management Best Practices

1. **Never commit keys to version control**
   - The generated keys in `.env.prod` are for initial deployment only
   - Use a secrets management system for production

2. **Key Rotation**
   - Rotate encryption keys annually (recommended)
   - When rotating keys:
     1. Generate new key
     2. Keep old key accessible during rotation period
     3. Update application configuration with new key
     4. Run migration to re-encrypt data with new key
     5. After verification, retire old key

3. **Key Storage**
   - Use AWS Secrets Manager, HashiCorp Vault, or similar
   - Restrict access to encryption keys to authorized personnel
   - Enable audit logging for key access

4. **Disaster Recovery**
   - Keep encrypted backups of the encryption key
   - Store backups separately from the application
   - Document key recovery procedures

## Data Handling

### Encryption Behavior

**When Enabled:**
- New PII data is automatically encrypted before storage
- Data is automatically decrypted when retrieved
- Encrypted data is stored as base64-encoded strings in the database

**When Disabled (Development):**
- Data is stored in plaintext
- Functions return data as-is
- Useful for development/testing without cryptographic overhead

### Mixed Data Migration

The system handles gracefully upgrading from plaintext to encrypted data:

```python
from app.core.encryption import decrypt_pii

# This works with both encrypted and plaintext data:
value = decrypt_pii(stored_value)
# Returns decrypted value if encrypted, plaintext if not encrypted
```

### Backup and Recovery

1. **Database Backups**: Include encrypted PII data
2. **Restore Procedure**:
   - Restore database from backup
   - Ensure encryption key is available in environment
   - Application automatically decrypts on data retrieval

## Data Breach Response

If your encryption key is compromised:

1. **Immediate Actions**:
   - Generate new encryption key immediately
   - Rotate the key in production
   - Enable audit logging if not already enabled

2. **Migration**:
   - All existing data encrypted with compromised key needs re-encryption
   - Set new key as PRIMARY_PII_ENCRYPTION_KEY
   - Run migration job to re-encrypt all PII fields
   - Retire compromised key

3. **Compliance Notification**:
   - Follow GDPR/CCPA requirements for breach notification
   - Document all actions taken
   - Update security audit logs

## Testing

### Development Environment

For development, you can disable encryption:

```env
ENVIRONMENT=development
PII_ENCRYPTION_ENABLED=false
```

Data will be stored in plaintext, making debugging easier.

### Testing Encryption

```python
from app.core.encryption import encrypt_pii, decrypt_pii, is_encryption_enabled

# Check if encryption is enabled
if is_encryption_enabled():
    print("Encryption is enabled")

# Test encryption/decryption
plaintext = "555-1234"
encrypted = encrypt_pii(plaintext)
decrypted = decrypt_pii(encrypted)
assert plaintext == decrypted
```

## Compliance Audit

### Verification Checklist

- [ ] Encryption enabled in production (`PII_ENCRYPTION_ENABLED=true`)
- [ ] Encryption key configured (`PII_ENCRYPTION_KEY` set)
- [ ] Key stored in secrets management system
- [ ] Database connections use SSL/TLS
- [ ] Encryption key never appears in logs
- [ ] Access to keys restricted to authorized personnel
- [ ] Regular security audits performed
- [ ] Data breach response plan documented
- [ ] Key rotation schedule established
- [ ] Employee training on PII handling completed

### Audit Logging

The encryption module logs:
- Failed encryption/decryption attempts (ERROR level)
- Decryption of previously unencrypted data (DEBUG level)
- Missing encryption key in production (WARNING level)

Monitor logs for:
```
"COMPLIANCE VIOLATION" - Critical security issues
"Failed to encrypt PII" - Data loss risks
"Failed to decrypt PII" - Data access issues
"PII encryption is enabled but PII_ENCRYPTION_KEY is not set" - Configuration issues
```

## Implementation Details

### Fernet Encryption Specification

- **Algorithm**: AES-128 in CBC mode
- **Authentication**: HMAC using SHA256
- **Key Derivation**: No derivation (key used directly)
- **Format**: URL-safe base64 encoding

### Performance Considerations

- Encryption adds ~1-2ms per field
- Consider impact on write-heavy workloads
- Indexing encrypted fields requires separate implementation
- Consider partial field encryption for large text fields

### Database Column Sizing

Encrypted data is longer than plaintext (approximately 1.33x due to base64 encoding):

- Plaintext phone `"555-1234"` (8 chars)
- Encrypted (approximately 150+ chars)

Current database schema allocates:
- `phone`: VARCHAR(500) - Sufficient for encrypted phone numbers
- `address`: TEXT - Sufficient for encrypted addresses

## Integration Guide

### Using EncryptedPIIField Descriptor

```python
from sqlalchemy import Column, String
from app.core.encryption import EncryptedPIIField
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    # Use underscore prefix for actual storage column
    _phone = Column('phone', String(500))

    # Use descriptor for transparent encryption/decryption
    phone = EncryptedPIIField('_phone')

# Usage:
user.phone = "555-1234"  # Automatically encrypted and stored
print(user.phone)         # Automatically decrypted: "555-1234"
```

### Using Functions Directly

```python
from app.core.encryption import encrypt_pii, decrypt_pii

# Manual encryption
plaintext = "john@example.com"
encrypted = encrypt_pii(plaintext)

# Store encrypted value
user.email_backup = encrypted

# Manual decryption
original = decrypt_pii(user.email_backup)
```

## Troubleshooting

### Common Issues

**Issue**: "COMPLIANCE VIOLATION: PII_ENCRYPTION_ENABLED must be True in production"
- **Solution**: Set `PII_ENCRYPTION_ENABLED=true` in production environment

**Issue**: "COMPLIANCE VIOLATION: PII_ENCRYPTION_KEY must be set in production"
- **Solution**: Generate a key and set `PII_ENCRYPTION_KEY` environment variable

**Issue**: "Failed to decrypt PII (may be unencrypted)"
- **Solution**: This is expected during migration from plaintext to encrypted. Data will be returned as-is.

**Issue**: Application won't start with "The fernet key is invalid"
- **Solution**: Ensure `PII_ENCRYPTION_KEY` is a valid base64-encoded Fernet key

### Debug Mode

Enable detailed logging:

```env
LOG_LEVEL=DEBUG
```

This will log:
- Encryption/decryption operations
- Key initialization
- Fallback to plaintext behavior

## Regulatory References

- **GDPR Article 32**: https://gdpr-info.eu/art-32-gdpr/
- **CCPA Section 1798.100**: https://leginfo.legislature.ca.gov/faces/codes_displayText.xhtml?code=CIV
- **COPPA Rule**: https://www.ftc.gov/business-guidance/privacy-security/coppa

## Support and Maintenance

- Review encryption configuration quarterly
- Rotate encryption keys annually
- Test backup and recovery procedures semi-annually
- Monitor for compliance violations in logs
- Stay updated on regulatory changes

## Questions or Issues

Document any questions or issues in the deployment logs for audit purposes.
