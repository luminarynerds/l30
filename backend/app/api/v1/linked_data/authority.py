"""Linked Data module."""
import json
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Header, Query, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..auth import get_current_user
from ....core.rate_limit import limiter
from ....models.bibframe import (
    AuthorityLink, AuthoritySource, BibframeContributor,
    BibframeInstance, BibframeItem, BibframeSubject, BibframeWork,
    work_contributors, work_subjects,
)
from ....models.catalog import CatalogItem
from ....models.user import User
from ....schemas.bibframe import (
    AuthorityLinkCreate, AuthorityLinkResponse,
    BibframeExportRequest, ContributorCreate, ContributorResponse, ContributorUpdate,
    InstanceCreate, InstanceResponse, InstanceSearchParams, InstanceUpdate,
    ItemCreate, ItemResponse, ItemSearchParams, ItemUpdate,
    LocImportRequest, LocSearchRequest, LocSearchResponse,
    MarcToBibframeRequest, MarcToBibframeResponse,
    SubjectCreate, SubjectResponse,
    WorkCreate, WorkResponse, WorkSearchParams, WorkUpdate,
)
from ....schemas.linked_data import (
    InstanceListItem, InstancesListResponse, ItemListItem, ItemsListResponse,
    LocImportInstanceInfo, LocImportResponse, LocImportWorkInfo,
    WorkListContributor, WorkListItem, WorkListSubject, WorksListResponse,
)
from ....services.bibframe_rdf_service import bibframe_rdf_service
from ....services.loc_bibframe_service import loc_bibframe_service
from ....services.marc_to_bibframe_service import marc_to_bibframe_service
from ....services.schema_org_service import schema_org_service

from .common import negotiate_content_type, serialize_rdf

router = APIRouter()

# ============================================================================


@router.get("/authority-links", response_model=list[AuthorityLinkResponse])
@limiter.limit("60/minute")
async def list_authority_links(
    request: Request,
    source: str | None = None,
    work_id: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    """List authority links, optionally filtered by source or work."""
    query = select(AuthorityLink)

    if source:
        query = query.where(AuthorityLink.source == source)
    if work_id:
        query = query.where(AuthorityLink.work_id == work_id)

    result = await db.execute(query.order_by(AuthorityLink.created_at.desc()))
    return result.scalars().all()


@router.post("/authority-links", response_model=AuthorityLinkResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_authority_link(
    request: Request,
    data: AuthorityLinkCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a new authority link to an external identifier."""
    link = AuthorityLink(
        source=data.source,
        authority_id=data.authority_id,
        authority_uri=data.authority_uri,
        authority_label=data.authority_label,
        link_type=data.link_type,
        confidence=data.confidence,
        work_id=data.work_id,
        instance_id=data.instance_id,
        item_id=data.item_id,
        contributor_id=data.contributor_id,
        subject_id=data.subject_id,
    )

    db.add(link)
    await db.commit()
    await db.refresh(link)

    return AuthorityLinkResponse.model_validate(link)


@router.get("/authority-links/lookup/{source}/{authority_id}")
@limiter.limit("60/minute")
async def lookup_authority(
    request: Request,
    source: str,
    authority_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Look up entities linked to an external authority.

    Returns all Works, Instances, Contributors, and Subjects
    linked to the specified authority identifier.
    """
    try:
        authority_source = AuthoritySource(source.lower())
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown authority source: {source}")

    result = await db.execute(
        select(AuthorityLink)
        .where(
            AuthorityLink.source == authority_source,
            AuthorityLink.authority_id == authority_id,
        )
    )
    links = result.scalars().all()

    return {
        "source": source,
        "authority_id": authority_id,
        "links": [
            {
                "id": l.id,
                "link_type": l.link_type,
                "work_id": l.work_id,
                "instance_id": l.instance_id,
                "item_id": l.item_id,
                "contributor_id": l.contributor_id,
                "subject_id": l.subject_id,
                "verified": l.verified,
            }
            for l in links
        ],
    }



