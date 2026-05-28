# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Audit logging helper for indie admin actions."""
import json
from app.core.logging import get_logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

logger = get_logger(__name__)

async def log_indie_action(
    db: AsyncSession,
    admin_id: int,
    action: str,
    entity_type: str,
    entity_id: int,
    details: dict | None = None,
    target_user_id: int | None = None,
    previous_state: dict | None = None,
    new_state: dict | None = None,
):
    try:
        await db.execute(text(
            "INSERT INTO audit_logs (admin_id, target_user_id, action, entity_type, entity_id, details, previous_state, new_state, created_at) "
            "VALUES (:admin_id, :target_user_id, :action, :entity_type, :entity_id, :details::jsonb, :previous_state::jsonb, :new_state::jsonb, NOW())"
        ), {
            "admin_id": admin_id,
            "target_user_id": target_user_id,
            "action": action,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "details": json.dumps(details) if details else None,
            "previous_state": json.dumps(previous_state) if previous_state else None,
            "new_state": json.dumps(new_state) if new_state else None,
        })
    except Exception as e:  # noqa: BLE001  # audit log best-effort — main op already committed
        logger.error(f"Failed to log indie audit action: {e}")
