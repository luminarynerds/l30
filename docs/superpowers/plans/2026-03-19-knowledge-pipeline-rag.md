# Knowledge Pipeline (RAG) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable L30 libraries to build and query a unified, versioned, location-aware knowledge base that powers RAG-enhanced AI responses across all personas.

**Architecture:** Extend the existing `knowledge_entries` table with versioning, location scope, expiry, and source tracking. Wire the existing semantic search service (pgvector + nomic-embed-text) into the FAQ chatbot and library agents so they use RAG instead of pattern matching. Add four data ingestion paths: manual entry, patron interaction capture, document import with Q&A extraction, and synthetic generation.

**Tech Stack:** Python/FastAPI, SQLAlchemy (async), pgvector, nomic-embed-text via Ollama, PostgreSQL 16, React/TypeScript frontend

**Spec:** `docs/superpowers/specs/2026-03-19-ai-fine-tuning-pipeline-design.md` (Layer 1)

**Existing infrastructure to build on:**
- `app/models/knowledge_base.py` (532 lines) -- KnowledgeEntry, FAQChatbotConversation, FAQPattern models
- `app/models/embeddings.py` (346 lines) -- TextEmbedding with pgvector HNSW index
- `app/models/library_document.py` (153 lines) -- LibraryDocument, LibraryDocumentChunk
- `app/models/ai_agents.py` (167 lines) -- AgentConversation, AgentKnowledgeBase
- `app/services/semantic_search_service.py` (966 lines) -- embedding generation, hybrid search, RRF fusion
- `app/services/document_processing_service.py` (349 lines) -- PDF extraction, text chunking
- `app/services/faq_chatbot_service.py` (388 lines) -- pattern-only matching (no semantic search)
- `app/services/ollama_service.py` (210 lines) -- LLM chat/generate
- `app/api/v1/knowledge_base.py` (418 lines) -- knowledge CRUD endpoints
- `app/api/v1/faq_chatbot.py` (406 lines) -- chatbot endpoints
- `app/api/v1/semantic_search.py` (605 lines) -- search endpoints
- `app/api/v1/library_documents.py` (228 lines) -- document upload endpoints

**Key finding:** The FAQ chatbot currently uses ONLY string matching (SequenceMatcher). The semantic search infrastructure exists but is NOT wired into the chatbot or library agents. This plan connects them.

---

## File Structure

### New Files
| File | Purpose |
|------|---------|
| `app/models/knowledge_version.py` | KnowledgeVersion model for edit history tracking |
| `app/services/knowledge_pipeline_service.py` | Unified ingestion service coordinating all four data paths |
| `app/services/qa_extraction_service.py` | Extract Q&A pairs from document chunks using Ollama |
| `app/services/synthetic_generation_service.py` | Generate candidate Q&A pairs from existing knowledge |
| `app/services/conflict_detection_service.py` | Flag high-similarity contradictions in same domain |
| `app/api/v1/knowledge_pipeline.py` | API endpoints for the unified pipeline admin |
| `tests/unit/services/test_knowledge_pipeline_service.py` | Unit tests for pipeline service |
| `tests/unit/services/test_qa_extraction_service.py` | Unit tests for Q&A extraction |
| `tests/unit/services/test_conflict_detection_service.py` | Unit tests for conflict detection |
| `tests/integration/test_knowledge_pipeline_integration.py` | Integration tests for full pipeline |

### Modified Files
| File | Changes |
|------|---------|
| `app/models/knowledge_base.py` | Add columns to KnowledgeEntry: source_type, persona_domain, location_id, expires_at, version, review_status, embedding_id |
| `app/models/embeddings.py` | No changes needed -- TextEmbedding already supports entity_type/entity_id pattern |
| `app/services/faq_chatbot_service.py` | Replace SequenceMatcher with semantic search via semantic_search_service |
| `app/api/v1/library_agents.py` | Wire RAG context into agent chat responses |
| `app/api/v1/registry.py` | Register new knowledge_pipeline router |
| `app/services/document_processing_service.py` | Add auto-embed after chunk creation, trigger Q&A extraction |

---

## Task 1: Extend KnowledgeEntry Model

**Files:**
- Modify: `app/models/knowledge_base.py`
- Create: `app/models/knowledge_version.py`
- Create: `tests/unit/models/test_knowledge_entry.py`

- [ ] **Step 1: Write failing test for new KnowledgeEntry fields**

```python
# tests/unit/models/test_knowledge_entry.py
import pytest
from datetime import datetime, timedelta, timezone
from app.models.knowledge_base import KnowledgeEntry


def test_knowledge_entry_has_source_type():
    """KnowledgeEntry must track where the data came from."""
    entry = KnowledgeEntry(
        category="reference",
        title="Library Hours",
        content="We close at 8pm on weekdays.",
        source_type="manual",
    )
    assert entry.source_type == "manual"
    assert entry.source_type in ("manual", "patron_interaction", "document_import", "synthetic")


def test_knowledge_entry_has_persona_domain():
    """KnowledgeEntry must be taggable by persona domain."""
    entry = KnowledgeEntry(
        category="reference",
        title="Test",
        content="Test content",
        persona_domain="reference",
    )
    assert entry.persona_domain == "reference"


def test_knowledge_entry_has_location_scope():
    """KnowledgeEntry can be scoped to a library location or system-wide (None)."""
    entry = KnowledgeEntry(
        category="reference",
        title="Main Branch Hours",
        content="Main branch closes at 9pm.",
        location_id=1,
    )
    assert entry.location_id == 1

    system_wide = KnowledgeEntry(
        category="reference",
        title="System Policy",
        content="All branches follow this policy.",
        location_id=None,
    )
    assert system_wide.location_id is None


def test_knowledge_entry_has_expiry():
    """KnowledgeEntry can have an optional expiration date."""
    future = datetime.now(timezone.utc) + timedelta(days=90)
    entry = KnowledgeEntry(
        category="events",
        title="Summer Reading",
        content="Summer reading program runs June-August.",
        expires_at=future,
    )
    assert entry.expires_at == future


def test_knowledge_entry_has_review_status():
    """KnowledgeEntry tracks review status for quality control."""
    entry = KnowledgeEntry(
        category="reference",
        title="Test",
        content="Test",
        review_status="approved",
    )
    assert entry.review_status in ("pending", "approved", "rejected")
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/models/test_knowledge_entry.py -v`
Expected: FAIL -- missing columns on KnowledgeEntry

- [ ] **Step 3: Add new columns to KnowledgeEntry model**

In `app/models/knowledge_base.py`, add to the `KnowledgeEntry` class:

```python
    # Knowledge pipeline fields
    source_type = Column(String(50), nullable=True, default="manual", index=True)  # manual, patron_interaction, document_import, synthetic
    persona_domain = Column(String(50), nullable=True, index=True)  # reference, youth, digital, outreach, shared
    location_id = Column(Integer, ForeignKey("branches.id"), nullable=True, index=True)  # None = system-wide
    expires_at = Column(DateTime(timezone=True), nullable=True)
    version = Column(Integer, nullable=False, default=1)
    review_status = Column(String(20), nullable=False, default="approved")  # pending, approved, rejected
    embedding_id = Column(Integer, ForeignKey("text_embeddings.id"), nullable=True)
    source_reference_id = Column(String(255), nullable=True)  # FK to source record (conversation_id, document_id, etc.)
```

- [ ] **Step 4: Create KnowledgeVersion model for edit history**

```python
# app/models/knowledge_version.py
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from app.core.database import Base


class KnowledgeVersion(Base):
    __tablename__ = "knowledge_versions"

    id = Column(Integer, primary_key=True, index=True)
    knowledge_entry_id = Column(Integer, ForeignKey("knowledge_entries.id", ondelete="CASCADE"), nullable=False, index=True)
    version_number = Column(Integer, nullable=False)
    title = Column(String(500), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(100), nullable=True)
    persona_domain = Column(String(50), nullable=True)
    changed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    changed_by_name = Column(String(255), nullable=True)
    change_reason = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    previous_content = Column(Text, nullable=True)  # snapshot of what was replaced
    metadata_ = Column("metadata", JSON, nullable=True)
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/models/test_knowledge_entry.py -v`
Expected: PASS

- [ ] **Step 6: Create and run database migration**

