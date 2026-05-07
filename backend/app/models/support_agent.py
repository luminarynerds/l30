# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Support agent models for RAG doc chunks and escalation tickets."""

from sqlalchemy import (
    BigInteger, Boolean, Column, DateTime, Index, Integer, String, Text
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector

from ..core.database import Base


class DocChunk(Base):
    """RAG document chunk with embedding for support agent retrieval."""
    __tablename__ = "doc_chunks"

    id = Column(BigInteger, primary_key=True, index=True)
    source_path = Column(Text, nullable=False)
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    content_hash = Column(Text, nullable=False)

    # Metadata from frontmatter
    title = Column(Text, nullable=True)
    doc_type = Column(Text, nullable=True)
    l30_version_min = Column(Text, nullable=True)
    l30_version_max = Column(Text, nullable=True)
    tags = Column(ARRAY(Text), nullable=True)

    # Heading path within the doc
    heading_path = Column(ARRAY(Text), nullable=True)

    # Embedding vector (768 dims for nomic-embed-text)
    embedding = Column(Vector(768), nullable=True)

    # Bookkeeping
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        Index("ix_doc_chunks_source_chunk", "source_path", "chunk_index", unique=True),
        Index("ix_doc_chunks_doc_type", "doc_type"),
        Index("ix_doc_chunks_version_min", "l30_version_min"),
        Index("ix_doc_chunks_tags", "tags", postgresql_using="gin"),
    )


class AgentSupportTicket(Base):
    """Support ticket generated from agent escalation."""
    __tablename__ = "agent_support_tickets"

    id = Column(BigInteger, primary_key=True, index=True)
    public_id = Column(Text, unique=True, nullable=False)

    # Routing
    library_id = Column(Text, nullable=False)
    library_name = Column(Text, nullable=False)
    l30_version = Column(Text, nullable=True)
    destination = Column(Text, nullable=False)  # 'library_team' | 'l30_support'

    # Classification
    category = Column(Text, nullable=False)  # configuration | bug | integration | data | workflow | other
    severity = Column(Text, nullable=False)  # low | medium | high
    summary = Column(Text, nullable=False)
    description = Column(Text, nullable=False)

    # Context
    attempted_steps = Column(Text, nullable=True)
    referenced_docs = Column(ARRAY(Text), nullable=True)
    config_excerpts = Column(JSONB, nullable=True)
    conversation_transcript = Column(JSONB, nullable=False)

    # Reporter
    reporter_name = Column(Text, nullable=True)
    reporter_email = Column(Text, nullable=True)
    reporter_role = Column(Text, nullable=True)

    # State
    status = Column(Text, nullable=False, default="open")
    assigned_to = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        Index("ix_agent_support_tickets_library", "library_id"),
        Index("ix_agent_support_tickets_status", "status"),
        Index("ix_agent_support_tickets_destination", "destination"),
        Index("ix_agent_support_tickets_created", "created_at"),
    )


class AgentSupportTicketReply(Base):
    """Reply or activity on an agent support ticket."""
    __tablename__ = "agent_support_ticket_replies"

    id = Column(BigInteger, primary_key=True, index=True)
    ticket_id = Column(BigInteger, nullable=False, index=True)
    author_name = Column(Text, nullable=False)
    author_role = Column(Text, nullable=False)  # 'staff' | 'support' | 'system'
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        Index("ix_agent_support_replies_ticket", "ticket_id", "created_at"),
    )
