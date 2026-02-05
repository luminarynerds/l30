"""
MARC Field Protection and Batch Update Service

Provides functionality for:
- Tracking field origin (local vs. imported)
- Protecting local 9XX fields during overlay
- Batch field updates across multiple records
- Field modification audit trail
"""
import logging
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..models.indie_author import IndieEbook, FieldOrigin
from ..models.user import User

logger = logging.getLogger(__name__)


class FieldProtectionService:
    """Service for managing MARC field protection and origin tracking"""

    # Fields that should always be protected from overlay
    PROTECTED_FIELD_RANGES = {
        "9XX": (900, 999),  # Local use fields - always protect
    }

    # Fields that are typically local notes
    LOCAL_NOTE_FIELDS = {
        "500", "501", "502", "503", "504", "505", "506", "507", "508", "509",
        "520", "521", "522", "524", "525", "526", "530", "531", "532", "533",
        "534", "535", "536", "538", "540", "541", "542", "543", "544", "545",
        "546", "547", "550", "552", "555", "556", "561", "562", "563", "565",
        "567", "580", "581", "582", "583", "584", "585", "586"
    }

    def __init__(self):
        """Initialize field protection service"""
        pass

    def initialize_field_metadata(self, ebook: IndieEbook, staff_id: int) -> Dict:
        """
        Initialize field metadata tracking for an ebook.
        Should be called after initial MARC record creation.

        Args:
            ebook: IndieEbook record
            staff_id: Staff member performing the action

        Returns:
            Updated field metadata dictionary
        """
        now = datetime.now(timezone.utc)
        metadata = {}

        # Track all current fields as auto-generated
        auto_fields = ["LDR", "008", "001", "040", "245", "264", "300", "336", "337", "338"]
        for field in auto_fields:
            metadata[field] = {
                "origin": FieldOrigin.AUTO_GENERATED.value,
                "protected": True,  # Auto-generated fields are protected
                "created_by": staff_id,
                "created_at": now.isoformat(),
            }

        # Track LCSH subjects as local if present
        if ebook.lcsh_subjects:
            metadata["650"] = {
                "origin": FieldOrigin.LOCAL.value,
                "protected": True,
                "created_by": staff_id,
                "created_at": now.isoformat(),
                "count": len(ebook.lcsh_subjects),
            }

        # Track call numbers as local
        if ebook.lc_call_number:
            metadata["050"] = {
                "origin": FieldOrigin.LOCAL.value,
                "protected": True,
                "created_by": staff_id,
                "created_at": now.isoformat(),
            }

        if ebook.dewey_number:
            metadata["082"] = {
                "origin": FieldOrigin.LOCAL.value,
                "protected": True,
                "created_by": staff_id,
                "created_at": now.isoformat(),
            }

        # Track notes as local
        if ebook.marc_notes:
            for note in ebook.marc_notes:
                field_tag = note.get("field", "500")
                if field_tag not in metadata:
                    metadata[field_tag] = {
                        "origin": FieldOrigin.LOCAL.value,
                        "protected": True,
                        "created_by": staff_id,
                        "created_at": now.isoformat(),
                        "notes": "Local custom note",
                    }

        return metadata

    def mark_field_as_imported(
        self, field_tag: str, metadata: Dict, source: str = "z3950"
    ) -> Dict:
        """
        Mark a field as imported from external source.

        Args:
            field_tag: MARC field tag (e.g., "650")
            metadata: Current field metadata
            source: Source of import (z3950, manual, etc.)

        Returns:
            Updated field metadata
        """
        now = datetime.now(timezone.utc)

        if field_tag not in metadata:
            metadata[field_tag] = {}

        metadata[field_tag]["origin"] = FieldOrigin.IMPORTED.value
        metadata[field_tag]["imported_from"] = source
        metadata[field_tag]["imported_at"] = now.isoformat()

        # Don't protect imported fields unless they conflict with local fields
        metadata[field_tag]["protected"] = False

        return metadata

    def is_field_protected(self, field_tag: str, metadata: Dict) -> bool:
        """
        Check if a field is protected from overlay.

        Args:
            field_tag: MARC field tag
            metadata: Field metadata dictionary

        Returns:
            True if field is protected, False otherwise
        """
        # Check if field is in protected ranges
        field_num = int(field_tag)
        for range_name, (start, end) in self.PROTECTED_FIELD_RANGES.items():
            if start <= field_num <= end:
                return True

        # Check field-specific protection
        if field_tag in metadata:
            return metadata[field_tag].get("protected", False)

        return False

    def get_field_origin(self, field_tag: str, metadata: Dict) -> str:
        """
        Get the origin of a field.

        Args:
            field_tag: MARC field tag
            metadata: Field metadata dictionary

        Returns:
            Origin string: "local", "imported", or "auto_generated"
        """
        if field_tag in metadata:
            return metadata[field_tag].get("origin", FieldOrigin.LOCAL.value)
        return FieldOrigin.LOCAL.value

    def merge_field_metadata(
        self,
        existing_metadata: Dict,
        imported_metadata: Dict,
        protection_settings: Dict,
    ) -> Tuple[Dict, List[str], Dict]:
        """
        Merge field metadata during overlay, respecting protection settings.

        Args:
            existing_metadata: Current field metadata
            imported_metadata: Field metadata from external source
            protection_settings: Protection settings for overlay

        Returns:
            Tuple of (merged_metadata, protected_fields, conflicts)
        """
        merged = existing_metadata.copy()
        protected = []
        conflicts = {}

        # Apply protection rules
        if protection_settings.get("protect_9xx_fields"):
            for field_tag in list(merged.keys()):
                if 900 <= int(field_tag) <= 999:
                    merged[field_tag]["protected"] = True
                    protected.append(field_tag)

        if protection_settings.get("protect_local_notes"):
            for field_tag in self.LOCAL_NOTE_FIELDS:
                if field_tag in merged and merged[field_tag].get("origin") == FieldOrigin.LOCAL.value:
                    merged[field_tag]["protected"] = True
                    protected.append(field_tag)

        # Handle conflicts
        for field_tag, imported_meta in imported_metadata.items():
            if field_tag in merged:
                # Field exists both locally and in import
                if merged[field_tag].get("protected"):
                    # Keep local version
                    conflicts[field_tag] = {
                        "action": "kept_local",
                        "reason": "Field is protected",
                        "local_origin": merged[field_tag].get("origin"),
                        "imported_source": imported_meta.get("source"),
                    }
                    protected.append(field_tag)
                else:
                    # Merge or replace based on settings
                    merge_strategy = protection_settings.get("merge_strategy", "preserve_local")
                    if merge_strategy == "preserve_local":
                        conflicts[field_tag] = {
                            "action": "kept_local",
                            "reason": "preserve_local strategy",
                        }
                    else:
                        # Replace with imported version
                        merged[field_tag] = imported_meta
                        conflicts[field_tag] = {
                            "action": "replaced_with_imported",
                            "reason": merge_strategy,
                        }
            else:
                # New field from import
                merged[field_tag] = imported_meta

        return merged, protected, conflicts

    def record_field_modification(
        self,
        field_tag: str,
        metadata: Dict,
        user_id: int,
        operation: str = "modify",
    ) -> Dict:
        """
        Record a field modification in metadata.

        Args:
            field_tag: MARC field tag
            metadata: Field metadata dictionary
            user_id: User making the modification
            operation: Type of operation (add, modify, delete)

        Returns:
            Updated field metadata
        """
        now = datetime.now(timezone.utc)

        if field_tag not in metadata:
            metadata[field_tag] = {
                "origin": FieldOrigin.LOCAL.value,
                "created_by": user_id,
                "created_at": now.isoformat(),
            }

        metadata[field_tag]["last_modified_by"] = user_id
        metadata[field_tag]["last_modified_at"] = now.isoformat()
        metadata[field_tag]["operation"] = operation

        # Mark as local if modified by staff
        if metadata[field_tag].get("origin") != FieldOrigin.AUTO_GENERATED.value:
            metadata[field_tag]["origin"] = FieldOrigin.LOCAL.value
            metadata[field_tag]["protected"] = True

        return metadata