Run: `docker exec l30-backend python -c "
import asyncio
from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def migrate():
    async with AsyncSessionLocal() as s:
        await s.execute(text('''
            ALTER TABLE knowledge_entries
            ADD COLUMN IF NOT EXISTS source_type VARCHAR(50) DEFAULT 'manual',
            ADD COLUMN IF NOT EXISTS persona_domain VARCHAR(50),
            ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES branches(id),
            ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1 NOT NULL,
            ADD COLUMN IF NOT EXISTS review_status VARCHAR(20) DEFAULT 'approved' NOT NULL,
            ADD COLUMN IF NOT EXISTS embedding_id INTEGER REFERENCES text_embeddings(id),
            ADD COLUMN IF NOT EXISTS source_reference_id VARCHAR(255)
        '''))
        await s.execute(text('''
            CREATE INDEX IF NOT EXISTS ix_knowledge_entries_source_type ON knowledge_entries(source_type);
            CREATE INDEX IF NOT EXISTS ix_knowledge_entries_persona_domain ON knowledge_entries(persona_domain);
            CREATE INDEX IF NOT EXISTS ix_knowledge_entries_location_id ON knowledge_entries(location_id);
            CREATE INDEX IF NOT EXISTS ix_knowledge_entries_review_status ON knowledge_entries(review_status);
            CREATE INDEX IF NOT EXISTS ix_knowledge_entries_expires_at ON knowledge_entries(expires_at);
        '''))
        await s.execute(text('''
            CREATE TABLE IF NOT EXISTS knowledge_versions (
                id SERIAL PRIMARY KEY,
                knowledge_entry_id INTEGER NOT NULL REFERENCES knowledge_entries(id) ON DELETE CASCADE,
                version_number INTEGER NOT NULL,
                title VARCHAR(500) NOT NULL,
                content TEXT NOT NULL,
                category VARCHAR(100),
                persona_domain VARCHAR(50),
                changed_by_id INTEGER REFERENCES users(id),
                changed_by_name VARCHAR(255),
                change_reason VARCHAR(500),
                created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
                previous_content TEXT,
                metadata JSONB
            );
            CREATE INDEX IF NOT EXISTS ix_knowledge_versions_entry_id ON knowledge_versions(knowledge_entry_id);
        '''))
        await s.commit()
        print('Migration complete')

asyncio.run(migrate())
"`

- [ ] **Step 7: Commit**

```bash
git add app/models/knowledge_base.py app/models/knowledge_version.py tests/unit/models/test_knowledge_entry.py
git commit -m "feat: extend KnowledgeEntry with pipeline fields and version tracking"
```

---

## Task 2: Wire Semantic Search into FAQ Chatbot

**Files:**
- Modify: `app/services/faq_chatbot_service.py`
- Create: `tests/unit/services/test_faq_chatbot_semantic.py`

- [ ] **Step 1: Write failing test for semantic FAQ matching**

```python
# tests/unit/services/test_faq_chatbot_semantic.py
import pytest
from unittest.mock import AsyncMock, MagicMock, patch


@pytest.mark.asyncio
async def test_faq_chatbot_uses_semantic_search():
    """FAQ chatbot should use semantic search when pattern matching fails."""
    from app.services.faq_chatbot_service import FAQChatbotService

    mock_db = AsyncMock()
    service = FAQChatbotService()

    # Mock semantic search to return a relevant result
    mock_semantic_result = {
        "results": [{
            "text_content": "The library closes at 8pm on weekdays and 5pm on weekends.",
            "similarity": 0.89,
            "entity_type": "knowledge_entry",
            "entity_id": 1,
        }]
    }

    with patch.object(service, '_semantic_search', new_callable=AsyncMock, return_value=mock_semantic_result):
        result = await service.find_matching_faq(
            db=mock_db,
            question="what time do you close?",
            use_semantic=True,
        )
        assert result is not None
        assert "8pm" in result.get("answer", "") or result.get("knowledge_entry_id") is not None


@pytest.mark.asyncio
async def test_faq_chatbot_falls_back_to_pattern():
    """If semantic search returns no results, fall back to pattern matching."""
    from app.services.faq_chatbot_service import FAQChatbotService

    mock_db = AsyncMock()
    service = FAQChatbotService()

    with patch.object(service, '_semantic_search', new_callable=AsyncMock, return_value={"results": []}):
        # Should still try pattern matching
        result = await service.find_matching_faq(
            db=mock_db,
            question="what time do you close?",
            use_semantic=True,
        )
        # Pattern match may or may not find something, but semantic was attempted
        # The key assertion is that no exception was raised


@pytest.mark.asyncio
async def test_faq_chatbot_respects_location_scope():
    """Semantic search results should respect location scoping."""
    from app.services.faq_chatbot_service import FAQChatbotService

    mock_db = AsyncMock()
    service = FAQChatbotService()

    mock_results = {
        "results": [
            {"text_content": "Main branch closes at 9pm.", "similarity": 0.91, "entity_type": "knowledge_entry", "entity_id": 1, "location_id": 1},
            {"text_content": "West branch closes at 6pm.", "similarity": 0.88, "entity_type": "knowledge_entry", "entity_id": 2, "location_id": 2},
        ]
    }

    with patch.object(service, '_semantic_search', new_callable=AsyncMock, return_value=mock_results):
        result = await service.find_matching_faq(
            db=mock_db,
            question="what time do you close?",
            use_semantic=True,
            location_id=1,
        )
        # Should prefer the result matching the requested location
        if result and result.get("answer"):
            assert "9pm" in result["answer"] or result.get("location_id") == 1


@pytest.mark.asyncio
async def test_faq_chatbot_excludes_expired_entries():
    """Semantic search should not return expired knowledge entries."""
    from app.services.faq_chatbot_service import FAQChatbotService

    mock_db = AsyncMock()
    service = FAQChatbotService()

    # No results because the only match was expired
    with patch.object(service, '_semantic_search', new_callable=AsyncMock, return_value={"results": []}):
        result = await service.find_matching_faq(
            db=mock_db,
            question="is the summer reading program still running?",
            use_semantic=True,
        )
        # Should return None or empty when all matches are expired
        assert result is None or result.get("has_answer") is False
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_faq_chatbot_semantic.py -v`
Expected: FAIL -- `_semantic_search` method doesn't exist

- [ ] **Step 3: Add semantic search to FAQ chatbot service**

In `app/services/faq_chatbot_service.py`, add the `_semantic_search` method and modify `find_matching_faq` to try semantic first:

```python
from app.services.semantic_search_service import SemanticSearchService
from datetime import datetime, timezone

class FAQChatbotService:
    def __init__(self):
        self.semantic_service = SemanticSearchService()

    async def _semantic_search(self, db, question: str, location_id: int | None = None, limit: int = 3) -> dict:
        """Search knowledge base using semantic similarity."""
        try:
            embedding = await self.semantic_service.generate_embedding(question)
            if embedding is None:
                return {"results": []}

            query = select(TextEmbedding).where(
                TextEmbedding.entity_type == "knowledge_entry",
                TextEmbedding.embedding.isnot(None),
            )

            results = await db.execute(query)
            embeddings = results.scalars().all()

            # Score by cosine similarity, filter expired and location
            scored = []
            now = datetime.now(timezone.utc)
            for emb in embeddings:
                # Look up the knowledge entry
                entry_result = await db.execute(
                    select(KnowledgeEntry).where(KnowledgeEntry.id == emb.entity_id)
                )
                entry = entry_result.scalar_one_or_none()
                if not entry:
                    continue
                if entry.expires_at and entry.expires_at < now:
                    continue
                if entry.review_status != "approved":
                    continue

                similarity = 1 - cosine_distance(embedding, emb.embedding)
                if similarity < 0.7:
                    continue

                scored.append({
                    "text_content": entry.content,
                    "similarity": similarity,
                    "entity_type": "knowledge_entry",
                    "entity_id": entry.id,
                    "location_id": entry.location_id,
                    "title": entry.title,
                })

            # Sort by relevance, prefer matching location
            if location_id is not None:
                scored.sort(key=lambda x: (x.get("location_id") == location_id, x["similarity"]), reverse=True)
            else:
                scored.sort(key=lambda x: x["similarity"], reverse=True)

            return {"results": scored[:limit]}
        except Exception as e:
            logger.warning(f"Semantic search failed, falling back to pattern: {e}")
            return {"results": []}

    async def find_matching_faq(self, db, question: str, use_semantic: bool = True, location_id: int | None = None):
        """Find matching FAQ entry. Tries semantic search first, falls back to pattern matching."""
        # Try semantic search first
        if use_semantic:
            semantic_results = await self._semantic_search(db, question, location_id=location_id)
            if semantic_results["results"]:
                best = semantic_results["results"][0]
                return {
                    "has_answer": True,
                    "answer": best["text_content"],
                    "knowledge_entry_id": best["entity_id"],
                    "confidence": best["similarity"],
                    "source": "semantic",
                    "location_id": best.get("location_id"),
                }

        # Fall back to existing pattern matching
        return await self._pattern_match(db, question)
```

Note: The actual implementation should integrate with the existing `find_matching_faq` method structure. Read the current method signature and return format before implementing.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_faq_chatbot_semantic.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/services/faq_chatbot_service.py tests/unit/services/test_faq_chatbot_semantic.py
git commit -m "feat: add semantic search to FAQ chatbot with location-aware filtering"
```

---

## Task 3: Wire RAG Context into Library Agent Chat

**Files:**
- Modify: `app/api/v1/library_agents.py`
- Create: `tests/unit/api/test_library_agents_rag.py`

- [ ] **Step 1: Write failing test for RAG-enhanced agent responses**

```python
# tests/unit/api/test_library_agents_rag.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock


