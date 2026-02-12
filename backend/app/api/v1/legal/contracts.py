"""
API endpoints for legal form contracts and packets.

This module handles form management including individual forms,
form packets (bundles), and the form finder wizard.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.exceptions import ResourceNotFoundError
from ....core.error_codes import ErrorCode
from ....models.user import User
from ....schemas.legal import (
    LegalFormCreate, LegalFormUpdate, LegalFormResponse,
    LegalFormSummaryResponse, LegalFormListResponse, LegalFormSearchRequest,
    LegalFormPacketCreate, LegalFormPacketUpdate, LegalFormPacketResponse,
    LegalFormPacketSummaryResponse, LegalFormPacketListResponse,
    LegalFormPacketItemCreate,
    FormFinderWizardStart, FormFinderWizardResponse,
    FormFinderAnswerSubmit, FormFinderResultsResponse,
    FormFinderQuestionResponse,
)
from ....services import legal_service
from .dependencies import get_current_user, get_current_user_optional

router = APIRouter()


# ============================================================================
# Legal Forms
# ============================================================================

@router.get("/forms", response_model=LegalFormListResponse)
async def list_forms(
    topic_id: Optional[int] = Query(None, description="Filter by topic"),
    jurisdiction: Optional[str] = Query(None, description="Filter by jurisdiction"),
    court_type: Optional[str] = Query(None, description="Filter by court type"),
    difficulty_level: Optional[str] = Query(None, description="Filter by difficulty"),
    language: Optional[str] = Query(None, description="Filter by available language"),
    query: Optional[str] = Query(None, description="Search forms"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal forms with filtering and search.

    Forms are returned with plain language descriptions to help
    users understand which form they need.
    """
    forms, total = await legal_service.list_forms(
        db, topic_id=topic_id, jurisdiction=jurisdiction,
        court_type=court_type, difficulty_level=difficulty_level,
        language=language, query=query, skip=offset, limit=limit
    )
    return {
        "forms": [_form_to_summary(f) for f in forms],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.post("/forms/search", response_model=LegalFormListResponse)
async def search_forms(
    search_request: LegalFormSearchRequest,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """
    Search for legal forms by keyword.

    Searches form titles, numbers, descriptions, and "when to use" content.
    Search queries are logged anonymously for content improvement.
    """
    forms, total = await legal_service.search_forms(
        db, search_request.query,
        filters=search_request.model_dump(exclude={"query"}, exclude_none=True),
        skip=offset, limit=limit
    )
    return {
        "forms": [_form_to_summary(f) for f in forms],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/forms/{form_id}", response_model=LegalFormResponse)
async def get_form(
    form_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed information about a legal form.

    Includes plain language descriptions, filing fees, instructions,
    and field-by-field help where available.
    """
    form = await legal_service.get_form_by_id(db, form_id)
    if not form:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal form not found"
        )

    await legal_service.increment_form_views(db, form_id)
    return _form_to_response(form)


@router.post("/forms/{form_id}/download")
async def track_form_download(
    form_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Track a form download for analytics."""
    await legal_service.increment_form_downloads(db, form_id)
    return {"status": "recorded"}


@router.post("/forms", response_model=LegalFormResponse, status_code=status.HTTP_201_CREATED)
async def create_form(
    form_data: LegalFormCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal form. Requires staff access."""
    form = await legal_service.create_form(
        db, form_data.model_dump(), created_by_id=current_user.id
    )
    return _form_to_response(form)


@router.patch("/forms/{form_id}", response_model=LegalFormResponse)
async def update_form(
    form_id: int,
    form_data: LegalFormUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal form. Requires staff access."""
    form = await legal_service.update_form(
        db, form_id, form_data.model_dump(exclude_unset=True),
        updated_by_id=current_user.id
    )
    return _form_to_response(form)


# ============================================================================
# Form Packets
# ============================================================================

@router.get("/packets", response_model=LegalFormPacketListResponse)
async def list_packets(
    topic_id: Optional[int] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List form packets (bundles of related forms for common needs).

    Packets include checklists, filing sequences, and total cost estimates.
    Examples: "Uncontested Divorce Packet", "Small Claims Plaintiff Packet"
    """
    packets, total = await legal_service.list_packets(
        db, topic_id=topic_id, jurisdiction=jurisdiction,
        skip=offset, limit=limit
    )
    return {
        "packets": [_packet_to_summary(p) for p in packets],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/packets/{packet_id}", response_model=LegalFormPacketResponse)
async def get_packet(
    packet_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed packet information including all forms.

    Includes the complete checklist, filing sequence, instructions,
    and court information for filing.
    """
    packet = await legal_service.get_packet_by_id(db, packet_id)
    if not packet:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form packet not found"
        )
    return _packet_to_response(packet)


@router.get("/packets/slug/{slug}", response_model=LegalFormPacketResponse)
async def get_packet_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a form packet by its URL slug."""
    packet = await legal_service.get_packet_by_slug(db, slug)
    if not packet:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form packet not found"
        )
    return _packet_to_response(packet)


@router.post("/packets", response_model=LegalFormPacketResponse, status_code=status.HTTP_201_CREATED)
async def create_packet(
    packet_data: LegalFormPacketCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new form packet. Requires staff access."""
    forms_data = [f.model_dump() for f in packet_data.forms]
    packet_dict = packet_data.model_dump(exclude={"forms"})
    packet = await legal_service.create_packet(
        db, packet_dict, forms_data, created_by_id=current_user.id
    )
    return _packet_to_response(packet)


# ============================================================================
# Form Finder Wizard
# ============================================================================

@router.get("/wizard/start", response_model=FormFinderWizardResponse)
@router.post("/wizard/start", response_model=FormFinderWizardResponse)
async def start_wizard(
    start_data: Optional[FormFinderWizardStart] = None,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Start a form finder wizard session.

    The wizard asks plain language questions to help determine
    which forms and packets you need.
    """
    patron_id = None
    if start_data and start_data.patron_id:
        patron_id = start_data.patron_id
    elif current_user:
        patron_id = current_user.id

    session = await legal_service.start_wizard_session(db, patron_id=patron_id)
    first_question = await legal_service.get_first_wizard_question(db)

    return {
        "session_token": session.session_token,
        "current_step": first_question.slug if first_question else None,
        "status": session.status,
        "next_question": _question_to_response(first_question) if first_question else None,
        "progress_percentage": 0
    }


@router.get("/wizard/{session_token}/answer", response_model=FormFinderWizardResponse)
@router.post("/wizard/{session_token}/answer", response_model=FormFinderWizardResponse)
async def submit_wizard_answer(
    session_token: str,
    answer_data: FormFinderAnswerSubmit,
    db: AsyncSession = Depends(get_db)
):
    """Submit an answer to a wizard question."""
    session = await legal_service.submit_wizard_answer(
        db, session_token, answer_data.question_slug, answer_data.answer
    )

    next_question = None
    if session.current_step:
        next_question = await legal_service.get_wizard_question(db, session.current_step)

    return {
        "session_token": session.session_token,
        "current_step": session.current_step,
        "status": session.status,
        "next_question": _question_to_response(next_question) if next_question else None,
        "progress_percentage": _calculate_wizard_progress(session)
    }


@router.get("/wizard/{session_token}/complete", response_model=FormFinderResultsResponse)
@router.post("/wizard/{session_token}/complete", response_model=FormFinderResultsResponse)
async def complete_wizard(
    session_token: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Complete the wizard and get recommendations.

    Returns recommended forms, packets, and guides based on your answers.
    """
    session = await legal_service.complete_wizard(db, session_token)

    forms = []
    for form_id in session.recommended_form_ids:
        form = await legal_service.get_form_by_id(db, form_id)
        if form:
            forms.append(_form_to_summary(form))

    packets = []
    for packet_id in session.recommended_packet_ids:
        packet = await legal_service.get_packet_by_id(db, packet_id)
        if packet:
            packets.append(_packet_to_summary(packet))

    guides = []
    for guide_id in session.recommended_guide_ids:
        guide = await legal_service.get_guide_by_id(db, guide_id)
        if guide:
            guides.append(_guide_to_summary(guide))

    return {
        "session_token": session.session_token,
        "recommended_forms": forms,
        "recommended_packets": packets,
        "recommended_guides": guides,
        "jurisdiction_state": session.jurisdiction_state,
        "jurisdiction_county": session.jurisdiction_county,
        "court_type_determined": session.court_type_determined,
        "printable_checklist": _generate_checklist(forms, packets)
    }


@router.get("/wizard/{session_token}/help")
@router.post("/wizard/{session_token}/help")
async def request_wizard_help(
    session_token: str,
    reason: str = Query(..., description="What do you need help with?"),
    db: AsyncSession = Depends(get_db)
):
    """
    Request human help from the wizard.

    Use this when you're not sure how to answer or your situation is complex.
    """
    session = await legal_service.refer_to_help(db, session_token, reason)
    return {
        "status": "referred",
        "message": "A staff member will contact you about your legal question.",
        "next_steps": [
            "Visit the library's legal resource desk",
            "Call the legal help line",
            "Schedule an appointment with the self-help center"
        ]
    }


# ============================================================================
# Helper Functions
# ============================================================================

def _form_to_summary(form) -> dict:
    """Convert form model to summary response dict."""
    return {
        "id": form.id,
        "title": form.title,
        "form_number": form.form_number,
        "plain_language_title": form.plain_language_title,
        "jurisdiction": form.jurisdiction,
        "difficulty_level": form.difficulty_level,
        "filing_fee": form.filing_fee,
        "languages_available": form.languages_available or ["English"],
        "status": form.status,
        "topic_id": form.topic_id,
        "topic_name": form.topic.name if form.topic else None
    }


def _form_to_response(form) -> dict:
    """Convert form model to full response dict."""
    return {
        "id": form.id,
        "title": form.title,
        "form_number": form.form_number,
        "topic_id": form.topic_id,
        "category": form.category,
        "subcategory": form.subcategory,
        "jurisdiction": form.jurisdiction,
        "jurisdiction_code": form.jurisdiction_code,
        "court_type": form.court_type,
        "court_name": form.court_name,
        "description": form.description,
        "when_to_use": form.when_to_use,
        "who_should_use": form.who_should_use,
        "plain_language_title": form.plain_language_title,
        "form_url": form.form_url,
        "instructions_url": form.instructions_url,
        "example_url": form.example_url,
        "page_count": form.page_count,
        "filing_fee": form.filing_fee,
        "fee_waiver_form_id": form.fee_waiver_form_id,
        "difficulty_level": form.difficulty_level,
        "estimated_completion_time": form.estimated_completion_time,
        "notarization_required": form.notarization_required,
        "signature_requirements": form.signature_requirements,
        "languages_available": form.languages_available or ["English"],
        "screen_reader_friendly": form.screen_reader_friendly,
        "large_print_available": form.large_print_available,
        "fillable_pdf": form.fillable_pdf,
        "version": form.version,
        "effective_date": form.effective_date,
        "last_updated": form.last_updated,
        "change_notes": form.change_notes,
        "status": form.status,
        "superseded_by_id": form.superseded_by_id,
        "related_form_ids": form.related_form_ids or [],
        "common_mistakes": form.common_mistakes or [],
        "tips": form.tips or [],
        "field_help": form.field_help or {},
        "download_count": form.download_count,
        "view_count": form.view_count,
        "created_at": form.created_at,
        "updated_at": form.updated_at,
        "created_by_id": form.created_by_id,
        "last_reviewed_at": form.last_reviewed_at,
        "last_reviewed_by_id": form.last_reviewed_by_id,
        "topic_name": form.topic.name if form.topic else None
    }


def _packet_to_summary(packet) -> dict:
    """Convert packet model to summary response dict."""
    return {
        "id": packet.id,
        "name": packet.name,
        "slug": packet.slug,
        "description": packet.description,
        "jurisdiction": packet.jurisdiction,
        "total_filing_fee": packet.total_filing_fee,
        "form_count": len(packet.forms) if packet.forms else 0,
        "is_active": packet.is_active,
        "topic_name": packet.topic.name if packet.topic else None
    }


def _packet_to_response(packet) -> dict:
    """Convert packet model to full response dict."""
    return {
        "id": packet.id,
        "name": packet.name,
        "slug": packet.slug,
        "topic_id": packet.topic_id,
        "description": packet.description,
        "use_case": packet.use_case,
        "who_should_use": packet.who_should_use,
        "checklist": packet.checklist or [],
        "filing_sequence": packet.filing_sequence or [],
        "total_filing_fee": packet.total_filing_fee,
        "estimated_total_time": packet.estimated_total_time,
        "timeline_description": packet.timeline_description,
        "cost_breakdown": packet.cost_breakdown or [],
        "instructions": packet.instructions,
        "related_guide_ids": packet.related_guide_ids or [],
        "jurisdiction": packet.jurisdiction,
        "court_addresses": packet.court_addresses or [],
        "is_active": packet.is_active,
        "download_count": packet.download_count,
        "view_count": packet.view_count,
        "created_at": packet.created_at,
        "updated_at": packet.updated_at,
        "created_by_id": packet.created_by_id,
        "forms": [_packet_item_to_response(f) for f in packet.forms],
        "topic_name": packet.topic.name if packet.topic else None
    }


def _packet_item_to_response(item) -> dict:
    """Convert packet item model to response dict."""
    return {
        "id": item.id,
        "packet_id": item.packet_id,
        "form_id": item.form_id,
        "order": item.order,
        "instructions": item.instructions,
        "is_required": item.is_required,
        "conditional_notes": item.conditional_notes,
        "form_title": item.form.title if item.form else None,
        "form_number": item.form.form_number if item.form else None
    }


def _guide_to_summary(guide) -> dict:
    """Convert guide model to summary response dict."""
    return {
        "id": guide.id,
        "title": guide.title,
        "slug": guide.slug,
        "summary": guide.summary,
        "reading_level": guide.reading_level,
        "is_published": guide.is_published,
        "is_featured": guide.is_featured,
        "topic_id": guide.topic_id,
        "topic_name": guide.topic.name if guide.topic else None
    }


def _question_to_response(question) -> dict:
    """Convert question model to response dict."""
    if not question:
        return None
    return {
        "id": question.id,
        "slug": question.slug,
        "question_text": question.question_text,
        "help_text": question.help_text,
        "question_type": question.question_type,
        "options": question.options or [],
        "required": question.required,
        "category": question.category
    }


def _calculate_wizard_progress(session) -> int:
    """Calculate wizard completion percentage."""
    answers = session.answers or {}
    if not answers:
        return 0
    typical_questions = 5
    return min(100, int((len(answers) / typical_questions) * 100))


def _generate_checklist(forms, packets) -> list[dict]:
    """Generate a printable checklist from forms and packets."""
    checklist = []

    for form in forms:
        checklist.append({
            "item": f"Form: {form.get('title')}",
            "form_number": form.get("form_number"),
            "completed": False
        })

    for packet in packets:
        checklist.append({
            "item": f"Packet: {packet.get('name')}",
            "completed": False
        })

    return checklist
