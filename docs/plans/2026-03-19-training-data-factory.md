# Training Data Factory (Layer 2) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the Training Data Factory that converts knowledge entries and patron interactions into scored, curated training datasets for future model fine-tuning.

**Architecture:** Follows L30's existing patterns -- SQLAlchemy models, FastAPI router on the existing `knowledge-pipeline` prefix, Pydantic schemas, async service classes. Quality scoring is a composite 0-100 score with five weighted components. Three-bucket system (approved/review/rejected) with staff override capability. Per-persona pools with source diversity enforcement.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), PostgreSQL 16, asyncpg

**Depends on (Layer 1 -- already complete):** `KnowledgeEntry`, `KnowledgeVersion`, `KnowledgePipelineService`, `ConflictDetectionService`, `SyntheticGenerationService`, `FAQChatbotConversation`, `AgentConversation`

---

## Task 1: TrainingExample Model

**Files:**
- Create: `backend/app/models/training_example.py`
- Modify: `backend/app/models/__init__.py` (add imports)

### Step 1: Create training_example.py

- [ ] Create `backend/app/models/training_example.py`

```python
"""Training Data Factory model - scored instruction/response pairs for fine-tuning."""

import enum

from sqlalchemy import (
    Boolean, Column, DateTime, ForeignKey, Index, Integer, String, Text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.models.mixins import TimestampMixin


class TrainingBucket(str, enum.Enum):
    """Quality bucket assignment for training examples."""
    approved = "approved"
    review = "review"
    rejected = "rejected"


class TrainingSourceType(str, enum.Enum):
    """Source type of the training example."""
    manual = "manual"
    patron_interaction = "patron_interaction"
    document_import = "document_import"
    synthetic = "synthetic"


class TrainingExample(Base, TimestampMixin):
    """
    A single instruction/response training pair derived from a KnowledgeEntry
    or patron conversation. Scored and bucketed for fine-tuning readiness.

    Quality score is a composite 0-100:
      - Patron satisfaction (30%)
      - Staff correction bonus (25%)
      - Consistency (20%)
      - Freshness (15%)
      - Completeness (10%)
    """
    __tablename__ = "training_examples"

    id = Column(Integer, primary_key=True, index=True)

    # Source reference
    knowledge_entry_id = Column(
        Integer,
        ForeignKey("knowledge_entries.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Persona and location
    persona_domain = Column(String(50), nullable=True, index=True)
    location_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=True)

    # Training pair content
    instruction = Column(Text, nullable=False)  # User/patron question
    response = Column(Text, nullable=False)      # Assistant/agent answer

    # Source tracking
    source_type = Column(String(50), nullable=False, index=True)

    # Quality scoring
    quality_score = Column(Integer, nullable=False, default=0, index=True)  # 0-100
    quality_breakdown = Column(JSONB, nullable=True)  # Component scores

    # Bucket assignment
    bucket = Column(String(20), nullable=False, default="review", index=True)

    # Multi-turn conversation tracking
    is_multi_turn = Column(Boolean, default=False, nullable=False)
    turn_index = Column(Integer, nullable=True)  # 0-based turn position
    conversation_id = Column(String(100), nullable=True, index=True)  # Groups turns

    # Staff review fields
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    reviewed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True,
    )
    reviewed_by_name = Column(String(100), nullable=True)
    staff_override = Column(Boolean, default=False, nullable=False)
    override_reason = Column(Text, nullable=True)

    # Relationships
    knowledge_entry = relationship("KnowledgeEntry", foreign_keys=[knowledge_entry_id])
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])

    __table_args__ = (
        Index("ix_training_bucket_persona", "bucket", "persona_domain"),
        Index("ix_training_source_persona", "source_type", "persona_domain"),
        Index("ix_training_score_bucket", "quality_score", "bucket"),
        Index("ix_training_conversation", "conversation_id", "turn_index"),
    )

    def __repr__(self) -> str:
        return (
            f"<TrainingExample(id={self.id}, score={self.quality_score}, "
            f"bucket='{self.bucket}', persona='{self.persona_domain}')>"
        )
```

### Step 2: Register in models/__init__.py

- [ ] Add import and __all__ entry to `backend/app/models/__init__.py`

Add after the `knowledge_base` import block (around line 548):

```python
from .training_example import TrainingExample, TrainingBucket, TrainingSourceType
```

Add to `__all__` list (after the Knowledge Base entries):

```python
    # Training Data Factory
    'TrainingExample', 'TrainingBucket', 'TrainingSourceType',
```

### Step 3: Run migration

- [ ] Create table via inline SQL

```bash
docker exec l30-backend python -c "
import asyncio
from app.core.database import engine
from app.models.training_example import TrainingExample

async def migrate():
    async with engine.begin() as conn:
        await conn.run_sync(TrainingExample.__table__.create, checkfirst=True)
    print('training_examples table created')

asyncio.run(migrate())
"
```

### Step 4: Verify model loads

Run: `cd /opt/l30 && docker-compose exec backend python -c "from app.models import TrainingExample, TrainingBucket, TrainingSourceType; print('OK')"`
Expected: `OK`

### Step 5: Commit

```bash
git add backend/app/models/training_example.py backend/app/models/__init__.py
git commit -m "feat: add TrainingExample model for training data factory (Layer 2)"
```

---

## Task 2: QualityScoringService

**Files:**
- Create: `backend/app/services/quality_scoring_service.py`

### Step 1: Create quality_scoring_service.py

- [ ] Create `backend/app/services/quality_scoring_service.py`

