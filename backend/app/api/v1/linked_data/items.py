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


@router.get("/items", response_model=ItemsListResponse)
@limiter.limit("60/minute")
async def list_items(
    request: Request,
    barcode: Optional[str] = Query(None, max_length=50),
    call_number: Optional[str] = Query(None, max_length=100),
    branch: Optional[str] = Query(None, max_length=100),
    status: Optional[str] = Query(None, max_length=50),
    instance_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List and search BIBFRAME Items."""
    query = select(BibframeItem).options(selectinload(BibframeItem.instance))

    if barcode:
        query = query.where(BibframeItem.barcode == barcode)
    if call_number:
        query = query.where(BibframeItem.call_number.ilike(f"%{call_number}%"))
    if branch:
        query = query.where(BibframeItem.library_branch == branch)
    if status:
        query = query.where(BibframeItem.circulation_status == status)
    if instance_id:
        query = query.where(BibframeItem.instance_id == instance_id)

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    items = result.scalars().all()

    return ItemsListResponse(
        items=[
            ItemListItem(
                id=it.id,
                uri=bibframe_rdf_service.get_item_uri(it),
                barcode=it.barcode,
                call_number=it.call_number,
                branch=it.library_branch,
                location=it.shelving_location,
                status=it.circulation_status,
                instance_id=it.instance_id,
                instance_title=it.instance.title if it.instance else None,
            )
            for it in items
        ],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total else 0,
    )


@router.get("/items/{item_id}")
@limiter.limit("120/minute")
async def get_item(
    request: Request,
    item_id: int,
    accept: Optional[str] = Header(None),
    db: AsyncSession = Depends(get_db),
):
    """Get a single BIBFRAME Item with content negotiation."""
    query = select(BibframeItem).where(BibframeItem.id == item_id).options(
        selectinload(BibframeItem.instance),
        selectinload(BibframeItem.authority_links),
    )

    result = await db.execute(query)
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    format = get_preferred_format(accept)

    if format == "jsonld":
        jsonld = bibframe_rdf_service.item_to_jsonld(item)
        return create_linked_data_response(jsonld, format)

    elif format == "turtle":
        turtle = bibframe_rdf_service.item_to_turtle(item)
        return create_linked_data_response(turtle, format)

    return {
        "id": item.id,
        "uri": bibframe_rdf_service.get_item_uri(item),
        "instance_id": item.instance_id,
        "barcode": item.barcode,
        "call_number": item.call_number,
        "copy_number": item.copy_number,
        "shelving_location": item.shelving_location,
        "library_branch": item.library_branch,
        "collection": item.collection,
        "circulation_status": item.circulation_status,
        "is_holdable": item.is_holdable,
        "is_loanable": item.is_loanable,
        "condition": item.condition,
        "public_note": item.public_note,
        "instance": {
            "id": item.instance.id,
            "title": item.instance.title,
        } if item.instance else None,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


@router.post("/items", response_model=ItemResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_item(
    request: Request,
    item_data: ItemCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a new BIBFRAME Item."""
    # Verify instance exists
    inst_result = await db.execute(
        select(BibframeInstance).where(BibframeInstance.id == item_data.instance_id)
    )
    if not inst_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Instance not found")

    item = BibframeItem(
        instance_id=item_data.instance_id,
        uri=item_data.uri,
        barcode=item_data.barcode,
        accession_number=item_data.accession_number,
        copy_number=item_data.copy_number,
        call_number=item_data.call_number,
        shelving_location=item_data.shelving_location,
        sublocation=item_data.sublocation,
        library_branch=item_data.library_branch,
        collection=item_data.collection,
        circulation_status=item_data.circulation_status,
        is_holdable=item_data.is_holdable,
        is_loanable=item_data.is_loanable,
        condition=item_data.condition,
        condition_notes=item_data.condition_notes,
        acquisition_date=item_data.acquisition_date,
        acquisition_source=item_data.acquisition_source,
        acquisition_price=item_data.acquisition_price,
        fund_code=item_data.fund_code,
        electronic_locator=item_data.electronic_locator,
        access_restrictions=item_data.access_restrictions,
        public_note=item_data.public_note,
        staff_note=item_data.staff_note,
        item_copy_id=item_data.item_copy_id,
        linked_data=item_data.linked_data,
    )

    db.add(item)
    await db.commit()
    await db.refresh(item)

    return ItemResponse.model_validate(item)


