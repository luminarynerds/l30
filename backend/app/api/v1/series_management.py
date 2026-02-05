"""
Series Management API Endpoints

Provides REST API for:
- Series reading order and sequences
- Patron reading history tracking
- Series completion tracking
- Series waitlists
- Series recommendations
- Series notifications and alerts
- Series popularity metrics
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...models.series_management import (
    SeriesReadingOrder, PatronReadingHistory, SeriesCompletion,
    SeriesWaitlist, SeriesRecommendation, SeriesNotificationRule,
    SeriesPopularity, NotificationTrigger, WaitlistStatus
)
from ...models.user import User
from ...schemas.series_management import (
    SeriesReadingOrderCreate, SeriesReadingOrderResponse,
    PatronReadingHistoryCreate, PatronReadingHistoryResponse,
    SeriesCompletionResponse, SeriesCompletionUpdate,
    SeriesWaitlistCreate, SeriesWaitlistResponse,
    SeriesRecommendationResponse,
    SeriesNotificationRuleCreate, SeriesNotificationRuleResponse,
    SeriesNotificationRuleUpdate,
    NextBookSuggestion, SeriesSuggestionsResponse,
    AvailableBooksResponse, SeriesInfoResponse,
    SeriesPopularityResponse, PatronSeriesAnalytics
)
from ...services.series_management_service import SeriesManagementService
from .auth import get_current_user


router = APIRouter(prefix="/series", tags=["series"])


# ============================================================================
# Dependency Functions
# ============================================================================


def get_series_service(db: Session = Depends(get_db)) -> SeriesManagementService:
    """Get series management service instance."""
    return SeriesManagementService(db)


# ============================================================================
# Series Reading Order Endpoints
# ============================================================================


@router.get("/reading-order/{series_title}", response_model=List[SeriesReadingOrderResponse])
def get_series_reading_order(
    series_title: str,
    limit: Optional[int] = Query(None, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """Get complete reading order for a series."""
    service = SeriesManagementService(db)
    books = service.get_series_reading_order(series_title, limit)

    if not books:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Series '{series_title}' not found"
        )

    return [SeriesReadingOrderResponse.from_orm(b) for b in books]


@router.get("/{series_title}/info", response_model=SeriesInfoResponse)
def get_series_info(
    series_title: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Get complete information about a series."""
    service = SeriesManagementService(db)
    books = service.get_series_reading_order(series_title)

    if not books:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Series '{series_title}' not found"
        )

    starting_points = service.get_series_starting_points(series_title)

    patron_progress = None
    patron_on_waitlist = False

    if current_user:
        completion = db.query(SeriesCompletion).filter(
            SeriesCompletion.user_id == current_user.id,
            SeriesCompletion.series_title == series_title
        ).first()
        if completion:
            patron_progress = SeriesCompletionResponse.from_orm(completion)
            patron_progress.completion_percentage = service.get_series_completion_percentage(
                current_user.id, series_title
            )

        waitlist = db.query(SeriesWaitlist).filter(
            SeriesWaitlist.user_id == current_user.id,
            SeriesWaitlist.series_title == series_title,
            SeriesWaitlist.status.in_([WaitlistStatus.active, WaitlistStatus.notified])
        ).first()
        patron_on_waitlist = bool(waitlist)

    return SeriesInfoResponse(
        series_title=series_title,
        total_books=len(books),
        books=[SeriesReadingOrderResponse.from_orm(b) for b in books],
        starting_points=[SeriesReadingOrderResponse.from_orm(b) for b in starting_points],
        patron_progress=patron_progress,
        patron_on_waitlist=patron_on_waitlist
    )


