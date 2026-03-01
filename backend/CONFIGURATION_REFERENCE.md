# Configuration Reference Guide

## Quick Start

### Copy Template
```bash
cp .env.example .env
```

### Required Changes for .env
1. Set `SECRET_KEY` and `JWT_SECRET` (generate with: `python -c "import secrets; print(secrets.token_urlsafe(32))"`)
2. Set `DATABASE_URL` with your PostgreSQL credentials
3. Configure Z39.50 sources (optional, defaults provided)
4. Configure Ollama URL if using AI features

---

## Z39.50 Copy Cataloging Configuration

### What is Z39.50?
Standard protocol for library catalog searches. Enables searching Library of Congress and OCLC WorldCat.

### Configuration Variables

#### Library of Congress (LOC)
```env
Z3950_LOC_HOST=lx2.loc.gov        # Host address
Z3950_LOC_PORT=210                 # Standard Z39.50 port
Z3950_LOC_DATABASE=LCDB            # Database name (changed from VOYAGER after LC FOLIO migration, July 2025)
```

#### OCLC WorldCat
```env
Z3950_OCLC_HOST=z3950.oclc.org     # Host address
Z3950_OCLC_PORT=210                # Standard Z39.50 port
Z3950_OCLC_DATABASE=OLUCWorldCat   # Database name
Z3950_OCLC_REQUIRES_AUTH=true      # Requires subscription
```

### Alternative: JSON Configuration
For advanced deployments with custom sources:
```env
Z3950_SOURCES_JSON={"loc":{"name":"Library of Congress","host":"lx2.loc.gov","port":210,"database":"LCDB","syntax":"USMARC","encoding":"UTF-8"},"custom":{"name":"Custom Source","host":"custom.example.com","port":210,"database":"CUSTOM_DB","syntax":"USMARC","encoding":"UTF-8"}}
```

### API Endpoints
- `GET /api/v1/cataloging/z3950/sources` - List configured sources
- `POST /api/v1/cataloging/z3950/search` - Search for records
- `GET /api/v1/cataloging/z3950/record/{control_number}` - Get record details

---

## Ollama AI Service Configuration

### What is Ollama?
Local LLM (Large Language Model) service for privacy-preserving AI features.

### Installation
```bash
# Visit https://ollama.ai
# Download and install Ollama
# Start service: ollama serve
```

### Configuration
```env
OLLAMA_BASE_URL=http://localhost:11434
```

### For Docker Deployments
```env
OLLAMA_BASE_URL=http://ollama:11434
```

### Common Models
- `llama3.2` - Fast, good for general use
- `llama3.2:13b` - Larger model, better quality
- `mistral` - Fast inference
- `neural-chat` - Optimized for chat

### Pull Models
```bash
ollama pull llama3.2
ollama pull mistral
```

### API Endpoints
- `GET /api/v1/admin/ai/ollama/status` - Check Ollama status
- `POST /api/v1/admin/ai/test-generation` - Test generation
- `POST /api/v1/admin/ai/ollama/pull-model` - Pull new model

---

## All Configuration Variables

### Core Application
```env
DEBUG=false
ENVIRONMENT=production
APP_VERSION=1.0.0
FRONTEND_URL=https://littleschitt.com
```

### Database
```env
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/db_name
DATABASE_REQUIRE_SSL=true
```

### Redis Cache
```env
REDIS_URL=redis://:password@host:6379/0
```

### Authentication
```env
SECRET_KEY=<generated-secret>
JWT_SECRET=<generated-secret>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
```

### Email
```env
SENDGRID_API_KEY=<api-key>
FROM_EMAIL=noreply@example.com
```

### Monitoring
```env
SENTRY_DSN=https://key@org.ingest.sentry.io/project
LOG_LEVEL=INFO
LOG_FORMAT=json
```

### CORS
```env
CORS_ORIGINS=https://example.com,https://www.example.com
```

### Security
```env
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=<fernet-key>
```

### Virus Scanning
```env
VIRUS_SCAN_ENABLED=true
CLAMAV_SOCKET=/var/run/clamav/clamd.sock
CLAMAV_PORT=3310
```

### Scheduling
```env
SCHEDULER_ENABLED=true
OVERDUE_NOTICE_INTERVAL_DAYS=7
HOLD_EXPIRY_DAYS=7
```

---

## Environment-Specific Configurations

### Development
```env
DEBUG=true
ENVIRONMENT=development
DATABASE_REQUIRE_SSL=false
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
PII_ENCRYPTION_ENABLED=false
OLLAMA_BASE_URL=http://localhost:11434
```

### Staging
```env
DEBUG=false
ENVIRONMENT=staging
DATABASE_REQUIRE_SSL=true
CORS_ORIGINS=https://staging.example.com
PII_ENCRYPTION_ENABLED=true
OLLAMA_BASE_URL=http://ollama:11434
```

### Production
```env
DEBUG=false
ENVIRONMENT=production
DATABASE_REQUIRE_SSL=true
CORS_ORIGINS=https://example.com,https://www.example.com
PII_ENCRYPTION_ENABLED=true
SENTRY_DSN=<configured>
SENTRY_ENVIRONMENT=production
OLLAMA_BASE_URL=http://ollama:11434
```

---

## Troubleshooting

### Z39.50 Connection Issues
1. Check host/port connectivity: `telnet lx2.loc.gov 210`
2. Verify environment variables are set: `env | grep Z3950`
3. Check application logs for connection errors
4. Ensure PyZ3950 is installed: `pip install PyZ3950`

### Ollama Connection Issues
1. Verify Ollama is running: `curl http://localhost:11434/api/tags`
2. Check `OLLAMA_BASE_URL` is correct
3. Ensure models are pulled: `ollama list`
4. Check Docker networking for container deployments

### Configuration Not Loading
1. Verify .env file exists in root directory
2. Check environment variables: `env | grep -i variable_name`
3. Restart application to reload configuration
4. Check application logs for parsing errors

---

## Security Best Practices

1. Never commit .env file to version control
2. Use strong, unique values for all secrets
3. Rotate secrets regularly in production
4. Use secrets management system (AWS Secrets Manager, HashiCorp Vault)
5. Limit Z39.50 access to authenticated users
6. Keep Ollama on internal network only
7. Use HTTPS for all production URLs

---

## References

- Z39.50 Protocol: https://www.loc.gov/z3950/
- Library of Congress Z39.50: https://www.loc.gov/z3950/lcserver.html
- OCLC WorldCat: https://www.oclc.org/developer/develop/web-services/worldcat-search-api.en.html
- Ollama: https://ollama.ai
- Pydantic Settings: https://docs.pydantic.dev/latest/concepts/pydantic_settings/