```python
"""
Quality Scoring Service - composite scoring for training examples.

Weights (configurable via env vars):
  - Patron satisfaction:  30%  (TRAINING_WEIGHT_SATISFACTION)
  - Staff correction:     25%  (TRAINING_WEIGHT_CORRECTION)
  - Consistency:          20%  (TRAINING_WEIGHT_CONSISTENCY)
  - Freshness:            15%  (TRAINING_WEIGHT_FRESHNESS)
  - Completeness:         10%  (TRAINING_WEIGHT_COMPLETENESS)
"""

import logging
import os
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_base import KnowledgeEntry, FAQChatbotConversation

logger = logging.getLogger(__name__)

# Default weights - override via environment variables
DEFAULT_WEIGHTS = {
    "satisfaction": 0.30,
    "correction": 0.25,
    "consistency": 0.20,
    "freshness": 0.15,
    "completeness": 0.10,
}

# Bucket thresholds
APPROVED_THRESHOLD = 80
REVIEW_THRESHOLD = 40


@dataclass
class QualityScore:
    """Result of quality scoring with composite and component breakdown."""
    total: int  # 0-100
    satisfaction: int  # 0-100
    correction: int  # 0-100
    consistency: int  # 0-100
    freshness: int  # 0-100
    completeness: int  # 0-100
    bucket: str  # approved, review, rejected

    def to_breakdown(self) -> dict:
        return {
            "satisfaction": self.satisfaction,
            "correction": self.correction,
            "consistency": self.consistency,
            "freshness": self.freshness,
            "completeness": self.completeness,
        }


class QualityScoringService:
    """Scores training examples on a 0-100 composite scale."""

    def __init__(self):
        self.weights = self._load_weights()

    @staticmethod
    def _load_weights() -> dict[str, float]:
        """Load scoring weights from env vars or use defaults."""
        weights = {}
        for key, default in DEFAULT_WEIGHTS.items():
            env_key = f"TRAINING_WEIGHT_{key.upper()}"
            try:
                weights[key] = float(os.environ.get(env_key, default))
            except (ValueError, TypeError):
                weights[key] = default
        # Normalize so weights sum to 1.0
        total = sum(weights.values())
        if total > 0:
            weights = {k: v / total for k, v in weights.items()}
        return weights

    async def score_example(
        self,
        db: AsyncSession,
        entry: KnowledgeEntry,
        instruction: str = "",
        response: str = "",
    ) -> QualityScore:
        """
        Compute composite quality score for a knowledge entry / training pair.

        Args:
            db: Database session
            entry: The source KnowledgeEntry
            instruction: The formatted instruction text (user question)
            response: The formatted response text (assistant answer)

        Returns:
            QualityScore with composite score, component scores, and bucket
        """
        satisfaction = await self._score_satisfaction(db, entry)
        correction = self._score_staff_correction(entry)
        consistency = await self._score_consistency(db, entry)
        freshness = self._score_freshness(entry)
        completeness = self._score_completeness(instruction, response)

        total = int(round(
            satisfaction * self.weights["satisfaction"]
            + correction * self.weights["correction"]
            + consistency * self.weights["consistency"]
            + freshness * self.weights["freshness"]
            + completeness * self.weights["completeness"]
        ))

        # Clamp to 0-100
        total = max(0, min(100, total))
        bucket = self.assign_bucket(total)

        return QualityScore(
            total=total,
            satisfaction=satisfaction,
            correction=correction,
            consistency=consistency,
            freshness=freshness,
            completeness=completeness,
            bucket=bucket,
        )

    async def _score_satisfaction(
        self, db: AsyncSession, entry: KnowledgeEntry
    ) -> int:
        """
        Patron satisfaction: ratio of positive feedback from FAQChatbotConversation.

        Looks up conversations that matched this entry's FAQ. If no conversations
        exist, returns a neutral 50.

        Returns 0-100.
        """
        try:
            total_q = select(func.count(FAQChatbotConversation.id)).where(
                FAQChatbotConversation.matched_faq_id == entry.id,
                FAQChatbotConversation.was_helpful.isnot(None),
            )
            total_count = await db.scalar(total_q) or 0

            if total_count == 0:
                return 50  # Neutral -- no feedback available

            helpful_q = select(func.count(FAQChatbotConversation.id)).where(
                FAQChatbotConversation.matched_faq_id == entry.id,
                FAQChatbotConversation.was_helpful == True,  # noqa: E712
            )
            helpful_count = await db.scalar(helpful_q) or 0

            return int(round((helpful_count / total_count) * 100))

        except Exception:
            logger.exception("Error scoring satisfaction for entry %s", entry.id)
            return 50

    @staticmethod
    def _score_staff_correction(entry: KnowledgeEntry) -> int:
        """
        Staff correction bonus:
          - corrected (staff edited after patron interaction) = 100
          - uncorrected good (source_type=manual, approved) = 75
          - abandoned (rejected or no review) = 0

        Returns 0-100.
        """
        if entry.review_status == "rejected":
            return 0

        # Staff-authored or staff-corrected content
        if entry.source_type == "manual" and entry.review_status == "approved":
            return 75

        # Patron interaction that was reviewed and approved = staff corrected
        if entry.source_type == "patron_interaction" and entry.review_status == "approved":
            return 100

        # Document import approved = staff validated
        if entry.source_type == "document_import" and entry.review_status == "approved":
            return 75

        # Pending or unreviewed
        if entry.review_status == "pending":
            return 25

        return 0

    async def _score_consistency(
        self, db: AsyncSession, entry: KnowledgeEntry
    ) -> int:
        """
        Consistency: uses ConflictDetectionService to check for contradiction flags.
          - No conflicts detected = 100
          - Conflicts detected = 0

        Returns 0 or 100.
        """
        try:
            from app.services.conflict_detection_service import ConflictDetectionService
            svc = ConflictDetectionService()
            conflicts = await svc.check_entry(db, entry)
            return 0 if conflicts else 100
        except Exception:
            logger.exception("Error scoring consistency for entry %s", entry.id)
            return 100  # Assume no conflicts on error

    @staticmethod
    def _score_freshness(entry: KnowledgeEntry) -> int:
        """
        Freshness based on expires_at:
          - No expiry set = 100 (evergreen)
          - Not yet expired = 100
          - Within 30 days of expiry = 50
          - Expired = 0

        Returns 0, 50, or 100.
        """
        if entry.expires_at is None:
            return 100  # Evergreen content

        now = datetime.now(timezone.utc)
        expires = entry.expires_at
        # Make timezone-aware if naive
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)

        if now > expires:
            return 0  # Expired

        if (expires - now) <= timedelta(days=30):
            return 50  # Expiring soon

        return 100  # Still fresh

    @staticmethod
    def _score_completeness(instruction: str, response: str) -> int:
        """
        Completeness based on word count of instruction and response:
          - Both >20 words = 100
          - One <20 words = 50
          - Both <20 words (trivial) = 0

        Returns 0, 50, or 100.
        """
        instr_words = len(instruction.split()) if instruction else 0
        resp_words = len(response.split()) if response else 0

        if instr_words > 20 and resp_words > 20:
            return 100
        if instr_words > 20 or resp_words > 20:
            return 50
        return 0

    @staticmethod
    def assign_bucket(score: int) -> str:
        """
        Assign a training bucket based on quality score.

        Returns: 'approved', 'review', or 'rejected'
        """
        if score >= APPROVED_THRESHOLD:
            return "approved"
        if score >= REVIEW_THRESHOLD:
            return "review"
        return "rejected"
```

### Step 2: Verify service loads

Run: `cd /opt/l30 && docker-compose exec backend python -c "from app.services.quality_scoring_service import QualityScoringService, QualityScore; print('OK')"`
Expected: `OK`

### Step 3: Write unit tests

- [ ] Create `backend/tests/test_quality_scoring_service.py`

```python
"""Unit tests for QualityScoringService."""

import asyncio
import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.quality_scoring_service import (
    QualityScoringService,
    QualityScore,
    APPROVED_THRESHOLD,
    REVIEW_THRESHOLD,
)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def make_entry(**kwargs):
    """Create a mock KnowledgeEntry with sensible defaults."""
    entry = MagicMock()
    entry.id = kwargs.get("id", 1)
    entry.source_type = kwargs.get("source_type", "manual")
    entry.review_status = kwargs.get("review_status", "approved")
    entry.expires_at = kwargs.get("expires_at", None)
    entry.embedding_id = kwargs.get("embedding_id", None)
    entry.persona_domain = kwargs.get("persona_domain", "reference")
    return entry


# ---------------------------------------------------------------------------
# assign_bucket
# ---------------------------------------------------------------------------

class TestAssignBucket:
    def test_approved_at_threshold(self):
        assert QualityScoringService.assign_bucket(80) == "approved"

    def test_approved_above_threshold(self):
        assert QualityScoringService.assign_bucket(95) == "approved"

    def test_review_at_threshold(self):
        assert QualityScoringService.assign_bucket(40) == "review"

    def test_review_mid_range(self):
        assert QualityScoringService.assign_bucket(60) == "review"

    def test_review_just_below_approved(self):
        assert QualityScoringService.assign_bucket(79) == "review"

    def test_rejected_below_threshold(self):
        assert QualityScoringService.assign_bucket(39) == "rejected"

    def test_rejected_zero(self):
        assert QualityScoringService.assign_bucket(0) == "rejected"

    def test_rejected_negative_clamped(self):
        # Negative scores should still map to rejected
        assert QualityScoringService.assign_bucket(-5) == "rejected"


# ---------------------------------------------------------------------------
# _score_completeness
# ---------------------------------------------------------------------------

class TestScoreCompleteness:
    def test_both_long(self):
        q = "This is a question with more than twenty words " * 2
        a = "This is an answer with more than twenty words too " * 2
        assert QualityScoringService._score_completeness(q, a) == 100

    def test_one_short(self):
        q = "Short question"
        a = "This is a long answer with plenty of words to exceed the twenty word threshold by a good margin"
        assert QualityScoringService._score_completeness(q, a) == 50

    def test_both_short(self):
        assert QualityScoringService._score_completeness("Hi", "Hello") == 0

    def test_empty_strings(self):
        assert QualityScoringService._score_completeness("", "") == 0

    def test_none_like_empty(self):
        assert QualityScoringService._score_completeness("", "Short") == 0


# ---------------------------------------------------------------------------
# _score_freshness
# ---------------------------------------------------------------------------

class TestScoreFreshness:
    def test_no_expiry_evergreen(self):
        entry = make_entry(expires_at=None)
        assert QualityScoringService._score_freshness(entry) == 100

    def test_not_expired(self):
        future = datetime.now(timezone.utc) + timedelta(days=90)
        entry = make_entry(expires_at=future)
        assert QualityScoringService._score_freshness(entry) == 100

    def test_expiring_soon(self):
        soon = datetime.now(timezone.utc) + timedelta(days=15)
        entry = make_entry(expires_at=soon)
        assert QualityScoringService._score_freshness(entry) == 50

    def test_expired(self):
        past = datetime.now(timezone.utc) - timedelta(days=1)
        entry = make_entry(expires_at=past)
        assert QualityScoringService._score_freshness(entry) == 0

    def test_expiring_exactly_30_days(self):
        boundary = datetime.now(timezone.utc) + timedelta(days=30)
        entry = make_entry(expires_at=boundary)
        assert QualityScoringService._score_freshness(entry) == 50


# ---------------------------------------------------------------------------
# _score_staff_correction
# ---------------------------------------------------------------------------

class TestScoreStaffCorrection:
    def test_manual_approved(self):
        entry = make_entry(source_type="manual", review_status="approved")
        assert QualityScoringService._score_staff_correction(entry) == 75

    def test_patron_interaction_approved(self):
        entry = make_entry(source_type="patron_interaction", review_status="approved")
        assert QualityScoringService._score_staff_correction(entry) == 100

    def test_document_import_approved(self):
        entry = make_entry(source_type="document_import", review_status="approved")
        assert QualityScoringService._score_staff_correction(entry) == 75

    def test_rejected(self):
        entry = make_entry(source_type="manual", review_status="rejected")
        assert QualityScoringService._score_staff_correction(entry) == 0

    def test_pending(self):
        entry = make_entry(source_type="patron_interaction", review_status="pending")
        assert QualityScoringService._score_staff_correction(entry) == 25


# ---------------------------------------------------------------------------
# _score_satisfaction (async - needs mock db)
# ---------------------------------------------------------------------------

class TestScoreSatisfaction:
    def test_no_feedback_returns_neutral(self):
        db = AsyncMock()
        db.scalar = AsyncMock(return_value=0)
        entry = make_entry()
        svc = QualityScoringService()
        result = asyncio.get_event_loop().run_until_complete(
            svc._score_satisfaction(db, entry)
        )
        assert result == 50

    def test_all_positive(self):
        db = AsyncMock()
        # First call = total count, second call = helpful count
        db.scalar = AsyncMock(side_effect=[10, 10])
        entry = make_entry()
        svc = QualityScoringService()
        result = asyncio.get_event_loop().run_until_complete(
            svc._score_satisfaction(db, entry)
        )
        assert result == 100

    def test_half_positive(self):
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[10, 5])
        entry = make_entry()
        svc = QualityScoringService()
        result = asyncio.get_event_loop().run_until_complete(
            svc._score_satisfaction(db, entry)
        )
        assert result == 50

    def test_no_positive(self):
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[10, 0])
        entry = make_entry()
        svc = QualityScoringService()
        result = asyncio.get_event_loop().run_until_complete(
            svc._score_satisfaction(db, entry)
        )
        assert result == 0


# ---------------------------------------------------------------------------
# _score_consistency (async - needs mock)
# ---------------------------------------------------------------------------

class TestScoreConsistency:
    def test_no_conflicts(self):
        db = AsyncMock()
        entry = make_entry()
        svc = QualityScoringService()
        with patch(
            "app.services.quality_scoring_service.ConflictDetectionService"
        ) as MockCDS:
            MockCDS.return_value.check_entry = AsyncMock(return_value=[])
            result = asyncio.get_event_loop().run_until_complete(
                svc._score_consistency(db, entry)
            )
        assert result == 100

    def test_has_conflicts(self):
        db = AsyncMock()
        entry = make_entry()
        svc = QualityScoringService()
        with patch(
            "app.services.quality_scoring_service.ConflictDetectionService"
        ) as MockCDS:
            MockCDS.return_value.check_entry = AsyncMock(
                return_value=[{"entry_id": 99, "similarity": 0.95}]
            )
            result = asyncio.get_event_loop().run_until_complete(
                svc._score_consistency(db, entry)
            )
        assert result == 0


# ---------------------------------------------------------------------------
# score_example (integration of all components)
# ---------------------------------------------------------------------------

class TestScoreExample:
    def test_high_quality_entry(self):
        """Manual, approved, no expiry, long content, no conflicts, good feedback."""
        db = AsyncMock()
        # satisfaction: total=10, helpful=9 -> 90
        db.scalar = AsyncMock(side_effect=[10, 9])
        entry = make_entry(
            source_type="manual",
            review_status="approved",
            expires_at=None,
        )
        svc = QualityScoringService()
        long_q = "What are the library hours and how can I access " * 3
        long_a = "The library is open Monday through Saturday from " * 3

        with patch(
            "app.services.quality_scoring_service.ConflictDetectionService"
        ) as MockCDS:
            MockCDS.return_value.check_entry = AsyncMock(return_value=[])
            result = asyncio.get_event_loop().run_until_complete(
                svc.score_example(db, entry, long_q, long_a)
            )

        assert result.bucket == "approved"
        assert result.total >= 80
        assert result.satisfaction == 90
        assert result.correction == 75
        assert result.consistency == 100
        assert result.freshness == 100
        assert result.completeness == 100

    def test_low_quality_entry(self):
        """Rejected, expired, short, conflicts, no feedback."""
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[10, 0])
        past = datetime.now(timezone.utc) - timedelta(days=5)
        entry = make_entry(
            source_type="patron_interaction",
            review_status="rejected",
            expires_at=past,
        )
        svc = QualityScoringService()

        with patch(
            "app.services.quality_scoring_service.ConflictDetectionService"
        ) as MockCDS:
            MockCDS.return_value.check_entry = AsyncMock(
                return_value=[{"entry_id": 5}]
            )
            result = asyncio.get_event_loop().run_until_complete(
                svc.score_example(db, entry, "Hi", "Bye")
            )

        assert result.bucket == "rejected"
        assert result.total < 40
```

