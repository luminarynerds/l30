"""
API endpoints for dynamic Open Graph and Twitter Card meta tags.

Provides endpoints to generate optimized meta tags for social sharing
of library resources: books, events, authors, and reading lists.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...schemas.meta_tags import MetaTagsResponse, MetaTagsNotFoundResponse
from ...services.meta_tags_service import MetaTagsService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/meta-tags", tags=["meta-tags"])


@router.get(
    "",
    response_model=MetaTagsResponse | MetaTagsNotFoundResponse,
    summary="Generate dynamic meta tags for social sharing",
    description="Generate Open Graph and Twitter Card meta tags for books, events, authors, or reading lists",
)
@limiter.limit("120/minute")
async def get_meta_tags(
    request: Request,
    resource_type: str = Query(
        ...,
        description="Type of resource: 'book', 'event', 'author', or 'reading-list'",
        pattern="^(book|event|author|reading-list)$",
    ),
    resource_id: int = Query(..., description="ID of the resource", ge=1),
    db: AsyncSession = Depends(get_db),
) -> MetaTagsResponse | MetaTagsNotFoundResponse:
    """
    Get optimized meta tags for social sharing.

    This endpoint generates dynamic Open Graph (OG) and Twitter Card meta tags
    based on the resource type and ID. These tags are designed to be embedded
    in HTML meta elements to improve social media sharing previews and SEO.

    **Supported Resource Types:**
    - `book`: Catalog items (books, audiobooks, ebooks, etc.)
    - `event`: Library events and programs
    - `author`: Author/user profiles
    - `reading-list`: Public reading lists created by users

    **Example Usage:**
    ```
    GET /api/v1/meta-tags?resource_type=book&resource_id=123
    GET /api/v1/meta-tags?resource_type=event&resource_id=456
    GET /api/v1/meta-tags?resource_type=author&resource_id=789
    GET /api/v1/meta-tags?resource_type=reading-list&resource_id=111
    ```

    **Response Format:**
    The response includes both Open Graph and Twitter Card meta tags that can be
    directly injected into HTML meta elements:

    ```html
    <meta property="og:title" content="{og_title}">
    <meta property="og:description" content="{og_description}">
    <meta property="og:image" content="{og_image}">
    <meta property="og:url" content="{og_url}">
    <meta property="og:type" content="{og_type}">
    <meta name="twitter:card" content="{twitter_card}">
    <meta name="twitter:title" content="{twitter_title}">
    ```

    **Fallback Behavior:**
    If the resource is not found, the endpoint returns default meta tags with
    `resource_found: false`. This ensures graceful degradation with library
    branding while preventing 404 errors that could break sharing workflows.

    Args:
        request: FastAPI request object
        resource_type: Type of resource (book, event, author, reading-list)
        resource_id: Numeric ID of the resource
        db: Database session

    Returns:
        MetaTagsResponse: Complete meta tags for found resources
        MetaTagsNotFoundResponse: Default meta tags if resource not found

    Raises:
        HTTPException: If validation fails (invalid resource_type format)

    Status Codes:
        200: Successfully generated meta tags
        422: Invalid query parameters
        429: Rate limit exceeded
    """
    try:
        meta_tags = await MetaTagsService.generate_meta_tags(
            resource_type=resource_type.lower(),
            resource_id=resource_id,
            db=db,
            base_url=request.base_url.rstrip("/"),
        )

        logger.info(
            f"Generated meta tags",
            extra={
                "resource_type": resource_type,
                "resource_id": resource_id,
                "found": getattr(meta_tags, "resource_found", True),
            },
        )

        return meta_tags

    except ValueError as e:
        logger.warning(f"Validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(e),
        )
    except Exception as e:
        logger.error(
            f"Error generating meta tags for {resource_type}:{resource_id}",
            exc_info=True,
        )
        # Return default meta tags instead of failing
        return MetaTagsService._get_default_meta_tags(
            resource_type.lower(),
            resource_id,
            request.base_url.rstrip("/"),
        )


@router.get(
    "/preview",
    response_model=dict,
    summary="Get HTML meta tags preview",
    description="Get a preview of how the meta tags will appear in HTML",
)
@limiter.limit("120/minute")
async def get_meta_tags_preview(
    request: Request,
    resource_type: str = Query(..., description="Type of resource"),
    resource_id: int = Query(..., description="ID of the resource", ge=1),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Get a preview of meta tags as HTML elements.

    This endpoint returns the meta tags formatted as actual HTML meta elements,
    useful for debugging and previewing how the tags will appear.

    Args:
        request: FastAPI request object
        resource_type: Type of resource
        resource_id: Numeric ID of the resource
        db: Database session

    Returns:
        Dictionary containing HTML meta elements and raw tag data

    Example Response:
        ```json
        {
            "html_meta_tags": [
                "<meta property=\"og:title\" content=\"...\">",
                "<meta property=\"og:description\" content=\"...\">",
                ...
            ],
            "meta_tags": {...}
        }
        ```
    """
    try:
        meta_tags = await MetaTagsService.generate_meta_tags(
            resource_type=resource_type.lower(),
            resource_id=resource_id,
            db=db,
            base_url=request.base_url.rstrip("/"),
        )

        # Convert to dict for serialization
        tags_dict = meta_tags.model_dump()

        # Build HTML meta elements
        html_elements = []

        # Open Graph tags
        og_fields = [
            ("og:title", tags_dict.get("og_title")),
            ("og:description", tags_dict.get("og_description")),
            ("og:image", tags_dict.get("og_image")),
            ("og:url", tags_dict.get("og_url")),
            ("og:type", tags_dict.get("og_type")),
            ("og:site_name", tags_dict.get("og_site_name")),
        ]

        for property_name, content in og_fields:
            if content:
                escaped_content = content.replace('"', "&quot;")
                html_elements.append(
                    f'<meta property="{property_name}" content="{escaped_content}">'
                )

        # Twitter Card tags
        twitter_fields = [
            ("twitter:card", tags_dict.get("twitter_card")),
            ("twitter:title", tags_dict.get("twitter_title")),
            ("twitter:description", tags_dict.get("twitter_description")),
            ("twitter:image", tags_dict.get("twitter_image")),
        ]

        for name, content in twitter_fields:
            if content:
                escaped_content = content.replace('"', "&quot;")
                html_elements.append(
                    f'<meta name="{name}" content="{escaped_content}">'
                )

        if tags_dict.get("twitter_creator"):
            html_elements.append(
                f'<meta name="twitter:creator" content="{tags_dict.get("twitter_creator")}">'
            )

        if tags_dict.get("twitter_site"):
            html_elements.append(
                f'<meta name="twitter:site" content="{tags_dict.get("twitter_site")}">'
            )

        return {
            "html_meta_tags": html_elements,
            "html_preview": "\n".join(html_elements),
            "meta_tags": tags_dict,
        }

    except Exception as e:
        logger.error(
            f"Error generating meta tags preview",
            exc_info=True,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate meta tags preview",
        )
