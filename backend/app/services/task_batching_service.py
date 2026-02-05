"""
Task Batching Service

Business logic for analyzing workload and generating intelligent
task batching suggestions.
"""
from datetime import datetime, timedelta
from typing import List, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task_batching import (
    BatchProcessingSession,
    BatchSuggestReason,
    TaskBatchSuggestion,
    TaskBatchType,
)


class TaskBatchingService:
    """Service for managing task batching suggestions and sessions"""

    @staticmethod
    async def get_active_suggestions(
        db: AsyncSession,
        organization_id: int,
        batch_type: Optional[TaskBatchType] = None,
    ) -> List[TaskBatchSuggestion]:
        """Get active batch suggestions for an organization"""
        query = select(TaskBatchSuggestion).where(
            and_(
                TaskBatchSuggestion.organization_id == organization_id,
                TaskBatchSuggestion.is_active == True,
                TaskBatchSuggestion.is_dismissed == False,
            )
        )

        if batch_type:
            query = query.where(TaskBatchSuggestion.batch_type == batch_type)

        query = query.order_by(TaskBatchSuggestion.confidence_score.desc())

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def analyze_and_generate_suggestions(
        db: AsyncSession,
        organization_id: int,
        staff_id: Optional[int] = None,
    ) -> List[TaskBatchSuggestion]:
        """
        Analyze current workload and generate intelligent batch suggestions

        This is a simplified implementation. In production, this would:
        - Query holds, card applications, overdue items, etc.
        - Calculate volumes and estimate time savings
        - Generate contextual suggestions with confidence scores
        """
        suggestions = []

        # Example suggestion generation (simplified)
        # In production, query actual data to determine volumes

        # Example: Print hold slips suggestion
        hold_count = 15  # In production: query actual holds
        if hold_count >= 10:
            suggestion = TaskBatchSuggestion(
                organization_id=organization_id,
                batch_type=TaskBatchType.PRINT_HOLD_SLIPS,
                title=f"Batch print {hold_count} hold slips",
                description=f"Print all {hold_count} hold slips at once instead of printing them individually throughout the day.",
                reason=BatchSuggestReason.VOLUME_THRESHOLD,
                confidence_score=0.85,
                task_count=hold_count,
                estimated_time_minutes=10,
                estimated_savings_minutes=5,
                location_hint="Circulation desk printer",
                timing_hint="Before shift starts or during quiet period",
                prerequisites={"printer_access": True, "hold_list_updated": True},
                created_by_id=staff_id,
                expires_at=datetime.utcnow() + timedelta(hours=4),
            )
            db.add(suggestion)
            suggestions.append(suggestion)

        # Example: Batch checkins suggestion
        checkin_count = 25  # In production: query actual returns
        if checkin_count >= 20:
            suggestion = TaskBatchSuggestion(
                organization_id=organization_id,
                batch_type=TaskBatchType.BATCH_CHECKINS,
                title=f"Batch process {checkin_count} returns",
                description=f"Process all {checkin_count} returned items in one batch to streamline shelving and holds checking.",
                reason=BatchSuggestReason.TIME_EFFICIENCY,
                confidence_score=0.90,
                task_count=checkin_count,
                estimated_time_minutes=15,
                estimated_savings_minutes=8,
                location_hint="Returns cart near circulation desk",
                timing_hint="After morning rush",
                prerequisites={"returns_sorted": True},
                created_by_id=staff_id,
                expires_at=datetime.utcnow() + timedelta(hours=3),
            )
            db.add(suggestion)
            suggestions.append(suggestion)

        # Example: Process card applications
        card_count = 8  # In production: query actual applications
        if card_count >= 5:
            suggestion = TaskBatchSuggestion(
                organization_id=organization_id,
                batch_type=TaskBatchType.PROCESS_CARDS,
                title=f"Process {card_count} new card applications",
                description=f"Process all {card_count} new card applications together to streamline verification and card creation.",
                reason=BatchSuggestReason.CONTEXT_SIMILARITY,
                confidence_score=0.80,
                task_count=card_count,
                estimated_time_minutes=20,
                estimated_savings_minutes=10,
                location_hint="Staff workstation with card printer",
                timing_hint="During administrative time",
                prerequisites={"id_scanner_available": True, "card_stock_sufficient": True},
                created_by_id=staff_id,
                expires_at=datetime.utcnow() + timedelta(hours=6),
            )
            db.add(suggestion)
            suggestions.append(suggestion)

        await db.commit()
        return suggestions

    @staticmethod
    async def accept_suggestion(
        db: AsyncSession,
        suggestion_id: int,
        staff_id: int,
    ) -> TaskBatchSuggestion:
        """Mark a suggestion as accepted by a staff member"""
        result = await db.execute(
            select(TaskBatchSuggestion).where(TaskBatchSuggestion.id == suggestion_id)
        )
        suggestion = result.scalar_one_or_none()

        if not suggestion:
            raise ValueError("Suggestion not found")

        suggestion.is_accepted = True
        suggestion.accepted_at = datetime.utcnow()
        suggestion.accepted_by_id = staff_id

        await db.commit()
        await db.refresh(suggestion)
        return suggestion

    @staticmethod
    async def dismiss_suggestion(
        db: AsyncSession,
        suggestion_id: int,
        reason: Optional[str] = None,
    ) -> TaskBatchSuggestion:
        """Dismiss a suggestion with optional reason"""
        result = await db.execute(
            select(TaskBatchSuggestion).where(TaskBatchSuggestion.id == suggestion_id)
        )
        suggestion = result.scalar_one_or_none()

        if not suggestion:
            raise ValueError("Suggestion not found")

        suggestion.is_active = False
        suggestion.is_dismissed = True
        suggestion.dismissed_at = datetime.utcnow()
        suggestion.dismissed_reason = reason

        await db.commit()
        await db.refresh(suggestion)
        return suggestion

    @staticmethod
    async def create_session(
        db: AsyncSession,
        suggestion_id: int,
        staff_id: int,
    ) -> BatchProcessingSession:
        """Create a new batch processing session"""
        # Get the suggestion
        result = await db.execute(
            select(TaskBatchSuggestion).where(TaskBatchSuggestion.id == suggestion_id)
        )
        suggestion = result.scalar_one_or_none()

        if not suggestion:
            raise ValueError("Suggestion not found")

        # Create session
        session = BatchProcessingSession(
            organization_id=suggestion.organization_id,
            suggestion_id=suggestion.id,
            staff_id=staff_id,
            batch_type=suggestion.batch_type,
            started_at=datetime.utcnow(),
            estimated_time_minutes=suggestion.estimated_time_minutes,
            tasks_attempted=suggestion.task_count,
        )

        db.add(session)
        await db.commit()
        await db.refresh(session)
        return session

    @staticmethod
    async def complete_session(
        db: AsyncSession,
        session_id: int,
        tasks_completed: int,
        quality_rating: Optional[int] = None,
        efficiency_rating: Optional[int] = None,
        would_batch_again: Optional[bool] = None,
        staff_notes: Optional[str] = None,
        interruptions_count: int = 0,
    ) -> BatchProcessingSession:
        """Complete a batch processing session with metrics"""
        result = await db.execute(
            select(BatchProcessingSession).where(BatchProcessingSession.id == session_id)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise ValueError("Session not found")

        # Calculate metrics
        session.completed_at = datetime.utcnow()
        session.is_complete = True
        session.tasks_completed = tasks_completed

        if session.started_at:
            duration = (session.completed_at - session.started_at).total_seconds() / 60
            session.actual_duration_minutes = int(duration)

            if session.estimated_time_minutes:
                session.time_saved_minutes = session.estimated_time_minutes - session.actual_duration_minutes

        if session.tasks_attempted and session.tasks_attempted > 0:
            session.completion_rate = tasks_completed / session.tasks_attempted

        # Store feedback
        session.quality_rating = quality_rating
        session.efficiency_rating = efficiency_rating
        session.would_batch_again = would_batch_again
        session.staff_notes = staff_notes
        session.interruptions_count = interruptions_count

        await db.commit()
        await db.refresh(session)
        return session

    @staticmethod
    async def get_session(
        db: AsyncSession,
        session_id: int,
    ) -> Optional[BatchProcessingSession]:
        """Get a batch processing session by ID"""
        result = await db.execute(
            select(BatchProcessingSession).where(BatchProcessingSession.id == session_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_staff_sessions(
        db: AsyncSession,
        staff_id: int,
        limit: int = 10,
    ) -> List[BatchProcessingSession]:
        """Get recent batch sessions for a staff member"""
        query = (
            select(BatchProcessingSession)
            .where(BatchProcessingSession.staff_id == staff_id)
            .order_by(BatchProcessingSession.started_at.desc())
            .limit(limit)
        )

        result = await db.execute(query)
        return result.scalars().all()