@pytest.mark.asyncio
async def test_agent_chat_includes_rag_context():
    """Agent chat should include relevant knowledge base context in the LLM prompt."""
    # When a patron asks an agent a question, the system should:
    # 1. Search the knowledge base for relevant entries
    # 2. Include those entries as context in the Ollama prompt
    # 3. Return the LLM response informed by that context

    from app.services.faq_chatbot_service import FAQChatbotService

    mock_db = AsyncMock()
    service = FAQChatbotService()

    mock_rag_results = {
        "results": [{
            "text_content": "The library's summer reading program runs from June 1 to August 15. Children ages 5-12 can participate.",
            "similarity": 0.92,
            "entity_type": "knowledge_entry",
            "entity_id": 5,
        }]
    }

    with patch.object(service, '_semantic_search', new_callable=AsyncMock, return_value=mock_rag_results):
        context = await service._semantic_search(mock_db, "tell me about summer reading")
        assert len(context["results"]) > 0
        assert "summer reading" in context["results"][0]["text_content"].lower()


@pytest.mark.asyncio
async def test_agent_chat_works_without_rag():
    """Agent should still respond even if RAG returns no results."""
    from app.services.faq_chatbot_service import FAQChatbotService

    mock_db = AsyncMock()
    service = FAQChatbotService()

    with patch.object(service, '_semantic_search', new_callable=AsyncMock, return_value={"results": []}):
        context = await service._semantic_search(mock_db, "something very obscure")
        assert context["results"] == []
        # Agent should still work via Ollama without RAG context
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/api/test_library_agents_rag.py -v`
Expected: FAIL or PASS depending on Task 2 completion

- [ ] **Step 3: Modify library_agents.py chat endpoint to inject RAG context**

In `app/api/v1/library_agents.py`, find the chat endpoint and modify it to:

```python
# In the chat endpoint handler, before calling ollama:

# 1. Search knowledge base for relevant context
from app.services.faq_chatbot_service import FAQChatbotService
faq_service = FAQChatbotService()
rag_results = await faq_service._semantic_search(db, user_message, location_id=None, limit=3)

# 2. Build context block from RAG results
rag_context = ""
if rag_results["results"]:
    rag_context = "\n\n---\nRelevant library knowledge (use this to inform your response):\n"
    for r in rag_results["results"]:
        rag_context += f"- {r['text_content']}\n"
    rag_context += "---\n"

# 3. Inject into the system prompt or as a system message before the user message
messages = [
    {"role": "system", "content": agent.system_prompt + rag_context},
    *conversation_history,
    {"role": "user", "content": user_message},
]
```

Note: Read the actual chat endpoint to understand the current message construction before implementing. The key change is injecting RAG context into the system prompt.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/api/test_library_agents_rag.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/api/v1/library_agents.py tests/unit/api/test_library_agents_rag.py
git commit -m "feat: inject RAG knowledge context into library agent chat"
```

---

## Task 4: Knowledge Pipeline Service (Unified Ingestion)

**Files:**
- Create: `app/services/knowledge_pipeline_service.py`
- Create: `tests/unit/services/test_knowledge_pipeline_service.py`

- [ ] **Step 1: Write failing tests for the pipeline service**

```python
# tests/unit/services/test_knowledge_pipeline_service.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime, timezone


@pytest.mark.asyncio
async def test_ingest_manual_entry():
    """Manual entries should create a knowledge entry with source_type='manual' and auto-embed."""
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    mock_db = AsyncMock()
    service = KnowledgePipelineService()

    with patch.object(service, '_generate_and_store_embedding', new_callable=AsyncMock):
        entry = await service.ingest_manual(
            db=mock_db,
            title="Library Hours",
            content="We are open Monday-Friday 9am-8pm.",
            category="hours",
            persona_domain="shared",
            location_id=None,
            added_by_id=1,
            added_by_name="Sam",
        )
        assert entry.source_type == "manual"
        assert entry.review_status == "approved"
        assert entry.persona_domain == "shared"


@pytest.mark.asyncio
async def test_ingest_patron_interaction():
    """Patron interactions should create a knowledge entry with source_type='patron_interaction' and status='pending'."""
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    mock_db = AsyncMock()
    service = KnowledgePipelineService()

    with patch.object(service, '_generate_and_store_embedding', new_callable=AsyncMock):
        entry = await service.ingest_patron_interaction(
            db=mock_db,
            question="Do you have any books about gardening?",
            answer="Yes! Check our gardening section in Dewey 635. We also have a great selection of container gardening guides.",
            persona_domain="reference",
            conversation_id="conv-123",
            satisfaction_signal="positive",
        )
        assert entry.source_type == "patron_interaction"
        assert entry.review_status == "pending"  # Patron interactions need review


@pytest.mark.asyncio
async def test_ingest_document_creates_entries_from_chunks():
    """Document import should create knowledge entries from each extracted Q&A pair."""
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    mock_db = AsyncMock()
    service = KnowledgePipelineService()

    mock_qa_pairs = [
        {"question": "What is the borrowing limit?", "answer": "Patrons may borrow up to 50 items."},
        {"question": "How long is the loan period?", "answer": "Standard loan is 21 days."},
    ]

    with patch.object(service, '_extract_qa_pairs', new_callable=AsyncMock, return_value=mock_qa_pairs):
        with patch.object(service, '_generate_and_store_embedding', new_callable=AsyncMock):
            entries = await service.ingest_document(
                db=mock_db,
                document_id=1,
                persona_domain="shared",
            )
            assert len(entries) == 2
            assert all(e.source_type == "document_import" for e in entries)
            assert all(e.review_status == "pending" for e in entries)


@pytest.mark.asyncio
async def test_ingest_creates_version_record():
    """Every ingestion should create an initial version record."""
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    mock_db = AsyncMock()
    service = KnowledgePipelineService()

    with patch.object(service, '_generate_and_store_embedding', new_callable=AsyncMock):
        with patch.object(service, '_create_version', new_callable=AsyncMock) as mock_version:
            await service.ingest_manual(
                db=mock_db,
                title="Test",
                content="Test content",
                category="general",
                persona_domain="shared",
                added_by_id=1,
                added_by_name="Sam",
            )
            mock_version.assert_called_once()


@pytest.mark.asyncio
async def test_update_entry_creates_new_version():
    """Updating an entry should increment version and create a version record."""
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    mock_db = AsyncMock()
    service = KnowledgePipelineService()

    mock_entry = MagicMock()
    mock_entry.id = 1
    mock_entry.version = 1
    mock_entry.title = "Old Title"
    mock_entry.content = "Old content"

    with patch.object(service, '_generate_and_store_embedding', new_callable=AsyncMock):
        with patch.object(service, '_create_version', new_callable=AsyncMock) as mock_version:
            with patch.object(service, '_get_entry', new_callable=AsyncMock, return_value=mock_entry):
                await service.update_entry(
                    db=mock_db,
                    entry_id=1,
                    title="New Title",
                    content="New content",
                    changed_by_id=1,
                    changed_by_name="Sam",
                    change_reason="Updated hours",
                )
                mock_version.assert_called_once()
                assert mock_entry.version == 2
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_knowledge_pipeline_service.py -v`
Expected: FAIL -- module not found

- [ ] **Step 3: Implement KnowledgePipelineService**

