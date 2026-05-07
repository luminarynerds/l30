# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SIP2 (Standard Interchange Protocol 2) Service Package

Provides self-checkout kiosk integration for library circulation operations.

Note: Server and service imports are lazy to allow messages module to be
imported independently for testing without requiring full application dependencies.
"""


def __getattr__(name: str):
    """Lazy import for server and service modules to avoid circular dependencies.

    This implementation defers imports until they're actually requested, allowing
    the application to fully initialize before expensive dependencies are loaded.
    """
    try:
        if name in ("SIP2Server", "get_sip2_server", "init_sip2_server", "shutdown_sip2_server"):
            from .server import (
                SIP2Server,
                get_sip2_server,
                init_sip2_server,
                shutdown_sip2_server,
            )
            return {
                "SIP2Server": SIP2Server,
                "get_sip2_server": get_sip2_server,
                "init_sip2_server": init_sip2_server,
                "shutdown_sip2_server": shutdown_sip2_server,
            }[name]
        elif name in ("SIP2Service", "sip2_service"):
            from .service import SIP2Service, sip2_service
            return {"SIP2Service": SIP2Service, "sip2_service": sip2_service}[name]
    except Exception as e:
        # Provide more helpful error message for import failures
        raise ImportError(
            f"Failed to import {name} from sip2 package: {str(e)}"
        ) from e

    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


# Direct imports for messages module (no heavy dependencies)
from .messages import (
    SIP2Command,
    SIP2FieldID,
    SIP2Message,
    SIP2Parser,
    SIP2ResponseBuilder,
    calculate_checksum,
    format_sip2_date,
    parse_sip2_date,
    verify_checksum,
)

__all__ = [
    "SIP2Command",
    "SIP2FieldID",
    "SIP2Message",
    "SIP2Parser",
    "SIP2ResponseBuilder",
    "SIP2Server",
    "SIP2Service",
    "calculate_checksum",
    "format_sip2_date",
    "get_sip2_server",
    "init_sip2_server",
    "parse_sip2_date",
    "shutdown_sip2_server",
    "sip2_service",
    "verify_checksum",
]
