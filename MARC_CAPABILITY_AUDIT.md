# LSC MARC Editing Capability Audit

## Scope checked
- API endpoints: `backend/app/api/v1/indie/marc.py`, `backend/app/api/v1/indie_marc.py`, `backend/app/api/v1/z3950_cataloging.py`
- Services: `backend/app/services/marc_service.py`, `backend/app/services/field_protection_service.py`
- Schemas: `backend/app/schemas/indie_author.py`
- Targeted tests: `backend/tests/test_marc_capability_audit.py`

## Capability checklist

| Capability | Status | Evidence |
|---|---|---|
| Edit individual MARC fields in place | **Partial** | Staff can edit mapped cataloging fields (`lcsh_subjects`, `lc_call_number`, `dewey_number`, `marc_notes`) through PATCH, but there is no generic tag/subfield editor for arbitrary MARC fields. |
| Add/delete fields and subfields | **Partial** | Batch service supports add/replace/delete for selected tags (`650`, `050`, `082`, selected `5xx`) but not broad arbitrary-field/subfield editing. |
| MARC validation on save | **Partial** | Pydantic validates shape (field tag format, max lengths), but no full MARC21 structural validation step is enforced before save. |
| Record overlay from updated source | **Not implemented end-to-end** | Z39.50 search/retrieval exists, and metadata merge helpers exist, but no API endpoint executes a complete “overlay imported MARC onto local record” workflow. |
| Protect local fields during overlay (9XX, local notes) | **Implemented in service layer** | Field-protection service protects 9XX and local note fields with configurable merge rules. |
| Batch field updates (add subject heading to multiple records) | **Implemented** | Batch endpoint and service support multi-record add/replace/delete operations and protection-aware skipping. |
| MARC template for quick original cataloging | **Not implemented for general MARC workflows** | No MARC template CRUD/application endpoints were found for staff MARC workflows (only domain-specific template features in other modules). |
| Copy cataloging workflow with local edits | **Partial** | Copy cataloging search exists via Z39.50, but no complete “import + local edit + overlay/protect + save” API flow was found. |

## Efficiency conclusion

Staff can perform core updates for indie MARC data and run batch subject/call-number/note updates, with field protection logic available. However, key productivity capabilities remain incomplete for full MARC maintenance at scale: generic in-place MARC tag/subfield editing, full validation on save, reusable MARC templates for original cataloging, and a complete copy-catalog overlay workflow.

**Overall:** sufficient for constrained indie workflows; not yet sufficient for comprehensive professional MARC maintenance.
