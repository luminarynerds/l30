"""Board Meeting Prep Service - Generates AI-powered meeting briefs."""
import logging
from datetime import datetime
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.board import (
    BoardMeeting, AgendaItem, BoardDocument, MeetingActionItem, BoardMeetingBrief
)
from .ollama_service import get_ollama_service, OllamaError

logger = logging.getLogger(__name__)


BRIEF_SYSTEM_PROMPT = """You are a helpful assistant preparing board meeting materials for library trustees. 
Your task is to create clear, concise briefing documents that help board members prepare for meetings.
Be professional but accessible. Focus on actionable information."""


class MeetingPrepService:
    """Service for preparing AI-generated meeting briefs."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.ollama = get_ollama_service()
    
    async def get_meeting_context(self, meeting_id: int) -> dict:
        """Gather all context needed for brief generation."""
        result = await self.db.execute(
            select(BoardMeeting)
            .options(
                selectinload(BoardMeeting.agenda_items),
                selectinload(BoardMeeting.documents),
            )
            .where(BoardMeeting.id == meeting_id)
        )
        meeting = result.scalar_one_or_none()
        
        if not meeting:
            return None
        
        action_result = await self.db.execute(
            select(MeetingActionItem)
            .where(
                MeetingActionItem.status.in_(["not_started", "in_progress"]),
                MeetingActionItem.meeting_id != meeting_id
            )
            .order_by(MeetingActionItem.due_date.asc())
            .limit(10)
        )
        pending_actions = action_result.scalars().all()
        
        return {
            "meeting": meeting,
            "agenda_items": meeting.agenda_items or [],
            "documents": meeting.documents or [],
            "pending_actions": pending_actions,
        }
    
    def _format_agenda_items(self, items: list) -> str:
        if not items:
            return "No agenda items yet."
        
        formatted = []
        for item in sorted(items, key=lambda x: x.sort_order):
            line = f"- {item.item_number}. {item.title}"
            if item.presenter:
                line += f" (Presenter: {item.presenter})"
            formatted.append(line)
        
        return "\n".join(formatted)
    
    def _format_documents(self, docs: list) -> str:
        if not docs:
            return "No documents attached."
        
        formatted = []
        for doc in docs:
            formatted.append(f"- {doc.title} ({doc.document_type})")
        
        return "\n".join(formatted)
    
    def _format_action_items(self, items: list) -> str:
        if not items:
            return "No pending action items."
        
        formatted = []
        for item in items:
            line = f"- {item.title}"
            if item.assigned_to_name:
                line += f" (Assigned to: {item.assigned_to_name})"
            formatted.append(line)
        
        return "\n".join(formatted)
    
    def _build_prompt(self, meeting, agenda_items, documents, action_items) -> str:
        date_str = meeting.scheduled_date.strftime("%B %d, %Y") if meeting.scheduled_date else "TBD"
        location = meeting.location or ("Virtual" if meeting.is_virtual else "TBD")
        
        return f"""Please prepare a meeting brief for the following board meeting.

MEETING DETAILS:
Title: {meeting.title}
Date: {date_str}
Location: {location}
Type: {meeting.meeting_type}

AGENDA ITEMS:
{self._format_agenda_items(agenda_items)}

DOCUMENTS TO REVIEW:
{self._format_documents(documents)}

PENDING ACTION ITEMS:
{self._format_action_items(action_items)}

Please provide:
1. EXECUTIVE SUMMARY (2-3 sentences overview)
2. KEY DISCUSSION POINTS (bullet points)
3. RECOMMENDED PREPARATION (what to review before meeting)
4. QUESTIONS TO CONSIDER (for discussion)