### Step 4: Run tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_quality_scoring_service.py -v
```

### Step 5: Commit

```bash
git add backend/app/services/quality_scoring_service.py backend/tests/test_quality_scoring_service.py
git commit -m "feat: add QualityScoringService with composite 0-100 scoring and unit tests"
```

---

## Task 3: TrainingDataFormatterService

**Files:**
- Create: `backend/app/services/training_data_formatter_service.py`

### Step 1: Create training_data_formatter_service.py

- [ ] Create `backend/app/services/training_data_formatter_service.py`

```python
"""
Training Data Formatter Service - converts knowledge entries and conversations
into instruction/response training pairs.

Output format per example:
    User: [patron question]
    Assistant: [agent response]

Multi-turn conversations become multiple training examples, one per turn.
"""

import json
import logging
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ai_agents import AgentConversation
from app.models.knowledge_base import KnowledgeEntry
from app.models.training_example import TrainingExample

logger = logging.getLogger(__name__)


class TrainingDataFormatterService:
    """Converts raw knowledge and conversations into training-ready pairs."""

    def format_knowledge_entry(
        self, entry: KnowledgeEntry
    ) -> list[dict]:
        """
        Convert a KnowledgeEntry into one or more instruction/response dicts.

        For entries with Q&A-style content (title=question, content=answer),
        produces a single pair. For richer entries, the title becomes the
        instruction and the full content becomes the response.

        Returns:
            List of dicts with keys: instruction, response, source_type,
            persona_domain, knowledge_entry_id, is_multi_turn, turn_index
        """
        if not entry.title or not entry.content:
            return []

        instruction = entry.title.strip()
        response = entry.content.strip()

        # If content has Q: / A: format, parse it
        if response.startswith("Q:") and "\
A:" in response:
            lines = response.split("\
A:", 1)
            parsed_q = lines[0].replace("Q:", "").strip()
            parsed_a = lines[1].strip() if len(lines) > 1 else ""
            if parsed_q and parsed_a:
                instruction = parsed_q
                response = parsed_a

        return [{
            "instruction": instruction,
            "response": response,
            "source_type": entry.source_type or "manual",
            "persona_domain": entry.persona_domain,
            "knowledge_entry_id": entry.id,
            "is_multi_turn": False,
            "turn_index": None,
            "conversation_id": None,
        }]

    def format_multi_turn_conversation(
        self, conversation: AgentConversation
    ) -> list[dict]:
        """
        Convert a multi-turn AgentConversation into individual training examples.

        If conversation_context contains previous turns, each turn becomes a
        separate training example. The current user_message/agent_response is
        always the last turn.

        Returns:
            List of dicts with the same keys as format_knowledge_entry, plus
            is_multi_turn=True and sequential turn_index.
        """
        examples = []
        conversation_id = conversation.session_id or str(conversation.id)
        turn_index = 0

        # Parse previous turns from conversation_context
        context = conversation.conversation_context
        if isinstance(context, dict) and "messages" in context:
            messages = context["messages"]
            # messages is expected to be a list of {"role": "user"|"assistant", "content": "..."}
            i = 0
            while i < len(messages) - 1:
                user_msg = messages[i]
                asst_msg = messages[i + 1]
                if (
                    isinstance(user_msg, dict)
                    and isinstance(asst_msg, dict)
                    and user_msg.get("role") == "user"
                    and asst_msg.get("role") == "assistant"
                ):
                    examples.append({
                        "instruction": user_msg["content"].strip(),
                        "response": asst_msg["content"].strip(),
                        "source_type": "patron_interaction",
                        "persona_domain": None,  # Will be set by caller if known
                        "knowledge_entry_id": None,
                        "is_multi_turn": True,
                        "turn_index": turn_index,
                        "conversation_id": conversation_id,
                    })
                    turn_index += 1
                    i += 2
                else:
                    i += 1

        # Current turn is always included
        if conversation.user_message and conversation.agent_response:
            examples.append({
                "instruction": conversation.user_message.strip(),
                "response": conversation.agent_response.strip(),
                "source_type": "patron_interaction",
                "persona_domain": None,
                "knowledge_entry_id": None,
                "is_multi_turn": len(examples) > 0 or turn_index > 0,
                "turn_index": turn_index,
                "conversation_id": conversation_id,
            })

        return examples

    async def export_jsonl(
        self,
        db: AsyncSession,
        persona_domain: Optional[str] = None,
        min_score: int = 80,
    ) -> str:
        """
        Export approved training examples as JSONL for fine-tuning.

        Each line is a JSON object:
        {"instruction": "...", "response": "...", "persona_domain": "...", "quality_score": N}

        Args:
            db: Database session
            persona_domain: Filter by persona (None = all)
            min_score: Minimum quality score (default 80 = approved bucket)

        Returns:
            JSONL string
        """
        query = (
            select(TrainingExample)
            .where(
                TrainingExample.bucket == "approved",
                TrainingExample.quality_score >= min_score,
            )
            .order_by(TrainingExample.quality_score.desc())
        )

        if persona_domain:
            query = query.where(TrainingExample.persona_domain == persona_domain)

        result = await db.execute(query)
        examples = result.scalars().all()

        lines = []
        for ex in examples:
            record = {
                "instruction": ex.instruction,
                "response": ex.response,
                "persona_domain": ex.persona_domain,
                "quality_score": ex.quality_score,
            }
            lines.append(json.dumps(record, ensure_ascii=False))

        return "\
".join(lines)
```

### Step 2: Write unit tests

- [ ] Create `backend/tests/test_training_data_formatter_service.py`

```python
"""Unit tests for TrainingDataFormatterService."""

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock

