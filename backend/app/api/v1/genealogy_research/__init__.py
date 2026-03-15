"""Genealogy Research API module."""
from fastapi import APIRouter
from .projects import router as projects_router
from .collaborators import router as collaborators_router
from .persons import router as persons_router
from .relationships import router as relationships_router
from .family_tree import router as family_tree_router
from .documents import router as documents_router
from .timeline import router as timeline_router
from .notes import router as notes_router
from .record_linking import router as record_linking_router
from .dna import router as dna_router
from .guidance import router as guidance_router
from .references import router as references_router
from .search import router as search_router
from .dashboard import router as dashboard_router

router = APIRouter(prefix="/genealogy/research", tags=["genealogy-research"])
router.include_router(projects_router)
router.include_router(collaborators_router)
router.include_router(persons_router)
router.include_router(relationships_router)
router.include_router(family_tree_router)
router.include_router(documents_router)
router.include_router(timeline_router)
router.include_router(notes_router)
router.include_router(record_linking_router)
router.include_router(dna_router)
router.include_router(guidance_router)
router.include_router(references_router)
router.include_router(search_router)
router.include_router(dashboard_router)
__all__ = ["router"]
