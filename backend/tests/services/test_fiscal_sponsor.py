# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from unittest.mock import AsyncMock, patch, MagicMock

from app.services.fiscal_sponsor import get_fiscal_sponsor_config, FiscalSponsorConfig


@pytest.mark.asyncio
async def test_library_mode_uses_env_vars():
    """When mode is 'library' or no config, use STRIPE_ACCOUNT_ID/STRIPE_CLIENT_ID env vars."""
    mock_db = AsyncMock()
    mock_features = MagicMock()
    mock_features.configuration = {}

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=mock_features):
        with patch.dict("os.environ", {
            "STRIPE_ACCOUNT_ID": "acct_library_123",
            "STRIPE_CLIENT_ID": "ca_library_456",
        }):
            config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "library"
    assert config.stripe_account_id == "acct_library_123"
    assert config.stripe_client_id == "ca_library_456"
    assert config.sponsor_name is None


@pytest.mark.asyncio
async def test_friends_mode_uses_config_values():
    """When mode is 'friends', use Stripe creds from configuration JSONB."""
    mock_db = AsyncMock()
    mock_features = MagicMock()
    mock_features.configuration = {
        "fiscal_sponsor": {
            "mode": "friends",
            "name": "Friends of Oakville Library",
            "stripe_account_id": "acct_friends_789",
            "stripe_client_id": "ca_friends_012",
            "contact_email": "treasurer@friends.org",
        }
    }

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=mock_features):
        config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "friends"
    assert config.stripe_account_id == "acct_friends_789"
    assert config.stripe_client_id == "ca_friends_012"
    assert config.sponsor_name == "Friends of Oakville Library"
    assert config.contact_email == "treasurer@friends.org"


@pytest.mark.asyncio
async def test_shared_mode_uses_shared_env_vars():
    """When mode is 'shared', use SHARED_SPONSOR_* env vars."""
    mock_db = AsyncMock()
    mock_features = MagicMock()
    mock_features.configuration = {
        "fiscal_sponsor": {
            "mode": "shared",
        }
    }

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=mock_features):
        with patch.dict("os.environ", {
            "SHARED_SPONSOR_STRIPE_ACCOUNT_ID": "acct_shared_abc",
            "SHARED_SPONSOR_STRIPE_CLIENT_ID": "ca_shared_def",
            "SHARED_SPONSOR_NAME": "Library Authors Foundation",
            "SHARED_SPONSOR_CONTACT_EMAIL": "hello@laf.org",
        }):
            config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "shared"
    assert config.stripe_account_id == "acct_shared_abc"
    assert config.stripe_client_id == "ca_shared_def"
    assert config.sponsor_name == "Library Authors Foundation"
    assert config.contact_email == "hello@laf.org"


@pytest.mark.asyncio
async def test_no_features_defaults_to_library():
    """When no org features exist, default to library mode."""
    mock_db = AsyncMock()

    with patch("app.services.fiscal_sponsor._get_org_features", return_value=None):
        with patch.dict("os.environ", {
            "STRIPE_ACCOUNT_ID": "acct_default",
            "STRIPE_CLIENT_ID": "ca_default",
        }):
            config = await get_fiscal_sponsor_config(mock_db)

    assert config.mode == "library"
    assert config.stripe_account_id == "acct_default"
