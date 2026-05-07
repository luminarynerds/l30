# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Service for archival collection-level cataloging.

Owns CRUD for ArchivalCollection / ArchivalComponent, hierarchical tree
loading, EAD3 export and import, and MARC crosswalks (856 finding-aid
URL on the collection record; 773 host-item entry on linked component
items).
"""
from __future__ import annotations

import logging
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from io import StringIO

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.archival import (
    ArchivalCollection, ArchivalComponent, ArchivalLevel, FindingAidStatus,
)

logger = logging.getLogger(__name__)


EAD3_NAMESPACE = "http://ead3.archivists.org/schema/"
EAD3_NSMAP = {"ead": EAD3_NAMESPACE}


def _ead_tag(name: str) -> str:
    return f"{{{EAD3_NAMESPACE}}}{name}"


class ArchivalCollectionService:
    """CRUD + tree + EAD3 + MARC crosswalk for archival collections."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # -- Collection CRUD ----------------------------------------------------

    async def list_collections(
        self,
        *,
        page: int = 1,
        per_page: int = 20,
        search: str | None = None,
        finding_aid_status: str | None = None,
    ) -> tuple[list[tuple[ArchivalCollection, int]], int]:
        comp_subq = (
            select(
                ArchivalComponent.collection_id,
                func.count(ArchivalComponent.id).label("component_count"),
            )
            .group_by(ArchivalComponent.collection_id)
            .subquery()
        )

        query = (
            select(ArchivalCollection, func.coalesce(comp_subq.c.component_count, 0))
            .outerjoin(comp_subq, comp_subq.c.collection_id == ArchivalCollection.id)
        )
        count_query = select(func.count(ArchivalCollection.id))

        if search:
            like = f"%{search}%"
            filt = or_(
                ArchivalCollection.title.ilike(like),
                ArchivalCollection.identifier.ilike(like),
                ArchivalCollection.creator.ilike(like),
            )
            query = query.where(filt)
            count_query = count_query.where(filt)

        if finding_aid_status:
            query = query.where(ArchivalCollection.finding_aid_status == finding_aid_status)
            count_query = count_query.where(
                ArchivalCollection.finding_aid_status == finding_aid_status
            )

        total = (await self.db.execute(count_query)).scalar() or 0
        offset = (page - 1) * per_page
        result = await self.db.execute(
            query.order_by(ArchivalCollection.identifier).offset(offset).limit(per_page)
        )
        rows = [(row[0], int(row[1] or 0)) for row in result.all()]
        return rows, total

    async def get_collection(self, collection_id: int) -> ArchivalCollection | None:
        result = await self.db.execute(
            select(ArchivalCollection).where(ArchivalCollection.id == collection_id)
        )
        return result.scalar_one_or_none()

    async def get_collection_by_identifier(self, identifier: str) -> ArchivalCollection | None:
        result = await self.db.execute(
            select(ArchivalCollection).where(ArchivalCollection.identifier == identifier)
        )
        return result.scalar_one_or_none()

    async def create_collection(self, **kwargs) -> ArchivalCollection:
        coll = ArchivalCollection(**kwargs)
        if (
            coll.finding_aid_status == FindingAidStatus.published
            and coll.published_at is None
        ):
            coll.published_at = datetime.now(timezone.utc)
        self.db.add(coll)
        await self.db.flush()
        await self.db.refresh(coll)
        return coll

    async def update_collection(
        self, collection_id: int, updates: dict,
    ) -> ArchivalCollection | None:
        coll = await self.get_collection(collection_id)
        if not coll:
            return None
        prev_status = coll.finding_aid_status
        for k, v in updates.items():
            setattr(coll, k, v)
        if (
            coll.finding_aid_status == FindingAidStatus.published
            and prev_status != FindingAidStatus.published
            and coll.published_at is None
        ):
            coll.published_at = datetime.now(timezone.utc)
        await self.db.flush()
        await self.db.refresh(coll)
        return coll

    async def delete_collection(self, collection_id: int) -> bool:
        coll = await self.get_collection(collection_id)
        if not coll:
            return False
        await self.db.delete(coll)
        await self.db.flush()
        return True

    # -- Component CRUD -----------------------------------------------------

    async def list_components(self, collection_id: int) -> list[ArchivalComponent]:
        result = await self.db.execute(
            select(ArchivalComponent)
            .where(ArchivalComponent.collection_id == collection_id)
            .order_by(ArchivalComponent.parent_id.nullsfirst(), ArchivalComponent.sort_order)
        )
        return list(result.scalars().all())

    async def get_component(self, component_id: int) -> ArchivalComponent | None:
        result = await self.db.execute(
            select(ArchivalComponent).where(ArchivalComponent.id == component_id)
        )
        return result.scalar_one_or_none()

    async def create_component(
        self, collection_id: int, **kwargs,
    ) -> ArchivalComponent:
        if "parent_id" in kwargs and kwargs["parent_id"] is not None:
            parent = await self.get_component(kwargs["parent_id"])
            if not parent or parent.collection_id != collection_id:
                raise ValueError("parent_id does not belong to this collection")
        comp = ArchivalComponent(collection_id=collection_id, **kwargs)
        self.db.add(comp)
        await self.db.flush()
        await self.db.refresh(comp)
        return comp

    async def update_component(
        self, component_id: int, updates: dict,
    ) -> ArchivalComponent | None:
        comp = await self.get_component(component_id)
        if not comp:
            return None
        if "parent_id" in updates and updates["parent_id"] is not None:
            if updates["parent_id"] == component_id:
                raise ValueError("component cannot be its own parent")
            parent = await self.get_component(updates["parent_id"])
            if not parent or parent.collection_id != comp.collection_id:
                raise ValueError("parent_id does not belong to this collection")
        for k, v in updates.items():
            setattr(comp, k, v)
        await self.db.flush()
        await self.db.refresh(comp)
        return comp

    async def delete_component(self, component_id: int) -> bool:
        comp = await self.get_component(component_id)
        if not comp:
            return False
        await self.db.delete(comp)
        await self.db.flush()
        return True

    # -- Tree construction --------------------------------------------------

    async def get_tree(self, collection_id: int) -> list[dict]:
        """Return the full component tree for a collection as nested dicts.

        Roots are components with parent_id=NULL; children are nested under
        ``children`` and ordered by ``sort_order``.
        """
        flat = await self.list_components(collection_id)
        return _build_tree(flat)

    # -- EAD3 export --------------------------------------------------------

    async def export_ead3(self, collection_id: int) -> str:
        """Render an EAD3 XML finding aid for the collection.

        Returns the serialized XML with namespace declaration. Component
        hierarchy is emitted as nested <c> elements with @level mirroring
        the ArchivalLevel enum.
        """
        coll = await self.get_collection(collection_id)
        if coll is None:
            raise ValueError(f"Archival collection {collection_id} not found")
        tree_dicts = await self.get_tree(collection_id)
        return _render_ead3(coll, tree_dicts)

    # -- EAD3 import --------------------------------------------------------

    async def import_ead3(
        self, ead_xml: str, *, overwrite_identifier: str | None = None,
        created_by_id: int | None = None,
    ) -> ArchivalCollection:
        """Parse an EAD3 document and create an ArchivalCollection + components.

        Raises ValueError on malformed XML or missing required elements.
        Existing collections with the same identifier are rejected; rename
        the import via ``overwrite_identifier`` to load alongside.
        """
        try:
            root = ET.fromstring(ead_xml)
        except ET.ParseError as exc:
            raise ValueError(f"Invalid EAD3 XML: {exc}") from exc

        archdesc = root.find(_ead_tag("archdesc"))
        if archdesc is None:
            raise ValueError("EAD3 document missing <archdesc>")
        did = archdesc.find(_ead_tag("did"))
        if did is None:
            raise ValueError("EAD3 <archdesc> missing <did>")

        identifier = (
            overwrite_identifier
            or _text(did.find(_ead_tag("unitid")))
            or _text(root.find(f"{_ead_tag('control')}/{_ead_tag('recordid')}"))
        )
        if not identifier:
            raise ValueError("EAD3 import requires a unitid or recordid")

        existing = await self.get_collection_by_identifier(identifier)
        if existing is not None:
            raise ValueError(
                f"Archival collection with identifier {identifier!r} already exists"
            )

        title = _text(did.find(_ead_tag("unittitle"))) or "Untitled collection"
        creator = _text(did.find(f"{_ead_tag('origination')}/{_ead_tag('persname')}")) \
            or _text(did.find(f"{_ead_tag('origination')}/{_ead_tag('corpname')}")) \
            or _text(did.find(f"{_ead_tag('origination')}/{_ead_tag('famname')}"))
        repository = _text(did.find(f"{_ead_tag('repository')}/{_ead_tag('corpname')}")) \
            or _text(did.find(_ead_tag("repository")))
        extent = _text(did.find(f"{_ead_tag('physdesc')}/{_ead_tag('extent')}"))
        languages = _text(
            did.find(f"{_ead_tag('langmaterial')}/{_ead_tag('language')}")
        )
        date_text = _text(did.find(f"{_ead_tag('unitdate')}"))

        coll = await self.create_collection(
            identifier=identifier,
            title=title,
            creator=creator,
            repository=repository,
            extent=extent,
            languages=languages,
            date_inclusive_text=date_text,
            scope_and_content=_first_p(archdesc.find(_ead_tag("scopecontent"))),
            biographical_historical=_first_p(archdesc.find(_ead_tag("bioghist"))),
            arrangement=_first_p(archdesc.find(_ead_tag("arrangement"))),
            access_restrictions=_first_p(archdesc.find(_ead_tag("accessrestrict"))),
            use_restrictions=_first_p(archdesc.find(_ead_tag("userestrict"))),
            preferred_citation=_first_p(archdesc.find(_ead_tag("prefercite"))),
            processing_info=_first_p(archdesc.find(_ead_tag("processinfo"))),
            acquisition_info=_first_p(archdesc.find(_ead_tag("acqinfo"))),
            custodial_history=_first_p(archdesc.find(_ead_tag("custodhist"))),
            related_materials=_first_p(archdesc.find(_ead_tag("relatedmaterial"))),
            created_by_id=created_by_id,
        )

        dsc = archdesc.find(_ead_tag("dsc"))
        if dsc is not None:
            sort_counter = [0]
            for child in dsc.findall(_ead_tag("c")):
                await self._import_ead_component(child, coll.id, None, sort_counter)

        return coll

    async def _import_ead_component(
        self,
        c_elem: ET.Element,
        collection_id: int,
        parent_id: int | None,
        sort_counter: list[int],
    ) -> None:
        did = c_elem.find(_ead_tag("did"))
        if did is None:
            return
        sort_counter[0] += 1
        level_attr = c_elem.get("level") or "series"
        try:
            level = ArchivalLevel(level_attr)
        except ValueError:
            level = ArchivalLevel.otherlevel

        comp = await self.create_component(
            collection_id=collection_id,
            parent_id=parent_id,
            level=level,
            identifier=_text(did.find(_ead_tag("unitid"))),
            title=_text(did.find(_ead_tag("unittitle"))) or "Untitled component",
            date_inclusive_text=_text(did.find(_ead_tag("unitdate"))),
            extent=_text(did.find(f"{_ead_tag('physdesc')}/{_ead_tag('extent')}")),
            container_summary=_text(did.find(_ead_tag("container"))),
            scope_and_content=_first_p(c_elem.find(_ead_tag("scopecontent"))),
            arrangement=_first_p(c_elem.find(_ead_tag("arrangement"))),
            access_restrictions=_first_p(c_elem.find(_ead_tag("accessrestrict"))),
            sort_order=sort_counter[0],
        )
        for nested in c_elem.findall(_ead_tag("c")):
            await self._import_ead_component(nested, collection_id, comp.id, sort_counter)


