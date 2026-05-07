# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Archival collection-level cataloging API endpoints.

Routes cover finding-aid CRUD, hierarchical component management,
EAD3 export/import, and a single-record MARCXML crosswalk.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.archival import (
    ArchivalCollectionCreate, ArchivalCollectionDetailResponse,
    ArchivalCollectionListResponse, ArchivalCollectionResponse,
    ArchivalCollectionUpdate,
    ArchivalComponentCreate, ArchivalComponentNode, ArchivalComponentResponse,
    ArchivalComponentUpdate,
    EADImportRequest,
)
from ...services.archival_service import (
    ArchivalCollectionService, render_collection_marcxml,
)
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/archival-collections", tags=["archival"])


def _get_service(db: AsyncSession = Depends(get_db)) -> ArchivalCollectionService:
    return ArchivalCollectionService(db)


# -- Collections ------------------------------------------------------------

@router.get("", response_model=ArchivalCollectionListResponse)
async def list_collections(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str | None = Query(None),
    finding_aid_status: str | None = Query(None),
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
):
    rows, total = await service.list_collections(
        page=page, per_page=per_page,
        search=search, finding_aid_status=finding_aid_status,
    )
    items = []
    for coll, count in rows:
        resp = ArchivalCollectionResponse.model_validate(coll)
        resp.component_count = count
        items.append(resp)
    return ArchivalCollectionListResponse(
        items=items, total=total, page=page, per_page=per_page,
    )


@router.post(
    "", response_model=ArchivalCollectionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_collection(
    data: ArchivalCollectionCreate,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    if await service.get_collection_by_identifier(data.identifier):
        raise HTTPException(
            status_code=409,
            detail=f"Collection with identifier {data.identifier!r} already exists",
        )
    coll = await service.create_collection(
        **data.model_dump(exclude_unset=True),
        created_by_id=current_user.id,
    )
    await db.commit()
    return ArchivalCollectionResponse.model_validate(coll)


@router.get(
    "/{collection_id}", response_model=ArchivalCollectionDetailResponse,
)
async def get_collection(
    collection_id: int,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
):
    coll = await service.get_collection(collection_id)
    if not coll:
        raise HTTPException(status_code=404, detail="Archival collection not found")
    tree = await service.get_tree(collection_id)
    resp = ArchivalCollectionDetailResponse.model_validate(coll)
    resp.components = [ArchivalComponentNode.model_validate(n) for n in tree]
    return resp


@router.patch(
    "/{collection_id}", response_model=ArchivalCollectionResponse,
)
async def update_collection(
    collection_id: int,
    data: ArchivalCollectionUpdate,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    coll = await service.update_collection(
        collection_id, data.model_dump(exclude_unset=True),
    )
    if not coll:
        raise HTTPException(status_code=404, detail="Archival collection not found")
    await db.commit()
    return ArchivalCollectionResponse.model_validate(coll)


@router.delete("/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_collection(
    collection_id: int,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    ok = await service.delete_collection(collection_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Archival collection not found")
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# -- Components -------------------------------------------------------------

@router.get(
    "/{collection_id}/components",
    response_model=list[ArchivalComponentNode],
)
async def list_collection_components(
    collection_id: int,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
):
    coll = await service.get_collection(collection_id)
    if not coll:
        raise HTTPException(status_code=404, detail="Archival collection not found")
    tree = await service.get_tree(collection_id)
    return [ArchivalComponentNode.model_validate(n) for n in tree]


@router.post(
    "/{collection_id}/components",
    response_model=ArchivalComponentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_component(
    collection_id: int,
    data: ArchivalComponentCreate,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    coll = await service.get_collection(collection_id)
    if not coll:
        raise HTTPException(status_code=404, detail="Archival collection not found")
    try:
        comp = await service.create_component(
            collection_id, **data.model_dump(exclude_unset=True),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await db.commit()
    return ArchivalComponentResponse.model_validate(comp)


@router.patch(
    "/components/{component_id}",
    response_model=ArchivalComponentResponse,
)
async def update_component(
    component_id: int,
    data: ArchivalComponentUpdate,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    try:
        comp = await service.update_component(
            component_id, data.model_dump(exclude_unset=True),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if not comp:
        raise HTTPException(status_code=404, detail="Component not found")
    await db.commit()
    return ArchivalComponentResponse.model_validate(comp)


@router.delete(
    "/components/{component_id}", status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_component(
    component_id: int,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    ok = await service.delete_component(component_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Component not found")
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# -- EAD3 / MARC export -----------------------------------------------------

@router.get("/{collection_id}/ead3")
async def export_ead3(
    collection_id: int,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
):
    try:
        xml = await service.export_ead3(collection_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return Response(content=xml, media_type="application/xml")


@router.get("/{collection_id}/marcxml")
async def export_collection_marcxml(
    collection_id: int,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
):
    coll = await service.get_collection(collection_id)
    if not coll:
        raise HTTPException(status_code=404, detail="Archival collection not found")
    xml = render_collection_marcxml(coll)
    return Response(content=xml, media_type="application/marcxml+xml")


@router.post(
    "/import-ead3", response_model=ArchivalCollectionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def import_ead3(
    data: EADImportRequest,
    current_user: User = Depends(require_staff),
    service: ArchivalCollectionService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    try:
        coll = await service.import_ead3(
            data.ead_xml,
            overwrite_identifier=data.overwrite_identifier,
            created_by_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await db.commit()
    return ArchivalCollectionResponse.model_validate(coll)
