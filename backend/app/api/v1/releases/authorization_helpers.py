"""
Release Tracker API routes.
Handles author following, release tracking, and librarian acquisition.
"""

import asyncio
from datetime import date, datetime
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.acquisition import (PurchaseOrder, PurchaseOrderItem,
                                   PurchaseOrderStatus)
from ....models.catalog import CatalogItem
from ....models.inventory import ItemCopy
from ....models.release_tracker import (AgeRating, ProfileType, ReleaseStatus,
                                       TrackerAuthor, TrackerBook, UserFollow)
from ....models.user import User, UserRole
from ....schemas.release_tracker import (AuthorCreate, AuthorResponse,
                                        AuthorSearchResult,
                                        AuthorSearchResultItem,
                                        AuthorSearchResultsResponse,
                                        AuthorUpdate,
                                        BookCreate, BookResponse,
                                        BookWithLibraryStatus,
                                        CreateAndFollowAuthorResponse,
                                        CreatePOFromReleasesRequest,
                                        CreatePOFromReleasesResponse,
                                        FollowCreate, FollowedAuthorItem,
                                        FollowedAuthorsResponse, FollowResponse,
                                        FollowUpdate, IngestionStats,
                                        LibrarianReleaseItem,
                                        LibrarianReleasesResponse,
                                        RefreshAllRequest,
                                        RefreshAuthorRequest, ReleaseFeedItem,
                                        ReleaseFeedResponse,
                                        StaffAuthorsResponse)
from ....services.google_books_fetcher import GoogleBooksFetcher
from ....services.release_ingestion import ReleaseIngestionService
from ..auth import get_current_user


router = APIRouter()



def require_staff(user: User):
    """Require user to be staff or higher"""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")


def require_admin(user: User):
    """Require admin for certain operations"""
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")