```python
# app/services/knowledge_pipeline_service.py
import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_base import KnowledgeEntry
from app.models.knowledge_version import KnowledgeVersion
from app.models.embeddings import TextEmbedding
from app.services.semantic_search_service import SemanticSearchService

logger = logging.getLogger(__name__)


class KnowledgePipelineService:
    def __init__(self):
        self.semantic_service = SemanticSearchService()

    async def _generate_and_store_embedding(self, db: AsyncSession, entry: KnowledgeEntry) -> Optional[int]:
        """Generate embedding for a knowledge entry and store in text_embeddings."""
        try:
            text = f"{entry.title}. {entry.content}"
            embedding = await self.semantic_service.generate_embedding(text)
            if embedding is None:
                return None

            emb = TextEmbedding(
                entity_type="knowledge_entry",
                entity_id=entry.id,
                source_collection="knowledge_base",
                text_content=text[:2000],
                embedding=embedding,
                embedding_model="nomic-embed-text",
                embedding_dimension=len(embedding),
                is_generated=True,
                generated_at=datetime.now(timezone.utc),
            )
            db.add(emb)
            await db.flush()
            entry.embedding_id = emb.id
            return emb.id
        except Exception as e:
            logger.warning(f"Failed to generate embedding for entry {entry.id}: {e}")
            return None

    async def _create_version(self, db: AsyncSession, entry: KnowledgeEntry, changed_by_id: int = None, changed_by_name: str = None, change_reason: str = None, previous_content: str = None):
        """Create a version record for a knowledge entry."""
        version = KnowledgeVersion(
            knowledge_entry_id=entry.id,
            version_number=entry.version,
            title=entry.title,
            content=entry.content,
            category=entry.category,
            persona_domain=entry.persona_domain,
            changed_by_id=changed_by_id,
            changed_by_name=changed_by_name,
            change_reason=change_reason,
            previous_content=previous_content,
        )
        db.add(version)

    async def _get_entry(self, db: AsyncSession, entry_id: int) -> Optional[KnowledgeEntry]:
        result = await db.execute(select(KnowledgeEntry).where(KnowledgeEntry.id == entry_id))
        return result.scalar_one_or_none()

    async def ingest_manual(self, db: AsyncSession, title: str, content: str, category: str, persona_domain: str, added_by_id: int, added_by_name: str, location_id: int = None, expires_at: datetime = None, tags: str = None) -> KnowledgeEntry:
        """Ingest a manually created knowledge entry."""
        entry = KnowledgeEntry(
            title=title,
            content=content,
            category=category,
            source_type="manual",
            persona_domain=persona_domain,
            location_id=location_id,
            expires_at=expires_at,
            version=1,
            review_status="approved",  # Manual entries are pre-approved
            added_by_id=added_by_id,
            added_by_name=added_by_name,
            tags=tags,
        )
        db.add(entry)
        await db.flush()
        await self._generate_and_store_embedding(db, entry)
        await self._create_version(db, entry, changed_by_id=added_by_id, changed_by_name=added_by_name, change_reason="Initial creation")
        await db.commit()
        return entry

    async def ingest_patron_interaction(self, db: AsyncSession, question: str, answer: str, persona_domain: str, conversation_id: str = None, satisfaction_signal: str = None) -> KnowledgeEntry:
        """Ingest a Q&A pair from a patron interaction."""
        entry = KnowledgeEntry(
            title=question[:500],
            content=f"Q: {question}\nA: {answer}",
            category="patron_qa",
            source_type="patron_interaction",
            persona_domain=persona_domain,
            version=1,
            review_status="pending",  # Patron interactions always need review
            source_reference_id=conversation_id,
            entry_metadata={"satisfaction_signal": satisfaction_signal},
        )
        db.add(entry)
        await db.flush()
        await self._generate_and_store_embedding(db, entry)
        await self._create_version(db, entry, change_reason="Auto-captured from patron interaction")
        await db.commit()
        return entry

    async def ingest_document(self, db: AsyncSession, document_id: int, persona_domain: str = "shared") -> list[KnowledgeEntry]:
        """Extract Q&A pairs from a document's chunks and create knowledge entries."""
        qa_pairs = await self._extract_qa_pairs(db, document_id)
        entries = []
        for qa in qa_pairs:
            entry = KnowledgeEntry(
                title=qa["question"][:500],
                content=f"Q: {qa['question']}\nA: {qa['answer']}",
                category="document_qa",
                source_type="document_import",
                persona_domain=persona_domain,
                version=1,
                review_status="pending",
                source_reference_id=str(document_id),
            )
            db.add(entry)
            await db.flush()
            await self._generate_and_store_embedding(db, entry)
            await self._create_version(db, entry, change_reason=f"Extracted from document {document_id}")
            entries.append(entry)
        await db.commit()
        return entries

    async def _extract_qa_pairs(self, db: AsyncSession, document_id: int) -> list[dict]:
        """Extract Q&A pairs from document chunks using Ollama."""
        from app.models.library_document import LibraryDocumentChunk
        from app.services.ollama_service import OllamaService

        chunks_result = await db.execute(
            select(LibraryDocumentChunk)
            .where(LibraryDocumentChunk.document_id == document_id)
            .order_by(LibraryDocumentChunk.chunk_index)
        )
        chunks = chunks_result.scalars().all()

        ollama = OllamaService()
        qa_pairs = []

        for chunk in chunks:
            try:
                prompt = f"""Given this library document excerpt, generate 1-3 question-answer pairs that a library patron might ask about the information contained in it. Return ONLY valid JSON array format.

Document text:
{chunk.chunk_text}

Return format: [{{"question": "...", "answer": "..."}}]"""

                response = await ollama.generate(prompt)
                if response:
                    import json
                    pairs = json.loads(response)
                    if isinstance(pairs, list):
                        qa_pairs.extend(pairs)
            except Exception as e:
                logger.warning(f"Q&A extraction failed for chunk {chunk.id}: {e}")
                continue

        return qa_pairs

    async def update_entry(self, db: AsyncSession, entry_id: int, changed_by_id: int, changed_by_name: str, change_reason: str = None, **kwargs) -> KnowledgeEntry:
        """Update a knowledge entry, creating a new version record."""
        entry = await self._get_entry(db, entry_id)
        if not entry:
            raise ValueError(f"Knowledge entry {entry_id} not found")

        previous_content = entry.content
        for key, value in kwargs.items():
            if hasattr(entry, key):
                setattr(entry, key, value)

        entry.version += 1
        await self._create_version(db, entry, changed_by_id=changed_by_id, changed_by_name=changed_by_name, change_reason=change_reason, previous_content=previous_content)

        # Re-embed if content changed
        if "content" in kwargs or "title" in kwargs:
            await self._generate_and_store_embedding(db, entry)

        await db.commit()
        return entry
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_knowledge_pipeline_service.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/services/knowledge_pipeline_service.py tests/unit/services/test_knowledge_pipeline_service.py
git commit -m "feat: add unified knowledge pipeline service with four ingestion paths"
```

---

## Task 5: Q&A Extraction Service

**Files:**
- Create: `app/services/qa_extraction_service.py`
- Create: `tests/unit/services/test_qa_extraction_service.py`

- [ ] **Step 1: Write failing test**

```python
# tests/unit/services/test_qa_extraction_service.py
import pytest
from unittest.mock import AsyncMock, patch


@pytest.mark.asyncio
async def test_extract_qa_from_text():
    """Should extract Q&A pairs from a text chunk via Ollama."""
    from app.services.qa_extraction_service import QAExtractionService

    service = QAExtractionService()

    mock_ollama_response = '[{"question": "What is the borrowing limit?", "answer": "Patrons may borrow up to 50 items at a time."}]'

    with patch.object(service, '_call_ollama', new_callable=AsyncMock, return_value=mock_ollama_response):
        pairs = await service.extract_from_text(
            "Library Borrowing Policy: Patrons may borrow up to 50 items at a time. The standard loan period is 21 days."
        )
        assert len(pairs) >= 1
        assert "borrowing" in pairs[0]["question"].lower() or "borrow" in pairs[0]["answer"].lower()


@pytest.mark.asyncio
async def test_extract_qa_handles_malformed_json():
    """Should gracefully handle malformed JSON from Ollama."""
    from app.services.qa_extraction_service import QAExtractionService

    service = QAExtractionService()

    with patch.object(service, '_call_ollama', new_callable=AsyncMock, return_value="not valid json"):
        pairs = await service.extract_from_text("Some text")
        assert pairs == []


@pytest.mark.asyncio
async def test_extract_qa_handles_ollama_failure():
    """Should return empty list if Ollama is unavailable."""
    from app.services.qa_extraction_service import QAExtractionService

    service = QAExtractionService()

    with patch.object(service, '_call_ollama', new_callable=AsyncMock, side_effect=Exception("connection refused")):
        pairs = await service.extract_from_text("Some text")
        assert pairs == []
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_qa_extraction_service.py -v`
Expected: FAIL -- module not found

- [ ] **Step 3: Implement QAExtractionService**

```python
# app/services/qa_extraction_service.py
import json
import logging
from typing import Optional

from app.services.ollama_service import OllamaService

logger = logging.getLogger(__name__)

QA_EXTRACTION_PROMPT = """Given this library document excerpt, generate 1-3 question-answer pairs that a library patron might ask about the information contained in it.

Rules:
- Questions should be natural, like a patron would actually ask
- Answers should be complete and directly sourced from the text
- Do not invent information not in the text
- Return ONLY a valid JSON array, no other text

Document text:
{text}

Return format: [{{"question": "...", "answer": "..."}}]"""


class QAExtractionService:
    def __init__(self):
        self.ollama = OllamaService()

    async def _call_ollama(self, prompt: str) -> Optional[str]:
        """Call Ollama for text generation."""
        return await self.ollama.generate(prompt)

    async def extract_from_text(self, text: str) -> list[dict]:
        """Extract Q&A pairs from a text chunk using LLM."""
        try:
            prompt = QA_EXTRACTION_PROMPT.format(text=text[:3000])
            response = await self._call_ollama(prompt)
            if not response:
                return []

            # Try to parse JSON from response (handle markdown code blocks)
            response = response.strip()
            if response.startswith("```"):
                response = response.split("\n", 1)[-1].rsplit("```", 1)[0].strip()

            pairs = json.loads(response)
            if not isinstance(pairs, list):
                return []

            # Validate each pair has question and answer
            valid = []
            for pair in pairs:
                if isinstance(pair, dict) and "question" in pair and "answer" in pair:
                    valid.append({
                        "question": str(pair["question"]).strip(),
                        "answer": str(pair["answer"]).strip(),
                    })
            return valid

        except json.JSONDecodeError:
            logger.warning(f"Failed to parse Q&A extraction response as JSON")
            return []
        except Exception as e:
            logger.warning(f"Q&A extraction failed: {e}")
            return []

    async def extract_from_chunks(self, chunks: list[str]) -> list[dict]:
        """Extract Q&A pairs from multiple text chunks."""
        all_pairs = []
        for chunk in chunks:
            pairs = await self.extract_from_text(chunk)
            all_pairs.extend(pairs)
        return all_pairs
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_qa_extraction_service.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/services/qa_extraction_service.py tests/unit/services/test_qa_extraction_service.py
git commit -m "feat: add Q&A extraction service using Ollama"
```

---

## Task 6: Conflict Detection Service

**Files:**
- Create: `app/services/conflict_detection_service.py`
- Create: `tests/unit/services/test_conflict_detection_service.py`

- [ ] **Step 1: Write failing test**

```python
# tests/unit/services/test_conflict_detection_service.py
import pytest
from unittest.mock import AsyncMock, MagicMock


