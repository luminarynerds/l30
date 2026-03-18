#!/bin/bash
# ============================================================================
# L30 Library - Production Secrets Generator
# ============================================================================
# Run this script to generate fresh secrets for production deployment.
# NEVER commit the output to version control!
# ============================================================================

echo "=============================================="
echo "L30 Library - Production Secrets Generator"
echo "=============================================="
echo ""
echo "Copy these values to your .env.production file:"
echo ""
echo "# --- GENERATED SECRETS ($(date)) ---"
echo ""

# Generate secrets using Python
python3 << 'EOF'
import secrets
import base64

# Database password
db_pass = secrets.token_urlsafe(24)
print(f"# Database")
print(f"DB_PASSWORD={db_pass}")
print(f"DATABASE_URL=postgresql+asyncpg://lsc:{db_pass}@database:5432/lsc_library")
print()

# Redis password
redis_pass = secrets.token_urlsafe(32)
print(f"# Redis")
print(f"REDIS_PASSWORD={redis_pass}")
print(f"REDIS_URL=redis://:{redis_pass}@redis:6379/0")
print()

# Auth secrets
print(f"# Authentication")
print(f"SECRET_KEY={secrets.token_urlsafe(48)}")
print(f"JWT_SECRET={secrets.token_urlsafe(48)}")
print()

# PII Encryption (Fernet key = 32 bytes base64 encoded)
fernet_key = base64.urlsafe_b64encode(secrets.token_bytes(32)).decode()
print(f"# PII Encryption")
print(f"PII_ENCRYPTION_KEY={fernet_key}")
print()
EOF

echo "# --- END GENERATED SECRETS ---"
echo ""
echo "=============================================="
echo "IMPORTANT SECURITY REMINDERS:"
echo "=============================================="
echo "1. Copy these values to .env.production"
echo "2. NEVER commit .env.production to git"
echo "3. Store a backup of these secrets securely"
echo "4. Rotate secrets periodically (yearly minimum)"
echo "=============================================="