class BatchFieldUpdateService:
    """Service for performing batch MARC field updates"""

    def __init__(self):
        """Initialize batch update service"""
        self.field_protection = FieldProtectionService()

    async def batch_update_fields(
        self,
        db: AsyncSession,
        ebook_ids: List[int],
        operation: str,
        field_tag: str,
        value: Optional[str] = None,
        subfield: Optional[str] = None,
        condition: Optional[Dict] = None,
        skip_protected: bool = True,
        user_id: int = None,
    ) -> Dict:
        """
        Perform batch update of MARC fields across multiple records.

        Args:
            db: Database session
            ebook_ids: List of ebook IDs to update
            operation: "add", "replace", or "delete"
            field_tag: MARC field tag (e.g., "650")
            value: Value to add/replace
            subfield: Subfield code (optional)
            condition: Optional condition dict (e.g., {"genre": "fiction"})
            skip_protected: Skip protected fields if True
            user_id: Staff member performing update

        Returns:
            Dictionary with update results
        """
        updated_records = []
        failed_records = []
        skipped_records = []

        # Fetch all ebooks
        result = await db.execute(
            select(IndieEbook).where(IndieEbook.id.in_(ebook_ids))
        )
        ebooks = result.scalars().all()

        logger.info(
            f"Starting batch {operation} for field {field_tag} on {len(ebooks)} records"
        )

        for ebook in ebooks:
            try:
                # Check conditions
                if condition and not self._check_condition(ebook, condition):
                    skipped_records.append({
                        "id": ebook.id,
                        "reason": "Condition not met",
                    })
                    continue

                # Check field protection
                metadata = ebook.marc_field_metadata or {}
                if skip_protected and self.field_protection.is_field_protected(field_tag, metadata):
                    skipped_records.append({
                        "id": ebook.id,
                        "reason": f"Field {field_tag} is protected",
                    })
                    continue

                # Perform the update
                if operation == "add":
                    self._add_field(ebook, field_tag, value, subfield)
                elif operation == "replace":
                    self._replace_field(ebook, field_tag, value, subfield)
                elif operation == "delete":
                    self._delete_field(ebook, field_tag, subfield)

                # Update metadata
                metadata = self.field_protection.record_field_modification(
                    field_tag, metadata, user_id, operation
                )
                ebook.marc_field_metadata = metadata
                ebook.updated_at = datetime.now(timezone.utc)

                updated_records.append(ebook.id)

            except Exception as e:
                logger.error(f"Error updating ebook {ebook.id}: {e}")
                failed_records.append({
                    "id": ebook.id,
                    "error": str(e),
                })

        # Commit changes
        try:
            await db.commit()
        except Exception as e:
            logger.error(f"Error committing batch update: {e}")
            await db.rollback()
            return {
                "success": False,
                "total_attempted": len(ebook_ids),
                "success_count": 0,
                "failure_count": len(ebook_ids),
                "skipped_count": 0,
                "message": f"Batch update failed: {str(e)}",
                "updated_records": [],
                "failed_records": [{"id": eid, "error": str(e)} for eid in ebook_ids],
                "skipped_records": [],
            }

        return {
            "success": len(failed_records) == 0,
            "total_attempted": len(ebook_ids),
            "success_count": len(updated_records),
            "failure_count": len(failed_records),
            "skipped_count": len(skipped_records),
            "message": (
                f"Updated {len(updated_records)} records, "
                f"failed {len(failed_records)}, "
                f"skipped {len(skipped_records)}"
            ),
            "updated_records": updated_records,
            "failed_records": failed_records,
            "skipped_records": skipped_records,
        }

    def _check_condition(self, ebook: IndieEbook, condition: Dict) -> bool:
        """Check if ebook matches condition criteria"""
        for key, expected_value in condition.items():
            if hasattr(ebook, key):
                actual_value = getattr(ebook, key)
                if actual_value != expected_value:
                    return False
            else:
                return False
        return True

    def _add_field(self, ebook: IndieEbook, field_tag: str, value: str, subfield: Optional[str] = None):
        """Add a field to ebook"""
        if field_tag == "650":
            # LCSH subject field
            if not ebook.lcsh_subjects:
                ebook.lcsh_subjects = []
            ebook.lcsh_subjects.append(value)

        elif field_tag == "050":
            # LC Call Number
            ebook.lc_call_number = value

        elif field_tag == "082":
            # Dewey Decimal
            ebook.dewey_number = value

        elif field_tag in ("500", "501", "502", "503", "504", "505"):
            # Notes field
            if not ebook.marc_notes:
                ebook.marc_notes = []
            ebook.marc_notes.append({"field": field_tag, "value": value})

        else:
            raise ValueError(f"Unsupported field for batch add: {field_tag}")

    def _replace_field(self, ebook: IndieEbook, field_tag: str, value: str, subfield: Optional[str] = None):
        """Replace a field in ebook"""
        if field_tag == "650":
            ebook.lcsh_subjects = [value]
        elif field_tag == "050":
            ebook.lc_call_number = value
        elif field_tag == "082":
            ebook.dewey_number = value
        elif field_tag in ("500", "501", "502", "503", "504", "505"):
            ebook.marc_notes = [{"field": field_tag, "value": value}]
        else:
            raise ValueError(f"Unsupported field for batch replace: {field_tag}")

    def _delete_field(self, ebook: IndieEbook, field_tag: str, subfield: Optional[str] = None):
        """Delete a field from ebook"""
        if field_tag == "650":
            ebook.lcsh_subjects = []
        elif field_tag == "050":
            ebook.lc_call_number = None
        elif field_tag == "082":
            ebook.dewey_number = None
        elif field_tag in ("500", "501", "502", "503", "504", "505"):
            ebook.marc_notes = [n for n in (ebook.marc_notes or []) if n.get("field") != field_tag]
        else:
            raise ValueError(f"Unsupported field for batch delete: {field_tag}")


# Singleton instances
field_protection_service = FieldProtectionService()
batch_field_update_service = BatchFieldUpdateService()