Format with clear headers."""
    
    def _parse_brief_response(self, response: str) -> dict:
        sections = {
            "executive_summary": "",
            "agenda_highlights": [],
            "recommended_prep": [],
        }
        
        lines = response.split("\n")
        current_section = "executive_summary"
        current_content = []
        
        for line in lines:
            line = line.strip()
            lower = line.lower()
            
            if "executive summary" in lower or "overview" in lower:
                if current_content:
                    self._save_section(sections, current_section, current_content)
                current_section = "executive_summary"
                current_content = []
            elif "key discussion" in lower or "discussion points" in lower:
                if current_content:
                    self._save_section(sections, current_section, current_content)
                current_section = "agenda_highlights"
                current_content = []
            elif "recommended" in lower or "preparation" in lower:
                if current_content:
                    self._save_section(sections, current_section, current_content)
                current_section = "recommended_prep"
                current_content = []
            elif "questions" in lower:
                if current_content:
                    self._save_section(sections, current_section, current_content)
                current_section = "questions"
                current_content = []
            elif line:
                clean = line.lstrip("-*0123456789. ")
                if clean:
                    current_content.append(clean)
        
        if current_content:
            self._save_section(sections, current_section, current_content)
        
        if isinstance(sections["executive_summary"], list):
            sections["executive_summary"] = " ".join(sections["executive_summary"])
        
        return sections
    
    def _save_section(self, sections, section, content):
        if section == "executive_summary":
            sections[section] = " ".join(content)
        elif section in sections:
            sections[section] = content
    
    async def generate_brief(self, meeting_id: int, user_id: Optional[int] = None, regenerate: bool = False) -> BoardMeetingBrief:
        result = await self.db.execute(
            select(BoardMeetingBrief).where(BoardMeetingBrief.meeting_id == meeting_id)
        )
        existing = result.scalar_one_or_none()
        
        if existing and not regenerate:
            return existing
        
        context = await self.get_meeting_context(meeting_id)
        if not context:
            raise ValueError(f"Meeting {meeting_id} not found")
        
        meeting = context["meeting"]
        
        prompt = self._build_prompt(
            meeting,
            context["agenda_items"],
            context["documents"],
            context["pending_actions"]
        )
        
        if existing:
            brief = existing
            brief.status = "generating"
            brief.error_message = None
        else:
            brief = BoardMeetingBrief(
                meeting_id=meeting_id,
                status="generating",
                executive_summary="",
                created_by_id=user_id,
            )
            self.db.add(brief)
        
        await self.db.commit()
        
        try:
            if not await self.ollama.is_available():
                brief.status = "failed"
                brief.error_message = "Ollama service not available"
                await self.db.commit()
                return brief
            
            result = await self.ollama.generate(
                prompt=prompt,
                system_prompt=BRIEF_SYSTEM_PROMPT,
                max_tokens=1500,
                temperature=0.7,
            )
            
            parsed = self._parse_brief_response(result["response"])
            
            brief.executive_summary = parsed["executive_summary"] or result["response"][:500]
            brief.agenda_highlights = parsed.get("agenda_highlights", [])[:10]
            brief.recommended_prep = parsed.get("recommended_prep", [])[:10]
            brief.action_items_pending = [
                f"{a.title}" for a in context["pending_actions"][:5]
            ]
            brief.key_documents = [
                {"title": d.title, "type": d.document_type, "id": d.id}
                for d in context["documents"][:5]
            ]
            
            brief.ai_model_used = result["model"]
            brief.generation_time_ms = result["generation_time_ms"]
            brief.prompt_tokens = result.get("prompt_tokens")
            brief.completion_tokens = result.get("completion_tokens")
            brief.status = "completed"
            brief.generated_at = datetime.utcnow()
            
            await self.db.commit()
            await self.db.refresh(brief)
            
            return brief
            
        except OllamaError as e:
            brief.status = "failed"
            brief.error_message = str(e)
            await self.db.commit()
            raise
        except Exception as e:
            logger.error(f"Brief generation failed: {e}")
            brief.status = "failed"
            brief.error_message = str(e)
            await self.db.commit()
            raise
    
    async def get_brief(self, meeting_id: int) -> Optional[BoardMeetingBrief]:
        result = await self.db.execute(
            select(BoardMeetingBrief).where(BoardMeetingBrief.meeting_id == meeting_id)
        )
        return result.scalar_one_or_none()
    
    async def get_meeting_checklist(self, meeting_id: int) -> list[dict]:
        context = await self.get_meeting_context(meeting_id)
        if not context:
            return []
        
        meeting = context["meeting"]
        checklist = []
        
        checklist.append({
            "item": "Agenda finalized",
            "completed": len(context["agenda_items"]) > 0,
            "priority": "high",
        })
        
        checklist.append({
            "item": "Meeting documents uploaded",
            "completed": len(context["documents"]) > 0,
            "priority": "high",
        })
        
        if meeting.is_virtual:
            checklist.append({
                "item": "Virtual meeting link configured",
                "completed": bool(meeting.virtual_meeting_url),
                "priority": "high",
            })
        else:
            checklist.append({
                "item": "Meeting location confirmed",
                "completed": bool(meeting.location),
                "priority": "high",
            })
        
        brief = await self.get_brief(meeting_id)
        checklist.append({
            "item": "AI meeting brief generated",
            "completed": brief is not None and brief.status == "completed",
            "priority": "medium",
        })
        
        return checklist


# Factory function for dependency injection
_meeting_prep_service: Optional[MeetingPrepService] = None


def get_meeting_prep_service() -> MeetingPrepService:
    """Get or create the meeting prep service singleton."""
    global _meeting_prep_service
    if _meeting_prep_service is None:
        _meeting_prep_service = MeetingPrepService()
    return _meeting_prep_service
