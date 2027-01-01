# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

import pytest


@pytest.mark.asyncio
async def test_retention_reuses_the_inactive_system_patron(test_db, monkeypatch):
    from cryptography.fernet import Fernet

    from app.core import encryption
    from app.models.user import User
    from app.services.data_retention_anonymize_service import get_or_create_anonymized_patron

    # Exercise actual encrypted user fields even in the plaintext test profile.
    monkeypatch.setattr(encryption, "_fernet", Fernet(Fernet.generate_key()))
    first = await get_or_create_anonymized_patron(test_db)
    await test_db.commit()
    second = await get_or_create_anonymized_patron(test_db)
    assert first == second
    assert not (await test_db.get(User, first)).is_active
