"""
Schemas for dynamic Open Graph and Twitter Card meta tags.

Supports social sharing for books, events, authors, and reading lists.
"""

from typing import Optional
from pydantic import BaseModel, Field

from app.core.config import get_settings


class OpenGraphTags(BaseModel):
    """Open Graph meta tags for social sharing."""

    og_title: str = Field(..., description="The title of the resource")
    og_description: str = Field(..., description="A brief description of the resource")
    og_image: str = Field(..., description="URL to the image/cover for the resource")
    og_url: str = Field(..., description="The canonical URL of the resource")
    og_type: str = Field(default="website", description="Type: website, book, profile, etc.")
    og_site_name: str = Field(default_factory=lambda: get_settings().library_full_name, description="Site name")


class TwitterCardTags(BaseModel):
    """Twitter Card meta tags for social sharing."""

    twitter_card: str = Field(default="summary_large_image", description="Card type: summary, summary_large_image, player")
    twitter_title: str = Field(..., description="The title for Twitter")
    twitter_description: str = Field(..., description="Description for Twitter")
    twitter_image: str = Field(..., description="Image URL for Twitter card")
    twitter_creator: Optional[str] = Field(None, description="Twitter handle of content creator")
    twitter_site: Optional[str] = Field(None, description="Twitter handle of the site")


class MetaTagsResponse(BaseModel):
    """Complete meta tags response for social sharing."""

    resource_type: str = Field(..., description="Type of resource: book, event, author, reading-list")
    resource_id: int = Field(..., description="ID of the resource")

    # Open Graph tags
    og_title: str
    og_description: str
    og_image: str
    og_url: str
    og_type: str = Field(default="website")
    og_site_name: str = Field(default_factory=lambda: get_settings().library_full_name)

    # Twitter Card tags
    twitter_card: str = Field(default="summary_large_image")
    twitter_title: str
    twitter_description: str
    twitter_image: str
    twitter_creator: Optional[str] = None
    twitter_site: Optional[str] = None

    # Additional metadata
    resource_title: str = Field(..., description="Display title of the resource")
    resource_creator: Optional[str] = Field(None, description="Creator/author name")
    resource_image_alt: Optional[str] = Field(None, description="Alt text for image")

    # Structured data (optional, for enhanced search results)
    schema_type: Optional[str] = Field(None, description="JSON-LD schema type")

    class Config:
        json_schema_extra = {
            "example": {
                "resource_type": "book",
                "resource_id": 123,
                "og_title": "The Great Gatsby",
                "og_description": "A classic novel about wealth, love, and the American Dream",
                "og_image": "https://example.com/covers/great-gatsby.jpg",
                "og_url": "https://library.example.com/books/123",
                "og_type": "book",
                "og_site_name": "Example Library",
                "twitter_card": "summary_large_image",
                "twitter_title": "The Great Gatsby",
                "twitter_description": "A classic novel about wealth, love, and the American Dream",
                "twitter_image": "https://example.com/covers/great-gatsby.jpg",
                "twitter_creator": "@fscottfitzgerald",
                "twitter_site": "@library2030",
                "resource_title": "The Great Gatsby",
                "resource_creator": "F. Scott Fitzgerald",
                "resource_image_alt": "Book cover for The Great Gatsby",
                "schema_type": "Book"
            }
        }


class MetaTagsNotFoundResponse(BaseModel):
    """Response when resource is not found, returns default meta tags."""

    resource_type: str
    resource_id: int
    og_title: str = Field(default_factory=lambda: get_settings().library_full_name)
    og_description: str = Field(default_factory=lambda: f"Discover books, events, and more at {get_settings().library_full_name}")
    og_image: str = Field(default="https://library.example.com/default-og-image.jpg")
    og_url: str
    og_type: str = Field(default="website")
    og_site_name: str = Field(default_factory=lambda: get_settings().library_full_name)
    twitter_card: str = Field(default="summary_large_image")
    twitter_title: str = Field(default_factory=lambda: get_settings().library_full_name)
    twitter_description: str = Field(default_factory=lambda: f"Discover books, events, and more at {get_settings().library_full_name}")
    twitter_image: str = Field(default="https://library.example.com/default-og-image.jpg")
    twitter_site: Optional[str] = None
    resource_found: bool = Field(default=False, description="Whether the resource was found")
