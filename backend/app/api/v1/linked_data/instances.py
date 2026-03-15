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


@router.get("/instances", response_model=InstancesListResponse)
@limiter.limit("60/minute")
async def list_instances(
    request: Request,
    q: Optional[str] = Query(None, max_length=500),
    isbn: Optional[str] = Query(None, max_length=17),
    publisher: Optional[str] = Query(None, max_length=255),
    year_from: Optional[int] = Query(None, ge=1),
    year_to: Optional[int] = Query(None, le=9999),
    work_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    accept: Optional[str] = Header(None),
    db: AsyncSession = Depends(get_db),
):
    """List and search BIBFRAME Instances."""
    query = select(BibframeInstance).options(
        selectinload(BibframeInstance.work),
        selectinload(BibframeInstance.contributors),
    )

    if q:
        query = query.where(BibframeInstance.title.ilike(f"%{q}%"))
    if isbn:
        query = query.where(
            or_(
                BibframeInstance.isbn_13.ilike(f"%{isbn}%"),
                BibframeInstance.isbn_10.ilike(f"%{isbn}%"),
            )
        )
    if publisher:
        query = query.where(BibframeInstance.publisher.ilike(f"%{publisher}%"))
    if year_from:
        query = query.where(BibframeInstance.publication_year >= year_from)
    if year_to:
        query = query.where(BibframeInstance.publication_year <= year_to)
    if work_id:
        query = query.where(BibframeInstance.work_id == work_id)

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    instances = result.scalars().all()

    format = get_preferred_format(accept)

    if format == "jsonld":
        jsonld_instances = [
            bibframe_rdf_service.instance_to_jsonld(i, embed_context=False)
            for i in instances
        ]
        return create_linked_data_response(
            {
                "@context": bibframe_rdf_service.JSONLD_CONTEXT,
                "@graph": jsonld_instances,
            },
            format,
        )

    return InstancesListResponse(
        items=[
            InstanceListItem(
                id=i.id,
                uri=bibframe_rdf_service.get_instance_uri(i),
                title=i.title,
                isbn_13=i.isbn_13,
                publisher=i.publisher,
                publication_year=i.publication_year,
                work_id=i.work_id,
                work_title=i.work.title if i.work else None,
            )
            for i in instances
        ],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total else 0,
    )


@router.get("/instances/{instance_id}")
@limiter.limit("120/minute")
async def get_instance(
    request: Request,
    instance_id: int,
    include_work: bool = Query(True),
    include_items: bool = Query(True),
    accept: Optional[str] = Header(None),
    db: AsyncSession = Depends(get_db),
):
    """Get a single BIBFRAME Instance with content negotiation."""
    query = select(BibframeInstance).where(BibframeInstance.id == instance_id).options(
        selectinload(BibframeInstance.contributors),
        selectinload(BibframeInstance.authority_links),
    )

    if include_work:
        query = query.options(selectinload(BibframeInstance.work))
    if include_items:
        query = query.options(selectinload(BibframeInstance.items))

    result = await db.execute(query)
    instance = result.scalar_one_or_none()

    if not instance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Instance not found")

    format = get_preferred_format(accept)

    if format == "jsonld":
        jsonld = bibframe_rdf_service.instance_to_jsonld(
            instance,
            include_work=include_work,
            include_items=include_items,
        )
        return create_linked_data_response(jsonld, format)

    elif format == "turtle":
        turtle = bibframe_rdf_service.instance_to_turtle(
            instance,
            include_work=include_work,
            include_items=include_items,
        )
        return create_linked_data_response(turtle, format)

    return {
        "id": instance.id,
        "uri": bibframe_rdf_service.get_instance_uri(instance),
        "work_id": instance.work_id,
        "title": instance.title,
        "subtitle": instance.subtitle,
        "instance_type": instance.instance_type.value if instance.instance_type else None,
        "carrier_type": instance.carrier_type.value if instance.carrier_type else None,
        "media_type": instance.media_type.value if instance.media_type else None,
        "isbn_10": instance.isbn_10,
        "isbn_13": instance.isbn_13,
        "lccn": instance.lccn,
        "oclc_number": instance.oclc_number,
        "publisher": instance.publisher,
        "publisher_place": instance.publisher_place,
        "publication_year": instance.publication_year,
        "edition": instance.edition,
        "extent": instance.extent,
        "page_count": instance.page_count,
        "cover_url": instance.cover_url,
        "work": {
            "id": instance.work.id,
            "title": instance.work.title,
        } if instance.work else None,
        "items": [
            {"id": it.id, "barcode": it.barcode, "status": it.circulation_status}
            for it in (instance.items or [])
        ] if include_items else None,
        "created_at": instance.created_at.isoformat() if instance.created_at else None,
    }


@router.post("/instances", response_model=InstanceResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_instance(
    request: Request,
    instance_data: InstanceCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a new BIBFRAME Instance."""
    # Verify work exists
    work_result = await db.execute(
        select(BibframeWork).where(BibframeWork.id == instance_data.work_id)
    )
    if not work_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Work not found")

    instance = BibframeInstance(
        work_id=instance_data.work_id,
        uri=instance_data.uri,
        title=instance_data.title,
        subtitle=instance_data.subtitle,
        title_statement=instance_data.title_statement,
        instance_type=instance_data.instance_type,
        carrier_type=instance_data.carrier_type,
        media_type=instance_data.media_type,
        isbn_10=instance_data.isbn_10,
        isbn_13=instance_data.isbn_13,
        issn=instance_data.issn,
        lccn=instance_data.lccn,
        oclc_number=instance_data.oclc_number,
        publisher=instance_data.publisher,
        publisher_place=instance_data.publisher_place,
        publication_date=instance_data.publication_date,
        publication_year=instance_data.publication_year,
        copyright_date=instance_data.copyright_date,
        edition=instance_data.edition,
        edition_number=instance_data.edition_number,
        extent=instance_data.extent,
        dimensions=instance_data.dimensions,
        page_count=instance_data.page_count,
        digital_format=instance_data.digital_format,
        file_size=instance_data.file_size,
        access_url=instance_data.access_url,
        cover_url=instance_data.cover_url,
        thumbnail_url=instance_data.thumbnail_url,
        notes=json.dumps(instance_data.notes) if instance_data.notes else None,
        source=instance_data.source,
        source_record_id=instance_data.source_record_id,
        marc_record=instance_data.marc_record,
        catalog_item_id=instance_data.catalog_item_id,
        linked_data=instance_data.linked_data,
    )

    db.add(instance)
    await db.commit()
    await db.refresh(instance)

    return InstanceResponse.model_validate(instance)