from app.services.training_data_formatter_service import TrainingDataFormatterService


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def make_entry(**kwargs):
    entry = MagicMock()
    entry.id = kwargs.get("id", 1)
    entry.title = kwargs.get("title", "What are the library hours?")
    entry.content = kwargs.get("content", "The library is open Mon-Sat 9am-8pm and Sun 1pm-5pm.")
    entry.source_type = kwargs.get("source_type", "manual")
    entry.persona_domain = kwargs.get("persona_domain", "reference")
    return entry


def make_conversation(**kwargs):
    conv = MagicMock()
    conv.id = kwargs.get("id", 10)
    conv.session_id = kwargs.get("session_id", "sess-abc-123")
    conv.user_message = kwargs.get("user_message", "Do you have ebook access?")
    conv.agent_response = kwargs.get("agent_response", "Yes, we offer free ebook access through our digital catalog.")
    conv.conversation_context = kwargs.get("conversation_context", None)
    return conv


# ---------------------------------------------------------------------------
# format_knowledge_entry
# ---------------------------------------------------------------------------

class TestFormatKnowledgeEntry:
    def test_basic_entry(self):
        svc = TrainingDataFormatterService()
        entry = make_entry()
        pairs = svc.format_knowledge_entry(entry)
        assert len(pairs) == 1
        assert pairs[0]["instruction"] == "What are the library hours?"
        assert "Mon-Sat" in pairs[0]["response"]
        assert pairs[0]["is_multi_turn"] is False
        assert pairs[0]["source_type"] == "manual"

    def test_qa_format_content(self):
        svc = TrainingDataFormatterService()
        entry = make_entry(
            title="Library FAQ",
            content="Q: What are the fees?\
A: There are no fees for basic services.",
        )
        pairs = svc.format_knowledge_entry(entry)
        assert len(pairs) == 1
        assert pairs[0]["instruction"] == "What are the fees?"
        assert "no fees" in pairs[0]["response"]

    def test_empty_entry_returns_nothing(self):
        svc = TrainingDataFormatterService()
        entry = make_entry(title="", content="")
        pairs = svc.format_knowledge_entry(entry)
        assert len(pairs) == 0

    def test_preserves_metadata(self):
        svc = TrainingDataFormatterService()
        entry = make_entry(
            id=42,
            persona_domain="youth",
            source_type="document_import",
        )
        pairs = svc.format_knowledge_entry(entry)
        assert pairs[0]["knowledge_entry_id"] == 42
        assert pairs[0]["persona_domain"] == "youth"
        assert pairs[0]["source_type"] == "document_import"


# ---------------------------------------------------------------------------
# format_multi_turn_conversation
# ---------------------------------------------------------------------------

class TestFormatMultiTurnConversation:
    def test_single_turn(self):
        svc = TrainingDataFormatterService()
        conv = make_conversation()
        examples = svc.format_multi_turn_conversation(conv)
        assert len(examples) == 1
        assert examples[0]["instruction"] == "Do you have ebook access?"
        assert examples[0]["is_multi_turn"] is False
        assert examples[0]["turn_index"] == 0

    def test_multi_turn_with_context(self):
        svc = TrainingDataFormatterService()
        conv = make_conversation(
            conversation_context={
                "messages": [
                    {"role": "user", "content": "Hi there"},
                    {"role": "assistant", "content": "Hello! How can I help?"},
                    {"role": "user", "content": "What books do you have?"},
                    {"role": "assistant", "content": "We have thousands of titles."},
                ]
            }
        )
        examples = svc.format_multi_turn_conversation(conv)
        assert len(examples) == 3  # 2 from context + 1 current
        assert examples[0]["turn_index"] == 0
        assert examples[0]["instruction"] == "Hi there"
        assert examples[1]["turn_index"] == 1
        assert examples[2]["turn_index"] == 2
        assert all(e["conversation_id"] == "sess-abc-123" for e in examples)
        assert all(e["is_multi_turn"] is True for e in examples)

    def test_empty_context(self):
        svc = TrainingDataFormatterService()
        conv = make_conversation(conversation_context={})
        examples = svc.format_multi_turn_conversation(conv)
        assert len(examples) == 1

    def test_no_current_message(self):
        svc = TrainingDataFormatterService()
        conv = make_conversation(user_message="", agent_response="")
        examples = svc.format_multi_turn_conversation(conv)
        assert len(examples) == 0


# ---------------------------------------------------------------------------
# export_jsonl
# ---------------------------------------------------------------------------

class TestExportJsonl:
    def test_exports_approved_examples(self):
        svc = TrainingDataFormatterService()
        # Mock db to return training examples
        mock_example = MagicMock()
        mock_example.instruction = "What is the Dewey system?"
        mock_example.response = "The Dewey Decimal Classification organizes library materials."
        mock_example.persona_domain = "reference"
        mock_example.quality_score = 92

        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalars.return_value.all.return_value = [mock_example]
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.export_jsonl(db, persona_domain="reference", min_score=80)
        )
        lines = result.strip().split("\
")
        assert len(lines) == 1
        data = json.loads(lines[0])
        assert data["instruction"] == "What is the Dewey system?"
        assert data["quality_score"] == 92

    def test_empty_export(self):
        svc = TrainingDataFormatterService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalars.return_value.all.return_value = []
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.export_jsonl(db)
        )
        assert result == ""
```

### Step 3: Run tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_training_data_formatter_service.py -v
```

### Step 4: Commit

```bash
git add backend/app/services/training_data_formatter_service.py backend/tests/test_training_data_formatter_service.py
git commit -m "feat: add TrainingDataFormatterService with instruction/response formatting and JSONL export"
```

---

## Task 4: TrainingPipelineService (Orchestrator)

**Files:**
- Create: `backend/app/services/training_pipeline_service.py`

### Step 1: Create training_pipeline_service.py

- [ ] Create `backend/app/services/training_pipeline_service.py`

