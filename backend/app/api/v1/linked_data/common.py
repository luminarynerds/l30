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


# ============================================================================


def get_preferred_format(accept: Optional[str] = None) -> str:
    """Determine preferred response format from Accept header."""
    if not accept:
        return "json"

    accept_lower = accept.lower()

    if "application/ld+json" in accept_lower:
        return "jsonld"
    elif "text/turtle" in accept_lower:
        return "turtle"
    elif "application/n-triples" in accept_lower:
        return "ntriples"
    elif "application/rdf+xml" in accept_lower:
        return "rdfxml"
    else:
        return "json"


def create_linked_data_response(
    data: Any,
    format: str,
    status_code: int = 200,
) -> Response:
    """Create appropriate response based on format."""
    if format == "jsonld":
        return JSONResponse(
            content=data,
            status_code=status_code,
            media_type="application/ld+json",
            headers={"Content-Type": "application/ld+json; charset=utf-8"},
        )
    elif format == "turtle":
        return Response(
            content=data if isinstance(data, str) else json.dumps(data),
            status_code=status_code,
            media_type="text/turtle",
            headers={"Content-Type": "text/turtle; charset=utf-8"},
        )
    else:
        return JSONResponse(content=data, status_code=status_code)