# -- Tree helpers -----------------------------------------------------------

def _build_tree(flat: list[ArchivalComponent]) -> list[dict]:
    """Convert a flat list of components into nested dict trees rooted on
    components with parent_id=NULL.
    """
    by_id: dict[int, dict] = {}
    for comp in flat:
        by_id[comp.id] = {
            "id": comp.id,
            "collection_id": comp.collection_id,
            "parent_id": comp.parent_id,
            "level": comp.level,
            "identifier": comp.identifier,
            "title": comp.title,
            "date_inclusive_start": comp.date_inclusive_start,
            "date_inclusive_end": comp.date_inclusive_end,
            "date_inclusive_text": comp.date_inclusive_text,
            "extent": comp.extent,
            "scope_and_content": comp.scope_and_content,
            "arrangement": comp.arrangement,
            "access_restrictions": comp.access_restrictions,
            "container_summary": comp.container_summary,
            "sort_order": comp.sort_order,
            "catalog_item_id": comp.catalog_item_id,
            "created_at": comp.created_at,
            "updated_at": comp.updated_at,
            "children": [],
        }
    roots: list[dict] = []
    for comp in flat:
        node = by_id[comp.id]
        if comp.parent_id is None:
            roots.append(node)
        else:
            parent = by_id.get(comp.parent_id)
            if parent is not None:
                parent["children"].append(node)
            else:
                roots.append(node)
    return roots


