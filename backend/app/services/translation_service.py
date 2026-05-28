# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

import hashlib
import json
from app.core.logging import get_logger
from typing import Optional

from ..core.cache import get_cached, set_cached
from .ollama_service import OllamaService

logger = get_logger(__name__)

SUPPORTED_LANGUAGES = {
    "es": "Spanish",
    "fr": "French",
    "de": "German",
    "ar": "Arabic",
    "ru": "Russian",
    "zh": "Chinese (Simplified)",
}

# Cache translations for 7 days
TRANSLATION_CACHE_TTL = 7 * 24 * 60 * 60


def _cache_key(text: str, target_lang: str) -> str:
    text_hash = hashlib.sha256(text.encode()).hexdigest()[:16]
    return f"translate:{target_lang}:{text_hash}"


async def translate_text(
    text: str,
    target_lang: str,
    ollama: Optional[OllamaService] = None,
) -> str:
    if not text or not text.strip():
        return text
    if target_lang not in SUPPORTED_LANGUAGES:
        return text

    cache_key = _cache_key(text, target_lang)
    cached = await get_cached(cache_key)
    if cached is not None:
        return cached

    if ollama is None:
        ollama = OllamaService(model="llama3.2:3b")

    if not await ollama.is_available():
        return text

    lang_name = SUPPORTED_LANGUAGES[target_lang]
    prompt = (
        f"Translate to {lang_name}. Return ONLY the translation.\n\n"
        f"{text}"
    )

    try:
        result = await ollama.generate(
            prompt=prompt,
            system_prompt="You are a translator. Output only the translation.",
            max_tokens=len(text) * 3,
            temperature=0.2,
        )
        translated = result.get("response", "").strip()
        if translated:
            await set_cached(cache_key, translated, ttl_seconds=TRANSLATION_CACHE_TTL)
            return translated
    except Exception as e:  # noqa: BLE001 -- LLM translation fallback: any Ollama failure returns original text, never crash route
        logger.error(f"Translation failed: {e}")

    return text


async def translate_batch(
    texts: list[str],
    target_lang: str,
    ollama: Optional[OllamaService] = None,
) -> list[str]:
    if not texts or target_lang not in SUPPORTED_LANGUAGES:
        return texts

    if ollama is None:
        ollama = OllamaService(model="llama3.2:3b")

    # Check cache for each text
    results: list[str | None] = []
    uncached_indices: list[int] = []
    uncached_texts: list[str] = []

    for i, text in enumerate(texts):
        if not text or not text.strip():
            results.append(text)
            continue
        cached = await get_cached(_cache_key(text, target_lang))
        if cached is not None:
            results.append(cached)
        else:
            results.append(None)
            uncached_indices.append(i)
            uncached_texts.append(text)

    if not uncached_texts:
        return [r or "" for r in results]

    if not await ollama.is_available():
        return texts

    lang_name = SUPPORTED_LANGUAGES[target_lang]

    # Single prompt for all texts using numbered format
    numbered = "\n".join(f"{i+1}. {t}" for i, t in enumerate(uncached_texts))
    prompt = (
        f"Translate each numbered line to {lang_name}. "
        f"Return ONLY the translations, one per line, numbered to match. "
        f"Do not add explanations.\n\n{numbered}"
    )

    try:
        result = await ollama.generate(
            prompt=prompt,
            system_prompt="You are a translator. Output only numbered translations matching the input.",
            max_tokens=sum(len(t) * 3 for t in uncached_texts),
            temperature=0.2,
        )
        response = result.get("response", "").strip()

        # Parse numbered lines
        translated_lines: list[str] = []
        for line in response.split("\n"):
            line = line.strip()
            if not line:
                continue
            # Strip leading number and punctuation: "1. text" -> "text"
            if line and line[0].isdigit():
                # Remove "1. " or "1) " prefix
                for sep in [". ", ") ", ": ", "- "]:
                    idx = line.find(sep)
                    if idx != -1 and idx < 5:
                        line = line[idx + len(sep):]
                        break
            translated_lines.append(line)

        # Map translations back
        for i, idx in enumerate(uncached_indices):
            if i < len(translated_lines):
                translated = translated_lines[i]
                results[idx] = translated
                await set_cached(
                    _cache_key(texts[idx], target_lang),
                    translated,
                    ttl_seconds=TRANSLATION_CACHE_TTL,
                )
            else:
                results[idx] = texts[idx]

    except Exception as e:  # noqa: BLE001 -- LLM batch fallback: any Ollama failure returns originals, never crash route
        logger.error(f"Batch translation failed: {e}")
        for idx in uncached_indices:
            results[idx] = texts[idx]

    return [r or "" for r in results]
