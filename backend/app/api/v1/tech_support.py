"""Tech Support API - Help resources for patrons"""

from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from .auth import get_optional_user

router = APIRouter(prefix="/tech-support", tags=["tech-support"])


class HelpOption(BaseModel):
    id: int
    title: str
    description: str
    icon: Optional[str] = None
    category: str


class TechResource(BaseModel):
    id: int
    title: str
    description: str
    url: Optional[str] = None
    category: str
    difficulty_level: Optional[str] = None


class TechClass(BaseModel):
    id: int
    title: str
    description: str
    instructor: Optional[str] = None
    next_session: Optional[str] = None
    capacity: Optional[int] = None
    enrolled: int = 0


@router.get("/help-options", response_model=List[HelpOption])
async def get_help_options(db: AsyncSession = Depends(get_db)):
    """Get available tech support help options."""
    return [
        {"id": 1, "title": "Computer Basics", "description": "Learn to use a computer, mouse, and keyboard", "icon": "monitor", "category": "basics"},
        {"id": 2, "title": "Internet & Email", "description": "Browse the web and manage email accounts", "icon": "globe", "category": "basics"},
        {"id": 3, "title": "Mobile Devices", "description": "Get help with smartphones and tablets", "icon": "smartphone", "category": "devices"},
        {"id": 4, "title": "Printing & Scanning", "description": "Use library printers, scanners, and copiers", "icon": "printer", "category": "services"},
        {"id": 5, "title": "eBooks & Digital Media", "description": "Download and read eBooks, audiobooks, and streaming", "icon": "book-open", "category": "digital"},
        {"id": 6, "title": "Job Search Help", "description": "Resume writing, job applications, and interview prep", "icon": "briefcase", "category": "services"},
    ]


@router.get("/resources", response_model=List[TechResource])
async def get_resources(category: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    """Get tech support learning resources."""
    resources = [
        {"id": 1, "title": "Getting Started with Computers", "description": "A beginner's guide to using desktop and laptop computers", "category": "basics", "difficulty_level": "beginner"},
        {"id": 2, "title": "Internet Safety Guide", "description": "Learn to stay safe online, recognize scams, and protect your privacy", "category": "safety", "difficulty_level": "beginner"},
        {"id": 3, "title": "Using Library Digital Resources", "description": "Access eBooks, databases, and streaming services with your library card", "category": "digital", "difficulty_level": "beginner"},
        {"id": 4, "title": "Smartphone Basics", "description": "Essential tips for using Android and iPhone devices", "category": "devices", "difficulty_level": "beginner"},
    ]
    if category:
        resources = [r for r in resources if r["category"] == category]
    return resources


@router.get("/classes", response_model=List[TechClass])
async def get_classes(db: AsyncSession = Depends(get_db)):
    """Get upcoming tech support classes."""
    return [
        {"id": 1, "title": "Computer Basics 101", "description": "Introduction to using computers for absolute beginners", "instructor": "Sarah Chen", "capacity": 12, "enrolled": 8},
        {"id": 2, "title": "Internet & Email Workshop", "description": "Learn to browse the web safely and set up email", "instructor": "Marcus Rivera", "capacity": 10, "enrolled": 6},
        {"id": 3, "title": "Smartphone Help Session", "description": "Drop-in help for smartphone and tablet questions", "instructor": "Library Staff", "capacity": 15, "enrolled": 3},
    ]
