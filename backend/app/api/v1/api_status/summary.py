from typing import Dict, List, Any, Optional
from datetime import datetime
import asyncio
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.logging import get_logger
from app.core.datetime_utils import utc_now

logger = get_logger(__name__)
router = APIRouter()

@router.get("/summary")
async def get_status_summary(db: AsyncSession = Depends(get_db)):
    """
    Get a quick summary of API system health.
    """
    try:
        from sqlalchemy import text
        await db.execute(text("SELECT 1"))
        db_status = "healthy"
    except Exception as e:
        db_status = f"error: {str(e)}"

    return {
        "status": "operational" if db_status == "healthy" else "degraded",
        "database": db_status,
        "timestamp": utc_now().isoformat(),
        "monitored_endpoints": len(MONITORED_ENDPOINTS),
    }
