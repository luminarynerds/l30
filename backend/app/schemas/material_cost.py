# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pydantic schemas for material cost comparison transparency tool.

This module provides factual cost breakdowns for different material formats
to help patrons understand the economics of library materials.
"""

from decimal import Decimal
from pydantic import BaseModel, Field


class CostFactor(BaseModel):
    """A single cost factor with description and typical range."""
    name: str
    description: str
    low_estimate: Decimal
    high_estimate: Decimal
    unit: str = Field(default="per item", description="Unit of measurement")
    notes: str | None = None


class MaterialFormatCosts(BaseModel):
    """Cost breakdown for a specific material format."""
    format_type: str
    format_name: str
    description: str
    acquisition_cost: CostFactor
    processing_cost: CostFactor
    storage_cost: CostFactor
    maintenance_cost: CostFactor
    licensing_model: str | None = Field(
        default=None,
        description="For digital: perpetual, subscription, metered, etc."
    )
    typical_lifespan_years: int | None = None
    simultaneous_users: str = Field(
        default="1",
        description="How many patrons can use simultaneously"
    )
    environmental_notes: str | None = None
    advantages: list[str] = []
    limitations: list[str] = []


class CostComparisonCategory(BaseModel):
    """A category of materials for comparison (e.g., Books, Audio, Video)."""
    category_name: str
    category_description: str
    formats: list[MaterialFormatCosts]


class MaterialCostComparisonResponse(BaseModel):
    """Full response with all cost comparison data."""
    last_updated: str
    data_sources: list[str]
    methodology_note: str
    categories: list[CostComparisonCategory]


class CostComparisonSummary(BaseModel):
    """Summary statistics for quick comparison."""
    format_type: str
    format_name: str
    avg_total_cost_per_circulation: Decimal
    typical_circulations_per_copy: int
    cost_per_simultaneous_user: Decimal
