# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for Learning Paths."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema

# ===== PathCourse Schemas =====


class PathCourseBase(BaseModel):
    """Base schema for courses in a path."""

    course_id: int
    sort_order: int = 0
    is_required: bool = True
    prerequisite_course_ids: List[int] = Field(default_factory=list)
    description: Optional[str] = None


class PathCourseCreate(StrictInputSchema, PathCourseBase):
    """Schema for adding a course to a path."""

    pass


class PathCourseUpdate(StrictInputSchema):
    """Schema for updating a course in a path."""

    sort_order: Optional[int] = None
    is_required: Optional[bool] = None
    prerequisite_course_ids: Optional[List[int]] = None
    description: Optional[str] = None


class PathCourseResponse(PathCourseBase):
    """Response schema for a course in a path."""

    id: int
    learning_path_id: int
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class PathCourseWithDetails(PathCourseResponse):
    """Response with full course details."""

    course_title: Optional[str] = None
    course_thumbnail: Optional[str] = None
    course_estimated_minutes: Optional[int] = None
    course_difficulty: Optional[str] = None
    is_completed: bool = False
    can_access: bool = True


# ===== LearningPath Schemas =====


class LearningPathBase(BaseModel):
    """Base schema for learning paths."""

    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    status: str = "draft"
    is_public: bool = False
    estimated_hours: Optional[int] = Field(None, ge=0)
    difficulty: Optional[str] = "beginner"
    tags: List[str] = Field(default_factory=list)
    enforce_prerequisites: bool = True


class LearningPathCreate(StrictInputSchema, LearningPathBase):
    """Schema for creating a new learning path."""

    courses: List[PathCourseCreate] = Field(default_factory=list)


class LearningPathUpdate(StrictInputSchema):
    """Schema for updating a learning path."""

    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    status: Optional[str] = None
    is_public: Optional[bool] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    difficulty: Optional[str] = None
    tags: Optional[List[str]] = None
    enforce_prerequisites: Optional[bool] = None


class LearningPathResponse(LearningPathBase):
    """Basic response schema for a learning path."""

    id: int
    created_at: datetime | None = None
    updated_at: Optional[datetime]
    created_by_id: Optional[int]

    class Config:
        from_attributes = True


class LearningPathDetail(LearningPathResponse):
    """Detailed response with courses and enrollment data."""

    courses: List[PathCourseWithDetails] = Field(default_factory=list)
    total_courses: int = 0
    required_courses: int = 0
    optional_courses: int = 0
    is_enrolled: bool = False
    enrollment_progress: int = 0


# ===== PathEnrollment Schemas =====


class PathEnrollmentBase(BaseModel):
    """Base schema for path enrollments."""

    learning_path_id: int


class PathEnrollmentCreate(StrictInputSchema, PathEnrollmentBase):
    """Schema for enrolling in a path."""

    pass


class PathEnrollmentResponse(PathEnrollmentBase):
    """Response schema for enrollment."""

    id: int
    user_id: int
    status: str
    progress_percentage: int
    completed_course_ids: List[int]
    enrolled_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    last_accessed_at: Optional[datetime]

    class Config:
        from_attributes = True


class PathEnrollmentDetail(PathEnrollmentResponse):
    """Detailed enrollment with path info."""

    path_title: str
    path_thumbnail: Optional[str] = None
    path_description: Optional[str] = None
    total_courses: int = 0
    completed_courses: int = 0
    next_course_id: Optional[int] = None


# ===== Bulk Operations =====


class BulkAddCoursesRequest(StrictInputSchema):
    """Schema for adding multiple courses to a path."""

    courses: List[PathCourseCreate]


class PathProgressUpdate(StrictInputSchema):
    """Schema for updating enrollment progress."""

    course_id: int
    completed: bool = True