# -- EAD3 rendering helpers -------------------------------------------------

def _render_ead3(coll: ArchivalCollection, components: list[dict]) -> str:
    ET.register_namespace("", EAD3_NAMESPACE)
    ead = ET.Element(_ead_tag("ead"))

    control = ET.SubElement(ead, _ead_tag("control"))
    recordid = ET.SubElement(control, _ead_tag("recordid"))
    recordid.text = coll.identifier
    filedesc = ET.SubElement(control, _ead_tag("filedesc"))
    titlestmt = ET.SubElement(filedesc, _ead_tag("titlestmt"))
    titleproper = ET.SubElement(titlestmt, _ead_tag("titleproper"))
    titleproper.text = coll.title

    archdesc = ET.SubElement(ead, _ead_tag("archdesc"), {"level": "collection"})
    did = ET.SubElement(archdesc, _ead_tag("did"))
    if coll.repository:
        repo = ET.SubElement(did, _ead_tag("repository"))
        corpname = ET.SubElement(repo, _ead_tag("corpname"))
        corpname.text = coll.repository
    unitid = ET.SubElement(did, _ead_tag("unitid"))
    unitid.text = coll.identifier
    unittitle = ET.SubElement(did, _ead_tag("unittitle"))
    unittitle.text = coll.title
    if coll.creator:
        origination = ET.SubElement(did, _ead_tag("origination"))
        persname = ET.SubElement(origination, _ead_tag("persname"))
        persname.text = coll.creator
    if coll.date_inclusive_text or coll.date_inclusive_start:
        unitdate = ET.SubElement(did, _ead_tag("unitdate"), {"unitdatetype": "inclusive"})
        unitdate.text = coll.date_inclusive_text or _date_range(
            coll.date_inclusive_start, coll.date_inclusive_end,
        )
    if coll.date_bulk_start:
        bulk = ET.SubElement(did, _ead_tag("unitdate"), {"unitdatetype": "bulk"})
        bulk.text = _date_range(coll.date_bulk_start, coll.date_bulk_end)
    if coll.extent:
        physdesc = ET.SubElement(did, _ead_tag("physdesc"))
        ext_el = ET.SubElement(physdesc, _ead_tag("extent"))
        ext_el.text = coll.extent
    if coll.languages:
        langmat = ET.SubElement(did, _ead_tag("langmaterial"))
        for code in [s.strip() for s in coll.languages.split(",") if s.strip()]:
            lang_el = ET.SubElement(langmat, _ead_tag("language"), {"langcode": code})
            lang_el.text = code

    _add_p_section(archdesc, "bioghist", coll.biographical_historical)
    _add_p_section(archdesc, "scopecontent", coll.scope_and_content)
    _add_p_section(archdesc, "arrangement", coll.arrangement)
    _add_p_section(archdesc, "accessrestrict", coll.access_restrictions)
    _add_p_section(archdesc, "userestrict", coll.use_restrictions)
    _add_p_section(archdesc, "prefercite", coll.preferred_citation)
    _add_p_section(archdesc, "processinfo", coll.processing_info)
    _add_p_section(archdesc, "acqinfo", coll.acquisition_info)
    _add_p_section(archdesc, "custodhist", coll.custodial_history)
    _add_p_section(archdesc, "relatedmaterial", coll.related_materials)

    if components:
        dsc = ET.SubElement(archdesc, _ead_tag("dsc"))
        for node in components:
            _emit_c(dsc, node)

    buf = StringIO()
    ET.ElementTree(ead).write(buf, encoding="unicode", xml_declaration=True)
    return buf.getvalue()