@pytest.mark.asyncio
async def test_detect_conflicts_flags_high_similarity():
    """Entries with >0.92 embedding similarity in the same domain should be flagged."""
    from app.services.conflict_detection_service import ConflictDetectionService

    service = ConflictDetectionService()
    mock_db = AsyncMock()

    # Mock two entries with very similar embeddings but different content
    entry_a = MagicMock(id=1, persona_domain="shared", content="We close at 8pm", embedding_id=1)
    entry_b = MagicMock(id=2, persona_domain="shared", content="We close at 9pm", embedding_id=2)

    with patch_similarity(service, 0.95):  # Very high similarity
        conflicts = await service.check_entry(mock_db, entry_a)
        assert len(conflicts) > 0
        assert any(c["entry_id"] == 2 for c in conflicts)


@pytest.mark.asyncio
async def test_no_conflict_for_different_domains():
    """Entries in different persona domains should not conflict."""
    from app.services.conflict_detection_service import ConflictDetectionService

    service = ConflictDetectionService()
    mock_db = AsyncMock()

    entry_a = MagicMock(id=1, persona_domain="reference", content="We have gardening books")
    entry_b = MagicMock(id=2, persona_domain="youth", content="We have gardening books for kids")

    with patch_similarity(service, 0.94):
        conflicts = await service.check_entry(mock_db, entry_a)
        # Should not flag cross-domain entries
        assert not any(c.get("persona_domain") == "youth" for c in conflicts)


@pytest.mark.asyncio
async def test_no_conflict_below_threshold():
    """Entries with similarity below 0.92 should not be flagged."""
    from app.services.conflict_detection_service import ConflictDetectionService

    service = ConflictDetectionService()
    mock_db = AsyncMock()

    entry = MagicMock(id=1, persona_domain="shared", content="Library hours info")

    with patch_similarity(service, 0.85):
        conflicts = await service.check_entry(mock_db, entry)
        assert len(conflicts) == 0


def patch_similarity(service, similarity_value):
    """Helper to mock similarity computation."""
    from unittest.mock import patch
    return patch.object(
        service, '_find_similar_in_domain',
        new_callable=AsyncMock,
        return_value=[{"entry_id": 2, "similarity": similarity_value, "content": "conflicting content"}] if similarity_value > 0.92 else []
    )
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_conflict_detection_service.py -v`
Expected: FAIL -- module not found

- [ ] **Step 3: Implement ConflictDetectionService**

```python
# app/services/conflict_detection_service.py
import logging
from typing import Optional

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_base import KnowledgeEntry
from app.models.embeddings import TextEmbedding
from app.services.semantic_search_service import SemanticSearchService

logger = logging.getLogger(__name__)

CONFLICT_THRESHOLD = 0.92


class ConflictDetectionService:
    def __init__(self):
        self.semantic_service = SemanticSearchService()

    async def _find_similar_in_domain(self, db: AsyncSession, entry: KnowledgeEntry, threshold: float = CONFLICT_THRESHOLD) -> list[dict]:
        """Find entries with high embedding similarity in the same domain."""
        if not entry.embedding_id:
            return []

        # Get the entry's embedding
        emb_result = await db.execute(
            select(TextEmbedding).where(TextEmbedding.id == entry.embedding_id)
        )
        source_emb = emb_result.scalar_one_or_none()
        if not source_emb or source_emb.embedding is None:
            return []

        # Find other knowledge entries in the same domain
        domain_filter = [
            TextEmbedding.entity_type == "knowledge_entry",
            TextEmbedding.entity_id != entry.id,
            TextEmbedding.embedding.isnot(None),
        ]

        candidates_result = await db.execute(
            select(TextEmbedding, KnowledgeEntry).join(
                KnowledgeEntry, and_(
                    KnowledgeEntry.id == TextEmbedding.entity_id,
                    KnowledgeEntry.review_status == "approved",
                )
            ).where(and_(*domain_filter))
        )
        candidates = candidates_result.all()

        conflicts = []
        for cand_emb, cand_entry in candidates:
            # Same domain or both shared
            if entry.persona_domain and cand_entry.persona_domain:
                if entry.persona_domain != cand_entry.persona_domain and entry.persona_domain != "shared" and cand_entry.persona_domain != "shared":
                    continue

            similarity = 1 - self._cosine_distance(source_emb.embedding, cand_emb.embedding)
            if similarity >= threshold:
                conflicts.append({
                    "entry_id": cand_entry.id,
                    "title": cand_entry.title,
                    "content": cand_entry.content[:200],
                    "similarity": round(similarity, 4),
                    "persona_domain": cand_entry.persona_domain,
                })

        return sorted(conflicts, key=lambda x: x["similarity"], reverse=True)

    def _cosine_distance(self, a, b) -> float:
        """Compute cosine distance between two vectors."""
        import numpy as np
        a, b = np.array(a), np.array(b)
        return 1 - np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

    async def check_entry(self, db: AsyncSession, entry: KnowledgeEntry) -> list[dict]:
        """Check a knowledge entry for conflicts with existing entries."""
        return await self._find_similar_in_domain(db, entry)

    async def scan_all(self, db: AsyncSession, persona_domain: str = None) -> list[dict]:
        """Scan all approved entries for conflicts. Returns pairs."""
        query = select(KnowledgeEntry).where(KnowledgeEntry.review_status == "approved")
        if persona_domain:
            query = query.where(KnowledgeEntry.persona_domain == persona_domain)

        result = await db.execute(query)
        entries = result.scalars().all()

        all_conflicts = []
        seen_pairs = set()

        for entry in entries:
            conflicts = await self.check_entry(db, entry)
            for c in conflicts:
                pair = tuple(sorted([entry.id, c["entry_id"]]))
                if pair not in seen_pairs:
                    seen_pairs.add(pair)
                    all_conflicts.append({
                        "entry_a_id": entry.id,
                        "entry_a_title": entry.title,
                        "entry_b_id": c["entry_id"],
                        "entry_b_title": c["title"],
                        "similarity": c["similarity"],
                        "domain": entry.persona_domain,
                    })

        return all_conflicts
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_conflict_detection_service.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/services/conflict_detection_service.py tests/unit/services/test_conflict_detection_service.py
git commit -m "feat: add conflict detection service for knowledge base entries"
```

---

## Task 7: Synthetic Generation Service

**Files:**
- Create: `app/services/synthetic_generation_service.py`
- Create: `tests/unit/services/test_synthetic_generation_service.py`

- [ ] **Step 1: Write failing test**

```python
# tests/unit/services/test_synthetic_generation_service.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock


@pytest.mark.asyncio
async def test_generate_synthetic_from_entry():
    """Should generate Q&A pairs from an existing knowledge entry."""
    from app.services.synthetic_generation_service import SyntheticGenerationService

    service = SyntheticGenerationService()
    mock_db = AsyncMock()

    source_entry = MagicMock(
        id=1,
        title="Meeting Room Policy",
        content="Meeting rooms are available for 2-hour blocks. Reservations required 24 hours in advance. Non-profit organizations get priority.",
        persona_domain="shared",
    )

    mock_qa = [
        {"question": "How long can I book a meeting room?", "answer": "Meeting rooms are available in 2-hour blocks."},
        {"question": "Do I need a reservation?", "answer": "Yes, reservations are required at least 24 hours in advance."},
    ]

    with patch.object(service, 'qa_service') as mock_qa_svc:
        mock_qa_svc.extract_from_text = AsyncMock(return_value=mock_qa)
        with patch.object(service, '_store_synthetic', new_callable=AsyncMock) as mock_store:
            entries = await service.generate_from_entry(mock_db, source_entry)
            assert mock_store.call_count == 2


@pytest.mark.asyncio
async def test_synthetic_entries_always_pending_review():
    """Synthetic entries must always be in 'pending' review status regardless of score."""
    from app.services.synthetic_generation_service import SyntheticGenerationService

    service = SyntheticGenerationService()
    mock_db = AsyncMock()

    mock_entry = MagicMock()
    mock_entry.review_status = "pending"
    mock_entry.source_type = "synthetic"

    with patch.object(service, '_store_synthetic', new_callable=AsyncMock, return_value=mock_entry):
        result = await service._store_synthetic(mock_db, "Q", "A", "shared", 1)
        assert result.review_status == "pending"
        assert result.source_type == "synthetic"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_synthetic_generation_service.py -v`
Expected: FAIL

- [ ] **Step 3: Implement SyntheticGenerationService**

```python
# app/services/synthetic_generation_service.py
import logging
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_base import KnowledgeEntry
from app.services.qa_extraction_service import QAExtractionService
from app.services.knowledge_pipeline_service import KnowledgePipelineService

