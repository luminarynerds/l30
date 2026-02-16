"""
Branch model - convenience module for importing Branch and related enums.

This module re-exports the Branch model from multi_branch for easier imports.
Many services and tests may import directly from app.models.branch rather than
the full multi_branch module.
"""

from .multi_branch import Branch, BranchType, BranchStatus

__all__ = ["Branch", "BranchType", "BranchStatus"]
