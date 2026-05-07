# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Translation endpoint for dynamic content."""

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from ...services.translation_service import translate_text, translate_batch, SUPPORTED_LANGUAGES

router = APIRouter(prefix="/translate", tags=["translate"])


class TranslateRequest(BaseModel):
    texts: list[str] = Field(..., max_length=20, description="Texts to translate (max 20)")
    target_lang: str = Field(..., description="Target language code (es, fr, de, ar, ru, zh)")


class TranslateResponse(BaseModel):
    translations: list[str]
    target_lang: str


@router.post("", response_model=TranslateResponse)
async def translate(request: TranslateRequest):
    """Translate dynamic content to the target language using local LLM."""
    if request.target_lang not in SUPPORTED_LANGUAGES:
        return TranslateResponse(translations=request.texts, target_lang=request.target_lang)

    translated = await translate_batch(request.texts, request.target_lang)
    return TranslateResponse(translations=translated, target_lang=request.target_lang)


@router.get("/languages")
async def supported_languages():
    """List supported translation languages."""
    return SUPPORTED_LANGUAGES