```python
"""
Training Pipeline Service - orchestrates the full training data lifecycle.

Flow: KnowledgeEntry -> format -> score -> bucket -> persist TrainingExample

Source diversity rule: No single source_type may exceed 50% of the approved
pool per persona domain.
"""

import logging
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_base import KnowledgeEntry
from app.models.training_example import TrainingExample
from app.services.quality_scoring_service import QualityScoringService
from app.services.training_data_formatter_service import TrainingDataFormatterService

logger = logging.getLogger(__name__)

# Readiness target per persona
READINESS_TARGET = 1000

# Source diversity cap
SOURCE_DIVERSITY_CAP = 0.50


class TrainingPipelineService:
    """Orchestrates formatting, scoring, bucketing, and persisting training examples."""

    def __init__(self):
        self.formatter = TrainingDataFormatterService()
        self.scorer = QualityScoringService()

    async def process_entry(
        self, db: AsyncSession, knowledge_entry_id: int
    ) -> list[TrainingExample]:
        """
        Process a single KnowledgeEntry through the full pipeline:
        format -> score -> bucket -> persist.

        Returns list of persisted TrainingExample rows (usually 1, can be 0 if
        entry cannot be formatted).
        """
        result = await db.execute(
            select(KnowledgeEntry).where(KnowledgeEntry.id == knowledge_entry_id)
        )
        entry = result.scalar_one_or_none()
        if entry is None:
            logger.warning("KnowledgeEntry %s not found", knowledge_entry_id)
            return []

        # Check if already processed
        existing = await db.scalar(
            select(func.count(TrainingExample.id)).where(
                TrainingExample.knowledge_entry_id == knowledge_entry_id
            )
        )
        if existing and existing > 0:
            logger.debug("Entry %s already has %d training examples", knowledge_entry_id, existing)
            return []

        # Format
        pairs = self.formatter.format_knowledge_entry(entry)
        if not pairs:
            logger.debug("Entry %s produced no training pairs", knowledge_entry_id)
            return []

        # Score and persist each pair
        examples = []
        for pair in pairs:
            score = await self.scorer.score_example(
                db, entry, pair["instruction"], pair["response"]
            )

            example = TrainingExample(
                knowledge_entry_id=entry.id,
                persona_domain=pair["persona_domain"],
                location_id=entry.location_id,
                instruction=pair["instruction"],
                response=pair["response"],
                source_type=pair["source_type"],
                quality_score=score.total,
                quality_breakdown=score.to_breakdown(),
                bucket=score.bucket,
                is_multi_turn=pair["is_multi_turn"],
                turn_index=pair["turn_index"],
                conversation_id=pair["conversation_id"],
            )
            db.add(example)
            examples.append(example)

        await db.flush()
        logger.info(
            "Processed entry %s: %d examples (bucket=%s, score=%s)",
            knowledge_entry_id,
            len(examples),
            examples[0].bucket if examples else "N/A",
            examples[0].quality_score if examples else "N/A",
        )
        return examples

    async def process_batch(
        self,
        db: AsyncSession,
        persona_domain: Optional[str] = None,
        limit: int = 100,
    ) -> list[TrainingExample]:
        """
        Batch-process unprocessed KnowledgeEntries into training examples.

        Finds entries that have no corresponding TrainingExample yet and
        processes them.

        Args:
            db: Database session
            persona_domain: Filter by persona (None = all)
            limit: Max entries to process in one batch

        Returns:
            List of all created TrainingExample rows
        """
        # Find entries without training examples
        subq = select(TrainingExample.knowledge_entry_id).where(
            TrainingExample.knowledge_entry_id.isnot(None)
        ).distinct()

        query = (
            select(KnowledgeEntry)
            .where(KnowledgeEntry.id.notin_(subq))
            .limit(limit)
        )

        if persona_domain:
            query = query.where(KnowledgeEntry.persona_domain == persona_domain)

        result = await db.execute(query)
        entries = result.scalars().all()

        all_examples = []
        for entry in entries:
            try:
                examples = await self.process_entry(db, entry.id)
                all_examples.extend(examples)
            except Exception:
                logger.exception("Failed to process entry %s in batch", entry.id)
                continue

        logger.info(
            "Batch processed %d entries -> %d training examples (domain=%s)",
            len(entries), len(all_examples), persona_domain,
        )
        return all_examples

    async def check_source_diversity(
        self, db: AsyncSession, persona_domain: str
    ) -> dict:
        """
        Check source diversity for a persona domain.

        Returns dict with:
          - source_breakdown: {source_type: count}
          - total_approved: int
          - violations: list of source_types exceeding 50%
          - is_diverse: bool
        """
        query = (
            select(
                TrainingExample.source_type,
                func.count(TrainingExample.id).label("cnt"),
            )
            .where(
                TrainingExample.bucket == "approved",
                TrainingExample.persona_domain == persona_domain,
            )
            .group_by(TrainingExample.source_type)
        )

        result = await db.execute(query)
        rows = result.all()

        breakdown = {row[0]: row[1] for row in rows}
        total = sum(breakdown.values())

        violations = []
        if total > 0:
            for source, count in breakdown.items():
                if (count / total) > SOURCE_DIVERSITY_CAP:
                    violations.append(source)

        return {
            "source_breakdown": breakdown,
            "total_approved": total,
            "violations": violations,
            "is_diverse": len(violations) == 0,
        }

    async def get_readiness(
        self, db: AsyncSession, persona_domain: str
    ) -> dict:
        """
        Check progress toward the 1,000-example readiness target.

        Returns dict with:
          - approved_count: int
          - target: int (1000)
          - percentage: float (0-100)
          - is_ready: bool
          - review_pending: int
        """
        approved_count = await db.scalar(
            select(func.count(TrainingExample.id)).where(
                TrainingExample.bucket == "approved",
                TrainingExample.persona_domain == persona_domain,
            )
        ) or 0

        review_pending = await db.scalar(
            select(func.count(TrainingExample.id)).where(
                TrainingExample.bucket == "review",
                TrainingExample.persona_domain == persona_domain,
            )
        ) or 0

        percentage = min(100.0, round((approved_count / READINESS_TARGET) * 100, 1))

        return {
            "approved_count": approved_count,
            "target": READINESS_TARGET,
            "percentage": percentage,
            "is_ready": approved_count >= READINESS_TARGET,
            "review_pending": review_pending,
        }

    async def reprocess_entry(
        self, db: AsyncSession, training_example_id: int
    ) -> Optional[TrainingExample]:
        """
        Re-score an existing training example (e.g., after staff edits the
        source knowledge entry).

        Returns the updated TrainingExample or None if not found.
        """
        result = await db.execute(
            select(TrainingExample).where(TrainingExample.id == training_example_id)
        )
        example = result.scalar_one_or_none()
        if example is None:
            logger.warning("TrainingExample %s not found", training_example_id)
            return None

        # If it was overridden by staff, don't re-score
        if example.staff_override:
            logger.info("Skipping re-score for overridden example %s", training_example_id)
            return example

        # Get the source entry (if still exists)
        entry = None
        if example.knowledge_entry_id:
            entry_result = await db.execute(
                select(KnowledgeEntry).where(
                    KnowledgeEntry.id == example.knowledge_entry_id
                )
            )
            entry = entry_result.scalar_one_or_none()

        if entry is None:
            # Can't re-score without source entry
            logger.warning(
                "Source entry for training example %s not found, skipping re-score",
                training_example_id,
            )
            return example

        score = await self.scorer.score_example(
            db, entry, example.instruction, example.response
        )

        example.quality_score = score.total
        example.quality_breakdown = score.to_breakdown()
        example.bucket = score.bucket

        await db.flush()
        logger.info(
            "Re-scored training example %s: score=%d, bucket=%s",
            training_example_id, score.total, score.bucket,
        )
        return example
```

### Step 2: Write unit tests

- [ ] Create `backend/tests/test_training_pipeline_service.py`

```python
"""Unit tests for TrainingPipelineService."""

import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.training_pipeline_service import (
    TrainingPipelineService,
    READINESS_TARGET,
    SOURCE_DIVERSITY_CAP,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_entry(**kwargs):
    entry = MagicMock()
    entry.id = kwargs.get("id", 1)
    entry.title = kwargs.get("title", "How do I get a library card?")
    entry.content = kwargs.get("content", "Visit our front desk with a valid photo ID and proof of address.")
    entry.source_type = kwargs.get("source_type", "manual")
    entry.review_status = kwargs.get("review_status", "approved")
    entry.persona_domain = kwargs.get("persona_domain", "reference")
    entry.location_id = kwargs.get("location_id", None)
    entry.expires_at = kwargs.get("expires_at", None)
    entry.embedding_id = kwargs.get("embedding_id", None)
    return entry


def make_mock_db_for_process(entry, existing_count=0):
    """Return a mock db that returns the given entry and existing count."""
    db = AsyncMock()

    # First execute = select KnowledgeEntry
    entry_result = MagicMock()
    entry_result.scalar_one_or_none.return_value = entry

    # Second scalar = count of existing training examples
    # Third+ scalar calls = for quality scoring (satisfaction)
    db.execute = AsyncMock(return_value=entry_result)
    db.scalar = AsyncMock(side_effect=[existing_count, 0])  # existing count, then satisfaction total=0
    db.add = MagicMock()
    db.flush = AsyncMock()

    return db


# ---------------------------------------------------------------------------
# check_source_diversity
# ---------------------------------------------------------------------------

class TestCheckSourceDiversity:
    def test_diverse_pool(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = [
            ("manual", 30),
            ("patron_interaction", 40),
            ("document_import", 30),
        ]
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.check_source_diversity(db, "reference")
        )
        assert result["is_diverse"] is True
        assert result["total_approved"] == 100
        assert len(result["violations"]) == 0

    def test_violation_detected(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = [
            ("manual", 60),
            ("patron_interaction", 20),
            ("document_import", 20),
        ]
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.check_source_diversity(db, "reference")
        )
        assert result["is_diverse"] is False
        assert "manual" in result["violations"]

    def test_empty_pool(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = []
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.check_source_diversity(db, "reference")
        )
        assert result["is_diverse"] is True
        assert result["total_approved"] == 0


# ---------------------------------------------------------------------------
# get_readiness
# ---------------------------------------------------------------------------

class TestGetReadiness:
    def test_not_ready(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[500, 100])

        result = asyncio.get_event_loop().run_until_complete(
            svc.get_readiness(db, "reference")
        )
        assert result["approved_count"] == 500
        assert result["target"] == 1000
        assert result["percentage"] == 50.0
        assert result["is_ready"] is False
        assert result["review_pending"] == 100

    def test_ready(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[1200, 50])

        result = asyncio.get_event_loop().run_until_complete(
            svc.get_readiness(db, "reference")
        )
        assert result["is_ready"] is True
        assert result["percentage"] == 100.0

    def test_zero_examples(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[0, 0])

        result = asyncio.get_event_loop().run_until_complete(
            svc.get_readiness(db, "reference")
        )
        assert result["percentage"] == 0.0
        assert result["is_ready"] is False


# ---------------------------------------------------------------------------
# reprocess_entry
# ---------------------------------------------------------------------------

class TestReprocessEntry:
    def test_skips_overridden(self):
        svc = TrainingPipelineService()
        example = MagicMock()
        example.staff_override = True
        example.id = 5

        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = example
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.reprocess_entry(db, 5)
        )
        assert result is example  # Returned unchanged

    def test_not_found(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.reprocess_entry(db, 999)
        )
        assert result is None
```