@router.post("/reading-order", response_model=SeriesReadingOrderResponse, status_code=status.HTTP_201_CREATED)
def add_book_to_series(
    data: SeriesReadingOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add a book to series reading order (staff only)."""
    if current_user.role not in ["ADMIN", "STAFF", "DIRECTOR"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only staff can add books to series"
        )

    service = SeriesManagementService(db)
    entry = service.add_book_to_series(
        series_title=data.series_title,
        bibframe_work_id=data.bibframe_work_id,
        sequence_number=data.sequence_number,
        book_title=data.book_title,
        series_type=data.series_type,
        created_by_id=current_user.id,
        is_recommended_start=data.is_recommended_starting_point
    )

    return SeriesReadingOrderResponse.from_orm(entry)


# ============================================================================
# Reading History Endpoints
# ============================================================================


@router.post("/reading-history", response_model=PatronReadingHistoryResponse, status_code=status.HTTP_201_CREATED)
def log_book_read(
    data: PatronReadingHistoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Log that current user has read a book."""
    service = SeriesManagementService(db)
    history = service.log_book_read(
        user_id=current_user.id,
        bibframe_work_id=data.bibframe_work_id,
        is_completed=data.is_completed,
        rating=data.rating,
        review=data.review,
        format_read=data.format_read
    )

    return PatronReadingHistoryResponse.from_orm(history)


@router.get("/reading-history", response_model=List[PatronReadingHistoryResponse])
def get_reading_history(
    limit: Optional[int] = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's reading history."""
    service = SeriesManagementService(db)
    history = service.get_patron_reading_history(current_user.id)

    return [
        PatronReadingHistoryResponse.from_orm(h)
        for h in history[:limit]
    ]


@router.get("/reading-history/{series_title}", response_model=List[PatronReadingHistoryResponse])
def get_reading_history_for_series(
    series_title: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's reading history for a specific series."""
    service = SeriesManagementService(db)
    history = service.get_patron_books_in_series(current_user.id, series_title)

    return [PatronReadingHistoryResponse.from_orm(h) for h in history]


@router.post("/reading-history/{work_id}/favorite", response_model=PatronReadingHistoryResponse)
def mark_as_favorite(
    work_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Mark a book as favorite."""
    service = SeriesManagementService(db)
    history = service.mark_book_as_favorite(current_user.id, work_id)

    return PatronReadingHistoryResponse.from_orm(history)


# ============================================================================
# Series Completion Endpoints
# ============================================================================


@router.get("/completion/{series_title}", response_model=SeriesCompletionResponse)
def get_series_completion(
    series_title: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's progress in a series."""
    service = SeriesManagementService(db)
    completion = service.track_series_progress(current_user.id, series_title)

    response = SeriesCompletionResponse.from_orm(completion)
    response.completion_percentage = service.get_series_completion_percentage(
        current_user.id, series_title
    )

    return response


@router.get("/completion", response_model=List[SeriesCompletionResponse])
def get_all_series_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's progress in all series they're following."""
    service = SeriesManagementService(db)
    completions = service.get_patron_series_progress(current_user.id)

    results = []
    for completion in completions:
        response = SeriesCompletionResponse.from_orm(completion)
        response.completion_percentage = service.get_series_completion_percentage(
            current_user.id, completion.series_title
        )
        results.append(response)

    return results


@router.patch("/completion/{series_title}", response_model=SeriesCompletionResponse)
def update_series_completion(
    series_title: str,
    data: SeriesCompletionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update series completion settings (follow, prefer, etc)."""
    completion = db.query(SeriesCompletion).filter(
        SeriesCompletion.user_id == current_user.id,
        SeriesCompletion.series_title == series_title
    ).first()

    if not completion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Series completion not found"
        )

    if data.is_following is not None:
        completion.is_following = data.is_following
    if data.preferred is not None:
        completion.preferred = data.preferred

    db.commit()
    db.refresh(completion)

    response = SeriesCompletionResponse.from_orm(completion)
    service = SeriesManagementService(db)
    response.completion_percentage = service.get_series_completion_percentage(
        current_user.id, series_title
    )

    return response


# ============================================================================
# Series Waitlist Endpoints
# ============================================================================


@router.post("/waitlist", response_model=SeriesWaitlistResponse, status_code=status.HTTP_201_CREATED)
def add_to_waitlist(
    data: SeriesWaitlistCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add current user to series waitlist."""
    service = SeriesManagementService(db)
    entry = service.add_to_series_waitlist(
        user_id=current_user.id,
        series_title=data.series_title,
        next_book_sequence=data.next_book_sequence,
        next_book_title=data.next_book_title,
        notification_method=data.notification_method
    )

    return SeriesWaitlistResponse.from_orm(entry)


@router.get("/waitlist", response_model=List[SeriesWaitlistResponse])
def get_my_waitlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's series waitlist."""
    service = SeriesManagementService(db)
    entries = service.get_active_waitlist_entries(current_user.id)

    return [SeriesWaitlistResponse.from_orm(e) for e in entries]


@router.delete("/waitlist/{waitlist_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_waitlist(
    waitlist_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Remove current user from series waitlist."""
    entry = db.query(SeriesWaitlist).get(waitlist_id)

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Waitlist entry not found"
        )

    if entry.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot remove other user's waitlist entry"
        )

    entry.status = WaitlistStatus.cancelled
    db.commit()


# ============================================================================
# Series Recommendations Endpoints
# ============================================================================


@router.get("/recommendations", response_model=List[SeriesRecommendationResponse])
def get_my_recommendations(
    limit: Optional[int] = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get series recommendations for current user."""
    service = SeriesManagementService(db)

    # Get existing recommendations
    recommendations = service.get_patron_recommendations(current_user.id, limit)

    # If not enough, generate new ones
    if len(recommendations) < limit:
        service.generate_recommendations_for_patron(current_user.id)
        recommendations = service.get_patron_recommendations(current_user.id, limit)

    return [SeriesRecommendationResponse.from_orm(r) for r in recommendations]


@router.post("/recommendations/{rec_id}/view", response_model=SeriesRecommendationResponse)
def track_recommendation_view(
    rec_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Track that user viewed a recommendation."""
    service = SeriesManagementService(db)
    rec = service.track_recommendation_engagement(rec_id, viewed=True)

    if not rec or rec.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recommendation not found"
        )

    return SeriesRecommendationResponse.from_orm(rec)


@router.post("/recommendations/{rec_id}/click", response_model=SeriesRecommendationResponse)
def track_recommendation_click(
    rec_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Track that user clicked on a recommendation."""
    service = SeriesManagementService(db)
    rec = service.track_recommendation_engagement(rec_id, clicked=True)

    if not rec or rec.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recommendation not found"
        )

    return SeriesRecommendationResponse.from_orm(rec)


# ============================================================================
# Series Notifications Endpoints
# ============================================================================


@router.post("/notifications/rules", response_model=SeriesNotificationRuleResponse, status_code=status.HTTP_201_CREATED)
def create_notification_rule(
    data: SeriesNotificationRuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a notification rule for series updates."""
    service = SeriesManagementService(db)
    rule = service.create_notification_rule(
        user_id=current_user.id,
        series_title=data.series_title,
        trigger_type=data.trigger_type,
        notification_method=data.notification_method,
        frequency=data.frequency
    )

    return SeriesNotificationRuleResponse.from_orm(rule)


@router.get("/notifications/rules", response_model=List[SeriesNotificationRuleResponse])
def get_my_notification_rules(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's notification rules."""
    service = SeriesManagementService(db)
    rules = service.get_active_notification_rules(current_user.id)

    return [SeriesNotificationRuleResponse.from_orm(r) for r in rules]


@router.patch("/notifications/rules/{rule_id}", response_model=SeriesNotificationRuleResponse)
def update_notification_rule(
    rule_id: int,
    data: SeriesNotificationRuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a notification rule."""
    rule = db.query(SeriesNotificationRule).get(rule_id)

    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rule not found"
        )

    if rule.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify other user's rule"
        )

    if data.is_active is not None:
        rule.is_active = data.is_active
    if data.notification_method is not None:
        rule.notification_method = data.notification_method
    if data.frequency is not None:
        rule.frequency = data.frequency

    db.commit()
    db.refresh(rule)

    return SeriesNotificationRuleResponse.from_orm(rule)


@router.delete("/notifications/rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a notification rule."""
    rule = db.query(SeriesNotificationRule).get(rule_id)

    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rule not found"
        )

    if rule.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete other user's rule"
        )

    db.delete(rule)
    db.commit()


# ============================================================================
# Series Suggestions & Dashboard Endpoints
# ============================================================================


@router.get("/suggestions/next-books", response_model=SeriesSuggestionsResponse)
def get_next_book_suggestions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get suggestions for next books in series patron is reading."""
    service = SeriesManagementService(db)
    suggestions = service.get_series_suggestions(current_user.id)

    return SeriesSuggestionsResponse(
        suggestions=[
            NextBookSuggestion(**s) for s in suggestions
        ],
        count=len(suggestions)
    )


@router.get("/available-next-books", response_model=AvailableBooksResponse)
def get_available_next_books(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get next books available for patron in series they're reading."""
    service = SeriesManagementService(db)
    available = service.get_available_next_books(current_user.id)

    return AvailableBooksResponse(
        available_books=available,
        count=len(available)
    )


# ============================================================================
# Series Popularity Endpoints
# ============================================================================


@router.get("/popularity/{series_title}", response_model=SeriesPopularityResponse)
def get_series_popularity(
    series_title: str,
    db: Session = Depends(get_db)
):
    """Get popularity metrics for a series."""
    service = SeriesManagementService(db)
    popularity = service.update_series_popularity(series_title)

    return SeriesPopularityResponse.from_orm(popularity)


@router.get("/trending", response_model=List[SeriesPopularityResponse])
def get_trending_series(
    limit: Optional[int] = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    """Get trending series."""
    service = SeriesManagementService(db)
    trending = service.get_trending_series(limit)

    return [SeriesPopularityResponse.from_orm(t) for t in trending]


@router.get("/popular", response_model=List[SeriesPopularityResponse])
def get_popular_series(
    limit: Optional[int] = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    """Get most popular series."""
    service = SeriesManagementService(db)
    popular = service.get_popular_series(limit)

    return [SeriesPopularityResponse.from_orm(p) for p in popular]


# ============================================================================
# Analytics Endpoints
# ============================================================================


@router.get("/analytics", response_model=PatronSeriesAnalytics)
def get_series_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get series reading analytics for current user."""
    service = SeriesManagementService(db)

    # Get series statistics
    all_series = db.query(SeriesCompletion).filter(
        SeriesCompletion.user_id == current_user.id
    ).all()

    completed = [s for s in all_series if s.is_completed]

    avg_completion = 0.0
    if all_series:
        total_completion = sum(
            service.get_series_completion_percentage(current_user.id, s.series_title)
            for s in all_series
        )
        avg_completion = total_completion / len(all_series)

    favorite = None
    if all_series:
        preferred = [s for s in all_series if s.preferred]
        if preferred:
            favorite = preferred[0].series_title

    # Get recommendations and trending
    recommendations = db.query(SeriesRecommendation).filter(
        SeriesRecommendation.user_id == current_user.id
    ).limit(10).all()

    trending = service.get_trending_series(10)

    return PatronSeriesAnalytics(
        total_series_started=len(all_series),
        series_completed=len(completed),
        average_completion_percentage=avg_completion,
        favorite_series=favorite,
        current_reading=service.get_patron_series_progress(current_user.id),
        trending_series=[SeriesPopularityResponse.from_orm(t) for t in trending],
        recommended_series=[SeriesRecommendationResponse.from_orm(r) for r in recommendations]
    )