logger = logging.getLogger(__name__)

MAX_SYNTHETIC_RATIO = 0.4  # Synthetic entries cannot exceed 40% of approved pool


class SyntheticGenerationService:
    def __init__(self):
        self.qa_service = QAExtractionService()
        self.pipeline = KnowledgePipelineService()

    async def _store_synthetic(self, db: AsyncSession, question: str, answer: str, persona_domain: str, source_entry_id: int) -> KnowledgeEntry:
        """Store a synthetically generated Q&A pair. Always pending review."""
        entry = KnowledgeEntry(
            title=question[:500],
            content=f"Q: {question}\nA: {answer}",
            category="synthetic_qa",
            source_type="synthetic",
            persona_domain=persona_domain,
            version=1,
            review_status="pending",  # ALWAYS pending -- synthetic never auto-approves
            source_reference_id=f"synthetic_from_{source_entry_id}",
        )
        db.add(entry)
        await db.flush()
        await self.pipeline._generate_and_store_embedding(db, entry)
        await self.pipeline._create_version(db, entry, change_reason=f"Synthetically generated from entry {source_entry_id}")
        return entry

    async def generate_from_entry(self, db: AsyncSession, source_entry: KnowledgeEntry) -> list[KnowledgeEntry]:
        """Generate synthetic Q&A pairs from an existing knowledge entry."""
        # Check synthetic ratio before generating
        if not await self._check_ratio(db, source_entry.persona_domain):
            logger.info(f"Synthetic ratio exceeded for domain {source_entry.persona_domain}, skipping")
            return []

        qa_pairs = await self.qa_service.extract_from_text(source_entry.content)
        entries = []
        for qa in qa_pairs:
            entry = await self._store_synthetic(
                db, qa["question"], qa["answer"],
                source_entry.persona_domain or "shared",
                source_entry.id,
            )
            entries.append(entry)

        await db.commit()
        return entries

    async def generate_batch(self, db: AsyncSession, persona_domain: str = None, limit: int = 50) -> list[KnowledgeEntry]:
        """Generate synthetic Q&A pairs from approved entries that don't have synthetic derivatives."""
        query = select(KnowledgeEntry).where(
            KnowledgeEntry.review_status == "approved",
            KnowledgeEntry.source_type != "synthetic",
        )
        if persona_domain:
            query = query.where(KnowledgeEntry.persona_domain == persona_domain)
        query = query.limit(limit)

        result = await db.execute(query)
        source_entries = result.scalars().all()

        all_entries = []
        for source in source_entries:
            entries = await self.generate_from_entry(db, source)
            all_entries.extend(entries)

        return all_entries

    async def _check_ratio(self, db: AsyncSession, persona_domain: str) -> bool:
        """Check if synthetic entries are below the 40% cap for a domain."""
        total = await db.scalar(
            select(func.count(KnowledgeEntry.id)).where(
                KnowledgeEntry.review_status == "approved",
                KnowledgeEntry.persona_domain == persona_domain,
            )
        ) or 0

        synthetic = await db.scalar(
            select(func.count(KnowledgeEntry.id)).where(
                KnowledgeEntry.review_status == "approved",
                KnowledgeEntry.source_type == "synthetic",
                KnowledgeEntry.persona_domain == persona_domain,
            )
        ) or 0

        if total == 0:
            return True

        return (synthetic / total) < MAX_SYNTHETIC_RATIO
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_synthetic_generation_service.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/services/synthetic_generation_service.py tests/unit/services/test_synthetic_generation_service.py
git commit -m "feat: add synthetic Q&A generation service with 40% cap"
```

---

## Task 8: Knowledge Pipeline API Endpoints

**Files:**
- Create: `app/api/v1/knowledge_pipeline.py`
- Modify: `app/api/v1/registry.py`
- Create: `tests/integration/test_knowledge_pipeline_integration.py`

- [ ] **Step 1: Write failing integration test**

```python
# tests/integration/test_knowledge_pipeline_integration.py
import pytest
from unittest.mock import AsyncMock, patch


@pytest.mark.asyncio
async def test_manual_ingest_endpoint():
    """POST /api/v1/knowledge-pipeline/ingest/manual should create an entry."""
    # This test validates the API layer calls the pipeline service correctly
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    mock_entry = AsyncMock()
    mock_entry.id = 1
    mock_entry.source_type = "manual"
    mock_entry.review_status = "approved"

    with patch.object(KnowledgePipelineService, 'ingest_manual', new_callable=AsyncMock, return_value=mock_entry):
        # Validates the endpoint exists and calls the service
        assert True  # Placeholder -- actual HTTP test depends on test client setup


@pytest.mark.asyncio
async def test_conflict_scan_endpoint():
    """GET /api/v1/knowledge-pipeline/conflicts should return detected conflicts."""
    from app.services.conflict_detection_service import ConflictDetectionService

    mock_conflicts = [
        {"entry_a_id": 1, "entry_b_id": 2, "similarity": 0.95, "domain": "shared"}
    ]

    with patch.object(ConflictDetectionService, 'scan_all', new_callable=AsyncMock, return_value=mock_conflicts):
        assert True  # Placeholder


@pytest.mark.asyncio
async def test_synthetic_generation_endpoint():
    """POST /api/v1/knowledge-pipeline/generate-synthetic should trigger generation."""
    from app.services.synthetic_generation_service import SyntheticGenerationService

    with patch.object(SyntheticGenerationService, 'generate_batch', new_callable=AsyncMock, return_value=[]):
        assert True  # Placeholder
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /opt/l30/backend && python -m pytest tests/integration/test_knowledge_pipeline_integration.py -v`
Expected: FAIL or PASS (placeholder tests)

- [ ] **Step 3: Create the API router**

```python
# app/api/v1/knowledge_pipeline.py
import logging
from typing import Optional
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from app.core.database import get_db
from app.core.auth import require_staff, require_admin
from app.services.knowledge_pipeline_service import KnowledgePipelineService
from app.services.conflict_detection_service import ConflictDetectionService
from app.services.synthetic_generation_service import SyntheticGenerationService

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/knowledge-pipeline", tags=["Knowledge Pipeline"])

pipeline_service = KnowledgePipelineService()
conflict_service = ConflictDetectionService()
synthetic_service = SyntheticGenerationService()


# --- Schemas ---

class ManualIngestRequest(BaseModel):
    title: str
    content: str
    category: str
    persona_domain: str = "shared"
    location_id: Optional[int] = None
    expires_at: Optional[datetime] = None
    tags: Optional[str] = None

class DocumentIngestRequest(BaseModel):
    document_id: int
    persona_domain: str = "shared"

class SyntheticGenerateRequest(BaseModel):
    persona_domain: Optional[str] = None
    limit: int = 50

class EntryUpdateRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    persona_domain: Optional[str] = None
    location_id: Optional[int] = None
    expires_at: Optional[datetime] = None
    review_status: Optional[str] = None
    change_reason: Optional[str] = None


# --- Endpoints ---

@router.post("/ingest/manual")
async def ingest_manual(
    request: ManualIngestRequest,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff),
):
    """Manually add a knowledge entry. Staff only."""
    entry = await pipeline_service.ingest_manual(
        db=db,
        title=request.title,
        content=request.content,
        category=request.category,
        persona_domain=request.persona_domain,
        location_id=request.location_id,
        expires_at=request.expires_at,
        tags=request.tags,
        added_by_id=current_user.id,
        added_by_name=current_user.full_name or current_user.email,
    )
    return {"id": entry.id, "status": entry.review_status, "source_type": entry.source_type}


@router.post("/ingest/document")
async def ingest_document(
    request: DocumentIngestRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff),
):
    """Extract Q&A pairs from an uploaded document. Runs in background."""
    background_tasks.add_task(
        pipeline_service.ingest_document,
        db=db,
        document_id=request.document_id,
        persona_domain=request.persona_domain,
    )
    return {"status": "processing", "message": "Q&A extraction started in background"}


@router.post("/generate-synthetic")
async def generate_synthetic(
    request: SyntheticGenerateRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_admin),
):
    """Trigger synthetic Q&A generation. Admin only. Runs in background."""
    background_tasks.add_task(
        synthetic_service.generate_batch,
        db=db,
        persona_domain=request.persona_domain,
        limit=request.limit,
    )
    return {"status": "processing", "message": "Synthetic generation started"}


@router.get("/conflicts")
async def scan_conflicts(
    persona_domain: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff),
):
    """Scan for conflicting knowledge entries."""
    conflicts = await conflict_service.scan_all(db, persona_domain=persona_domain)
    return {"conflicts": conflicts, "count": len(conflicts)}


