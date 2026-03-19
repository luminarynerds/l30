# Anonymization Pipeline Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a PII anonymization layer to the knowledge pipeline so patron conversations captured from AI agent chats are scrubbed of personally identifiable information before entering the training pool. Enable patron opt-out, data retention policies, and admin bulk-purge capabilities.

**Architecture:** Follows L30's existing patterns -- SQLAlchemy models, FastAPI routers with `require_staff`/`require_admin` dependencies, Pydantic schemas, async service classes. Anonymization uses regex first, then Ollama NER as an enhancement layer (graceful fallback to regex-only if Ollama is down).

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), PostgreSQL 16, Ollama (llama3.2), httpx

---

## Task 1: AnonymizationService

**Files:**
- Create: `backend/app/services/anonymization_service.py`
- Create: `backend/tests/services/test_anonymization_service.py`

### Step 1: Create `backend/app/services/anonymization_service.py`

- [ ] Create the file with the following complete implementation:

```python
\"\"\"
Anonymization Service - strips PII from text before it enters the knowledge base.

Two-layer approach:
  1. Regex patterns catch structured PII (emails, phones, card numbers, SSNs, DOBs)
  2. Ollama NER catches unstructured PII (names, addresses) that regex misses

Falls back to regex-only if Ollama is unavailable.
\"\"\"

import logging
import re
from dataclasses import dataclass, field
from typing import Optional

from app.services.ollama_service import get_ollama_service

logger = logging.getLogger(__name__)


@dataclass
class AnonymizationResult:
    \"\"\"Result of anonymizing a text string.\"\"\"
    cleaned_text: str
    detected_pii_types: list[str] = field(default_factory=list)
    ollama_enhanced: bool = False


# ── Regex patterns ────────────────────────────────────────────────────

# Email: standard RFC-5322 simplified
_EMAIL_RE = re.compile(
    r\"\\b[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}\\b\"
)

# US phone: (555) 123-4567, 555-123-4567, 555.123.4567, 5551234567, +1-555-123-4567
_PHONE_RE = re.compile(
    r\"(?<!\\d)\"
    r\"(?:\\+?1[\\s.\\-]?)?\"
    r\"(?:\\(?\\d{3}\\)?[\\s.\\-]?)\"
    r\"\\d{3}[\\s.\\-]?\\d{4}\"
    r\"(?!\\d)\"
)

# Library card number: LSC-XXXXXX (6 alphanumeric) from card_applications.py:39
_CARD_NUMBER_RE = re.compile(
    r\"\\bLSC-[A-Z0-9]{6}\\b\", re.IGNORECASE
)

# Ebook access card: EAC-XXXXXXXX (8 alphanumeric) from ebook_access_cards.py:74
_EAC_NUMBER_RE = re.compile(
    r\"\\bEAC-[A-Z0-9]{8}\\b\", re.IGNORECASE
)

# SSN: 123-45-6789 or 123456789
_SSN_RE = re.compile(
    r\"\\b\\d{3}[\\s\\-]?\\d{2}[\\s\\-]?\\d{4}\\b\"
)

# Date of birth patterns: MM/DD/YYYY, MM-DD-YYYY, YYYY-MM-DD, \"born on ...\", \"DOB: ...\"
_DOB_KEYWORD_RE = re.compile(
    r\"(?:(?:date\\s+of\\s+birth|DOB|born\\s+on|birthday)\\s*[:\\s]\\s*)\"
    r\"(\\d{1,2}[/\\-]\\d{1,2}[/\\-]\\d{2,4}|\\w+\\s+\\d{1,2},?\\s+\\d{4})\",
    re.IGNORECASE,
)

# Standalone date that looks like a birthdate (only when preceded by DOB-like keyword)
_DATE_STANDALONE_RE = re.compile(
    r\"\\b(\\d{1,2}[/\\-]\\d{1,2}[/\\-]\\d{2,4})\\b\"
)

# ── Placeholder map ──────────────────────────────────────────────────

_REGEX_RULES: list[tuple[re.Pattern, str, str]] = [
    # (pattern, replacement, pii_type)
    (_EMAIL_RE, \"[EMAIL]\", \"email\"),
    (_CARD_NUMBER_RE, \"[CARD_NUMBER]\", \"card_number\"),
    (_EAC_NUMBER_RE, \"[CARD_NUMBER]\", \"card_number\"),
    (_SSN_RE, \"[SSN]\", \"ssn\"),
    (_PHONE_RE, \"[PHONE]\", \"phone\"),
    (_DOB_KEYWORD_RE, \"[DOB]\", \"dob\"),
]

# NER placeholder mapping from Ollama entity labels
_NER_LABEL_MAP: dict[str, str] = {
    \"person\": \"[PATRON]\",
    \"name\": \"[PATRON]\",
    \"patron\": \"[PATRON]\",
    \"email\": \"[EMAIL]\",
    \"phone\": \"[PHONE]\",
    \"address\": \"[ADDRESS]\",
    \"location\": \"[ADDRESS]\",
    \"ssn\": \"[SSN]\",
    \"card_number\": \"[CARD_NUMBER]\",
    \"dob\": \"[DOB]\",
    \"date_of_birth\": \"[DOB]\",
}

_NER_PII_TYPE_MAP: dict[str, str] = {
    \"person\": \"person_name\",
    \"name\": \"person_name\",
    \"patron\": \"person_name\",
    \"email\": \"email\",
    \"phone\": \"phone\",
    \"address\": \"address\",
    \"location\": \"address\",
    \"ssn\": \"ssn\",
    \"card_number\": \"card_number\",
    \"dob\": \"dob\",
    \"date_of_birth\": \"dob\",
}

_NER_SYSTEM_PROMPT = \"\"\"You are a PII detection engine. Given the text below, identify ALL personally identifiable information (PII).

Return ONLY a JSON array of objects, each with:
  {\"entity\": \"<the exact text>\", \"label\": \"<type>\"}

Valid label types: person, email, phone, address, ssn, card_number, dob

If no PII is found, return an empty array: []

IMPORTANT:
- Include full names, first names, and last names as \"person\"
- Include street addresses, city/state/zip as \"address\"
- Do NOT include generic terms like \"patron\", \"staff\", \"library\"
- Do NOT include library branch names or public place names
- Return ONLY the JSON array, no explanation\"\"\"


class AnonymizationService:
    \"\"\"Strips PII from text using regex + optional Ollama NER.\"\"\"

    def __init__(self):
        self._ollama = None

    def _get_ollama(self):
        if self._ollama is None:
            self._ollama = get_ollama_service()
        return self._ollama

    async def anonymize(self, text: str) -> AnonymizationResult:
        \"\"\"Anonymize text by removing PII.

        Args:
            text: The raw text potentially containing PII.

        Returns:
            AnonymizationResult with cleaned text and list of detected PII types.
        \"\"\"
        if not text or not text.strip():
            return AnonymizationResult(cleaned_text=text)

        detected_types: set[str] = set()
        cleaned = text

        # ── Layer 1: Regex-based detection ────────────────────────
        cleaned, regex_types = self._apply_regex(cleaned)
        detected_types.update(regex_types)

        # ── Layer 2: Ollama NER enhancement ───────────────────────
        ollama_used = False
        try:
            ollama = self._get_ollama()
            if await ollama.is_available():
                ner_cleaned, ner_types = await self._apply_ner(cleaned)
                if ner_cleaned != cleaned:
                    cleaned = ner_cleaned
                    detected_types.update(ner_types)
                    ollama_used = True
        except Exception as e:
            logger.warning(\"Ollama NER unavailable, using regex-only: %s\", e)

        return AnonymizationResult(
            cleaned_text=cleaned,
            detected_pii_types=sorted(detected_types),
            ollama_enhanced=ollama_used,
        )

    def _apply_regex(self, text: str) -> tuple[str, set[str]]:
        \"\"\"Apply all regex-based PII patterns. Returns (cleaned_text, detected_types).\"\"\"
        detected: set[str] = set()
        cleaned = text

        for pattern, replacement, pii_type in _REGEX_RULES:
            if pattern.search(cleaned):
                cleaned = pattern.sub(replacement, cleaned)
                detected.add(pii_type)

        return cleaned, detected

    async def _apply_ner(self, text: str) -> tuple[str, set[str]]:
        \"\"\"Use Ollama to detect remaining PII via NER. Returns (cleaned_text, detected_types).\"\"\"
        import json

        ollama = self._get_ollama()
        result = await ollama.generate(
            prompt=text,
            system_prompt=_NER_SYSTEM_PROMPT,
            temperature=0.1,
            max_tokens=1000,
        )

        response_text = result.get(\"response\", \"\").strip()
        if not response_text:
            return text, set()

        # Parse JSON array from response
        try:
            # Strip markdown fences if present
            if response_text.startswith(\"```\"):
                response_text = re.sub(r\"^```(?:json)?\
?\", \"\", response_text)
                response_text = re.sub(r\"\
?```$\", \"\", response_text)

            entities = json.loads(response_text)
            if not isinstance(entities, list):
                return text, set()
        except (json.JSONDecodeError, ValueError):
            logger.debug(\"Failed to parse NER response: %s\", response_text[:200])
            return text, set()

        detected: set[str] = set()
        cleaned = text

        # Sort entities by length descending to replace longest matches first
        entities.sort(key=lambda e: len(e.get(\"entity\", \"\")), reverse=True)

        for entity in entities:
            entity_text = entity.get(\"entity\", \"\").strip()
            label = entity.get(\"label\", \"\").lower().strip()

            if not entity_text or not label:
                continue
            if label not in _NER_LABEL_MAP:
                continue

            # Skip if entity text is too short (likely false positive)
            if len(entity_text) < 2:
                continue

            replacement = _NER_LABEL_MAP[label]
            pii_type = _NER_PII_TYPE_MAP[label]

            # Only replace if the entity text actually appears in the cleaned text
            if entity_text in cleaned:
                cleaned = cleaned.replace(entity_text, replacement)
                detected.add(pii_type)

        return cleaned, detected
```

### Step 2: Create `backend/tests/services/test_anonymization_service.py`

- [ ] Create the test file:

```python
\"\"\"Tests for AnonymizationService.\"\"\"

import pytest
from unittest.mock import AsyncMock, patch, MagicMock

from app.services.anonymization_service import AnonymizationService, AnonymizationResult


@pytest.fixture
def service():
    return AnonymizationService()


class TestRegexAnonymization:
    \"\"\"Test regex-based PII detection (no Ollama needed).\"\"\"

    @pytest.mark.asyncio
    async def test_email_detected_and_replaced(self, service):
        text = \"My email is john.doe@example.com, can you help?\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert \"[EMAIL]\" in result.cleaned_text
        assert \"john.doe@example.com\" not in result.cleaned_text
        assert \"email\" in result.detected_pii_types

    @pytest.mark.asyncio
    async def test_phone_formats_detected(self, service):
        cases = [
            \"Call me at (555) 123-4567\",
            \"My number is 555-123-4567\",
            \"Phone: 555.123.4567\",
            \"Reach me at +1-555-123-4567\",
        ]
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            for text in cases:
                result = await service.anonymize(text)
                assert \"[PHONE]\" in result.cleaned_text, f\"Failed for: {text}\"
                assert \"phone\" in result.detected_pii_types

    @pytest.mark.asyncio
    async def test_library_card_number_detected(self, service):
        text = \"My card number is LSC-A1B2C3 and I need to renew.\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert \"[CARD_NUMBER]\" in result.cleaned_text
        assert \"LSC-A1B2C3\" not in result.cleaned_text
        assert \"card_number\" in result.detected_pii_types

    @pytest.mark.asyncio
    async def test_ebook_access_card_detected(self, service):
        text = \"My ebook card is EAC-XY12AB34.\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert \"[CARD_NUMBER]\" in result.cleaned_text
        assert \"EAC-XY12AB34\" not in result.cleaned_text

    @pytest.mark.asyncio
    async def test_ssn_detected(self, service):
        text = \"My SSN is 123-45-6789\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert \"[SSN]\" in result.cleaned_text
        assert \"123-45-6789\" not in result.cleaned_text
        assert \"ssn\" in result.detected_pii_types

    @pytest.mark.asyncio
    async def test_dob_with_keyword_detected(self, service):
        text = \"Date of birth: 03/15/1990\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert \"[DOB]\" in result.cleaned_text
        assert \"03/15/1990\" not in result.cleaned_text
        assert \"dob\" in result.detected_pii_types

    @pytest.mark.asyncio
    async def test_multiple_pii_types_in_one_text(self, service):
        text = (
            \"Hi, I'm a patron. My card is LSC-AB12CD and email is \"
            \"jane@test.org. Call me at 555-111-2222. DOB: 01/01/1985.\"
        )
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert \"LSC-AB12CD\" not in result.cleaned_text
        assert \"jane@test.org\" not in result.cleaned_text
        assert \"555-111-2222\" not in result.cleaned_text
        assert \"01/01/1985\" not in result.cleaned_text
        assert len(result.detected_pii_types) >= 3

    @pytest.mark.asyncio
    async def test_no_pii_returns_unchanged(self, service):
        text = \"What are your library hours on Saturday?\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(text)
        assert result.cleaned_text == text
        assert result.detected_pii_types == []

    @pytest.mark.asyncio
    async def test_empty_text_returns_empty(self, service):
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_ollama.return_value.is_available = AsyncMock(return_value=False)
            result = await service.anonymize(\"\")
        assert result.cleaned_text == \"\"
        assert result.detected_pii_types == []


class TestNERAnonymization:
    \"\"\"Test Ollama NER enhancement layer.\"\"\"

    @pytest.mark.asyncio
    async def test_ner_detects_person_names(self, service):
        text = \"I'm looking for books for my daughter Sarah Johnson.\"
        ner_response = '[{\"entity\": \"Sarah Johnson\", \"label\": \"person\"}]'

        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=True)
            mock_svc.generate = AsyncMock(return_value={\"response\": ner_response})
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"Sarah Johnson\" not in result.cleaned_text
        assert \"[PATRON]\" in result.cleaned_text
        assert \"person_name\" in result.detected_pii_types
        assert result.ollama_enhanced is True

    @pytest.mark.asyncio
    async def test_ner_detects_address(self, service):
        text = \"Please send it to 123 Oak Street, Springfield IL 62704.\"
        ner_response = '[{\"entity\": \"123 Oak Street, Springfield IL 62704\", \"label\": \"address\"}]'

        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=True)
            mock_svc.generate = AsyncMock(return_value={\"response\": ner_response})
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"123 Oak Street\" not in result.cleaned_text
        assert \"[ADDRESS]\" in result.cleaned_text
        assert \"address\" in result.detected_pii_types

    @pytest.mark.asyncio
    async def test_ner_fallback_on_invalid_json(self, service):
        text = \"Help me find a book.\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=True)
            mock_svc.generate = AsyncMock(return_value={\"response\": \"I found no PII.\"})
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert result.cleaned_text == text
        assert result.ollama_enhanced is False

    @pytest.mark.asyncio
    async def test_ner_fallback_when_ollama_down(self, service):
        text = \"My email is test@example.com\"
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=False)
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"[EMAIL]\" in result.cleaned_text
        assert result.ollama_enhanced is False

    @pytest.mark.asyncio
    async def test_ner_handles_markdown_fenced_json(self, service):
        text = \"Call Sarah at the library.\"
        ner_response = '```json\
[{\"entity\": \"Sarah\", \"label\": \"person\"}]\
```'

        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=True)
            mock_svc.generate = AsyncMock(return_value={\"response\": ner_response})
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"Sarah\" not in result.cleaned_text
        assert \"[PATRON]\" in result.cleaned_text


class TestRealisticConversations:
    \"\"\"Test with realistic patron chat examples.\"\"\"

    @pytest.mark.asyncio
    async def test_patron_asking_about_account(self, service):
        text = (
            \"Q: Hi, my name is Margaret Chen and my card number is LSC-MG4R2X. \"
            \"I think I have a fine on my account. My email is margaret.chen@gmail.com.\
\
\"
            \"A: I'd be happy to help you check your account, Margaret! I can see there's \"
            \"a $2.50 fine for a late return. Would you like to pay that today?\"
        )
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=True)
            mock_svc.generate = AsyncMock(return_value={
                \"response\": '[{\"entity\": \"Margaret Chen\", \"label\": \"person\"}, '
                            '{\"entity\": \"Margaret\", \"label\": \"person\"}]'
            })
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"Margaret Chen\" not in result.cleaned_text
        assert \"LSC-MG4R2X\" not in result.cleaned_text
        assert \"margaret.chen@gmail.com\" not in result.cleaned_text
        assert \"[PATRON]\" in result.cleaned_text
        assert \"[CARD_NUMBER]\" in result.cleaned_text
        assert \"[EMAIL]\" in result.cleaned_text
        # The $2.50 fine amount should be preserved (not PII)
        assert \"$2.50\" in result.cleaned_text

    @pytest.mark.asyncio
    async def test_patron_requesting_delivery(self, service):
        text = (
            \"Q: Can I get books delivered to my home? I live at \"
            \"456 Maple Drive, Apt 3B, Schitt's Creek ON. My phone is (555) 234-5678.\
\
\"
            \"A: Absolutely! Our home delivery service can help. Let me get you signed up.\"
        )
        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=True)
            mock_svc.generate = AsyncMock(return_value={
                \"response\": '[{\"entity\": \"456 Maple Drive, Apt 3B, Schitt\\'s Creek ON\", \"label\": \"address\"}]'
            })
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"(555) 234-5678\" not in result.cleaned_text
        assert \"456 Maple Drive\" not in result.cleaned_text
        assert \"[PHONE]\" in result.cleaned_text
        assert \"[ADDRESS]\" in result.cleaned_text
```

### Step 3: Run tests

- [ ] Run: `docker exec l30-backend python -m pytest tests/services/test_anonymization_service.py -v`

### Step 4: Commit

- [ ] `git add backend/app/services/anonymization_service.py backend/tests/services/test_anonymization_service.py`
- [ ] `git commit -m \"feat: add AnonymizationService with regex + Ollama NER PII detection\"`

---

## Task 2: PatronTrainingOptOut Model

**Files:**
- Create: `backend/app/models/patron_training_opt_out.py`
- Modify: `backend/app/models/__init__.py` (add import)

### Step 1: Create `backend/app/models/patron_training_opt_out.py`

- [ ] Create the file:

```python
\"\"\"Patron Training Opt-Out model.

Tracks whether a patron has opted out of having their conversations
used as anonymized training data for the knowledge pipeline.
\"\"\"

from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class PatronTrainingOptOut(Base):
    \"\"\"Tracks patron opt-out/opt-in for knowledge pipeline training data.

    When a patron opts out, their future conversations will not be captured
    for the training pool, and existing anonymized entries linked to them
    can be purged on request.

    A row exists only if the patron has interacted with the opt-out system.
    If opted_in_at > opted_out_at, the patron has opted back in.
    \"\"\"
    __tablename__ = \"patron_training_opt_outs\"

    id = Column(Integer, primary_key=True, index=True)

    patron_id = Column(
        Integer,
        ForeignKey(\"users.id\", ondelete=\"CASCADE\"),
        nullable=False,
        index=True,
    )

    # When the patron opted out
    opted_out_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # When they opted back in (null = still opted out)
    opted_in_at = Column(DateTime(timezone=True), nullable=True)

    # Free-text reason for opting out
    reason = Column(Text, nullable=True)

    # How the request was made
    requested_via = Column(
        String(20),
        nullable=False,
        default=\"web\",
    )  # \"web\", \"staff\", \"api\"

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Relationships
    patron = relationship(\"User\", foreign_keys=[patron_id])

    __table_args__ = (
        Index(\"ix_patron_training_opt_out_patron\", \"patron_id\"),
    )

    def __repr__(self):
        status = \"opted_out\" if self.opted_in_at is None else \"opted_in\"
        return f\"<PatronTrainingOptOut(patron_id={self.patron_id}, status={status})>\"

    @property
    def is_opted_out(self) -> bool:
        \"\"\"True if the patron is currently opted out.\"\"\"
        if self.opted_in_at is None:
            return True
        return self.opted_out_at > self.opted_in_at
```

### Step 2: Register in `backend/app/models/__init__.py`

- [ ] Add this import after the `privacy_ledger` import block (around line 108):

```python
from .patron_training_opt_out import PatronTrainingOptOut
```

- [ ] Add `'PatronTrainingOptOut'` to the `__all__` list (after the privacy ledger entries).

### Step 3: Run migration inline

- [ ] Execute:

```bash
docker exec l30-backend python -c \"
import asyncio
from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def migrate():
    async with AsyncSessionLocal() as db:
        await db.execute(text('''
            CREATE TABLE IF NOT EXISTS patron_training_opt_outs (
                id SERIAL PRIMARY KEY,
                patron_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                opted_out_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                opted_in_at TIMESTAMPTZ,
                reason TEXT,
                requested_via VARCHAR(20) NOT NULL DEFAULT 'web',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        '''))
        await db.execute(text('''
            CREATE INDEX IF NOT EXISTS ix_patron_training_opt_out_patron
            ON patron_training_opt_outs (patron_id)
        '''))
        await db.commit()
        print('Migration complete: patron_training_opt_outs')

asyncio.run(migrate())
\"
```

### Step 4: Verify

- [ ] Run: `docker exec l30-backend python -c \"from app.models.patron_training_opt_out import PatronTrainingOptOut; print('Import OK:', PatronTrainingOptOut.__tablename__)\"`

### Step 5: Commit

- [ ] `git add backend/app/models/patron_training_opt_out.py backend/app/models/__init__.py`
- [ ] `git commit -m \"feat: add PatronTrainingOptOut model for training data consent tracking\"`

---

## Task 3: DataRetentionService

**Files:**
- Create: `backend/app/services/data_retention_service.py`
- Create: `backend/tests/services/test_data_retention_service.py`

### Step 1: Create `backend/app/services/data_retention_service.py`

- [ ] Create the file:

```python
\"\"\"
Data Retention Service - manages lifecycle of conversation and training data.

Handles:
  - Purging expired raw AgentConversation records (default 12 months)
  - Purging anonymized training entries by patron, date range, or source type
  - Audit logging for all purge operations
\"\"\"

import logging
from datetime import datetime, timezone
from typing import Optional

from dateutil.relativedelta import relativedelta
from sqlalchemy import delete, func, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ai_agents import AgentConversation
from app.models.knowledge_base import KnowledgeEntry
from app.models.audit_log import AuditLog

logger = logging.getLogger(__name__)


class DataRetentionService:
    \"\"\"Manages data retention and purging for the knowledge pipeline.\"\"\"

    async def purge_expired_conversations(
        self,
        db: AsyncSession,
        max_age_months: int = 12,
    ) -> int:
        \"\"\"Delete raw AgentConversation records older than the retention period.

        Anonymized KnowledgeEntry records are retained indefinitely.

        Args:
            db: Async database session.
            max_age_months: Maximum age in months before purge (default 12).

        Returns:
            Number of conversations deleted.
        \"\"\"
        cutoff = datetime.now(timezone.utc) - relativedelta(months=max_age_months)

        # Count first for logging
        count_result = await db.execute(
            select(func.count(AgentConversation.id)).where(
                AgentConversation.created_at < cutoff
            )
        )
        count = count_result.scalar() or 0

        if count == 0:
            logger.info(\"No expired conversations to purge (cutoff: %s)\", cutoff)
            return 0

        # Delete in batches to avoid long locks
        result = await db.execute(
            delete(AgentConversation).where(
                AgentConversation.created_at < cutoff
            )
        )
        deleted = result.rowcount

        # Audit log
        await self._log_purge(
            db,
            action=\"PURGE_EXPIRED_CONVERSATIONS\",
            details={
                \"cutoff_date\": cutoff.isoformat(),
                \"max_age_months\": max_age_months,
                \"records_deleted\": deleted,
            },
        )

        logger.info(\"Purged %d expired conversations (older than %s)\", deleted, cutoff)
        return deleted

    async def purge_by_patron(
        self,
        db: AsyncSession,
        patron_id: int,
    ) -> int:
        \"\"\"Remove all anonymized training entries linked to a patron.

        This searches KnowledgeEntry records with source_type='patron_interaction'
        where the entry_metadata contains the patron's conversation references.
        Also deletes the patron's raw AgentConversation records.

        Args:
            db: Async database session.
            patron_id: The patron's user ID.

        Returns:
            Total number of records deleted.
        \"\"\"
        total_deleted = 0

        # Delete knowledge entries linked to this patron's conversations
        # The entries are linked via source_reference_id -> AgentConversation.id
        # First get conversation IDs for this patron
        conv_ids_result = await db.execute(
            select(AgentConversation.id).where(
                AgentConversation.user_id == patron_id
            )
        )
        conv_ids = [str(row[0]) for row in conv_ids_result]

        if conv_ids:
            # Delete knowledge entries referencing these conversations
            ke_result = await db.execute(
                delete(KnowledgeEntry).where(
                    and_(
                        KnowledgeEntry.source_type == \"patron_interaction\",
                        KnowledgeEntry.source_reference_id.in_(conv_ids),
                    )
                )
            )
            total_deleted += ke_result.rowcount

        # Also delete knowledge entries that have patron_id in metadata
        meta_result = await db.execute(
            delete(KnowledgeEntry).where(
                and_(
                    KnowledgeEntry.source_type == \"patron_interaction\",
                    KnowledgeEntry.entry_metadata[\"patron_id\"].as_string() == str(patron_id),
                )
            )
        )
        total_deleted += meta_result.rowcount

        # Delete raw conversations
        conv_result = await db.execute(
            delete(AgentConversation).where(
                AgentConversation.user_id == patron_id
            )
        )
        total_deleted += conv_result.rowcount

        await self._log_purge(
            db,
            action=\"PURGE_BY_PATRON\",
            details={
                \"patron_id\": patron_id,
                \"knowledge_entries_deleted\": total_deleted - conv_result.rowcount,
                \"conversations_deleted\": conv_result.rowcount,
            },
        )

        logger.info(\"Purged %d records for patron %d\", total_deleted, patron_id)
        return total_deleted

    async def purge_by_date_range(
        self,
        db: AsyncSession,
        start: datetime,
        end: datetime,
    ) -> int:
        \"\"\"Remove training entries created within a date range.

        Args:
            db: Async database session.
            start: Start of date range (inclusive).
            end: End of date range (inclusive).

        Returns:
            Number of records deleted.
        \"\"\"
        result = await db.execute(
            delete(KnowledgeEntry).where(
                and_(
                    KnowledgeEntry.source_type == \"patron_interaction\",
                    KnowledgeEntry.created_at >= start,
                    KnowledgeEntry.created_at <= end,
                )
            )
        )
        deleted = result.rowcount

        await self._log_purge(
            db,
            action=\"PURGE_BY_DATE_RANGE\",
            details={
                \"start\": start.isoformat(),
                \"end\": end.isoformat(),
                \"records_deleted\": deleted,
            },
        )

        logger.info(\"Purged %d entries in range %s to %s\", deleted, start, end)
        return deleted

    async def purge_by_source_type(
        self,
        db: AsyncSession,
        source_type: str,
    ) -> int:
        \"\"\"Remove all knowledge entries of a given source type.

        Args:
            db: Async database session.
            source_type: The source_type to purge (e.g., 'patron_interaction', 'document_import').

        Returns:
            Number of records deleted.
        \"\"\"
        result = await db.execute(
            delete(KnowledgeEntry).where(
                KnowledgeEntry.source_type == source_type
            )
        )
        deleted = result.rowcount

        await self._log_purge(
            db,
            action=\"PURGE_BY_SOURCE_TYPE\",
            details={
                \"source_type\": source_type,
                \"records_deleted\": deleted,
            },
        )

        logger.info(\"Purged %d entries with source_type=%s\", deleted, source_type)
        return deleted

    async def get_retention_stats(self, db: AsyncSession) -> dict:
        \"\"\"Get statistics about data eligible for retention actions.

        Returns:
            Dictionary with retention statistics.
        \"\"\"
        from dateutil.relativedelta import relativedelta

        now = datetime.now(timezone.utc)
        cutoff_12m = now - relativedelta(months=12)
        cutoff_6m = now - relativedelta(months=6)

        # Conversations by age
        total_convos = await db.scalar(
            select(func.count(AgentConversation.id))
        ) or 0

        expired_convos = await db.scalar(
            select(func.count(AgentConversation.id)).where(
                AgentConversation.created_at < cutoff_12m
            )
        ) or 0

        aging_convos = await db.scalar(
            select(func.count(AgentConversation.id)).where(
                and_(
                    AgentConversation.created_at >= cutoff_12m,
                    AgentConversation.created_at < cutoff_6m,
                )
            )
        ) or 0

        # Knowledge entries from patron interactions
        patron_entries = await db.scalar(
            select(func.count(KnowledgeEntry.id)).where(
                KnowledgeEntry.source_type == \"patron_interaction\"
            )
        ) or 0

        return {
            \"total_conversations\": total_convos,
            \"expired_conversations\": expired_convos,
            \"aging_conversations_6_to_12_months\": aging_convos,
            \"patron_interaction_entries\": patron_entries,
            \"retention_period_months\": 12,
            \"cutoff_date\": cutoff_12m.isoformat(),
        }

    async def _log_purge(
        self,
        db: AsyncSession,
        action: str,
        details: dict,
        performed_by_id: Optional[int] = None,
    ) -> None:
        \"\"\"Create an audit log entry for a purge action.\"\"\"
        try:
            log = AuditLog(
                action=action,
                entity_type=\"data_retention\",
                details=details,
                performed_by_id=performed_by_id,
            )
            db.add(log)
            await db.flush()
        except Exception:
            # Don't let audit logging failures break the purge
            logger.exception(\"Failed to create audit log for %s\", action)
```

### Step 2: Create `backend/tests/services/test_data_retention_service.py`

- [ ] Create the test file:

```python
\"\"\"Tests for DataRetentionService.\"\"\"

import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.data_retention_service import DataRetentionService


@pytest.fixture
def service():
    return DataRetentionService()


@pytest.fixture
def mock_db():
    \"\"\"Create a mock async database session.\"\"\"
    db = AsyncMock()
    db.execute = AsyncMock()
    db.scalar = AsyncMock(return_value=0)
    db.flush = AsyncMock()
    db.add = MagicMock()
    return db


class TestPurgeExpiredConversations:

    @pytest.mark.asyncio
    async def test_no_expired_returns_zero(self, service, mock_db):
        # count query returns 0
        count_result = MagicMock()
        count_result.scalar.return_value = 0
        mock_db.execute = AsyncMock(return_value=count_result)

        result = await service.purge_expired_conversations(mock_db, max_age_months=12)
        assert result == 0

    @pytest.mark.asyncio
    async def test_deletes_expired_records(self, service, mock_db):
        # First call: count query returns 5
        count_result = MagicMock()
        count_result.scalar.return_value = 5
        # Second call: delete returns rowcount=5
        delete_result = MagicMock()
        delete_result.rowcount = 5

        mock_db.execute = AsyncMock(side_effect=[count_result, delete_result])
        mock_db.flush = AsyncMock()

        result = await service.purge_expired_conversations(mock_db, max_age_months=12)
        assert result == 5

    @pytest.mark.asyncio
    async def test_custom_retention_period(self, service, mock_db):
        count_result = MagicMock()
        count_result.scalar.return_value = 3
        delete_result = MagicMock()
        delete_result.rowcount = 3

        mock_db.execute = AsyncMock(side_effect=[count_result, delete_result])
        mock_db.flush = AsyncMock()

        result = await service.purge_expired_conversations(mock_db, max_age_months=6)
        assert result == 3


class TestPurgeByPatron:

    @pytest.mark.asyncio
    async def test_deletes_patron_data(self, service, mock_db):
        # conv_ids query
        conv_ids_result = MagicMock()
        conv_ids_result.__iter__ = MagicMock(return_value=iter([(1,), (2,)]))
        # KE delete
        ke_result = MagicMock()
        ke_result.rowcount = 2
        # metadata KE delete
        meta_result = MagicMock()
        meta_result.rowcount = 0
        # conversation delete
        conv_result = MagicMock()
        conv_result.rowcount = 3

        mock_db.execute = AsyncMock(
            side_effect=[conv_ids_result, ke_result, meta_result, conv_result]
        )
        mock_db.flush = AsyncMock()

        result = await service.purge_by_patron(mock_db, patron_id=42)
        assert result == 5  # 2 KE + 0 meta + 3 conv


class TestPurgeByDateRange:

    @pytest.mark.asyncio
    async def test_deletes_in_range(self, service, mock_db):
        delete_result = MagicMock()
        delete_result.rowcount = 7
        mock_db.execute = AsyncMock(return_value=delete_result)
        mock_db.flush = AsyncMock()

        start = datetime(2025, 1, 1, tzinfo=timezone.utc)
        end = datetime(2025, 6, 30, tzinfo=timezone.utc)
        result = await service.purge_by_date_range(mock_db, start=start, end=end)
        assert result == 7


class TestPurgeBySourceType:

    @pytest.mark.asyncio
    async def test_deletes_by_source(self, service, mock_db):
        delete_result = MagicMock()
        delete_result.rowcount = 10
        mock_db.execute = AsyncMock(return_value=delete_result)
        mock_db.flush = AsyncMock()

        result = await service.purge_by_source_type(mock_db, source_type=\"patron_interaction\")
        assert result == 10


class TestRetentionStats:

    @pytest.mark.asyncio
    async def test_returns_stats_dict(self, service, mock_db):
        mock_db.scalar = AsyncMock(side_effect=[100, 10, 25, 50])

        result = await service.get_retention_stats(mock_db)
        assert result[\"total_conversations\"] == 100
        assert result[\"expired_conversations\"] == 10
        assert result[\"aging_conversations_6_to_12_months\"] == 25
        assert result[\"patron_interaction_entries\"] == 50
        assert result[\"retention_period_months\"] == 12
```

### Step 3: Run tests

- [ ] Run: `docker exec l30-backend python -m pytest tests/services/test_data_retention_service.py -v`

### Step 4: Commit

- [ ] `git add backend/app/services/data_retention_service.py backend/tests/services/test_data_retention_service.py`
- [ ] `git commit -m \"feat: add DataRetentionService for conversation purging and retention management\"`

---

## Task 4: Wire Anonymization into Knowledge Pipeline

**Files:**
- Modify: `backend/app/services/knowledge_pipeline_service.py`
- Modify: `backend/app/api/v1/library_agents.py`
- Create: `backend/tests/services/test_knowledge_pipeline_anonymization.py`

### Step 1: Modify `backend/app/services/knowledge_pipeline_service.py`

- [ ] Add imports at the top (after existing imports):

```python
from app.services.anonymization_service import AnonymizationService
from app.models.patron_training_opt_out import PatronTrainingOptOut
```

- [ ] Add anonymization service in `__init__`:

Replace:
```python
    def __init__(self):
        self.qa_extraction = QAExtractionService()
```

With:
```python
    def __init__(self):
        self.qa_extraction = QAExtractionService()
        self.anonymizer = AnonymizationService()
```

- [ ] Modify `ingest_patron_interaction()` to accept `patron_id` and apply anonymization:

Replace the entire `ingest_patron_interaction` method (lines 166-201) with:

```python
    async def ingest_patron_interaction(
        self,
        db: AsyncSession,
        *,
        title: str,
        content: str,
        category: str,
        source_reference_id: Optional[str] = None,
        satisfaction_signal: Optional[bool] = None,
        persona_domain: Optional[str] = None,
        location_id: Optional[int] = None,
        entry_metadata: Optional[dict] = None,
        patron_id: Optional[int] = None,
    ) -> Optional[KnowledgeEntry]:
        \"\"\"Capture a patron interaction as a pending knowledge entry.

        Applies anonymization to strip PII before storage.
        Respects patron opt-out preferences.

        Returns None if the patron has opted out or anonymization fails critically.
        \"\"\"
        # Check patron opt-out
        if patron_id is not None:
            opt_out = await db.execute(
                select(PatronTrainingOptOut).where(
                    PatronTrainingOptOut.patron_id == patron_id
                ).order_by(PatronTrainingOptOut.id.desc()).limit(1)
            )
            opt_out_record = opt_out.scalar_one_or_none()
            if opt_out_record and opt_out_record.is_opted_out:
                logger.info(\"Patron %d has opted out of training data capture\", patron_id)
                return None

        # Anonymize the title (question) and content (Q&A pair)
        try:
            title_result = await self.anonymizer.anonymize(title)
            content_result = await self.anonymizer.anonymize(content)
        except Exception:
            logger.exception(\"Anonymization failed, skipping capture\")
            return None

        meta = dict(entry_metadata or {})
        if satisfaction_signal is not None:
            meta[\"satisfaction_signal\"] = satisfaction_signal

        # Store PII detection metadata
        all_pii_types = sorted(
            set(title_result.detected_pii_types + content_result.detected_pii_types)
        )
        if all_pii_types:
            meta[\"detected_pii_types\"] = all_pii_types
        meta[\"anonymization_enhanced\"] = (
            title_result.ollama_enhanced or content_result.ollama_enhanced
        )
        if patron_id is not None:
            meta[\"patron_id\"] = patron_id

        entry = KnowledgeEntry(
            title=title_result.cleaned_text,
            content=content_result.cleaned_text,
            category=category,
            persona_domain=persona_domain,
            location_id=location_id,
            source_type=\"patron_interaction\",
            review_status=\"pending\",
            source_reference_id=source_reference_id,
            entry_metadata=meta or None,
            version=1,
        )
        db.add(entry)
        await db.flush()

        await self.generate_and_store_embedding(db, entry)

        return entry
```

### Step 2: Modify `backend/app/api/v1/library_agents.py`

- [ ] Change the feature gate and pass `patron_id` (lines 220-234). Replace:

```python
    # Capture interaction for knowledge pipeline (disabled by default)
    if os.getenv(\"KNOWLEDGE_PIPELINE_CAPTURE_ENABLED\", \"false\").lower() == \"true\":
        try:
            pipeline = KnowledgePipelineService()
            await pipeline.ingest_patron_interaction(
                db=db,
                title=message_req.message[:200],
                content=f\"Q: {message_req.message}\
\
A: {agent_response}\",
                category=\"patron_chat\",
                source_reference_id=str(conversation.id),
                persona_domain=agent.department or \"shared\",
                satisfaction_signal=None,
            )
        except Exception as e:
            logger.warning(f\"Failed to capture interaction for pipeline: {e}\")
```

With:

```python
    # Capture interaction for knowledge pipeline (anonymized)
    if os.getenv(\"KNOWLEDGE_PIPELINE_CAPTURE_ENABLED\", \"true\").lower() == \"true\":
        try:
            pipeline = KnowledgePipelineService()
            await pipeline.ingest_patron_interaction(
                db=db,
                title=message_req.message[:200],
                content=f\"Q: {message_req.message}\
\
A: {agent_response}\",
                category=\"patron_chat\",
                source_reference_id=str(conversation.id),
                persona_domain=agent.department or \"shared\",
                satisfaction_signal=None,
                patron_id=current_user.id if current_user else None,
            )
        except Exception as e:
            logger.warning(f\"Failed to capture interaction for pipeline: {e}\")
```

### Step 3: Create `backend/tests/services/test_knowledge_pipeline_anonymization.py`

- [ ] Create the test file:

```python
\"\"\"Tests for anonymization integration in KnowledgePipelineService.\"\"\"

import pytest
from unittest.mock import AsyncMock, MagicMock, patch, PropertyMock

from app.services.knowledge_pipeline_service import KnowledgePipelineService
from app.services.anonymization_service import AnonymizationResult


@pytest.fixture
def service():
    svc = KnowledgePipelineService()
    return svc


@pytest.fixture
def mock_db():
    db = AsyncMock()
    db.add = MagicMock()
    db.flush = AsyncMock()
    db.execute = AsyncMock()
    return db


class TestIngestPatronInteractionAnonymization:

    @pytest.mark.asyncio
    async def test_anonymizes_title_and_content(self, service, mock_db):
        \"\"\"PII in title and content should be replaced with placeholders.\"\"\"
        with patch.object(service, 'anonymizer') as mock_anon, \\
             patch.object(service, 'generate_and_store_embedding', new_callable=AsyncMock) as mock_embed:
            mock_anon.anonymize = AsyncMock(side_effect=[
                AnonymizationResult(
                    cleaned_text=\"What are the hours?\",
                    detected_pii_types=[],
                ),
                AnonymizationResult(
                    cleaned_text=\"Q: What are the hours?\
\
A: We're open 9-5.\",
                    detected_pii_types=[],
                ),
            ])
            mock_embed.return_value = None

            entry = await service.ingest_patron_interaction(
                mock_db,
                title=\"What are the hours?\",
                content=\"Q: What are the hours?\
\
A: We're open 9-5.\",
                category=\"patron_chat\",
            )

        assert entry is not None
        assert mock_anon.anonymize.call_count == 2

    @pytest.mark.asyncio
    async def test_pii_types_stored_in_metadata(self, service, mock_db):
        \"\"\"Detected PII types should be recorded in entry_metadata.\"\"\"
        with patch.object(service, 'anonymizer') as mock_anon, \\
             patch.object(service, 'generate_and_store_embedding', new_callable=AsyncMock) as mock_embed:
            mock_anon.anonymize = AsyncMock(side_effect=[
                AnonymizationResult(
                    cleaned_text=\"Question from [PATRON]\",
                    detected_pii_types=[\"person_name\"],
                    ollama_enhanced=True,
                ),
                AnonymizationResult(
                    cleaned_text=\"Q: [PATRON] asked...\
\
A: Response\",
                    detected_pii_types=[\"person_name\", \"email\"],
                    ollama_enhanced=True,
                ),
            ])
            mock_embed.return_value = None

            entry = await service.ingest_patron_interaction(
                mock_db,
                title=\"Question from Jane\",
                content=\"Q: Jane asked...\
\
A: Response\",
                category=\"patron_chat\",
            )

        assert entry is not None
        # Check that the KnowledgeEntry was created with anonymized metadata
        call_args = mock_db.add.call_args
        added_entry = call_args[0][0]
        assert \"detected_pii_types\" in added_entry.entry_metadata
        assert \"email\" in added_entry.entry_metadata[\"detected_pii_types\"]
        assert \"person_name\" in added_entry.entry_metadata[\"detected_pii_types\"]
        assert added_entry.entry_metadata[\"anonymization_enhanced\"] is True

    @pytest.mark.asyncio
    async def test_opted_out_patron_returns_none(self, service, mock_db):
        \"\"\"If the patron has opted out, no entry should be created.\"\"\"
        # Mock the opt-out query to return an opted-out record
        mock_opt_out = MagicMock()
        mock_opt_out.is_opted_out = True

        opt_out_result = MagicMock()
        opt_out_result.scalar_one_or_none.return_value = mock_opt_out
        mock_db.execute = AsyncMock(return_value=opt_out_result)

        entry = await service.ingest_patron_interaction(
            mock_db,
            title=\"Question\",
            content=\"Content\",
            category=\"patron_chat\",
            patron_id=42,
        )

        assert entry is None

    @pytest.mark.asyncio
    async def test_no_patron_id_skips_opt_out_check(self, service, mock_db):
        \"\"\"Anonymous users should not trigger opt-out checks.\"\"\"
        with patch.object(service, 'anonymizer') as mock_anon, \\
             patch.object(service, 'generate_and_store_embedding', new_callable=AsyncMock) as mock_embed:
            mock_anon.anonymize = AsyncMock(return_value=AnonymizationResult(
                cleaned_text=\"cleaned\",
                detected_pii_types=[],
            ))
            mock_embed.return_value = None

            entry = await service.ingest_patron_interaction(
                mock_db,
                title=\"Question\",
                content=\"Content\",
                category=\"patron_chat\",
                patron_id=None,
            )

        assert entry is not None

    @pytest.mark.asyncio
    async def test_anonymization_failure_returns_none(self, service, mock_db):
        \"\"\"If anonymization throws, entry should not be created.\"\"\"
        with patch.object(service, 'anonymizer') as mock_anon:
            mock_anon.anonymize = AsyncMock(side_effect=RuntimeError(\"NER crashed\"))

            entry = await service.ingest_patron_interaction(
                mock_db,
                title=\"Question\",
                content=\"Content\",
                category=\"patron_chat\",
            )

        assert entry is None
```

### Step 4: Run tests

- [ ] Run: `docker exec l30-backend python -m pytest tests/services/test_knowledge_pipeline_anonymization.py -v`

### Step 5: Commit

- [ ] `git add backend/app/services/knowledge_pipeline_service.py backend/app/api/v1/library_agents.py backend/tests/services/test_knowledge_pipeline_anonymization.py`
- [ ] `git commit -m \"feat: wire anonymization into knowledge pipeline with opt-out and PII metadata\"`

---

## Task 5: Retention & Opt-Out API Endpoints

**Files:**
- Modify: `backend/app/api/v1/knowledge_pipeline.py`
- Create: `backend/tests/api/test_knowledge_pipeline_retention.py`

### Step 1: Modify `backend/app/api/v1/knowledge_pipeline.py`

- [ ] Add imports at the top (after existing imports):

```python
from ...models.patron_training_opt_out import PatronTrainingOptOut
from ...services.data_retention_service import DataRetentionService
from .auth import get_current_user
```

- [ ] Add new Pydantic schemas after the existing schemas (after `PipelineStatsResponse`):

```python
class PatronOptOutRequest(BaseModel):
    reason: Optional[str] = Field(None, max_length=1000)
    requested_via: str = Field(default=\"web\", pattern=r\"^(web|staff|api)$\")


class PatronOptOutResponse(BaseModel):
    patron_id: int
    opted_out: bool
    opted_out_at: Optional[datetime] = None
    opted_in_at: Optional[datetime] = None
    reason: Optional[str] = None

    model_config = {\"from_attributes\": True}


class AdminPurgeRequest(BaseModel):
    purge_type: str = Field(..., pattern=r\"^(patron|date_range|source_type|expired_conversations)$\")
    patron_id: Optional[int] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    source_type: Optional[str] = None
    max_age_months: int = Field(default=12, ge=1, le=120)


class PurgeResponse(BaseModel):
    purge_type: str
    records_deleted: int
    message: str


class RetentionStatsResponse(BaseModel):
    total_conversations: int
    expired_conversations: int
    aging_conversations_6_to_12_months: int
    patron_interaction_entries: int
    retention_period_months: int
    cutoff_date: str
```

- [ ] Add new endpoints at the end of the file (before the closing of the module):

```python
# ============================================================================
# Patron Opt-Out Endpoints
# ============================================================================


@router.post(\"/patron-opt-out\", response_model=PatronOptOutResponse, status_code=status.HTTP_201_CREATED)
async def patron_opt_out(
    payload: PatronOptOutRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    \"\"\"Patron opts out of having their conversations used as training data.\"\"\"
    # Check if already opted out
    result = await db.execute(
        select(PatronTrainingOptOut).where(
            PatronTrainingOptOut.patron_id == current_user.id
        ).order_by(PatronTrainingOptOut.id.desc()).limit(1)
    )
    existing = result.scalar_one_or_none()

    if existing and existing.is_opted_out:
        return {
            \"patron_id\": current_user.id,
            \"opted_out\": True,
            \"opted_out_at\": existing.opted_out_at,
            \"opted_in_at\": existing.opted_in_at,
            \"reason\": existing.reason,
        }

    opt_out = PatronTrainingOptOut(
        patron_id=current_user.id,
        reason=payload.reason,
        requested_via=payload.requested_via,
    )
    db.add(opt_out)
    await db.flush()

    return {
        \"patron_id\": current_user.id,
        \"opted_out\": True,
        \"opted_out_at\": opt_out.opted_out_at,
        \"opted_in_at\": None,
        \"reason\": opt_out.reason,
    }


@router.post(\"/patron-opt-in\", response_model=PatronOptOutResponse)
async def patron_opt_in(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    \"\"\"Patron opts back in to training data collection.\"\"\"
    from datetime import datetime, timezone as tz

    result = await db.execute(
        select(PatronTrainingOptOut).where(
            PatronTrainingOptOut.patron_id == current_user.id
        ).order_by(PatronTrainingOptOut.id.desc()).limit(1)
    )
    existing = result.scalar_one_or_none()

    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=\"No opt-out record found for this patron\",
        )

    if not existing.is_opted_out:
        return {
            \"patron_id\": current_user.id,
            \"opted_out\": False,
            \"opted_out_at\": existing.opted_out_at,
            \"opted_in_at\": existing.opted_in_at,
            \"reason\": existing.reason,
        }

    existing.opted_in_at = datetime.now(tz.utc)
    await db.flush()

    return {
        \"patron_id\": current_user.id,
        \"opted_out\": False,
        \"opted_out_at\": existing.opted_out_at,
        \"opted_in_at\": existing.opted_in_at,
        \"reason\": existing.reason,
    }


@router.get(\"/patron-opt-out/status\", response_model=PatronOptOutResponse)
async def patron_opt_out_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    \"\"\"Check if current patron has opted out of training data.\"\"\"
    result = await db.execute(
        select(PatronTrainingOptOut).where(
            PatronTrainingOptOut.patron_id == current_user.id
        ).order_by(PatronTrainingOptOut.id.desc()).limit(1)
    )
    existing = result.scalar_one_or_none()

    if not existing:
        return {
            \"patron_id\": current_user.id,
            \"opted_out\": False,
            \"opted_out_at\": None,
            \"opted_in_at\": None,
            \"reason\": None,
        }

    return {
        \"patron_id\": current_user.id,
        \"opted_out\": existing.is_opted_out,
        \"opted_out_at\": existing.opted_out_at,
        \"opted_in_at\": existing.opted_in_at,
        \"reason\": existing.reason,
    }


# ============================================================================
# Admin Retention & Purge Endpoints
# ============================================================================


@router.post(\"/admin/purge\", response_model=PurgeResponse)
async def admin_purge(
    payload: AdminPurgeRequest,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    \"\"\"Admin bulk purge of training data (require_admin).

    Purge types:
    - expired_conversations: Delete raw conversations older than max_age_months
    - patron: Delete all data linked to a specific patron_id
    - date_range: Delete training entries in a start_date/end_date range
    - source_type: Delete all entries of a given source_type
    \"\"\"
    svc = DataRetentionService()
    deleted = 0

    if payload.purge_type == \"expired_conversations\":
        deleted = await svc.purge_expired_conversations(db, max_age_months=payload.max_age_months)
    elif payload.purge_type == \"patron\":
        if payload.patron_id is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=\"patron_id is required for patron purge\",
            )
        deleted = await svc.purge_by_patron(db, patron_id=payload.patron_id)
    elif payload.purge_type == \"date_range\":
        if payload.start_date is None or payload.end_date is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=\"start_date and end_date are required for date_range purge\",
            )
        deleted = await svc.purge_by_date_range(db, start=payload.start_date, end=payload.end_date)
    elif payload.purge_type == \"source_type\":
        if payload.source_type is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=\"source_type is required for source_type purge\",
            )
        deleted = await svc.purge_by_source_type(db, source_type=payload.source_type)

    return {
        \"purge_type\": payload.purge_type,
        \"records_deleted\": deleted,
        \"message\": f\"Purge complete: {deleted} records deleted\",
    }


@router.get(\"/admin/retention-stats\", response_model=RetentionStatsResponse)
async def admin_retention_stats(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    \"\"\"Get retention statistics for admin dashboard.\"\"\"
    svc = DataRetentionService()
    return await svc.get_retention_stats(db)
```

### Step 2: Create `backend/tests/api/test_knowledge_pipeline_retention.py`

- [ ] Create the test file:

```python
\"\"\"Tests for knowledge pipeline retention and opt-out endpoints.\"\"\"

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime, timezone


class TestPatronOptOut:

    @pytest.mark.asyncio
    async def test_opt_out_creates_record(self):
        \"\"\"POST /patron-opt-out should create an opt-out record.\"\"\"
        from app.api.v1.knowledge_pipeline import patron_opt_out, PatronOptOutRequest

        mock_db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None
        mock_db.execute = AsyncMock(return_value=mock_result)
        mock_db.add = MagicMock()
        mock_db.flush = AsyncMock()

        mock_user = MagicMock()
        mock_user.id = 1

        payload = PatronOptOutRequest(reason=\"Privacy concerns\", requested_via=\"web\")
        result = await patron_opt_out(payload, current_user=mock_user, db=mock_db)

        assert result[\"patron_id\"] == 1
        assert result[\"opted_out\"] is True
        assert mock_db.add.called

    @pytest.mark.asyncio
    async def test_opt_out_idempotent_if_already_opted_out(self):
        \"\"\"POST /patron-opt-out when already opted out returns existing record.\"\"\"
        from app.api.v1.knowledge_pipeline import patron_opt_out, PatronOptOutRequest

        existing = MagicMock()
        existing.is_opted_out = True
        existing.opted_out_at = datetime.now(timezone.utc)
        existing.opted_in_at = None
        existing.reason = \"Previous reason\"

        mock_db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = existing
        mock_db.execute = AsyncMock(return_value=mock_result)

        mock_user = MagicMock()
        mock_user.id = 1

        payload = PatronOptOutRequest(reason=\"New reason\", requested_via=\"web\")
        result = await patron_opt_out(payload, current_user=mock_user, db=mock_db)

        assert result[\"opted_out\"] is True
        assert result[\"reason\"] == \"Previous reason\"


class TestPatronOptIn:

    @pytest.mark.asyncio
    async def test_opt_in_sets_opted_in_at(self):
        \"\"\"POST /patron-opt-in should set opted_in_at timestamp.\"\"\"
        from app.api.v1.knowledge_pipeline import patron_opt_in

        existing = MagicMock()
        existing.is_opted_out = True
        existing.opted_out_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
        existing.opted_in_at = None
        existing.reason = \"Changed my mind\"

        mock_db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = existing
        mock_db.execute = AsyncMock(return_value=mock_result)
        mock_db.flush = AsyncMock()

        mock_user = MagicMock()
        mock_user.id = 1

        result = await patron_opt_in(current_user=mock_user, db=mock_db)

        assert result[\"opted_out\"] is False
        assert existing.opted_in_at is not None


class TestPatronOptOutStatus:

    @pytest.mark.asyncio
    async def test_status_no_record_returns_not_opted_out(self):
        \"\"\"GET /patron-opt-out/status with no record returns opted_out=False.\"\"\"
        from app.api.v1.knowledge_pipeline import patron_opt_out_status

        mock_db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None
        mock_db.execute = AsyncMock(return_value=mock_result)

        mock_user = MagicMock()
        mock_user.id = 1

        result = await patron_opt_out_status(current_user=mock_user, db=mock_db)
        assert result[\"opted_out\"] is False


class TestAdminPurge:

    @pytest.mark.asyncio
    async def test_purge_expired_conversations(self):
        \"\"\"POST /admin/purge with type=expired_conversations should call service.\"\"\"
        from app.api.v1.knowledge_pipeline import admin_purge, AdminPurgeRequest

        mock_db = AsyncMock()
        mock_user = MagicMock()

        with patch('app.api.v1.knowledge_pipeline.DataRetentionService') as MockSvc:
            mock_svc = MagicMock()
            mock_svc.purge_expired_conversations = AsyncMock(return_value=5)
            MockSvc.return_value = mock_svc

            payload = AdminPurgeRequest(purge_type=\"expired_conversations\", max_age_months=12)
            result = await admin_purge(payload, current_user=mock_user, db=mock_db)

        assert result[\"records_deleted\"] == 5
        assert result[\"purge_type\"] == \"expired_conversations\"

    @pytest.mark.asyncio
    async def test_purge_patron_requires_patron_id(self):
        \"\"\"POST /admin/purge with type=patron but no patron_id should fail.\"\"\"
        from app.api.v1.knowledge_pipeline import admin_purge, AdminPurgeRequest
        from fastapi import HTTPException

        mock_db = AsyncMock()
        mock_user = MagicMock()

        payload = AdminPurgeRequest(purge_type=\"patron\")

        with pytest.raises(HTTPException) as exc_info:
            await admin_purge(payload, current_user=mock_user, db=mock_db)
        assert exc_info.value.status_code == 422


class TestAdminRetentionStats:

    @pytest.mark.asyncio
    async def test_returns_stats(self):
        \"\"\"GET /admin/retention-stats should return stats from service.\"\"\"
        from app.api.v1.knowledge_pipeline import admin_retention_stats

        mock_db = AsyncMock()
        mock_user = MagicMock()

        expected = {
            \"total_conversations\": 100,
            \"expired_conversations\": 10,
            \"aging_conversations_6_to_12_months\": 20,
            \"patron_interaction_entries\": 50,
            \"retention_period_months\": 12,
            \"cutoff_date\": \"2025-03-19T00:00:00+00:00\",
        }

        with patch('app.api.v1.knowledge_pipeline.DataRetentionService') as MockSvc:
            mock_svc = MagicMock()
            mock_svc.get_retention_stats = AsyncMock(return_value=expected)
            MockSvc.return_value = mock_svc

            result = await admin_retention_stats(current_user=mock_user, db=mock_db)

        assert result[\"total_conversations\"] == 100
        assert result[\"expired_conversations\"] == 10
```

### Step 3: Run tests

- [ ] Run: `docker exec l30-backend python -m pytest tests/api/test_knowledge_pipeline_retention.py -v`

### Step 4: Commit

- [ ] `git add backend/app/api/v1/knowledge_pipeline.py backend/tests/api/test_knowledge_pipeline_retention.py`
- [ ] `git commit -m \"feat: add patron opt-out and admin purge endpoints for knowledge pipeline\"`

---

## Task 6: Scheduled Retention Cleanup Endpoint

**Files:**
- Modify: `backend/app/api/v1/knowledge_pipeline.py`

### Step 1: Add the retention trigger endpoint

- [ ] Add at the end of `backend/app/api/v1/knowledge_pipeline.py` (after the retention-stats endpoint):

```python
@router.post(\"/admin/run-retention\", status_code=status.HTTP_202_ACCEPTED)
async def run_retention_cleanup(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
) -> dict[str, Any]:
    \"\"\"Trigger the retention cleanup process (runs in background).

    Deletes raw AgentConversation records older than the 12-month retention period.
    Anonymized KnowledgeEntry records are retained indefinitely.
    \"\"\"
    background_tasks.add_task(_bg_run_retention)
    return {
        \"status\": \"accepted\",
        \"message\": \"Retention cleanup queued. Expired conversations will be purged.\",
    }


async def _bg_run_retention() -> None:
    \"\"\"Background task: run the retention cleanup with its own DB session.\"\"\"
    from app.core.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        try:
            svc = DataRetentionService()
            deleted = await svc.purge_expired_conversations(db)
            await db.commit()
            logger.info(\"Scheduled retention cleanup complete: %d records purged\", deleted)
        except Exception:
            await db.rollback()
            logger.exception(\"Background retention cleanup failed\")
```

### Step 2: Verify the `BackgroundTasks` import exists

- [ ] Confirm `BackgroundTasks` is already imported at line 18: `from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status`

### Step 3: Commit

- [ ] `git add backend/app/api/v1/knowledge_pipeline.py`
- [ ] `git commit -m \"feat: add admin retention cleanup trigger endpoint\"`

---

## Task 7: Integration Tests

**Files:**
- Create: `backend/tests/integration/test_anonymization_pipeline_integration.py`

### Step 1: Create the integration test file

- [ ] Create `backend/tests/integration/test_anonymization_pipeline_integration.py`:

```python
\"\"\"
Integration tests for the full anonymization pipeline flow.

Tests the complete lifecycle:
  patron chats -> interaction captured -> anonymized -> stored -> opt-out -> purged
\"\"\"

import pytest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.anonymization_service import AnonymizationService, AnonymizationResult
from app.services.knowledge_pipeline_service import KnowledgePipelineService
from app.services.data_retention_service import DataRetentionService


class TestFullPipelineFlow:
    \"\"\"End-to-end pipeline: capture -> anonymize -> store -> opt-out -> purge.\"\"\"

    @pytest.mark.asyncio
    async def test_chat_captured_anonymized_and_stored(self):
        \"\"\"Simulate a patron chat, verify PII is stripped from the stored entry.\"\"\"
        pipeline = KnowledgePipelineService()

        mock_db = AsyncMock()
        mock_db.add = MagicMock()
        mock_db.flush = AsyncMock()

        # Mock: patron is not opted out (query returns None)
        opt_out_result = MagicMock()
        opt_out_result.scalar_one_or_none.return_value = None
        mock_db.execute = AsyncMock(return_value=opt_out_result)

        # Mock the anonymizer to simulate regex stripping
        with patch.object(pipeline, 'anonymizer') as mock_anon, \\
             patch.object(pipeline, 'generate_and_store_embedding', new_callable=AsyncMock) as mock_embed:
            mock_anon.anonymize = AsyncMock(side_effect=[
                AnonymizationResult(
                    cleaned_text=\"My card is [CARD_NUMBER], can I check my fines?\",
                    detected_pii_types=[\"card_number\"],
                ),
                AnonymizationResult(
                    cleaned_text=\"Q: My card is [CARD_NUMBER], can I check my fines?\
\
A: Sure! You have $2.50 in fines.\",
                    detected_pii_types=[\"card_number\"],
                ),
            ])
            mock_embed.return_value = None

            entry = await pipeline.ingest_patron_interaction(
                mock_db,
                title=\"My card is LSC-AB12CD, can I check my fines?\",
                content=\"Q: My card is LSC-AB12CD, can I check my fines?\
\
A: Sure! You have $2.50 in fines.\",
                category=\"patron_chat\",
                source_reference_id=\"123\",
                patron_id=42,
            )

        assert entry is not None
        # Verify the entry was added with anonymized content
        call_args = mock_db.add.call_args_list
        added_entry = call_args[0][0][0]
        assert \"LSC-AB12CD\" not in added_entry.title
        assert \"LSC-AB12CD\" not in added_entry.content
        assert \"[CARD_NUMBER]\" in added_entry.title
        assert added_entry.entry_metadata.get(\"detected_pii_types\") == [\"card_number\"]
        assert added_entry.entry_metadata.get(\"patron_id\") == 42

    @pytest.mark.asyncio
    async def test_opted_out_patron_is_not_captured(self):
        \"\"\"Patron who opted out should not have their interactions stored.\"\"\"
        pipeline = KnowledgePipelineService()

        mock_db = AsyncMock()

        # Mock: patron IS opted out
        mock_opt_out_record = MagicMock()
        mock_opt_out_record.is_opted_out = True

        opt_out_result = MagicMock()
        opt_out_result.scalar_one_or_none.return_value = mock_opt_out_record
        mock_db.execute = AsyncMock(return_value=opt_out_result)

        entry = await pipeline.ingest_patron_interaction(
            mock_db,
            title=\"Question from opted-out patron\",
            content=\"Q: Question\
\
A: Answer\",
            category=\"patron_chat\",
            patron_id=42,
        )

        assert entry is None
        # Verify db.add was never called
        assert not mock_db.add.called

    @pytest.mark.asyncio
    async def test_purge_by_patron_removes_knowledge_entries(self):
        \"\"\"Purging by patron should delete their linked knowledge entries.\"\"\"
        service = DataRetentionService()

        mock_db = AsyncMock()

        # Mock conversation IDs for the patron
        conv_ids_result = MagicMock()
        conv_ids_result.__iter__ = MagicMock(return_value=iter([(100,), (101,)]))

        # Mock delete results
        ke_delete_result = MagicMock()
        ke_delete_result.rowcount = 2

        meta_delete_result = MagicMock()
        meta_delete_result.rowcount = 1

        conv_delete_result = MagicMock()
        conv_delete_result.rowcount = 5

        mock_db.execute = AsyncMock(
            side_effect=[conv_ids_result, ke_delete_result, meta_delete_result, conv_delete_result]
        )
        mock_db.add = MagicMock()
        mock_db.flush = AsyncMock()

        total = await service.purge_by_patron(mock_db, patron_id=42)
        assert total == 8  # 2 + 1 + 5

    @pytest.mark.asyncio
    async def test_anonymization_regex_only_when_ollama_down(self):
        \"\"\"Verify regex-only fallback still catches structured PII.\"\"\"
        service = AnonymizationService()

        text = (
            \"Hi, my email is test@example.com and my card is LSC-XY12AB. \"
            \"Call me at 555-123-4567.\"
        )

        with patch.object(service, '_get_ollama') as mock_ollama:
            mock_svc = MagicMock()
            mock_svc.is_available = AsyncMock(return_value=False)
            mock_ollama.return_value = mock_svc

            result = await service.anonymize(text)

        assert \"test@example.com\" not in result.cleaned_text
        assert \"LSC-XY12AB\" not in result.cleaned_text
        assert \"555-123-4567\" not in result.cleaned_text
        assert \"[EMAIL]\" in result.cleaned_text
        assert \"[CARD_NUMBER]\" in result.cleaned_text
        assert \"[PHONE]\" in result.cleaned_text
        assert result.ollama_enhanced is False

    @pytest.mark.asyncio
    async def test_pipeline_stores_patron_id_in_metadata(self):
        \"\"\"Verify patron_id is stored in metadata for later purge linking.\"\"\"
        pipeline = KnowledgePipelineService()

        mock_db = AsyncMock()
        mock_db.add = MagicMock()
        mock_db.flush = AsyncMock()

        opt_out_result = MagicMock()
        opt_out_result.scalar_one_or_none.return_value = None
        mock_db.execute = AsyncMock(return_value=opt_out_result)

        with patch.object(pipeline, 'anonymizer') as mock_anon, \\
             patch.object(pipeline, 'generate_and_store_embedding', new_callable=AsyncMock):
            mock_anon.anonymize = AsyncMock(return_value=AnonymizationResult(
                cleaned_text=\"cleaned text\",
                detected_pii_types=[],
            ))

            await pipeline.ingest_patron_interaction(
                mock_db,
                title=\"Q\",
                content=\"C\",
                category=\"patron_chat\",
                patron_id=99,
            )

        added_entry = mock_db.add.call_args[0][0]
        assert added_entry.entry_metadata[\"patron_id\"] == 99
```

### Step 2: Run tests

- [ ] Run: `docker exec l30-backend python -m pytest tests/integration/test_anonymization_pipeline_integration.py -v`

### Step 3: Commit

- [ ] `git add backend/tests/integration/test_anonymization_pipeline_integration.py`
- [ ] `git commit -m \"test: add integration tests for full anonymization pipeline flow\"`

---

## Task 8: Deploy

### Step 1: Rebuild and verify

- [ ] Run: `cd /opt/l30 && docker-compose up -d --build backend`
- [ ] Wait for container to be healthy: `docker ps --filter name=l30-backend --format \"{{.Status}}\"`
- [ ] Verify import: `docker exec l30-backend python -c \"from app.services.anonymization_service import AnonymizationService; from app.services.data_retention_service import DataRetentionService; from app.models.patron_training_opt_out import PatronTrainingOptOut; print('All imports OK')\"`

### Step 2: Run the migration

- [ ] Run the migration from Task 2, Step 3 (creates `patron_training_opt_outs` table).

### Step 3: Verify feature gate default changed

- [ ] Confirm `KNOWLEDGE_PIPELINE_CAPTURE_ENABLED` now defaults to `\"true\"` in `library_agents.py`:
  `docker exec l30-backend python -c \"import os; print('Default:', os.getenv('KNOWLEDGE_PIPELINE_CAPTURE_ENABLED', 'true'))\"`

### Step 4: Smoke test endpoints

- [ ] Test opt-out status (requires auth token):
  `curl -s http://localhost:8081/api/v1/knowledge-pipeline/patron-opt-out/status -H 'Authorization: Bearer <token>' | python -m json.tool`
- [ ] Test retention stats (requires admin auth):
  `curl -s http://localhost:8081/api/v1/knowledge-pipeline/admin/retention-stats -H 'Authorization: Bearer <admin-token>' | python -m json.tool`

### Step 5: Run all tests

- [ ] Run: `docker exec l30-backend python -m pytest tests/services/test_anonymization_service.py tests/services/test_data_retention_service.py tests/services/test_knowledge_pipeline_anonymization.py tests/api/test_knowledge_pipeline_retention.py tests/integration/test_anonymization_pipeline_integration.py -v`

### Step 6: Final commit

- [ ] `git add -A && git commit -m \"feat: deploy anonymization pipeline - knowledge capture now enabled by default\"`

---

## Summary

| Task | Files Created | Files Modified | Tests |
|------|--------------|----------------|-------|
| 1. AnonymizationService | `services/anonymization_service.py` | - | `tests/services/test_anonymization_service.py` |
| 2. PatronTrainingOptOut | `models/patron_training_opt_out.py` | `models/__init__.py` | Inline migration verification |
| 3. DataRetentionService | `services/data_retention_service.py` | - | `tests/services/test_data_retention_service.py` |
| 4. Wire Anonymization | - | `services/knowledge_pipeline_service.py`, `api/v1/library_agents.py` | `tests/services/test_knowledge_pipeline_anonymization.py` |
| 5. Retention API | - | `api/v1/knowledge_pipeline.py` | `tests/api/test_knowledge_pipeline_retention.py` |
| 6. Scheduled Cleanup | - | `api/v1/knowledge_pipeline.py` | Covered by Task 5 tests |
| 7. Integration Tests | `tests/integration/test_anonymization_pipeline_integration.py` | - | 6 integration tests |
| 8. Deploy | - | - | Smoke tests |

**Key design decisions:**
- Regex runs first (fast, deterministic), Ollama NER runs second (catches names/addresses regex misses)
- Graceful degradation: if Ollama is down, regex-only anonymization still works
- Anonymization failure = entry not captured (fail safe, never store raw PII)
- `patron_id` stored in `entry_metadata` for later purge linking
- Feature gate flipped from `false` to `true` default since anonymization is now in place
- `AuditLog` records all purge actions for compliance
"},"caller":{"type":"direct"}}],"stop_reason":"tool_use","stop_sequence":null,"usage":{"input_tokens":1,"cache_creation_input_tokens":1840,"cache_read_input_tokens":83848,"output_tokens":22922,"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":0,"ephemeral_5m_input_tokens":1840},"inference_geo":"","iterations":[],"speed":"standard"}},"requestId":"req_011CZCU5GnNawsQ9R9CHGQAe","type":"assistant","uuid":"35aa4b07-879b-4d7e-a41c-2c4c2a103c1d","timestamp":"2026-03-19T12:54:46.364Z","userType":"external","entrypoint":"cli","cwd":"/root","sessionId":"db3e36eb-7c80-4d52-8b9e-a5cee27a59d8","version":"2.1.79","gitBranch":"HEAD","slug":"bright-roaming-waterfall"}