def _emit_c(parent_xml: ET.Element, node: dict) -> None:
    level_value = node["level"]
    if hasattr(level_value, "value"):
        level_value = level_value.value
    c = ET.SubElement(parent_xml, _ead_tag("c"), {"level": str(level_value)})
    did = ET.SubElement(c, _ead_tag("did"))
    if node["identifier"]:
        u = ET.SubElement(did, _ead_tag("unitid"))
        u.text = node["identifier"]
    title_el = ET.SubElement(did, _ead_tag("unittitle"))
    title_el.text = node["title"]
    if node["date_inclusive_text"] or node["date_inclusive_start"]:
        ud = ET.SubElement(did, _ead_tag("unitdate"))
        ud.text = node["date_inclusive_text"] or _date_range(
            node["date_inclusive_start"], node["date_inclusive_end"],
        )
    if node["extent"]:
        physdesc = ET.SubElement(did, _ead_tag("physdesc"))
        ext = ET.SubElement(physdesc, _ead_tag("extent"))
        ext.text = node["extent"]
    if node["container_summary"]:
        cont = ET.SubElement(did, _ead_tag("container"))
        cont.text = node["container_summary"]

    _add_p_section(c, "scopecontent", node["scope_and_content"])
    _add_p_section(c, "arrangement", node["arrangement"])
    _add_p_section(c, "accessrestrict", node["access_restrictions"])

    for child in node.get("children", []):
        _emit_c(c, child)


