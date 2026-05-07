# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for multi-volume / multi-part set support.

Covers:
- MultiPartSet creation
- CatalogItem ↔ MultiPartSet relationship and ordered sibling lookup
- Volume fields (volume_number, volume_label, sequence_in_set) persistence
- ItemCopy.volume_override persistence
- ON DELETE SET NULL on multipart_set_id
- Pydantic schema validation
"""
import pytest
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.catalog import CatalogItem, ItemType
from app.models.inventory import ItemCopy
from app.models.multipart import MultiPartSet, MultiPartSetType
from app.schemas.catalog import (
    CatalogItemCreate,
    MultiPartSetCreate,
    MultiPartSetUpdate,
)


class TestMultiPartSetModel:
    @pytest.mark.asyncio
    async def test_create_set(self, test_db: AsyncSession):
        s = MultiPartSet(
            title="The Decline and Fall of the Roman Empire",
            set_type=MultiPartSetType.multivolume,
            total_parts=6,
            publisher="Strahan & Cadell",
            editor="Edward Gibbon",
        )
        test_db.add(s)
        await test_db.commit()
        await test_db.refresh(s)

        assert s.id is not None
        assert s.set_type == MultiPartSetType.multivolume
        assert s.total_parts == 6

    @pytest.mark.asyncio
    async def test_total_parts_must_be_positive(self, test_db: AsyncSession):
        s = MultiPartSet(title="Invalid", total_parts=0)
        test_db.add(s)
        with pytest.raises(Exception):
            await test_db.commit()
        await test_db.rollback()


class TestCatalogItemVolumeFields:
    @pytest.mark.asyncio
    async def test_link_volumes_to_set(self, test_db: AsyncSession):
        s = MultiPartSet(
            title="Lord of the Rings",
            set_type=MultiPartSetType.multivolume,
            total_parts=3,
        )
        test_db.add(s)
        await test_db.flush()

        v3 = CatalogItem(
            title="The Return of the King",
            author="J.R.R. Tolkien",
            item_type=ItemType.book,
            multipart_set_id=s.id,
            volume_number="3",
            volume_label="Vol. 3: The Return of the King",
            sequence_in_set=3,
        )
        v1 = CatalogItem(
            title="The Fellowship of the Ring",
            author="J.R.R. Tolkien",
            item_type=ItemType.book,
            multipart_set_id=s.id,
            volume_number="1",
            volume_label="Vol. 1: The Fellowship of the Ring",
            sequence_in_set=1,
        )
        v2 = CatalogItem(
            title="The Two Towers",
            author="J.R.R. Tolkien",
            item_type=ItemType.book,
            multipart_set_id=s.id,
            volume_number="2",
            volume_label="Vol. 2: The Two Towers",
            sequence_in_set=2,
        )
        test_db.add_all([v3, v1, v2])
        await test_db.commit()

        result = await test_db.execute(
            select(MultiPartSet)
            .where(MultiPartSet.id == s.id)
            .options(selectinload(MultiPartSet.items))
        )
        loaded = result.scalar_one()
        sequences = [i.sequence_in_set for i in loaded.items]
        assert sequences == [1, 2, 3], "items must be ordered by sequence_in_set"
        assert loaded.items[0].volume_number == "1"
        assert loaded.items[2].title == "The Return of the King"

    @pytest.mark.asyncio
    async def test_non_integer_volume_number(self, test_db: AsyncSession):
        s = MultiPartSet(title="Encyclopedia", set_type=MultiPartSetType.numbered_set)
        test_db.add(s)
        await test_db.flush()

        item = CatalogItem(
            title="Encyclopedia, Supplement A",
            item_type=ItemType.book,
            multipart_set_id=s.id,
            volume_number="Suppl. A",
            sequence_in_set=27,
        )
        test_db.add(item)
        await test_db.commit()
        await test_db.refresh(item)
        assert item.volume_number == "Suppl. A"

    @pytest.mark.asyncio
    async def test_sequence_must_be_positive(self, test_db: AsyncSession):
        s = MultiPartSet(title="X")
        test_db.add(s)
        await test_db.flush()

        item = CatalogItem(
            title="Bad", item_type=ItemType.book,
            multipart_set_id=s.id, sequence_in_set=0,
        )
        test_db.add(item)
        with pytest.raises(Exception):
            await test_db.commit()
        await test_db.rollback()

    @pytest.mark.asyncio
    async def test_set_deletion_nulls_fk(self, test_db: AsyncSession):
        s = MultiPartSet(title="Temporary set")
        test_db.add(s)
        await test_db.flush()

        item = CatalogItem(
            title="Orphan-to-be",
            item_type=ItemType.book,
            multipart_set_id=s.id,
            volume_number="1",
            sequence_in_set=1,
        )
        test_db.add(item)
        await test_db.commit()

        await test_db.delete(s)
        await test_db.commit()

        await test_db.refresh(item)
        assert item.multipart_set_id is None
        assert item.volume_number == "1", "volume metadata survives set deletion"


class TestItemCopyVolumeOverride:
    @pytest.mark.asyncio
    async def test_omnibus_copy_override(self, test_db: AsyncSession):
        item = CatalogItem(
            title="Omnibus Edition",
            item_type=ItemType.book,
            volume_number="1",
        )
        test_db.add(item)
        await test_db.flush()

        copy = ItemCopy(
            catalog_item_id=item.id,
            barcode="OMNI-0001",
            copy_number=1,
            volume_override="1-3",
        )
        test_db.add(copy)
        await test_db.commit()
        await test_db.refresh(copy)
        assert copy.volume_override == "1-3"

    @pytest.mark.asyncio
    async def test_override_defaults_null(self, test_db: AsyncSession):
        item = CatalogItem(title="Plain", item_type=ItemType.book)
        test_db.add(item)
        await test_db.flush()

        copy = ItemCopy(
            catalog_item_id=item.id, barcode="PLAIN-0001", copy_number=1,
        )
        test_db.add(copy)
        await test_db.commit()
        await test_db.refresh(copy)
        assert copy.volume_override is None


class TestSchemas:
    def test_multipart_set_create_defaults(self):
        s = MultiPartSetCreate(title="A Set")
        assert s.set_type == MultiPartSetType.multivolume
        assert s.total_parts is None

    def test_multipart_set_total_parts_must_be_positive(self):
        with pytest.raises(ValidationError):
            MultiPartSetCreate(title="X", total_parts=0)

    def test_catalog_item_sequence_must_be_positive(self):
        with pytest.raises(ValidationError):
            CatalogItemCreate(title="X", sequence_in_set=0)

    def test_catalog_item_accepts_volume_fields(self):
        c = CatalogItemCreate(
            title="V1",
            multipart_set_id=42,
            volume_number="1A",
            volume_label="Vol. 1A",
            sequence_in_set=1,
        )
        assert c.volume_number == "1A"
        assert c.sequence_in_set == 1

    def test_multipart_set_update_partial(self):
        u = MultiPartSetUpdate(total_parts=12)
        assert u.title is None
        assert u.total_parts == 12
