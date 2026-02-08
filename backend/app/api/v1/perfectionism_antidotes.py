"""Perfectionism Antidotes API"""
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ...core.database import get_db
from .dependencies import require_staff, require_admin, get_current_user
from ...models.perfectionism_antidotes import PerfectionismTask, TaskPriority, TaskReflection, TaskStatus
from ...models.user import User
from app.core.datetime_utils import utc_now

router = APIRouter()

@router.post("/staff/perfectionism-tasks")
async def create_task(
    title: str,
    description: str = None,
    time_limit_minutes: int = None,
    priority: TaskPriority = TaskPriority.MEDIUM,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    task = PerfectionismTask(
        organization_id=current_user.organization_id,
        user_id=current_user.id,
        title=title,
        description=description,
        time_limit_minutes=time_limit_minutes,
        priority=priority,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return {"task_id": task.id, "message": "Done is better than perfect!"}

@router.post("/staff/perfectionism-tasks/{task_id}/complete")
async def complete_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    result = await db.execute(select(PerfectionismTask).where(PerfectionismTask.id == task_id))
    task = result.scalar_one_or_none()
    if task:
        task.status = TaskStatus.COMPLETED
        task.completed_at = utc_now()
        await db.commit()
    return {"message": "Task completed! Celebrate what you accomplished!"}

@router.post("/staff/task-reflections")
async def add_reflection(
    task_id: int,
    reflection_text: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    reflection = TaskReflection(
        task_id=task_id,
        user_id=current_user.id,
        reflection_text=reflection_text,
    )
    db.add(reflection)
    await db.commit()
    return {"message": "Reflection saved - learning from good-enough attempts!"}

@router.get("/staff/perfectionism-tasks")
async def list_tasks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    result = await db.execute(
        select(PerfectionismTask).where(PerfectionismTask.user_id == current_user.id).order_by(PerfectionismTask.created_at.desc()).limit(20)
    )
    tasks = result.scalars().all()
    return {"tasks": [{"id": t.id, "title": t.title, "status": t.status, "time_limit_minutes": t.time_limit_minutes} for t in tasks]}
