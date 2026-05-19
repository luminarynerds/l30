# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Staff Knowledge Base Schemas
Pydantic schemas for staff knowledge base API endpoints
"""
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# ==================== Article Versions ====================

class ArticleVersionResponse(BaseModel):
    """Response for an article version"""
    id: int
    version_number: int
    title: str
    change_notes: Optional[str] = None
    changed_by_id: int
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


# ==================== Staff Knowledge Article ====================

class StaffKnowledgeArticleCreate(StrictInputSchema):
    """Create a staff knowledge article"""
    title: str = Field(..., min_length=5, max_length=250)
    description: Optional[str] = Field(None, max_length=500)
    content: str = Field(..., min_length=10)
    content_type: str  # policy, procedure, how_to, decision_tree, etc.
    category: str = Field(..., max_length=100)
    subcategory: Optional[str] = Field(None, max_length=100)
    tags: Optional[str] = Field(None, max_length=500)
    is_published: bool = True


class StaffKnowledgeArticleUpdate(StrictInputSchema):
    """Update a staff knowledge article"""
    title: Optional[str] = Field(None, min_length=5, max_length=250)
    description: Optional[str] = Field(None, max_length=500)
    content: Optional[str] = Field(None, min_length=10)
    category: Optional[str] = Field(None, max_length=100)
    subcategory: Optional[str] = Field(None, max_length=100)
    tags: Optional[str] = Field(None, max_length=500)
    is_published: Optional[bool] = None
    change_notes: Optional[str] = Field(None, description="Notes about this change for version history")


class StaffKnowledgeArticleResponse(BaseModel):
    """Response for a staff knowledge article"""
    id: int
    title: str
    description: Optional[str] = None
    content: str
    content_type: str
    category: str
    subcategory: Optional[str] = None
    tags: Optional[str] = None
    is_published: bool
    current_version: int
    view_count: int
    bookmark_count: int
    helpful_count: int
    unhelpful_count: int
    created_by_id: int
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


class StaffKnowledgeArticleWithVersions(StaffKnowledgeArticleResponse):
    """Article response with full version history"""
    versions: List[ArticleVersionResponse] = []


# ==================== Decision Trees ====================

class DecisionTreeCreate(StrictInputSchema):
    """Create a decision tree"""
    title: str = Field(..., min_length=5, max_length=250)
    description: Optional[str] = Field(None, max_length=500)
    category: str = Field(..., max_length=100)
    tree_data: Any = Field(..., description="JSON structure with decision nodes")
    is_published: bool = True


class DecisionTreeUpdate(StrictInputSchema):
    """Update a decision tree"""
    title: Optional[str] = Field(None, min_length=5, max_length=250)
    description: Optional[str] = Field(None, max_length=500)
    tree_data: Optional[Any] = None
    is_published: Optional[bool] = None


class DecisionTreeResponse(BaseModel):
    """Response for a decision tree"""
    id: int
    title: str
    description: Optional[str] = None
    category: str
    tree_data: Any
    is_published: bool
    view_count: int
    created_by_id: int
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


# ==================== Video Tutorials ====================

class VideoTutorialCreate(StrictInputSchema):
    """Create a video tutorial"""
    title: str = Field(..., min_length=5, max_length=250)
    description: Optional[str] = Field(None, max_length=500)
    category: str = Field(..., max_length=100)
    video_url: str = Field(..., max_length=500)
    thumbnail_url: Optional[str] = Field(None, max_length=500)
    duration_seconds: Optional[int] = None
    transcript: Optional[str] = None
    related_article_ids: Optional[List[int]] = None
    is_published: bool = True


class VideoTutorialUpdate(StrictInputSchema):
    """Update a video tutorial"""
    title: Optional[str] = Field(None, min_length=5, max_length=250)
    description: Optional[str] = Field(None, max_length=500)
    video_url: Optional[str] = Field(None, max_length=500)
    thumbnail_url: Optional[str] = Field(None, max_length=500)
    duration_seconds: Optional[int] = None
    transcript: Optional[str] = None
    related_article_ids: Optional[List[int]] = None
    is_published: Optional[bool] = None


class VideoTutorialResponse(BaseModel):
    """Response for a video tutorial"""
    id: int
    title: str
    description: Optional[str] = None
    category: str
    video_url: str
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    transcript: Optional[str] = None
    related_article_ids: List[int] = []
    is_published: bool
    view_count: int
    created_by_id: int
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


# ==================== Onboarding Checklists ====================

class ChecklistItemUpdate(StrictInputSchema):
    """Update a single checklist item"""
    task_id: str
    completed: bool
    completed_at: Optional[datetime] = None


class OnboardingChecklistCreate(StrictInputSchema):
    """Create an onboarding checklist"""
    user_id: int
    title: str = Field(..., min_length=5, max_length=250)
    description: Optional[str] = None
    checklist_items: List[dict] = Field(
        ...,
        description="Array of task objects with id, title, description, due_days, completed, completed_at"
    )
    assigned_by_id: Optional[int] = None


class OnboardingChecklistUpdate(StrictInputSchema):
    """Update an onboarding checklist"""
    title: Optional[str] = Field(None, min_length=5, max_length=250)
    description: Optional[str] = None
    checklist_items: Optional[List[dict]] = None


class OnboardingChecklistResponse(BaseModel):
    """Response for an onboarding checklist"""
    id: int
    user_id: int
    title: str
    description: Optional[str] = None
    checklist_items: List[dict]
    is_completed: bool
    start_date: datetime
    completed_date: Optional[datetime] = None
    assigned_by_id: Optional[int] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


# ==================== Staff Q&A ====================

class StaffQACreate(StrictInputSchema):
    """Create a Q&A question"""
    question: str = Field(..., min_length=10)
    category: str = Field(..., max_length=100)
    tags: Optional[str] = Field(None, max_length=500)
    related_article_id: Optional[int] = None


class StaffQAAnswerCreate(StrictInputSchema):
    """Answer a Q&A question"""
    answer: str = Field(..., min_length=10)


class StaffQAResponse(BaseModel):
    """Response for a Q&A entry"""
    id: int
    question: str
    category: str
    tags: Optional[str] = None
    asked_by_id: int
    related_article_id: Optional[int] = None
    is_answered: bool
    is_closed: bool
    answer: Optional[str] = None
    answered_by_id: Optional[int] = None
    answer_upvotes: int
    created_at: datetime | None = None
    answered_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ==================== Bookmarks ====================

class ArticleBookmarkCreate(StrictInputSchema):
    """Create a bookmark"""
    article_id: int


class ArticleBookmarkResponse(BaseModel):
    """Response for a bookmark"""
    id: int
    user_id: int
    article_id: int
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


# ==================== Content Flags ====================

class ContentFlagCreate(StrictInputSchema):
    """Flag content for review"""
    article_id: int
    reason: str = Field(..., max_length=100)  # outdated, incorrect, unclear, etc.
    description: str = Field(..., min_length=10)


class ContentFlagResolve(BaseModel):
    """Resolve a content flag"""
    status: str  # resolved, dismissed
    reviewer_notes: Optional[str] = None


class ContentFlagResponse(BaseModel):
    """Response for a content flag"""
    id: int
    article_id: int
    reason: str
    description: str
    status: str
    flagged_by_id: int
    reviewed_by_id: Optional[int] = None
    created_at: datetime | None = None
    reviewed_at: Optional[datetime] = None
    reviewer_notes: Optional[str] = None

    model_config = {"from_attributes": True}


# ==================== Search Responses ====================

class ArticleSearchResult(BaseModel):
    """Search result for articles"""
    id: int
    title: str
    description: Optional[str] = None
    content_type: str
    category: str
    view_count: int
    bookmark_count: int
    created_at: datetime | None = None
    model_config = {"from_attributes": True}


class SearchResponse(BaseModel):
    """Generic search response"""
    total: int
    results: List[Any]
