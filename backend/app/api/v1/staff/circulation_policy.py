# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Staff admin API for the circulation_policy sparse matrix.

Powers the Phase 2 admin UI that lets directors/admins edit per-(role,
item_type, binding, collection) circulation knobs. Read endpoints support
filter query params and deterministic specificity ordering. The ``/preview``
endpoint reuses ``services.circulation_policy.resolve_with_provenance`` to
surface "where does this value come from?" tooltips.

Permissions: all endpoints require ADMIN/SUPER_ADMIN/DIRECTOR via
``require_admin``. Editing circulation policy can change fines and loan
periods for every patron; this is not a routine-desk operation.
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem, ItemType
from ....models.circulation_policy import BookBinding, CirculationPolicy
from ....models.user import User, UserRole
from ....schemas.circulation_policy import (
    CirculationPolicyCreate,
    CirculationPolicyResponse,
    CirculationPolicyUpdate,
    ProvenanceEntry,
    ResolvedPolicyResponse,
)
from ....services.circulation_policy import (
    _default_library_system_id,  # internal helper, intentionally reused
    resolve_with_provenance,
)
from ..dependencies import require_admin

router = APIRouter(
    prefix="/staff/circulation-policies",
    tags=["staff-circulation-policies"],
)


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------


def _specificity_rank(p: CirculationPolicy) -> int:
    """Lower = more specific. Mirrors services.circulation_policy._precedence_rank."""
    score = 0
    if p.collection_id is not None:
        score += 8
    if p.item_type is not None:
        score += 4
    if p.role is not None:
        score += 2
    if p.binding is not None:
        score += 1
    return -score


def _validate_binding_for_item_type(
    item_type: Optional[ItemType], binding: Optional[BookBinding]
) -> None:
    """binding column is only meaningful for books; reject mismatches at API edge."""
    if binding is not None and item_type is not None and item_type != ItemType.book:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "binding can only be set when item_type is 'book' or NULL "
                f"(got item_type='{item_type.value}')"
            ),
        )


async def _resolve_library_system_id(
    db: AsyncSession, requested: Optional[int]
) -> int:
    """Caller-provided library_system_id if given, else the default deployment."""
    if requested is not None:
        return requested
    return await _default_library_system_id(db)


# ---------------------------------------------------------------------------
# list / fetch
# ---------------------------------------------------------------------------


@router.get("", response_model=list[CirculationPolicyResponse])
async def list_policies(
    role: Optional[UserRole] = Query(default=None),
    item_type: Optional[ItemType] = Query(default=None),
    binding: Optional[BookBinding] = Query(default=None),
    collection_id: Optional[int] = Query(default=None),
    active: Optional[bool] = Query(
        default=None,
        description="If omitted, returns active+inactive rows.",
    ),
    library_system_id: Optional[int] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> list[CirculationPolicy]:
    """List circulation policies for the deployment.

    Filters match by exact value (no wildcard expansion -- the resolver does
    that at runtime). Results are ordered most-specific first, then by id.
    """
    sys_id = await _resolve_library_system_id(db, library_system_id)

    conds = [CirculationPolicy.library_system_id == sys_id]
    if role is not None:
        conds.append(CirculationPolicy.role == role)
    if item_type is not None:
        conds.append(CirculationPolicy.item_type == item_type)
    if binding is not None:
        conds.append(CirculationPolicy.binding == binding)
    if collection_id is not None:
        conds.append(CirculationPolicy.collection_id == collection_id)
    if active is not None:
        conds.append(CirculationPolicy.active.is_(active))

    stmt = select(CirculationPolicy).where(and_(*conds))
    result = await db.execute(stmt)
    rows = list(result.scalars().all())
    rows.sort(key=lambda p: (_specificity_rank(p), p.id))
    return rows


@router.get("/preview", response_model=ResolvedPolicyResponse)
async def preview_resolution(
    user_id: int = Query(...),
    item_id: int = Query(...),
    collection_id: Optional[int] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> ResolvedPolicyResponse:
    """Run the resolver for a (user, item) pair and report per-field provenance.

    Used by the admin UI's "(inherits 21 days from format default)" tooltips.
    Does not modify state.
    """
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    item = await db.get(CatalogItem, item_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Catalog item not found"
        )

    resolved, provenance = await resolve_with_provenance(
        user=user, item=item, db=db, collection_id=collection_id
    )

    return ResolvedPolicyResponse(
        loan_period_days=resolved.loan_period_days,
        max_renewals=resolved.max_renewals,
        overdue_fine_per_day=resolved.overdue_fine_per_day,
        max_fine=resolved.max_fine,
        grace_period_days=resolved.grace_period_days,
        hold_pickup_days=resolved.hold_pickup_days,
        fine_free=resolved.fine_free,
        provenance={
            field: ProvenanceEntry(
                source=fp.source, policy_id=fp.policy_id, scope=fp.scope
            )
            for field, fp in provenance.items()
        },
    )


@router.get("/{policy_id}", response_model=CirculationPolicyResponse)
async def get_policy(
    policy_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> CirculationPolicy:
    """Fetch a single circulation_policy row."""
    policy = await db.get(CirculationPolicy, policy_id)
    if policy is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Circulation policy {policy_id} not found",
        )
    return policy


# ---------------------------------------------------------------------------
# create / update / delete
# ---------------------------------------------------------------------------


@router.post(
    "",
    response_model=CirculationPolicyResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_policy(
    data: CirculationPolicyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> CirculationPolicy:
    """Create a new circulation_policy row.

    Validation:
      - At least one knob must be set (enforced in the Pydantic model).
      - binding may only be set when item_type is 'book' or NULL.
      - (library_system_id, role, item_type, binding, collection_id) is
        unique; duplicates return 409.
    """
    _validate_binding_for_item_type(data.item_type, data.binding)

    sys_id = await _resolve_library_system_id(db, data.library_system_id)

    payload = data.model_dump(exclude_unset=False)
    payload["library_system_id"] = sys_id

    policy = CirculationPolicy(**payload)
    db.add(policy)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "A circulation policy already exists for this scope "
                "(library_system_id, role, item_type, binding, collection_id). "
                "Edit the existing row instead."
            ),
        )
    await db.refresh(policy)
    return policy


@router.put("/{policy_id}", response_model=CirculationPolicyResponse)
async def update_policy(
    policy_id: int,
    data: CirculationPolicyUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> CirculationPolicy:
    """Partially update a policy. library_system_id is immutable here."""
    policy = await db.get(CirculationPolicy, policy_id)
    if policy is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Circulation policy {policy_id} not found",
        )

    update_fields = data.model_dump(exclude_unset=True)

    # Compute the effective (item_type, binding) post-update for cross-field check.
    effective_item_type = update_fields.get("item_type", policy.item_type)
    effective_binding = update_fields.get("binding", policy.binding)
    _validate_binding_for_item_type(effective_item_type, effective_binding)

    for k, v in update_fields.items():
        setattr(policy, k, v)

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Update would collide with an existing policy for "
                "(library_system_id, role, item_type, binding, collection_id)."
            ),
        )
    await db.refresh(policy)
    return policy


@router.delete("/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_policy(
    policy_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> None:
    """Hard-delete a circulation_policy row. Operators can re-create."""
    policy = await db.get(CirculationPolicy, policy_id)
    if policy is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Circulation policy {policy_id} not found",
        )
    await db.delete(policy)
    await db.commit()
    return None