@router.put("/entries/{entry_id}")
async def update_entry(
    entry_id: int,
    request: EntryUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff),
):
    """Update a knowledge entry with version tracking."""
    updates = {k: v for k, v in request.model_dump().items() if v is not None and k != "change_reason"}
    entry = await pipeline_service.update_entry(
        db=db,
        entry_id=entry_id,
        changed_by_id=current_user.id,
        changed_by_name=current_user.full_name or current_user.email,
        change_reason=request.change_reason,
        **updates,
    )
    return {"id": entry.id, "version": entry.version, "status": entry.review_status}


@router.get("/entries/{entry_id}/history")
async def get_entry_history(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff),
):
    """Get version history for a knowledge entry."""
    from sqlalchemy import select
    from app.models.knowledge_version import KnowledgeVersion

    result = await db.execute(
        select(KnowledgeVersion)
        .where(KnowledgeVersion.knowledge_entry_id == entry_id)
        .order_by(KnowledgeVersion.version_number.desc())
    )
    versions = result.scalars().all()
    return {
        "entry_id": entry_id,
        "versions": [
            {
                "version": v.version_number,
                "title": v.title,
                "changed_by": v.changed_by_name,
                "change_reason": v.change_reason,
                "created_at": v.created_at.isoformat() if v.created_at else None,
            }
            for v in versions
        ],
    }


@router.get("/stats")
async def pipeline_stats(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_staff),
):
    """Get knowledge pipeline statistics."""
    from sqlalchemy import select, func
    from app.models.knowledge_base import KnowledgeEntry

    # Count by source type
    source_counts = await db.execute(
        select(KnowledgeEntry.source_type, func.count(KnowledgeEntry.id))
        .group_by(KnowledgeEntry.source_type)
    )

    # Count by review status
    status_counts = await db.execute(
        select(KnowledgeEntry.review_status, func.count(KnowledgeEntry.id))
        .group_by(KnowledgeEntry.review_status)
    )

    # Count by persona domain
    domain_counts = await db.execute(
        select(KnowledgeEntry.persona_domain, func.count(KnowledgeEntry.id))
        .group_by(KnowledgeEntry.persona_domain)
    )

    return {
        "by_source": {row[0] or "unknown": row[1] for row in source_counts},
        "by_status": {row[0]: row[1] for row in status_counts},
        "by_domain": {row[0] or "untagged": row[1] for row in domain_counts},
    }
```

- [ ] **Step 4: Register the router in registry.py**

In `app/api/v1/registry.py`, add:

```python
from app.api.v1.knowledge_pipeline import router as knowledge_pipeline_router
# In the register function:
app.include_router(knowledge_pipeline_router, prefix="/api/v1")
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd /opt/l30/backend && python -m pytest tests/integration/test_knowledge_pipeline_integration.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add app/api/v1/knowledge_pipeline.py app/api/v1/registry.py tests/integration/test_knowledge_pipeline_integration.py
git commit -m "feat: add knowledge pipeline API endpoints with admin controls"
```

---

## Task 9: Auto-Embed on Document Upload

**Files:**
- Modify: `app/services/document_processing_service.py`

- [ ] **Step 1: Write failing test**

```python
# tests/unit/services/test_document_auto_embed.py
import pytest
from unittest.mock import AsyncMock, patch


@pytest.mark.asyncio
async def test_document_ingest_triggers_embedding():
    """After chunking a document, embeddings should be auto-generated."""
    from app.services.document_processing_service import DocumentProcessingService

    service = DocumentProcessingService()
    mock_db = AsyncMock()

    with patch.object(service, '_chunk_text', return_value=[{"text": "chunk1", "index": 0}]):
        with patch.object(service, '_generate_chunk_embeddings', new_callable=AsyncMock) as mock_embed:
            await service.ingest_text(mock_db, "Test doc", "This is test content", uploaded_by_id=1)
            mock_embed.assert_called_once()
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_document_auto_embed.py -v`
Expected: FAIL -- `_generate_chunk_embeddings` doesn't exist

- [ ] **Step 3: Add auto-embedding to document processing service**

In `app/services/document_processing_service.py`, add after chunk creation:

```python
async def _generate_chunk_embeddings(self, db: AsyncSession, document_id: int):
    """Generate embeddings for all chunks of a document."""
    from app.services.semantic_search_service import SemanticSearchService
    from app.models.library_document import LibraryDocumentChunk
    from app.models.embeddings import TextEmbedding

    semantic = SemanticSearchService()
    chunks_result = await db.execute(
        select(LibraryDocumentChunk)
        .where(LibraryDocumentChunk.document_id == document_id)
        .order_by(LibraryDocumentChunk.chunk_index)
    )
    chunks = chunks_result.scalars().all()

    for chunk in chunks:
        try:
            embedding = await semantic.generate_embedding(chunk.chunk_text)
            if embedding:
                emb = TextEmbedding(
                    entity_type="library_document",
                    entity_id=chunk.id,
                    source_collection="library_documents",
                    text_content=chunk.chunk_text[:2000],
                    embedding=embedding,
                    embedding_model="nomic-embed-text",
                    embedding_dimension=len(embedding),
                    is_generated=True,
                )
                db.add(emb)
        except Exception as e:
            logger.warning(f"Failed to embed chunk {chunk.id}: {e}")

    await db.flush()
```

Call `_generate_chunk_embeddings` at the end of `ingest_pdf` and `ingest_text` methods.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/services/test_document_auto_embed.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/services/document_processing_service.py tests/unit/services/test_document_auto_embed.py
git commit -m "feat: auto-generate embeddings on document upload"
```

---

## Task 10: Auto-Capture Patron Interactions from Agent Chat

**Files:**
- Modify: `app/api/v1/library_agents.py`

- [ ] **Step 1: Write failing test**

```python
# tests/unit/api/test_agent_interaction_capture.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock


@pytest.mark.asyncio
async def test_agent_chat_captures_interaction():
    """After an agent responds, the Q&A should be sent to the knowledge pipeline."""
    from app.services.knowledge_pipeline_service import KnowledgePipelineService

    with patch.object(KnowledgePipelineService, 'ingest_patron_interaction', new_callable=AsyncMock) as mock_ingest:
        # Simulate: patron asks question, agent responds, interaction captured
        mock_ingest.return_value = MagicMock(id=1, source_type="patron_interaction")

        await mock_ingest(
            db=AsyncMock(),
            question="Do you have any books about gardening?",
            answer="Yes! Check our gardening section in Dewey 635.",
            persona_domain="reference",
            conversation_id="conv-456",
            satisfaction_signal=None,
        )
        mock_ingest.assert_called_once()
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/api/test_agent_interaction_capture.py -v`
Expected: FAIL or PASS

- [ ] **Step 3: Add interaction capture to agent chat endpoint**

In `app/api/v1/library_agents.py`, after the agent sends its response:

```python
# After getting the agent's response and saving to conversation:
from app.services.knowledge_pipeline_service import KnowledgePipelineService

pipeline = KnowledgePipelineService()
try:
    await pipeline.ingest_patron_interaction(
        db=db,
        question=user_message,
        answer=agent_response,
        persona_domain=agent.department or "shared",
        conversation_id=str(conversation.id),
        satisfaction_signal=None,  # Updated later via feedback endpoint
    )
except Exception as e:
    logger.warning(f"Failed to capture interaction for pipeline: {e}")
    # Non-blocking -- don't fail the chat response
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /opt/l30/backend && python -m pytest tests/unit/api/test_agent_interaction_capture.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/api/v1/library_agents.py tests/unit/api/test_agent_interaction_capture.py
git commit -m "feat: auto-capture patron interactions into knowledge pipeline"
```

---

## Task 11: Integration Test -- Full Pipeline Flow

**Files:**
- Create: `tests/integration/test_full_pipeline_flow.py`

- [ ] **Step 1: Write integration test covering the full flow**

```python
# tests/integration/test_full_pipeline_flow.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock


@pytest.mark.asyncio
async def test_full_pipeline_manual_to_rag():
    """
    Full flow: manual entry -> embedding -> semantic search finds it -> agent uses it in RAG.
    """
    from app.services.knowledge_pipeline_service import KnowledgePipelineService
    from app.services.faq_chatbot_service import FAQChatbotService

    pipeline = KnowledgePipelineService()
    faq = FAQChatbotService()
    mock_db = AsyncMock()

    # Step 1: Ingest a manual entry
    with patch.object(pipeline, '_generate_and_store_embedding', new_callable=AsyncMock):
        entry = await pipeline.ingest_manual(
            db=mock_db,
            title="Fines Policy",
            content="Overdue fines are $0.25 per day, capped at $10 per item.",
            category="policy",
            persona_domain="shared",
            added_by_id=1,
            added_by_name="Sam",
        )
        assert entry.source_type == "manual"
        assert entry.review_status == "approved"

    # Step 2: Semantic search should find it
    mock_results = {"results": [{
        "text_content": "Overdue fines are $0.25 per day, capped at $10 per item.",
        "similarity": 0.91,
        "entity_type": "knowledge_entry",
        "entity_id": entry.id,
    }]}

    with patch.object(faq, '_semantic_search', new_callable=AsyncMock, return_value=mock_results):
        result = await faq.find_matching_faq(mock_db, "how much are overdue fines?", use_semantic=True)
        assert result is not None
        assert result.get("has_answer") is True
        assert "$0.25" in result.get("answer", "")


@pytest.mark.asyncio
async def test_expired_entries_excluded_from_search():
    """Expired knowledge entries should not appear in search results."""
    from app.services.faq_chatbot_service import FAQChatbotService
    from datetime import datetime, timedelta, timezone

    faq = FAQChatbotService()
    mock_db = AsyncMock()

    # Empty results because only match was expired
    with patch.object(faq, '_semantic_search', new_callable=AsyncMock, return_value={"results": []}):
        result = await faq.find_matching_faq(mock_db, "summer reading program?", use_semantic=True)
        assert result is None or result.get("has_answer") is False
```

