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


@router.post("/export/rdf")
@limiter.limit("5/minute")
async def export_rdf(
    request: Request,
    data: BibframeExportRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Export BIBFRAME data in RDF format.

    Supports JSON-LD and Turtle output formats.
    """
    works = []
    instances = []
    items = []

    if data.work_ids:
        result = await db.execute(
            select(BibframeWork)
            .where(BibframeWork.id.in_(data.work_ids))
            .options(
                selectinload(BibframeWork.contributors),
                selectinload(BibframeWork.subjects),
                selectinload(BibframeWork.authority_links),
            )
        )
        works = result.scalars().all()

    if data.instance_ids:
        result = await db.execute(
            select(BibframeInstance)
            .where(BibframeInstance.id.in_(data.instance_ids))
            .options(selectinload(BibframeInstance.authority_links))
        )
        instances = result.scalars().all()

    if data.item_ids:
        result = await db.execute(
            select(BibframeItem)
            .where(BibframeItem.id.in_(data.item_ids))
        )
        items = result.scalars().all()

    output = bibframe_rdf_service.export_graph(
        works=list(works),
        instances=list(instances),
        items=list(items),
        format=data.format,
        include_authorities=data.include_authorities,
    )

    media_type = "application/ld+json" if data.format == "jsonld" else "text/turtle"

    return Response(
        content=output,
        media_type=media_type,
        headers={
            "Content-Disposition": f"attachment; filename=bibframe_export.{data.format}",
        },
    )


