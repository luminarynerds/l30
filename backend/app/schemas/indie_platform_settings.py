"""Pydantic schemas for indie platform settings."""
from pydantic import BaseModel
from typing import Any


class SettingUpdate(BaseModel):
    key: str
    value: Any


class SettingsBulkUpdate(BaseModel):
    settings: list[SettingUpdate]


class SettingsResponse(BaseModel):
    settings: dict[str, Any]