### Step 3: Run tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_training_pipeline_service.py -v
```

### Step 4: Commit

```bash
git add backend/app/services/training_pipeline_service.py backend/tests/test_training_pipeline_service.py
git commit -m "feat: add TrainingPipelineService orchestrator with diversity checks and readiness tracking"
```

---

## Task 5: Staff Review & Override Endpoints

**Files:**
- Modify: `backend/app/api/v1/knowledge_pipeline.py` (existing router)

### Step 1: Add Pydantic schemas and endpoints

- [ ] Add new schemas and endpoints to `backend/app/api/v1/knowledge_pipeline.py`

Append the following **schemas** after the existing `PipelineStatsResponse` class:

```python
# ============================================================================
# Training Data Factory Schemas
# ============================================================================


class TrainingExampleResponse(BaseModel):
    id: int
    knowledge_entry_id: Optional[int]
    persona_domain: Optional[str]
    instruction: str
    response: str
    source_type: str
    quality_score: int
    quality_breakdown: Optional[dict]
    bucket: str
    is_multi_turn: bool
    turn_index: Optional[int]
    conversation_id: Optional[str]
    created_at: datetime
    reviewed_at: Optional[datetime]
    reviewed_by_name: Optional[str]
    staff_override: bool
    override_reason: Optional[str]

    model_config = {"from_attributes": True}


class TrainingOverrideRequest(BaseModel):
    bucket: str = Field(..., pattern=r"^(approved|review|rejected)$")
    reason: str = Field(..., min_length=1, max_length=1000)


class TrainingStatsResponse(BaseModel):
    per_persona: dict[str, dict]  # {domain: {approved: N, review: N, rejected: N}}
    pending_review_count: int
    quality_distribution: dict[str, int]  # {"0-19": N, "20-39": N, "40-59": N, "60-79": N, "80-100": N}
    source_breakdown: dict[str, int]  # {source_type: count}
    readiness: dict[str, dict]  # {domain: {approved_count, target, percentage, is_ready}}


class TrainingBatchRequest(BaseModel):
    persona_domain: Optional[str] = Field(None, max_length=50)
    limit: int = Field(default=100, ge=1, le=500)
```

Append the following **imports** at the top of the file (add to existing imports):

```python
from ...models.training_example import TrainingExample
from ...services.training_pipeline_service import TrainingPipelineService
```

Append the following **endpoints** after the existing `get_stats` endpoint:

```python
# ============================================================================
# Training Data Factory Endpoints
# ============================================================================


