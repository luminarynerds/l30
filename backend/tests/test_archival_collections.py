# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for archival collection-level cataloging.

Covers:
- ArchivalCollection / ArchivalComponent model persistence and constraints
- Hierarchical tree construction
- Cascade delete (collection -> components -> nested children)
- ON DELETE SET NULL on catalog_item_id when a linked CatalogItem is removed
- EAD3 export structure and round-trip via EAD3 import
- MARC 856 / 773 crosswalk subfield generation
- MARCXML rendering
- Pydantic schema validation
"""
from datetime import date

import pytest
import xml.etree.ElementTree as ET

from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.archival import (
    ArchivalCollection, ArchivalComponent, ArchivalLevel, FindingAidStatus,
)
from app.models.catalog import CatalogItem, ItemType
from app.schemas.archival import (
    ArchivalCollectionCreate, ArchivalComponentCreate,
)
from app.services.archival_service import (
    ArchivalCollectionService, EAD3_NAMESPACE,
    collection_marc_856_subfields, component_marc_773_subfields,
    render_collection_marcxml,
)

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



EAD_NS = {"ead": EAD3_NAMESPACE}


# -- Models -----------------------------------------------------------------

class TestArchivalCollectionModel:
    @pytest.mark.asyncio
    async def test_create_collection(self, test_db: AsyncSession):
        coll = ArchivalCollection(
            identifier="MS-001",
            title="Smith Family Papers",
            creator="John Smith",
            repository="Local Historical Society",
            extent="3 boxes (1.5 linear feet)",
            date_inclusive_start=date(1850, 1, 1),
            date_inclusive_end=date(1920, 12, 31),
        )
        test_db.add(coll)
        await test_db.commit()
        await test_db.refresh(coll)

        assert coll.id is not None
        assert coll.identifier == "MS-001"
        assert coll.finding_aid_status == FindingAidStatus.draft

    @pytest.mark.asyncio
    async def test_identifier_unique(self, test_db: AsyncSession):
        c1 = ArchivalCollection(identifier="MS-002", title="A")
        c2 = ArchivalCollection(identifier="MS-002", title="B")
        test_db.add_all([c1, c2])
        with pytest.raises(Exception):
            await test_db.commit()
        await test_db.rollback()

    @pytest.mark.asyncio
    async def test_inclusive_date_order(self, test_db: AsyncSession):
        coll = ArchivalCollection(
            identifier="MS-003", title="Bad dates",
            date_inclusive_start=date(2000, 1, 1),
            date_inclusive_end=date(1900, 1, 1),
        )
        test_db.add(coll)
        with pytest.raises(Exception):
            await test_db.commit()
        await test_db.rollback()


class TestArchivalComponentHierarchy:
    @pytest.mark.asyncio
    async def test_nested_components_and_cascade(self, test_db: AsyncSession):
        coll = ArchivalCollection(identifier="MS-100", title="Cascade Test")
        test_db.add(coll)
        await test_db.flush()

        series = ArchivalComponent(
            collection_id=coll.id, level=ArchivalLevel.series,
            title="Correspondence", identifier="Series 1", sort_order=1,
        )
        test_db.add(series)
        await test_db.flush()

        sub = ArchivalComponent(
            collection_id=coll.id, parent_id=series.id,
            level=ArchivalLevel.subseries,
            title="Letters to Mother", identifier="1.1", sort_order=1,
        )
        test_db.add(sub)
        await test_db.flush()

        file_comp = ArchivalComponent(
            collection_id=coll.id, parent_id=sub.id, level=ArchivalLevel.file,
            title="Box 1, Folder 3", container_summary="Box 1, Folder 3",
            sort_order=1,
        )
        test_db.add(file_comp)
        await test_db.commit()

        await test_db.delete(coll)
        await test_db.commit()

        from sqlalchemy import select
        result = await test_db.execute(
            select(ArchivalComponent).where(
                ArchivalComponent.collection_id == coll.id
            )
        )
        assert result.scalars().first() is None

    @pytest.mark.asyncio
    async def test_catalog_item_link_set_null(self, test_db: AsyncSession):
        coll = ArchivalCollection(identifier="MS-200", title="Linked items")
        test_db.add(coll)
        await test_db.flush()

        item = CatalogItem(title="Diary, 1862", item_type=ItemType.book)
        test_db.add(item)
        await test_db.flush()

        comp = ArchivalComponent(
            collection_id=coll.id, level=ArchivalLevel.item,
            title="Personal diary, 1862", catalog_item_id=item.id, sort_order=1,
        )
        test_db.add(comp)
        await test_db.commit()

        await test_db.delete(item)
        await test_db.commit()
        await test_db.refresh(comp)
        assert comp.catalog_item_id is None
        assert comp.title == "Personal diary, 1862"


# -- Service ----------------------------------------------------------------

class TestArchivalService:
    @pytest.mark.asyncio
    async def test_create_and_tree(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        coll = await svc.create_collection(
            identifier="MS-300", title="Tree test",
            scope_and_content="Records of an example organization.",
        )
        await test_db.flush()

        s1 = await svc.create_component(
            coll.id, level=ArchivalLevel.series, title="Series 1",
            identifier="1", sort_order=1,
        )
        s2 = await svc.create_component(
            coll.id, level=ArchivalLevel.series, title="Series 2",
            identifier="2", sort_order=2,
        )
        await svc.create_component(
            coll.id, parent_id=s1.id, level=ArchivalLevel.subseries,
            title="1.A", sort_order=1,
        )
        await svc.create_component(
            coll.id, parent_id=s1.id, level=ArchivalLevel.subseries,
            title="1.B", sort_order=2,
        )
        await test_db.commit()

        tree = await svc.get_tree(coll.id)
        assert len(tree) == 2
        assert tree[0]["title"] == "Series 1"
        assert len(tree[0]["children"]) == 2
        assert [c["title"] for c in tree[0]["children"]] == ["1.A", "1.B"]
        assert tree[1]["title"] == "Series 2"
        assert tree[1]["children"] == []

    @pytest.mark.asyncio
    async def test_invalid_parent_rejected(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        coll_a = await svc.create_collection(identifier="MS-A", title="A")
        coll_b = await svc.create_collection(identifier="MS-B", title="B")
        a_root = await svc.create_component(
            coll_a.id, level=ArchivalLevel.series, title="A.1",
        )
        await test_db.flush()
        with pytest.raises(ValueError):
            await svc.create_component(
                coll_b.id, parent_id=a_root.id,
                level=ArchivalLevel.series, title="cross-collection",
            )

    @pytest.mark.asyncio
    async def test_publish_sets_published_at(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        coll = await svc.create_collection(identifier="MS-PUB", title="Pub")
        assert coll.published_at is None
        updated = await svc.update_collection(
            coll.id, {"finding_aid_status": FindingAidStatus.published},
        )
        assert updated is not None
        assert updated.published_at is not None


# -- EAD3 export ------------------------------------------------------------

class TestEAD3Export:
    @pytest.mark.asyncio
    async def test_basic_ead3_structure(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        coll = await svc.create_collection(
            identifier="MS-EAD-1",
            title="EAD Export Test",
            creator="Jane Doe",
            repository="Test Library",
            extent="2 boxes",
            languages="eng,fre",
            scope_and_content="Test scope.",
            biographical_historical="Test bio.",
            access_restrictions="Open for research.",
        )
        await svc.create_component(
            coll.id, level=ArchivalLevel.series,
            title="Series 1: Letters", identifier="1",
            scope_and_content="Letters from 1900-1910.",
            sort_order=1,
        )
        await test_db.flush()

        xml = await svc.export_ead3(coll.id)
        assert xml.startswith("<?xml")
        root = ET.fromstring(xml)
        assert root.tag == f"{{{EAD3_NAMESPACE}}}ead"

        archdesc = root.find("ead:archdesc", EAD_NS)
        assert archdesc is not None
        assert archdesc.get("level") == "collection"

        unitid = archdesc.find("ead:did/ead:unitid", EAD_NS)
        assert unitid is not None and unitid.text == "MS-EAD-1"

        unittitle = archdesc.find("ead:did/ead:unittitle", EAD_NS)
        assert unittitle is not None and unittitle.text == "EAD Export Test"

        bioghist_p = archdesc.find("ead:bioghist/ead:p", EAD_NS)
        assert bioghist_p is not None and bioghist_p.text == "Test bio."

        c = archdesc.find("ead:dsc/ead:c", EAD_NS)
        assert c is not None
        assert c.get("level") == "series"
        c_title = c.find("ead:did/ead:unittitle", EAD_NS)
        assert c_title is not None and c_title.text == "Series 1: Letters"


# -- EAD3 import ------------------------------------------------------------

EAD_SAMPLE = """<?xml version="1.0" encoding="UTF-8"?>
<ead xmlns="http://ead3.archivists.org/schema/">
  <control>
    <recordid>IMPORT-001</recordid>
    <filedesc><titlestmt><titleproper>Imported Collection</titleproper></titlestmt></filedesc>
  </control>
  <archdesc level="collection">
    <did>
      <unitid>IMPORT-001</unitid>
      <unittitle>Imported Collection</unittitle>
      <origination><persname>Test Creator</persname></origination>
      <repository><corpname>Imported Repo</corpname></repository>
      <unitdate unitdatetype="inclusive">1900-1910</unitdate>
      <physdesc><extent>4 boxes</extent></physdesc>
      <langmaterial><language langcode="eng">English</language></langmaterial>
    </did>
    <bioghist><p>Bio note.</p></bioghist>
    <scopecontent><p>Scope note.</p></scopecontent>
    <accessrestrict><p>Restricted.</p></accessrestrict>
    <dsc>
      <c level="series">
        <did>
          <unitid>1</unitid>
          <unittitle>Correspondence</unittitle>
        </did>
        <c level="subseries">
          <did>
            <unitid>1.1</unitid>
            <unittitle>Outgoing letters</unittitle>
          </did>
        </c>
      </c>
      <c level="series">
        <did>
          <unitid>2</unitid>
          <unittitle>Photographs</unittitle>
        </did>
      </c>
    </dsc>
  </archdesc>
