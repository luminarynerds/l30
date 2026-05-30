# SPDX-License-Identifier: AGPL-3.0-or-later
from app.models.import_job import ImportJobType
from app.services.import_service.constants import REQUIRED_FIELDS, TARGET_FIELDS
from app.services.import_service.templates import TEMPLATES


def test_policies_job_type_registered():
    assert ImportJobType.POLICIES.value == "policies"
    assert ImportJobType.POLICIES in TARGET_FIELDS
    assert ImportJobType.POLICIES in REQUIRED_FIELDS
    assert ImportJobType.POLICIES in TEMPLATES
    cols = TEMPLATES[ImportJobType.POLICIES]["columns"]
    assert "loan_period_days" in cols and "role" in cols and "item_type" in cols