def _add_p_section(parent_xml: ET.Element, tag: str, body: str | None) -> None:
    if not body:
        return
    el = ET.SubElement(parent_xml, _ead_tag(tag))
    p = ET.SubElement(el, _ead_tag("p"))
    p.text = body


def _date_range(start, end) -> str:
    if start and end:
        return f"{start.isoformat()}/{end.isoformat()}"
    if start:
        return start.isoformat()
    if end:
        return f"/{end.isoformat()}"
    return ""


def _text(elem: ET.Element | None) -> str | None:
    if elem is None:
        return None
    raw = "".join(elem.itertext()).strip()
    return raw or None


def _first_p(elem: ET.Element | None) -> str | None:
    if elem is None:
        return None
    p = elem.find(_ead_tag("p"))
    if p is not None:
        return _text(p)
    return _text(elem)


# -- MARC crosswalks --------------------------------------------------------

def collection_marc_856_subfields(coll: ArchivalCollection) -> list[tuple[str, str]] | None:
    """Build subfield (code, value) pairs for a MARC 856 'finding aid' link.

    Indicators are conventionally ('4', '2') for HTTP / related resource.
    Returns None when there is no published finding-aid URL to link to.
    """
    if not coll.finding_aid_url:
        return None
    subs: list[tuple[str, str]] = [("u", coll.finding_aid_url)]
    label = f"Finding aid for {coll.title}"
    subs.append(("y", label))
    subs.append(("3", "Finding aid"))
    return subs


def component_marc_773_subfields(
    component: ArchivalComponent, collection: ArchivalCollection,
) -> list[tuple[str, str]]:
    """Build subfield (code, value) pairs for a MARC 773 host-item entry.

    773 links a component (analytic) record back to the parent archival
    collection. Indicators are conventionally ('0', ' ').
      $t  - title of host
      $w  - record control number / collection identifier
      $g  - related parts (component identifier or container summary)
      $7  - control subfield (component type code)
    """
    subs: list[tuple[str, str]] = [("t", collection.title)]
    if collection.identifier:
        subs.append(("w", collection.identifier))
    related = component.identifier or component.container_summary
    if related:
        subs.append(("g", related))
    subs.append(("7", "p1am"))
    return subs


def render_collection_marcxml(coll: ArchivalCollection) -> str:
    """Render a minimal single-record MARCXML for an archival collection.

    This is a thin crosswalk: 245 (title), 100 (creator), 351 (organization
    and arrangement), 506 (access restrictions), 520 (scope and content),
    540 (use restrictions), 545 (biographical/historical), 561 (custodial
    history), 852 (location), 856 (finding-aid URL).
    """
    from io import BytesIO
    from pymarc import Field, Record, Subfield, XMLWriter

    record = Record(force_utf8=True)
    record.leader = "00000npc a2200000 u 4500"

    record.add_field(
        Field(tag="245", indicators=["1", "0"], subfields=[
            Subfield(code="a", value=coll.title),
        ])
    )
    if coll.creator:
        record.add_field(
            Field(tag="100", indicators=["1", " "], subfields=[
                Subfield(code="a", value=coll.creator),
            ])
        )
    if coll.repository:
        record.add_field(
            Field(tag="852", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.repository),
                Subfield(code="b", value=coll.identifier),
            ])
        )
    if coll.scope_and_content:
        record.add_field(
            Field(tag="520", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.scope_and_content),
            ])
        )
    if coll.biographical_historical:
        record.add_field(
            Field(tag="545", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.biographical_historical),
            ])
        )
    if coll.arrangement:
        record.add_field(
            Field(tag="351", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.arrangement),
            ])
        )
    if coll.access_restrictions:
        record.add_field(
            Field(tag="506", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.access_restrictions),
            ])
        )
    if coll.use_restrictions:
        record.add_field(
            Field(tag="540", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.use_restrictions),
            ])
        )
    if coll.custodial_history:
        record.add_field(
            Field(tag="561", indicators=[" ", " "], subfields=[
                Subfield(code="a", value=coll.custodial_history),
            ])
        )
    crosswalk_856 = collection_marc_856_subfields(coll)
    if crosswalk_856:
        record.add_field(
            Field(tag="856", indicators=["4", "2"], subfields=[
                Subfield(code=c, value=v) for c, v in crosswalk_856
            ])
        )

    output = BytesIO()
    writer = XMLWriter(output)
    writer.write(record)
    writer.close()
    return output.getvalue().decode("utf-8")