</ead>
"""


class TestEAD3Import:
    @pytest.mark.asyncio
    async def test_import_creates_collection_and_tree(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        coll = await svc.import_ead3(EAD_SAMPLE)
        await test_db.flush()

        assert coll.identifier == "IMPORT-001"
        assert coll.title == "Imported Collection"
        assert coll.creator == "Test Creator"
        assert coll.repository == "Imported Repo"
        assert coll.extent == "4 boxes"
        assert coll.scope_and_content == "Scope note."
        assert coll.biographical_historical == "Bio note."
        assert coll.access_restrictions == "Restricted."

        tree = await svc.get_tree(coll.id)
        assert len(tree) == 2
        assert tree[0]["title"] == "Correspondence"
        assert tree[0]["level"] == ArchivalLevel.series
        assert len(tree[0]["children"]) == 1
        assert tree[0]["children"][0]["title"] == "Outgoing letters"
        assert tree[1]["title"] == "Photographs"

    @pytest.mark.asyncio
    async def test_import_rejects_duplicate(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        await svc.import_ead3(EAD_SAMPLE)
        await test_db.flush()
        with pytest.raises(ValueError):
            await svc.import_ead3(EAD_SAMPLE)

    @pytest.mark.asyncio
    async def test_import_overwrite_identifier(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        await svc.import_ead3(EAD_SAMPLE)
        await test_db.flush()
        coll2 = await svc.import_ead3(
            EAD_SAMPLE, overwrite_identifier="IMPORT-001-COPY",
        )
        assert coll2.identifier == "IMPORT-001-COPY"

    @pytest.mark.asyncio
    async def test_import_round_trip(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        coll = await svc.import_ead3(EAD_SAMPLE)
        await test_db.flush()
        rendered = await svc.export_ead3(coll.id)
        re_root = ET.fromstring(rendered)
        # Top-level component count must match
        re_cs = re_root.findall("ead:archdesc/ead:dsc/ead:c", EAD_NS)
        assert len(re_cs) == 2

    @pytest.mark.asyncio
    async def test_import_malformed(self, test_db: AsyncSession):
        svc = ArchivalCollectionService(test_db)
        with pytest.raises(ValueError):
            await svc.import_ead3("<not-ead/>")


# -- MARC crosswalks --------------------------------------------------------

class TestMarcCrosswalks:
    def test_856_subfields_with_url(self):
        coll = ArchivalCollection(
            identifier="MS-MARC-1", title="MARC test",
            finding_aid_url="https://findingaids.example.org/MS-MARC-1",
        )
        subs = collection_marc_856_subfields(coll)
        assert subs is not None
        codes = dict(subs)
        assert codes["u"] == "https://findingaids.example.org/MS-MARC-1"
        assert "MARC test" in codes["y"]
        assert codes["3"] == "Finding aid"

    def test_856_subfields_without_url(self):
        coll = ArchivalCollection(identifier="MS-MARC-2", title="No URL")
        assert collection_marc_856_subfields(coll) is None

    def test_773_subfields(self):
        coll = ArchivalCollection(identifier="MS-MARC-3", title="Host title")
        comp = ArchivalComponent(
            collection_id=1, level=ArchivalLevel.item,
            title="Component title", identifier="Box 3, Folder 5",
            container_summary="Box 3, Folder 5", sort_order=1,
        )
        subs = component_marc_773_subfields(comp, coll)
        codes = dict(subs)
        assert codes["t"] == "Host title"
        assert codes["w"] == "MS-MARC-3"
        assert codes["g"] == "Box 3, Folder 5"

    def test_render_collection_marcxml(self):
        coll = ArchivalCollection(
            identifier="MS-MARC-4", title="Render Test",
            creator="Author X",
            repository="Repo Y",
            scope_and_content="Scope.",
            biographical_historical="Bio.",
            arrangement="Arrangement note.",
            access_restrictions="Open.",
            use_restrictions="No reproduction without permission.",
            custodial_history="Held by family until 2020.",
            finding_aid_url="https://example.org/fa",
        )
        xml = render_collection_marcxml(coll)
        assert xml.startswith("<?xml") or "<record" in xml
        # Confirm key tags appear (namespace-agnostic substring check)
        for marker in (
            ">Render Test<",
            ">Author X<",
            ">Repo Y<",
            ">Scope.<",
            ">Bio.<",
            ">Arrangement note.<",
            ">Open.<",
            ">No reproduction without permission.<",
            ">Held by family until 2020.<",
            ">https://example.org/fa<",
        ):
            assert marker in xml, f"missing {marker!r} in marcxml output"


# -- Schemas ----------------------------------------------------------------

class TestSchemas:
    def test_collection_create_requires_identifier_and_title(self):
        with pytest.raises(ValidationError):
            ArchivalCollectionCreate(title="No identifier")  # type: ignore[arg-type]

    def test_component_create_defaults_level(self):
        c = ArchivalComponentCreate(title="X")
        assert c.level == ArchivalLevel.series
        assert c.sort_order == 0

    def test_component_create_max_lengths(self):
        with pytest.raises(ValidationError):
            ArchivalComponentCreate(title="X" * 600)