@router.get("/training/review-queue", response_model=list[TrainingExampleResponse])
async def get_review_queue(
    persona_domain: Optional[str] = Query(None, description="Filter by persona domain"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> list[TrainingExample]:
    """Return paginated list of training examples in the review bucket."""
    query = (
        select(TrainingExample)
        .where(TrainingExample.bucket == "review")
        .order_by(TrainingExample.quality_score.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    if persona_domain:
        query = query.where(TrainingExample.persona_domain == persona_domain)

    result = await db.execute(query)
    return list(result.scalars().all())


@router.post("/training/{example_id}/approve", response_model=TrainingExampleResponse)
async def approve_training_example(
    example_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> TrainingExample:
    """Staff approves a training example, moving it to the approved bucket."""
    result = await db.execute(
        select(TrainingExample).where(TrainingExample.id == example_id)
    )
    example = result.scalar_one_or_none()
    if example is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Training example not found")

    example.bucket = "approved"
    example.reviewed_at = func.now()
    example.reviewed_by_id = current_user.id
    example.reviewed_by_name = getattr(current_user, "display_name", None) or current_user.username
    example.staff_override = True
    example.override_reason = "Staff approved"

    await db.flush()
    return example


@router.post("/training/{example_id}/reject", response_model=TrainingExampleResponse)
async def reject_training_example(
    example_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> TrainingExample:
    """Staff rejects a training example, moving it to the rejected bucket."""
    result = await db.execute(
        select(TrainingExample).where(TrainingExample.id == example_id)
    )
    example = result.scalar_one_or_none()
    if example is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Training example not found")

    example.bucket = "rejected"
    example.reviewed_at = func.now()
    example.reviewed_by_id = current_user.id
    example.reviewed_by_name = getattr(current_user, "display_name", None) or current_user.username
    example.staff_override = True
    example.override_reason = "Staff rejected"

    await db.flush()
    return example


@router.post("/training/{example_id}/override", response_model=TrainingExampleResponse)
async def override_training_example(
    example_id: int,
    payload: TrainingOverrideRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> TrainingExample:
    """Staff overrides the bucket assignment with a reason."""
    result = await db.execute(
        select(TrainingExample).where(TrainingExample.id == example_id)
    )
    example = result.scalar_one_or_none()
    if example is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Training example not found")

    example.bucket = payload.bucket
    example.reviewed_at = func.now()
    example.reviewed_by_id = current_user.id
    example.reviewed_by_name = getattr(current_user, "display_name", None) or current_user.username
    example.staff_override = True
    example.override_reason = payload.reason

    await db.flush()
    return example


@router.get("/training/stats", response_model=TrainingStatsResponse)
async def get_training_stats(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Dashboard stats: per-persona counts, quality distribution, source breakdown, readiness."""
    pipeline_svc = TrainingPipelineService()

    # Per-persona bucket counts
    persona_rows = await db.execute(
        select(
            TrainingExample.persona_domain,
            TrainingExample.bucket,
            func.count(TrainingExample.id),
        )
        .group_by(TrainingExample.persona_domain, TrainingExample.bucket)
    )
    per_persona: dict[str, dict] = {}
    for domain, bucket, count in persona_rows:
        domain_key = domain or "unset"
        if domain_key not in per_persona:
            per_persona[domain_key] = {"approved": 0, "review": 0, "rejected": 0}
        per_persona[domain_key][bucket] = count

    # Pending review count
    pending_review_count = await db.scalar(
        select(func.count(TrainingExample.id)).where(
            TrainingExample.bucket == "review"
        )
    ) or 0

    # Quality distribution (5 bins)
    quality_dist = {"0-19": 0, "20-39": 0, "40-59": 0, "60-79": 0, "80-100": 0}
    dist_rows = await db.execute(
        select(TrainingExample.quality_score).select_from(TrainingExample)
    )
    for (score,) in dist_rows:
        if score < 20:
            quality_dist["0-19"] += 1
        elif score < 40:
            quality_dist["20-39"] += 1
        elif score < 60:
            quality_dist["40-59"] += 1
        elif score < 80:
            quality_dist["60-79"] += 1
        else:
            quality_dist["80-100"] += 1

    # Source breakdown
    source_rows = await db.execute(
        select(TrainingExample.source_type, func.count(TrainingExample.id))
        .group_by(TrainingExample.source_type)
    )
    source_breakdown = {row[0]: row[1] for row in source_rows}

    # Readiness per persona
    readiness = {}
    for domain in per_persona:
        if domain != "unset":
            readiness[domain] = await pipeline_svc.get_readiness(db, domain)

    return {
        "per_persona": per_persona,
        "pending_review_count": pending_review_count,
        "quality_distribution": quality_dist,
        "source_breakdown": source_breakdown,
        "readiness": readiness,
    }


@router.get("/training/export")
async def export_training_data(
    persona_domain: Optional[str] = Query(None, description="Persona domain to export"),
    min_score: int = Query(80, ge=0, le=100),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Export approved training examples as JSONL for fine-tuning (admin only)."""
    from fastapi.responses import Response

    formatter = TrainingDataFormatterService()
    jsonl = await formatter.export_jsonl(db, persona_domain=persona_domain, min_score=min_score)

    filename = f"training_{persona_domain or 'all'}_{min_score}+.jsonl"
    return Response(
        content=jsonl,
        media_type="application/jsonl",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/training/process-batch", status_code=status.HTTP_202_ACCEPTED)
async def trigger_batch_processing(
    payload: TrainingBatchRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
) -> dict:
    """Trigger batch processing of unprocessed entries (admin only, runs in background)."""

    async def _bg_process_batch(persona_domain: Optional[str], limit: int):
        from app.core.database import get_async_session
        async with get_async_session() as session:
            try:
                svc = TrainingPipelineService()
                examples = await svc.process_batch(session, persona_domain=persona_domain, limit=limit)
                await session.commit()
                logger.info("Batch processing complete: %d examples created", len(examples))
            except Exception:
                await session.rollback()
                logger.exception("Background batch processing failed")

    background_tasks.add_task(_bg_process_batch, payload.persona_domain, payload.limit)
    return {"status": "accepted", "message": f"Batch processing queued (limit={payload.limit})"}
```

Also add the import for `TrainingDataFormatterService` to the imports section:

```python
from ...services.training_data_formatter_service import TrainingDataFormatterService
```

### Step 2: Verify endpoints load

```bash
cd /opt/l30 && docker-compose exec backend python -c "
from app.api.v1.knowledge_pipeline import router
routes = [r.path for r in router.routes]
print('\
'.join(sorted(routes)))
assert '/training/review-queue' in [r.path for r in router.routes]
assert '/training/stats' in [r.path for r in router.routes]
assert '/training/export' in [r.path for r in router.routes]
assert '/training/process-batch' in [r.path for r in router.routes]
print('All training endpoints registered OK')
"
```

### Step 3: Write endpoint tests

- [ ] Create `backend/tests/test_training_endpoints.py`

```python
"""Unit tests for Training Data Factory API endpoints."""

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock, patch

import pytest


class TestReviewQueue:
    """GET /knowledge-pipeline/training/review-queue"""

    def test_schema_exists(self):
        from app.api.v1.knowledge_pipeline import TrainingExampleResponse
        assert TrainingExampleResponse is not None

    def test_override_schema_validation(self):
        from app.api.v1.knowledge_pipeline import TrainingOverrideRequest
        req = TrainingOverrideRequest(bucket="approved", reason="Looks good")
        assert req.bucket == "approved"

    def test_override_schema_rejects_invalid_bucket(self):
        from app.api.v1.knowledge_pipeline import TrainingOverrideRequest
        with pytest.raises(Exception):
            TrainingOverrideRequest(bucket="invalid", reason="Bad")


class TestTrainingStatsSchema:
    """Verify TrainingStatsResponse schema."""

    def test_schema_exists(self):
        from app.api.v1.knowledge_pipeline import TrainingStatsResponse
        assert TrainingStatsResponse is not None

    def test_batch_request_defaults(self):
        from app.api.v1.knowledge_pipeline import TrainingBatchRequest
        req = TrainingBatchRequest()
        assert req.persona_domain is None
        assert req.limit == 100
```

### Step 4: Run tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_training_endpoints.py -v
```

### Step 5: Commit

```bash
git add backend/app/api/v1/knowledge_pipeline.py backend/tests/test_training_endpoints.py
git commit -m "feat: add training data factory endpoints (review queue, approve, reject, override, stats, export)"
```

---

## Task 6: Auto-Process Hook

**Files:**
- Modify: `backend/app/services/knowledge_pipeline_service.py`

### Step 1: Add auto-processing to ingestion methods

- [ ] Modify `backend/app/services/knowledge_pipeline_service.py`

Add the following method to `KnowledgePipelineService`:

```python
    async def _auto_process_training(self, db: AsyncSession, entry_id: int) -> None:
        """
        Non-blocking hook: attempt to create a training example from a newly
        ingested entry. Failures are logged but never propagated.
        """
        try:
            from app.services.training_pipeline_service import TrainingPipelineService
            svc = TrainingPipelineService()
            await svc.process_entry(db, entry_id)
        except Exception:
            logger.warning(
                "Auto-process training failed for entry %s (non-blocking)",
                entry_id,
                exc_info=True,
            )
```

Then add the hook call at the end of each ingestion method:

**In `ingest_manual`**, add before `return entry`:

```python
        await self._auto_process_training(db, entry.id)
```

**In `ingest_patron_interaction`**, add before `return entry`:

```python
        await self._auto_process_training(db, entry.id)
```

**In `ingest_document`**, add inside the for loop after `entries.append(entry)`:

```python
            await self._auto_process_training(db, entry.id)
```

### Step 2: Write unit tests

- [ ] Create `backend/tests/test_auto_process_hook.py`

```python
"""Unit tests for the auto-process training hook in KnowledgePipelineService."""

import asyncio
from unittest.mock import AsyncMock, MagicMock, patch


class TestAutoProcessHook:
    def test_hook_method_exists(self):
        from app.services.knowledge_pipeline_service import KnowledgePipelineService
        svc = KnowledgePipelineService()
        assert hasattr(svc, "_auto_process_training")

    def test_hook_catches_exceptions(self):
        """The hook must never propagate exceptions."""
        from app.services.knowledge_pipeline_service import KnowledgePipelineService
        svc = KnowledgePipelineService()
        db = AsyncMock()

        with patch(
            "app.services.knowledge_pipeline_service.TrainingPipelineService"
        ) as MockTPS:
            MockTPS.return_value.process_entry = AsyncMock(
                side_effect=RuntimeError("Scoring failed")
            )
            # Should NOT raise
            asyncio.get_event_loop().run_until_complete(
                svc._auto_process_training(db, 1)
            )

    def test_hook_calls_pipeline_service(self):
        from app.services.knowledge_pipeline_service import KnowledgePipelineService
        svc = KnowledgePipelineService()
        db = AsyncMock()

        with patch(
            "app.services.knowledge_pipeline_service.TrainingPipelineService"
        ) as MockTPS:
            mock_process = AsyncMock(return_value=[])
            MockTPS.return_value.process_entry = mock_process
            asyncio.get_event_loop().run_until_complete(
                svc._auto_process_training(db, 42)
            )
            mock_process.assert_called_once_with(db, 42)
```

### Step 3: Run tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_auto_process_hook.py -v
```

### Step 4: Commit

```bash
git add backend/app/services/knowledge_pipeline_service.py backend/tests/test_auto_process_hook.py
git commit -m "feat: auto-process training examples on knowledge entry ingestion (non-blocking hook)"
```

---

## Task 7: Integration Tests

**Files:**
- Create: `backend/tests/test_training_integration.py`

### Step 1: Write integration tests

- [ ] Create `backend/tests/test_training_integration.py`

```python
"""
Integration tests for the Training Data Factory pipeline.

Tests the full flow: entry -> format -> score -> bucket -> review -> export.
Uses mocked DB to avoid needing a live database.
"""

import asyncio
import json
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.quality_scoring_service import QualityScoringService
from app.services.training_data_formatter_service import TrainingDataFormatterService
from app.services.training_pipeline_service import TrainingPipelineService


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_entry(**kwargs):
    entry = MagicMock()
    entry.id = kwargs.get("id", 1)
    entry.title = kwargs.get("title", "How do I get a library card?")
    entry.content = kwargs.get(
        "content",
        "Visit our front desk with a valid photo ID and proof of address. "
        "Library cards are free for all residents of the county. "
        "Cards are valid for three years and can be renewed at any branch."
    )
    entry.source_type = kwargs.get("source_type", "manual")
    entry.review_status = kwargs.get("review_status", "approved")
    entry.persona_domain = kwargs.get("persona_domain", "reference")
    entry.location_id = kwargs.get("location_id", None)
    entry.expires_at = kwargs.get("expires_at", None)
    entry.embedding_id = kwargs.get("embedding_id", None)
    return entry


def make_conversation(**kwargs):
    conv = MagicMock()
    conv.id = kwargs.get("id", 10)
    conv.session_id = kwargs.get("session_id", "sess-integration-001")
    conv.user_message = kwargs.get(
        "user_message",
        "Can you recommend some books for my ten year old who likes fantasy and adventure stories?"
    )
    conv.agent_response = kwargs.get(
        "agent_response",
        "Absolutely! For a ten-year-old who loves fantasy and adventure, "
        "I highly recommend the Percy Jackson series by Rick Riordan, "
        "the Wings of Fire series by Tui T. Sutherland, and "
        "The Girl Who Drank the Moon by Kelly Barnhill."
    )
    conv.conversation_context = kwargs.get("conversation_context", None)
    return conv


# ---------------------------------------------------------------------------
# Full Pipeline Flow
# ---------------------------------------------------------------------------

class TestFullPipelineFlow:
    """Test: entry ingested -> formatted -> scored -> bucketed."""

    def test_manual_entry_full_flow(self):
        """A high-quality manual entry should format, score well, and land in approved."""
        entry = make_entry()
        formatter = TrainingDataFormatterService()
        scorer = QualityScoringService()

        # Format
        pairs = formatter.format_knowledge_entry(entry)
        assert len(pairs) == 1
        pair = pairs[0]
        assert pair["instruction"] == "How do I get a library card?"
        assert "photo ID" in pair["response"]

        # Score (mock DB for satisfaction and consistency)
        db = AsyncMock()
        # satisfaction: total=5, helpful=4 -> 80
        db.scalar = AsyncMock(side_effect=[5, 4])

        with patch(
            "app.services.quality_scoring_service.ConflictDetectionService"
        ) as MockCDS:
            MockCDS.return_value.check_entry = AsyncMock(return_value=[])
            result = asyncio.get_event_loop().run_until_complete(
                scorer.score_example(db, entry, pair["instruction"], pair["response"])
            )

        assert result.bucket == "approved"
        assert result.total >= 80
        assert result.satisfaction == 80
        assert result.correction == 75  # manual + approved
        assert result.consistency == 100
        assert result.freshness == 100
        assert result.completeness == 100

    def test_patron_interaction_pending_review(self):
        """A pending patron interaction with short content should land in review."""
        entry = make_entry(
            source_type="patron_interaction",
            review_status="pending",
            title="WiFi password?",
            content="Ask at the front desk.",
        )
        formatter = TrainingDataFormatterService()
        scorer = QualityScoringService()

        pairs = formatter.format_knowledge_entry(entry)
        assert len(pairs) == 1

        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[0])  # No feedback

        with patch(
            "app.services.quality_scoring_service.ConflictDetectionService"
        ) as MockCDS:
            MockCDS.return_value.check_entry = AsyncMock(return_value=[])
            result = asyncio.get_event_loop().run_until_complete(
                scorer.score_example(db, entry, pairs[0]["instruction"], pairs[0]["response"])
            )

        # Low completeness (both short) + pending correction = moderate score
        assert result.completeness == 0
        assert result.correction == 25
        assert result.bucket in ("review", "rejected")


# ---------------------------------------------------------------------------
# Multi-Turn Conversation Formatting
# ---------------------------------------------------------------------------

class TestMultiTurnFormatting:
    def test_multi_turn_produces_correct_examples(self):
        conv = make_conversation(
            conversation_context={
                "messages": [
                    {"role": "user", "content": "Hi, I need help finding books for my kid."},
                    {"role": "assistant", "content": "I'd be happy to help! How old is your child and what do they enjoy reading?"},
                ]
            }
        )
        formatter = TrainingDataFormatterService()
        examples = formatter.format_multi_turn_conversation(conv)

        assert len(examples) == 2
        # First turn from context
        assert examples[0]["turn_index"] == 0
        assert examples[0]["is_multi_turn"] is True
        assert "help finding books" in examples[0]["instruction"]
        # Second turn is the current message
        assert examples[1]["turn_index"] == 1
        assert "ten year old" in examples[1]["instruction"]
        assert "Percy Jackson" in examples[1]["response"]


# ---------------------------------------------------------------------------
# Source Diversity Enforcement
# ---------------------------------------------------------------------------

class TestSourceDiversity:
    def test_balanced_sources_pass(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = [
            ("manual", 40),
            ("patron_interaction", 35),
            ("document_import", 25),
        ]
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.check_source_diversity(db, "reference")
        )
        assert result["is_diverse"] is True

    def test_single_source_dominance_flagged(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.all.return_value = [
            ("manual", 80),
            ("patron_interaction", 10),
            ("document_import", 10),
        ]
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            svc.check_source_diversity(db, "reference")
        )
        assert result["is_diverse"] is False
        assert "manual" in result["violations"]


# ---------------------------------------------------------------------------
# Readiness Check
# ---------------------------------------------------------------------------

class TestReadinessCheck:
    def test_below_target(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[750, 200])

        result = asyncio.get_event_loop().run_until_complete(
            svc.get_readiness(db, "reference")
        )
        assert result["is_ready"] is False
        assert result["percentage"] == 75.0
        assert result["review_pending"] == 200

    def test_meets_target(self):
        svc = TrainingPipelineService()
        db = AsyncMock()
        db.scalar = AsyncMock(side_effect=[1000, 50])

        result = asyncio.get_event_loop().run_until_complete(
            svc.get_readiness(db, "youth")
        )
        assert result["is_ready"] is True
        assert result["percentage"] == 100.0


# ---------------------------------------------------------------------------
# Export JSONL
# ---------------------------------------------------------------------------

class TestExportJsonl:
    def test_exports_valid_jsonl(self):
        formatter = TrainingDataFormatterService()

        ex1 = MagicMock()
        ex1.instruction = "What are your hours?"
        ex1.response = "Monday through Saturday, 9am to 8pm."
        ex1.persona_domain = "reference"
        ex1.quality_score = 92

        ex2 = MagicMock()
        ex2.instruction = "Do you have WiFi?"
        ex2.response = "Yes, free WiFi is available throughout the library."
        ex2.persona_domain = "reference"
        ex2.quality_score = 88

        db = AsyncMock()
        mock_result = MagicMock()
        mock_result.scalars.return_value.all.return_value = [ex1, ex2]
        db.execute = AsyncMock(return_value=mock_result)

        result = asyncio.get_event_loop().run_until_complete(
            formatter.export_jsonl(db, persona_domain="reference", min_score=80)
        )

        lines = result.strip().split("\
")
        assert len(lines) == 2

        # Each line must be valid JSON
        for line in lines:
            data = json.loads(line)
            assert "instruction" in data
            assert "response" in data
            assert "quality_score" in data
            assert data["quality_score"] >= 80
```

### Step 2: Run integration tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_training_integration.py -v
```

### Step 3: Commit

```bash
git add backend/tests/test_training_integration.py
git commit -m "test: add integration tests for training data factory pipeline"
```

---

## Task 8: Deploy

### Step 1: Rebuild backend

- [ ] Rebuild and verify

```bash
cd /opt/l30 && docker-compose up -d --build backend
```

Wait for healthy status:

```bash
docker ps --filter name=l30-backend --format "{{.Status}}"
```

Expected: `Up ... (healthy)`

### Step 2: Run migration inside container

```bash
docker exec l30-backend python -c "
import asyncio
from app.core.database import engine
from app.models.training_example import TrainingExample

async def migrate():
    async with engine.begin() as conn:
        await conn.run_sync(TrainingExample.__table__.create, checkfirst=True)
    print('training_examples table created')

asyncio.run(migrate())
"
```

### Step 3: Verify model registration

```bash
docker exec l30-backend python -c "from app.models import TrainingExample; print('Model OK')"
```

### Step 4: Verify endpoints are reachable

```bash
curl -s http://localhost:8081/api/v1/knowledge-pipeline/training/stats -H "Authorization: Bearer <STAFF_TOKEN>" | python3 -m json.tool
```

If no token available, verify route registration:

```bash
docker exec l30-backend python -c "
from app.api.v1.knowledge_pipeline import router
training_routes = [r.path for r in router.routes if 'training' in r.path]
print('Training routes:', training_routes)
assert len(training_routes) >= 6, f'Expected 6+ training routes, got {len(training_routes)}'
print('All training routes registered')
"
```

### Step 5: Run all tests

```bash
cd /opt/l30 && docker-compose exec backend python -m pytest tests/test_quality_scoring_service.py tests/test_training_data_formatter_service.py tests/test_training_pipeline_service.py tests/test_training_endpoints.py tests/test_auto_process_hook.py tests/test_training_integration.py -v
```

### Step 6: Commit deploy verification

```bash
git add -A
git commit -m "feat: deploy training data factory (Layer 2) - migration and verification"
```

---

## Summary

| Task | Files | Description |
|------|-------|-------------|
| 1 | `models/training_example.py`, `models/__init__.py` | TrainingExample model + migration |
| 2 | `services/quality_scoring_service.py`, `tests/test_quality_scoring_service.py` | 5-component composite scoring |
| 3 | `services/training_data_formatter_service.py`, `tests/test_training_data_formatter_service.py` | Instruction/response formatting + JSONL export |
| 4 | `services/training_pipeline_service.py`, `tests/test_training_pipeline_service.py` | Orchestrator: format -> score -> bucket -> persist |
| 5 | `api/v1/knowledge_pipeline.py`, `tests/test_training_endpoints.py` | 7 new endpoints on existing router |
| 6 | `services/knowledge_pipeline_service.py`, `tests/test_auto_process_hook.py` | Non-blocking auto-process hook |
| 7 | `tests/test_training_integration.py` | Full pipeline integration tests |
| 8 | (deploy) | Rebuild, migrate, verify |

**Total: 4 new files, 3 modified files, 6 test files, 8 commits**

**New Endpoints:**
- `GET  /knowledge-pipeline/training/review-queue` (require_staff)
- `POST /knowledge-pipeline/training/{id}/approve` (require_staff)
- `POST /knowledge-pipeline/training/{id}/reject` (require_staff)
- `POST /knowledge-pipeline/training/{id}/override` (require_staff)
- `GET  /knowledge-pipeline/training/stats` (require_staff)
- `GET  /knowledge-pipeline/training/export` (require_admin)
- `POST /knowledge-pipeline/training/process-batch` (require_admin)
