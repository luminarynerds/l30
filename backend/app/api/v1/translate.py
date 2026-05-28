# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Translation endpoint for dynamic content."""

from fastapi import APIRouter, Query, Request
from pydantic import BaseModel, Field

from ...core.rate_limit import limiter
from ...services.translation_service import translate_text, translate_batch, SUPPORTED_LANGUAGES

router = APIRouter(prefix="/translate", tags=["translate"])


class TranslateRequest(BaseModel):
    texts: list[str] = Field(..., max_length=20, description="Texts to translate (max 20)")
    target_lang: str = Field(..., description="Target language code (es, fr, de, ar, ru, zh)")


class TranslateResponse(BaseModel):
    translations: list[str]
    target_lang: str


@router.post("", response_model=TranslateResponse)
@limiter.limit("5/minute")
async def translate(request: Request, payload: TranslateRequest):
    """Translate dynamic content to the target language using local LLM."""
    if payload.target_lang not in SUPPORTED_LANGUAGES:
        return TranslateResponse(translations=payload.texts, target_lang=payload.target_lang)

    translated = await translate_batch(payload.texts, payload.target_lang)
    return TranslateResponse(translations=translated, target_lang=payload.target_lang)


@router.get("/languages")
async def supported_languages():
    """List supported translation languages."""
    return SUPPORTED_LANGUAGES
