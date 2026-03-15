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


@router.get("/schema-org/work/{work_id}")
@limiter.limit("120/minute")
async def get_work_schema_org(
    request: Request,
    work_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Get Schema.org JSON-LD for a Work.

    This markup can be embedded in HTML pages for SEO.
    """
    result = await db.execute(
        select(BibframeWork)
        .where(BibframeWork.id == work_id)
        .options(
            selectinload(BibframeWork.contributors),
            selectinload(BibframeWork.subjects),
            selectinload(BibframeWork.instances),
        )
    )
    work = result.scalar_one_or_none()

    if not work:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Work not found")

    schema = schema_org_service.work_to_schema_org(
        work,
        instances=work.instances,
        contributors=work.contributors,
        subjects=work.subjects,
    )

    return JSONResponse(
        content=schema,
        media_type="application/ld+json",
    )


@router.get("/schema-org/instance/{instance_id}")
@limiter.limit("120/minute")
async def get_instance_schema_org(
    request: Request,
    instance_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get Schema.org JSON-LD for an Instance."""
    result = await db.execute(
        select(BibframeInstance)
        .where(BibframeInstance.id == instance_id)
        .options(
            selectinload(BibframeInstance.work),
            selectinload(BibframeInstance.items),
        )
    )
    instance = result.scalar_one_or_none()

    if not instance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Instance not found")

    schema = schema_org_service.instance_to_schema_org(
        instance,
        work=instance.work,
        items=instance.items,
    )

    return JSONResponse(
        content=schema,
        media_type="application/ld+json",
    )


@router.get("/schema-org/catalog/{catalog_item_id}")
@limiter.limit("120/minute")
async def get_catalog_item_schema_org(
    request: Request,
    catalog_item_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Get Schema.org JSON-LD for an existing CatalogItem.

    Provides backward compatibility for the existing catalog system.
    """
    item = await get_or_404(db, CatalogItem, catalog_item_id, "Catalog item not found")

    schema = schema_org_service.catalog_item_to_schema_org(item)

    return JSONResponse(
        content=schema,
        media_type="application/ld+json",
    )


@router.get("/schema-org/library")
@limiter.limit("60/minute")
async def get_library_schema_org(request: Request):
    """Get Schema.org JSON-LD for the library organization."""
    schema = schema_org_service.generate_library_organization_schema()
    return JSONResponse(
        content=schema,
        media_type="application/ld+json",
    )


