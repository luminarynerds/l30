# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
L30 docs chunker.

Splits markdown documentation into semantic chunks suitable for RAG retrieval.

Approach:
- Parse YAML frontmatter for metadata (title, doc_type, version, tags).
- Split body at H1/H2/H3 boundaries. Each section becomes a chunk.
- Large sections are further split at paragraph boundaries; code blocks are
  kept intact even if oversized.
- Each chunk gets the heading breadcrumb prepended for embedding context,
  e.g. "Reindexing the catalog > How to reindex\\n\\n[content]".
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import frontmatter


# Approximate token count using char/4 heuristic. Good enough for chunk sizing.
def approx_tokens(text: str) -> int:
    return max(1, len(text) // 4)


# Sizing thresholds
MAX_CHUNK_TOKENS = 1500   # split larger sections at paragraph boundaries
HEADING_RE = re.compile(r"^(#{1,3})\s+(.+?)\s*$", re.MULTILINE)
CODE_BLOCK_RE = re.compile(r"```[\s\S]*?```", re.MULTILINE)


@dataclass
class Chunk:
    content: str                    # chunk text including heading breadcrumb
    heading_path: list[str]         # navigation path within the doc
    chunk_index: int                # 0-indexed within source file
    metadata: dict = field(default_factory=dict)

    @property
    def content_hash(self) -> str:
        return hashlib.sha256(self.content.encode("utf-8")).hexdigest()


def _stash_code_blocks(text: str) -> tuple[str, list[str]]:
    blocks: list[str] = []
    def repl(m: re.Match) -> str:
        blocks.append(m.group(0))
        return f"\x00CODE_{len(blocks) - 1}\x00"
    return CODE_BLOCK_RE.sub(repl, text), blocks


def _restore_code_blocks(text: str, blocks: list[str]) -> str:
    for i, block in enumerate(blocks):
        text = text.replace(f"\x00CODE_{i}\x00", block)
    return text


def split_large_section(content: str, max_tokens: int = MAX_CHUNK_TOKENS) -> list[str]:
    if approx_tokens(content) <= max_tokens:
        return [content]
    stashed, blocks = _stash_code_blocks(content)
    paragraphs = [p for p in re.split(r"\n\n+", stashed) if p.strip()]
    paragraphs = [_restore_code_blocks(p, blocks) for p in paragraphs]
    chunks: list[str] = []
    current: list[str] = []
    current_tokens = 0
    for p in paragraphs:
        p_tokens = approx_tokens(p)
        if current and current_tokens + p_tokens > max_tokens:
            chunks.append("\n\n".join(current))
            current = [p]
            current_tokens = p_tokens
        else:
            current.append(p)
            current_tokens += p_tokens
    if current:
        chunks.append("\n\n".join(current))
    return chunks


def _walk_sections(body: str) -> list[tuple[list[str], str]]:
    lines = body.split("\n")
    sections: list[tuple[list[str], str]] = []
    current_path: list[str] = []
    current_content: list[str] = []
    for line in lines:
        m = HEADING_RE.match(line)
        if m:
            if current_content:
                text = "\n".join(current_content).strip()
                if text:
                    sections.append((list(current_path), text))
                current_content = []
            level = len(m.group(1))
            heading_text = m.group(2).strip()
            current_path = current_path[: level - 1]
            current_path.append(heading_text)
        else:
            current_content.append(line)
    if current_content:
        text = "\n".join(current_content).strip()
        if text:
            sections.append((list(current_path), text))
    return sections


def _format_breadcrumb(title: Optional[str], heading_path: list[str]) -> str:
    parts: list[str] = []
    if title:
        parts.append(title)
    parts.extend(heading_path)
    deduped: list[str] = []
    for p in parts:
        if not deduped or deduped[-1] != p:
            deduped.append(p)
    return " > ".join(deduped)


def chunk_markdown(path: Path, base_path: Optional[Path] = None) -> list[Chunk]:
    post = frontmatter.load(path)
    metadata = dict(post.metadata)
    body = post.content
    relative_path = (
        str(path.relative_to(base_path)) if base_path else str(path)
    )
    metadata["source_path"] = relative_path
    title = metadata.get("title")
    sections = _walk_sections(body)
    chunks: list[Chunk] = []
    chunk_idx = 0
    for heading_path, section_content in sections:
        breadcrumb = _format_breadcrumb(title, heading_path)
        if breadcrumb:
            full_content = f"{breadcrumb}\n\n{section_content}"
        else:
            full_content = section_content
        for piece in split_large_section(full_content):
            chunks.append(
                Chunk(
                    content=piece,
                    heading_path=heading_path,
                    chunk_index=chunk_idx,
                    metadata=metadata,
                )
            )
            chunk_idx += 1
    if not chunks and body.strip():
        breadcrumb = title or relative_path
        full_content = f"{breadcrumb}\n\n{body.strip()}"
        for piece in split_large_section(full_content):
            chunks.append(
                Chunk(
                    content=piece,
                    heading_path=[],
                    chunk_index=chunk_idx,
                    metadata=metadata,
                )
            )
            chunk_idx += 1
    return chunks
