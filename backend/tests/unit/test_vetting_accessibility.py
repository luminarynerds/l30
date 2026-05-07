# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for EPUB accessibility checker."""
import pytest
from app.services.vetting.accessibility import (
    check_heading_structure,
    check_alt_text,
    check_language_declaration,
    compute_accessibility_score,
)


class TestHeadingStructure:
    def test_good_hierarchy(self):
        html = "<h1>Chapter</h1><h2>Section</h2><h3>Sub</h3>"
        issues = check_heading_structure(html)
        assert len(issues) == 0

    def test_skipped_level(self):
        html = "<h1>Chapter</h1><h3>Sub</h3>"
        issues = check_heading_structure(html)
        assert any("skip" in i["message"].lower() for i in issues)

    def test_no_h1(self):
        html = "<h2>Section</h2><h3>Sub</h3>"
        issues = check_heading_structure(html)
        assert any("h1" in i["message"].lower() for i in issues)

    def test_empty_heading(self):
        html = "<h1></h1><h2>Content</h2>"
        issues = check_heading_structure(html)
        assert any("empty" in i["message"].lower() for i in issues)


class TestAltText:
    def test_all_images_have_alt(self):
        html = '<img src="a.jpg" alt="A photo"/><img src="b.jpg" alt="Another"/>'
        issues = check_alt_text(html)
        assert len(issues) == 0

    def test_missing_alt(self):
        html = '<img src="a.jpg"/><img src="b.jpg" alt="Has alt"/>'
        issues = check_alt_text(html)
        assert len(issues) == 1
        assert "a.jpg" in issues[0]["message"]

    def test_empty_alt(self):
        html = '<img src="a.jpg" alt=""/>'
        issues = check_alt_text(html)
        assert len(issues) == 1


class TestLanguageDeclaration:
    def test_has_lang(self):
        html = '<html lang="en"><body>Text</body></html>'
        issues = check_language_declaration(html)
        assert len(issues) == 0

    def test_missing_lang(self):
        html = '<html><body>Text</body></html>'
        issues = check_language_declaration(html)
        assert len(issues) == 1


class TestScoreComputation:
    def test_no_issues_full_score(self):
        assert compute_accessibility_score([]) == 100

    def test_minor_issues_reduce_score(self):
        issues = [{"severity": "minor"}, {"severity": "minor"}]
        score = compute_accessibility_score(issues)
        assert 70 <= score < 100

    def test_major_issues_reduce_more(self):
        issues = [{"severity": "major"}, {"severity": "major"}, {"severity": "major"}]
        score = compute_accessibility_score(issues)
        assert score < 70

    def test_floor_at_zero(self):
        issues = [{"severity": "major"}] * 30
        score = compute_accessibility_score(issues)
        assert score >= 0
