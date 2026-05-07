# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Service for managing Japanese names in the catalog system.

Integrates Japanese name handling with the BIBFRAME contributor system,
enabling:
- Flexible name order (family-given vs given-family)
- Romanization and kanji/hiragana support
- Searching across name variations
- Authority record linking to VIAF/LCNAF/NDLSH
- Pseudonym management
"""

import logging
from typing import List, Optional, Dict, Any, Tuple
import json

logger = logging.getLogger(__name__)
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.models.bibframe import BibframeContributor, AuthorityLink, AuthoritySource
from app.utils.japanese_name_handler import (
    JapaneseName,
    JapaneseNameHandler,
    NameOrder,
    RomanizationSystem,
    PenNameRecord,
)


class JapaneseNameService:
    """Service for managing Japanese names in BIBFRAME contributors."""

    @staticmethod
    def create_japanese_contributor(
        session: Session,
        family_name_kanji: Optional[str] = None,
        given_name_kanji: Optional[str] = None,
        family_name_hiragana: Optional[str] = None,
        given_name_hiragana: Optional[str] = None,
        family_name_romaji: Optional[str] = None,
        given_name_romaji: Optional[str] = None,
        name_order: NameOrder = NameOrder.FAMILY_GIVEN,
        romanization_system: RomanizationSystem = RomanizationSystem.HEPBURN,
        pen_names: Optional[List[Dict[str, str]]] = None,
        viaf_id: Optional[str] = None,
        lcnaf_id: Optional[str] = None,
        ndlsh_id: Optional[str] = None,
        jpno_id: Optional[str] = None,
        **kwargs,
    ) -> BibframeContributor:
        """
        Create a new BIBFRAME contributor with Japanese name support.

        Args:
            session: Database session
            family_name_kanji: Family name in kanji
            given_name_kanji: Given name in kanji
            family_name_hiragana: Family name in hiragana
            given_name_hiragana: Given name in hiragana
            family_name_romaji: Family name in romaji
            given_name_romaji: Given name in romaji
            name_order: Preferred name order (family_given or given_family)
            romanization_system: Romanization system to use
            pen_names: List of pen name records
            viaf_id: VIAF authority ID
            lcnaf_id: LCNAF authority ID
            ndlsh_id: National Diet Library Subject Headings ID
            jpno_id: Japanese National Bibliography Number
            **kwargs: Additional BibframeContributor fields

        Returns:
            BibframeContributor instance (not yet committed)
        """
        # Create the Japanese name object
        japanese_name = JapaneseName(
            family_name_kanji=family_name_kanji,
            given_name_kanji=given_name_kanji,
            family_name_hiragana=family_name_hiragana,
            given_name_hiragana=given_name_hiragana,
            family_name_romaji=family_name_romaji,
            given_name_romaji=given_name_romaji,
            preferred_order=name_order,
            preferred_romanization=romanization_system,
        )

        # Generate display name and other forms
        display_name = japanese_name.get_display_name(include_kanji=True)
        name_inverted = japanese_name.get_inverted_name(include_kanji=True)
        name_sort = japanese_name.get_sort_name()

        # Create the contributor
        contributor = BibframeContributor(
            name=display_name,
            name_inverted=name_inverted,
            name_sort=name_sort,
            given_name=given_name_romaji,
            family_name=family_name_romaji,
            family_name_kanji=family_name_kanji,
            given_name_kanji=given_name_kanji,
            family_name_hiragana=family_name_hiragana,
            given_name_hiragana=given_name_hiragana,
            name_order=name_order.value,
            romanization_system=romanization_system.value,
            viaf_id=viaf_id,
            lcnaf_id=lcnaf_id,
            contributor_type="person",
            **{k: v for k, v in kwargs.items() if k in [
                "birth_date", "death_date", "biography", "uri"
            ]},
        )

        # Handle pen names as alternate names
        if pen_names:
            alternate_names = []
            for pen_name in pen_names:
                pen_name_obj = JapaneseName.from_dict(pen_name)
                alternate_names.append({
                    "name": pen_name_obj.get_display_name(),
                    "type": "pseudonym",
                    "full_data": pen_name,
                })
            contributor.alternate_names = json.dumps(alternate_names)

        # Add authority links
        if viaf_id:
            viaf_link = AuthorityLink(
                source=AuthoritySource.VIAF,
                authority_id=viaf_id,
                link_type="sameAs",
            )
            contributor.authority_links.append(viaf_link)

        if lcnaf_id:
            lcnaf_link = AuthorityLink(
                source=AuthoritySource.LCNAF,
                authority_id=lcnaf_id,
                link_type="sameAs",
            )
            contributor.authority_links.append(lcnaf_link)

        if ndlsh_id:
            ndlsh_link = AuthorityLink(
                source=AuthoritySource.NDLSH,
                authority_id=ndlsh_id,
                link_type="sameAs",
            )
            contributor.authority_links.append(ndlsh_link)

        if jpno_id:
            jpno_link = AuthorityLink(
                source=AuthoritySource.JPNO,
                authority_id=jpno_id,
                link_type="sameAs",
            )
            contributor.authority_links.append(jpno_link)

        return contributor

    @staticmethod
    def update_japanese_name(
        session: Session,
        contributor_id: int,
        family_name_kanji: Optional[str] = None,
        given_name_kanji: Optional[str] = None,
        family_name_hiragana: Optional[str] = None,
        given_name_hiragana: Optional[str] = None,
        family_name_romaji: Optional[str] = None,
        given_name_romaji: Optional[str] = None,
        name_order: Optional[NameOrder] = None,
    ) -> BibframeContributor:
        """
        Update Japanese name fields for a contributor.

        Args:
            session: Database session
            contributor_id: ID of the contributor to update
            family_name_kanji: New family name in kanji
            given_name_kanji: New given name in kanji
            family_name_hiragana: New family name in hiragana
            given_name_hiragana: New given name in hiragana
            family_name_romaji: New family name in romaji
            given_name_romaji: New given name in romaji
            name_order: New preferred name order

        Returns:
            Updated BibframeContributor instance
        """
        contributor = session.query(BibframeContributor).filter_by(id=contributor_id).first()
        if not contributor:
            raise ValueError(f"Contributor with ID {contributor_id} not found")

        # Update fields
        if family_name_kanji is not None:
            contributor.family_name_kanji = family_name_kanji
        if given_name_kanji is not None:
            contributor.given_name_kanji = given_name_kanji
        if family_name_hiragana is not None:
            contributor.family_name_hiragana = family_name_hiragana
        if given_name_hiragana is not None:
            contributor.given_name_hiragana = given_name_hiragana
        if family_name_romaji is not None:
            contributor.family_name = family_name_romaji
        if given_name_romaji is not None:
            contributor.given_name = given_name_romaji
        if name_order is not None:
            contributor.name_order = name_order.value

        # Regenerate display names
        japanese_name = JapaneseName(
            family_name_kanji=contributor.family_name_kanji,
            given_name_kanji=contributor.given_name_kanji,
            family_name_hiragana=contributor.family_name_hiragana,
            given_name_hiragana=contributor.given_name_hiragana,
            family_name_romaji=contributor.family_name,
            given_name_romaji=contributor.given_name,
            preferred_order=NameOrder(contributor.name_order or "family_given"),
        )

        contributor.name = japanese_name.get_display_name(include_kanji=True)
        contributor.name_inverted = japanese_name.get_inverted_name(include_kanji=True)
        contributor.name_sort = japanese_name.get_sort_name()

        return contributor

    @staticmethod
    def search_by_japanese_name(
        session: Session,
        search_term: str,
        include_variants: bool = True,
    ) -> List[Tuple[BibframeContributor, float]]:
        """
        Search for contributors by Japanese name variations.

        Searches across:
        - Romaji (family-given and given-family orders)
        - Kanji
        - Hiragana
        - Inverted format
        - Pseudonyms

        Args:
            session: Database session
            search_term: Name to search for (in any format)
            include_variants: Whether to search across name variations

        Returns:
            List of (contributor, relevance_score) tuples sorted by relevance
        """
        # Normalize the search term
        normalized_search = JapaneseNameHandler.normalize_for_search(search_term)

        # Find all potential matches
        results = []

        # Query all contributors
        contributors = session.query(BibframeContributor).filter_by(
            contributor_type="person"
        ).all()

        for contributor in contributors:
            # Create Japanese name object from contributor
            japanese_name = JapaneseName(
                family_name_kanji=contributor.family_name_kanji,
                given_name_kanji=contributor.given_name_kanji,
                family_name_hiragana=contributor.family_name_hiragana,
                given_name_hiragana=contributor.given_name_hiragana,
                family_name_romaji=contributor.family_name,
                given_name_romaji=contributor.given_name,
                preferred_order=NameOrder(contributor.name_order or "family_given"),
            )

            # Get all variations
            variations = japanese_name.get_all_variations() if include_variants else [
                contributor.name,
                contributor.name_inverted,
                contributor.name_sort,
            ]

            # Add alternate names (pen names)
            if contributor.alternate_names:
                try:
                    alt_names = json.loads(contributor.alternate_names)
                    for alt_name in alt_names:
                        if isinstance(alt_name, dict):
                            variations.append(alt_name.get("name", ""))
                except (json.JSONDecodeError, TypeError) as e:
                    logger.warning("Failed to parse alternate_names JSON: %s", e)
                    pass

            # Calculate relevance score
            max_score = 0.0
            for variation in variations:
                if not variation:
                    continue

                normalized_var = JapaneseNameHandler.normalize_for_search(variation)

                # Exact match
                if normalized_var == normalized_search:
                    max_score = max(max_score, 1.0)
                # Substring match
                elif normalized_search in normalized_var:
                    max_score = max(max_score, 0.8)
                # Partial match
                elif normalized_var.startswith(normalized_search):
                    max_score = max(max_score, 0.6)

            if max_score > 0:
                results.append((contributor, max_score))

        # Sort by relevance score (descending)
        results.sort(key=lambda x: x[1], reverse=True)

        return results

    @staticmethod
    def add_authority_link(
        session: Session,
        contributor_id: int,
        authority_source: AuthoritySource,
        authority_id: str,
        link_type: str = "sameAs",
        verified: bool = False,
        confidence: Optional[float] = None,
    ) -> AuthorityLink:
        """
        Add an authority record link to a contributor.

        Args:
            session: Database session
            contributor_id: ID of the contributor
            authority_source: Source of the authority (VIAF, LCNAF, NDLSH, JPNO, etc.)
            authority_id: ID in the authority source
            link_type: Type of link (sameAs, closeMatch, exactMatch)
            verified: Whether the link is human-verified
            confidence: Confidence score (0.0-1.0) for automatic matches

        Returns:
            AuthorityLink instance
        """
        contributor = session.query(BibframeContributor).filter_by(id=contributor_id).first()
        if not contributor:
            raise ValueError(f"Contributor with ID {contributor_id} not found")

        # Create the link
        link = AuthorityLink(
            source=authority_source,
            authority_id=authority_id,
            link_type=link_type,
            verified=verified,
            confidence=confidence,
            contributor_id=contributor_id,
        )

        # Store the URI for quick access
        link.authority_uri = link.full_uri

        return link

    @staticmethod
    def get_japanese_name_display(
        contributor: BibframeContributor,
        order: Optional[NameOrder] = None,
        include_kanji: bool = False,
    ) -> str:
        """
        Get formatted display name for a contributor.

        Args:
            contributor: BibframeContributor instance
            order: Name order to use (uses contributor's preferred if not specified)
            include_kanji: Whether to include kanji in the display

        Returns:
            Formatted name string
        """
        japanese_name = JapaneseName(
            family_name_kanji=contributor.family_name_kanji,
            given_name_kanji=contributor.given_name_kanji,
            family_name_hiragana=contributor.family_name_hiragana,
            given_name_hiragana=contributor.given_name_hiragana,
            family_name_romaji=contributor.family_name,
            given_name_romaji=contributor.given_name,
            preferred_order=NameOrder(contributor.name_order or "family_given"),
            preferred_romanization=RomanizationSystem(contributor.romanization_system or "hepburn"),
        )

        if order:
            return japanese_name.get_display_name(order=order, include_kanji=include_kanji)
        else:
            return japanese_name.get_display_name(include_kanji=include_kanji)

    @staticmethod
    def get_name_variations(contributor: BibframeContributor) -> List[str]:
        """
        Get all searchable name variations for a contributor.

        Args:
            contributor: BibframeContributor instance

        Returns:
            List of all name variations (for indexing, display options, etc.)
        """
        japanese_name = JapaneseName(
            family_name_kanji=contributor.family_name_kanji,
            given_name_kanji=contributor.given_name_kanji,
            family_name_hiragana=contributor.family_name_hiragana,
            given_name_hiragana=contributor.given_name_hiragana,
            family_name_romaji=contributor.family_name,
            given_name_romaji=contributor.given_name,
        )

        variations = japanese_name.get_all_variations()

        # Add alternate names (pen names)
        if contributor.alternate_names:
            try:
                alt_names = json.loads(contributor.alternate_names)
                for alt_name in alt_names:
                    if isinstance(alt_name, dict):
                        variations.append(alt_name.get("name", ""))
            except (json.JSONDecodeError, TypeError) as e:
                logger.warning("Failed to parse alternate_names JSON: %s", e)
                pass

        return list(set(variations))  # Remove duplicates

    @staticmethod
    def add_pseudonym(
        session: Session,
        contributor_id: int,
        pen_name_kanji: Optional[str] = None,
        pen_name_hiragana: Optional[str] = None,
        pen_name_romaji: Optional[str] = None,
        pen_name_type: str = "pseudonym",
    ) -> BibframeContributor:
        """
        Add a pseudonym/pen name to a contributor.

        Args:
            session: Database session
            contributor_id: ID of the contributor
            pen_name_kanji: Pen name in kanji
            pen_name_hiragana: Pen name in hiragana
            pen_name_romaji: Pen name in romaji
            pen_name_type: Type of pseudonym (pseudonym, pen_name, real_name, etc.)

        Returns:
            Updated BibframeContributor instance
        """
        contributor = session.query(BibframeContributor).filter_by(id=contributor_id).first()
        if not contributor:
            raise ValueError(f"Contributor with ID {contributor_id} not found")

        # Create pen name object
        pen_name = JapaneseName(
            family_name_kanji=pen_name_kanji,
            given_name_kanji=pen_name_kanji,  # Simplified for pseudo
            family_name_romaji=pen_name_romaji,
        )

        # Load existing alternate names
        alternate_names = []
        if contributor.alternate_names:
            try:
                alternate_names = json.loads(contributor.alternate_names)
            except (json.JSONDecodeError, TypeError):
                alternate_names = []

        # Add new pen name
        alternate_names.append({
            "name": pen_name.get_display_name(),
            "type": pen_name_type,
            "full_data": pen_name.to_dict(),
        })

        contributor.alternate_names = json.dumps(alternate_names)

        return contributor