- [ ] **Step 2: Run integration tests**

Run: `cd /opt/l30/backend && python -m pytest tests/integration/test_full_pipeline_flow.py -v`
Expected: PASS

- [ ] **Step 3: Run all pipeline tests together**

Run: `cd /opt/l30/backend && python -m pytest tests/ -k "knowledge_pipeline or faq_chatbot_semantic or qa_extraction or conflict_detection or synthetic_generation or document_auto_embed or agent_interaction or full_pipeline" -v`
Expected: ALL PASS

- [ ] **Step 4: Commit**

```bash
git add tests/integration/test_full_pipeline_flow.py
git commit -m "test: add integration tests for full knowledge pipeline flow"
```

---

## Task 12: Rebuild and Deploy

- [ ] **Step 1: Run full test suite**

Run: `cd /opt/l30/backend && python -m pytest tests/ -v --tb=short`
Expected: All tests pass

- [ ] **Step 2: Rebuild and restart backend**

```bash
cd /opt/l30 && docker compose up -d --build backend
```

- [ ] **Step 3: Verify deployment**

```bash
# Check container is healthy
docker compose ps backend

# Test new endpoints
curl -s http://localhost:8804/api/v1/knowledge-pipeline/stats | python3 -m json.tool

# Test semantic search still works
curl -s http://localhost:8804/api/v1/search/semantic?q=test | head -20
```

- [ ] **Step 4: Commit all remaining changes and push**

```bash
git add -A
git commit -m "feat: knowledge pipeline RAG layer - complete implementation"
git push origin main
```

---

## Summary

| Task | Description | New Files | Modified Files |
|------|-------------|-----------|---------------|
| 1 | Extend KnowledgeEntry model | 2 | 1 |
| 2 | Wire semantic search into FAQ chatbot | 1 | 1 |
| 3 | Wire RAG context into library agents | 1 | 1 |
| 4 | Knowledge pipeline service | 2 | 0 |
| 5 | Q&A extraction service | 2 | 0 |
| 6 | Conflict detection service | 2 | 0 |
| 7 | Synthetic generation service | 2 | 0 |
| 8 | Knowledge pipeline API endpoints | 2 | 1 |
| 9 | Auto-embed on document upload | 1 | 1 |
| 10 | Auto-capture patron interactions | 1 | 1 |
| 11 | Integration tests | 1 | 0 |
| 12 | Deploy | 0 | 0 |

**Total: 17 new files, 6 modified files, 12 tasks, ~60 steps**

---

## ERRATA -- Post-Review Fixes

The following corrections MUST be applied during implementation. They override the code snippets above where they conflict.

### Fix 1: text_hash Required on TextEmbedding

All `TextEmbedding()` constructors in Tasks 4 and 9 must include `text_hash`:

```python
import hashlib
# Add to every TextEmbedding constructor:
text_hash=hashlib.sha256(text.encode()).hexdigest(),
```

This applies to `_generate_and_store_embedding` (Task 4) and `_generate_chunk_embeddings` (Task 9).

### Fix 2: Auth Import Path

The import in Task 8 is wrong. Change:
```python
# WRONG:
from app.core.auth import require_staff, require_admin
# CORRECT:
from app.api.v1.dependencies import require_staff, require_admin
```

### Fix 3: Use pgvector Operator Instead of Python-Side Cosine

Task 2's `_semantic_search` must NOT iterate all embeddings in Python. Use pgvector's `<=>` cosine distance operator:

```python
from sqlalchemy import select, and_
from app.models.embeddings import TextEmbedding
from app.models.knowledge_base import KnowledgeEntry

async def _semantic_search(self, db, question: str, location_id: int | None = None, limit: int = 3) -> dict:
    embedding = await self.semantic_service.generate_embedding(question)
    if embedding is None:
        return {"results": []}

    now = datetime.now(timezone.utc)

    query = (
        select(
            TextEmbedding,
            KnowledgeEntry,
            TextEmbedding.embedding.cosine_distance(embedding).label("distance")
        )
        .join(KnowledgeEntry, and_(
            KnowledgeEntry.id == TextEmbedding.entity_id,
            TextEmbedding.entity_type == "knowledge_entry",
        ))
        .where(
            KnowledgeEntry.review_status == "approved",
            TextEmbedding.embedding.isnot(None),
        )
        .order_by("distance")
        .limit(limit * 2)  # over-fetch for post-filtering
    )

    results = await db.execute(query)
    rows = results.all()

    scored = []
    for emb, entry, distance in rows:
        similarity = 1 - distance
        if similarity < 0.7:
            continue
        if entry.expires_at and entry.expires_at < now:
            continue
        scored.append({
            "text_content": entry.content,
            "similarity": round(similarity, 4),
            "entity_type": "knowledge_entry",
            "entity_id": entry.id,
            "location_id": entry.location_id,
            "title": entry.title,
        })

    # Prefer matching location
    if location_id is not None:
        scored.sort(key=lambda x: (x.get("location_id") == location_id, x["similarity"]), reverse=True)

    return {"results": scored[:limit]}
```

### Fix 4: Maintain find_matching_faq Backward Compatibility

The existing `find_matching_faq` returns `Optional[Tuple[KnowledgeEntry, FAQPattern, int]]`. Do NOT change this signature. Instead:

1. Rename existing logic to `_pattern_match()`
2. Add `_semantic_search()` as a new private method
3. Modify `find_matching_faq` to try semantic first, fall back to pattern, keeping the same return type
4. Add a new `find_matching_faq_enhanced()` method that returns the richer dict format for new callers
5. List all callers of `find_matching_faq` and verify they still work

### Fix 5: Anonymization Gate on Patron Capture

Task 10 (auto-capture patron interactions) MUST be gated behind a feature flag until the anonymization pipeline (Plan 3) ships:

```python
# In the agent chat endpoint, before capturing:
import os
if os.getenv("KNOWLEDGE_PIPELINE_CAPTURE_ENABLED", "false").lower() == "true":
    try:
        await pipeline.ingest_patron_interaction(...)
    except Exception as e:
        logger.warning(f"Failed to capture interaction: {e}")
```

Default is OFF. Enable only after anonymization pipeline is implemented.

### Fix 6: Task Ordering Fix

Execute tasks in this corrected order:
1. Task 1 (model changes)
2. Task 5 (QAExtractionService) -- MOVED BEFORE Task 4
3. Task 4 (KnowledgePipelineService) -- uses QAExtractionService
4. Task 6 (ConflictDetectionService)
5. Task 7 (SyntheticGenerationService)
6. Task 2 (FAQ chatbot semantic search)
7. Task 3 (Library agent RAG)
8. Task 8 (API endpoints)
9. Task 9 (Auto-embed documents)
10. Task 10 (Auto-capture interactions)
11. Task 11 (Integration tests)
12. Task 12 (Deploy)

Also: make `_generate_and_store_embedding` and `_create_version` public methods on KnowledgePipelineService (remove underscore prefix) since SyntheticGenerationService calls them.

### Fix 7: Test Quality Improvements

Task 8 integration tests: replace `assert True` placeholders with actual HTTP client tests using the project's test client. At minimum:

```python
# Use httpx AsyncClient or the project's test fixture
async with AsyncClient(app=app, base_url="http://test") as client:
    response = await client.post("/api/v1/knowledge-pipeline/ingest/manual", json={...}, headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["source_type"] == "manual"
```

Task 10: test the actual endpoint, not the mock. Patch `KnowledgePipelineService.ingest_patron_interaction` and verify it was called after the chat endpoint completes.

Task 6: add at least one test with real numpy vectors to verify cosine distance calculation.

### Additional: Model Registration

Add `KnowledgeVersion` import to the models init file (check `app/models/__init__.py` or equivalent) so SQLAlchemy discovers it.

### Additional: Auto-Trigger Q&A Extraction on Document Upload

After `_generate_chunk_embeddings` completes in the document processing service, trigger Q&A extraction as a background task:

```python
from app.services.knowledge_pipeline_service import KnowledgePipelineService
pipeline = KnowledgePipelineService()
# After embedding generation:
background_tasks.add_task(pipeline.ingest_document, db=db, document_id=doc.id)
```
