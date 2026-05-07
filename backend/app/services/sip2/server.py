# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SIP2 TCP Socket Server

Asyncio-based TCP server that handles SIP2 connections from self-checkout kiosks.
Supports multiple concurrent connections with session management.
"""

import asyncio
import ssl
from datetime import datetime, timezone
from typing import Callable, TYPE_CHECKING

if TYPE_CHECKING:
    from .service import SIP2Session

# Lazy imports to avoid circular dependencies and settings initialization issues
# These are imported inside functions where they're actually used
logger = None
settings = None


def _get_logger():
    """Get logger instance (lazy import)."""
    global logger
    if logger is None:
        from ...core.logging import get_logger
        logger = get_logger(__name__)
    return logger


def _get_settings():
    """Get settings instance (lazy import)."""
    global settings
    if settings is None:
        from ...core.config import get_settings
        settings = get_settings()
    return settings


def _get_async_session_local():
    """Get AsyncSessionLocal (lazy import)."""
    from ...core.database import AsyncSessionLocal
    return AsyncSessionLocal


class SIP2Server:
    """
    Asyncio TCP server for SIP2 protocol connections.

    Features:
    - Multiple concurrent client connections
    - Per-connection session management
    - Optional TLS encryption
    - Connection timeout handling
    - Graceful shutdown
    """

    def __init__(
        self,
        host: str = "0.0.0.0",
        port: int = 6001,
        use_tls: bool = False,
        tls_cert_file: str | None = None,
        tls_key_file: str | None = None,
        connection_timeout: int = 300,  # 5 minutes
        max_connections: int = 100,
    ):
        """
        Initialize SIP2 server.

        Args:
            host: Host address to bind to
            port: Port number to listen on
            use_tls: Enable TLS encryption
            tls_cert_file: Path to TLS certificate file
            tls_key_file: Path to TLS private key file
            connection_timeout: Idle connection timeout in seconds
            max_connections: Maximum concurrent connections
        """
        self.host = host
        self.port = port
        self.use_tls = use_tls
        self.tls_cert_file = tls_cert_file
        self.tls_key_file = tls_key_file
        self.connection_timeout = connection_timeout
        self.max_connections = max_connections

        self._server: asyncio.Server | None = None
        self._connections: dict[str, asyncio.Task] = {}
        self._running = False
        self._shutdown_event = asyncio.Event()

    async def start(self) -> None:
        """Start the SIP2 TCP server."""
        log = _get_logger()
        if self._running:
            log.warning("SIP2 server already running")
            return

        # Create SSL context if TLS enabled
        ssl_context = None
        if self.use_tls:
            if not self.tls_cert_file or not self.tls_key_file:
                raise ValueError("TLS enabled but cert/key files not specified")

            ssl_context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
            ssl_context.load_cert_chain(
                certfile=self.tls_cert_file,
                keyfile=self.tls_key_file,
            )
            log.info("SIP2 server TLS enabled")

        try:
            self._server = await asyncio.start_server(
                self._handle_client,
                self.host,
                self.port,
                ssl=ssl_context,
            )

            self._running = True
            self._shutdown_event.clear()

            addrs = ", ".join(str(sock.getsockname()) for sock in self._server.sockets)
            log.info(
                "SIP2 server started",
                extra={
                    "addresses": addrs,
                    "tls_enabled": self.use_tls,
                    "max_connections": self.max_connections,
                    "timeout": self.connection_timeout,
                },
            )

            # Serve until shutdown
            async with self._server:
                await self._server.serve_forever()

        except Exception as e:
            log.error(f"SIP2 server error: {e}", exc_info=True)
            raise

    async def stop(self) -> None:
        """Stop the SIP2 TCP server gracefully."""
        log = _get_logger()
        if not self._running:
            return

        log.info("SIP2 server shutting down...")
        self._running = False
        self._shutdown_event.set()

        # Close all client connections
        for session_id, task in list(self._connections.items()):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass

        # Stop the server
        if self._server:
            self._server.close()
            await self._server.wait_closed()
            self._server = None

        log.info(
            "SIP2 server stopped",
            extra={"connections_closed": len(self._connections)},
        )
        self._connections.clear()

    async def _handle_client(
        self,
        reader: asyncio.StreamReader,
        writer: asyncio.StreamWriter,
    ) -> None:
        """
        Handle a new client connection.

        Args:
            reader: Async stream reader
            writer: Async stream writer
        """
        log = _get_logger()
        # Import sip2_service lazily to avoid circular imports
        from .service import sip2_service

        client_addr = writer.get_extra_info("peername")
        session = sip2_service.create_session(client_addr)

        log.info(
            "SIP2 client connected",
            extra={
                "client_address": f"{client_addr[0]}:{client_addr[1]}",
                "session_id": session.session_id,
                "active_connections": len(self._connections),
            },
        )

        # Check connection limit
        if len(self._connections) >= self.max_connections:
            log.warning(
                "SIP2 connection limit reached",
                extra={
                    "client_address": f"{client_addr[0]}:{client_addr[1]}",
                    "limit": self.max_connections,
                },
            )
            writer.close()
            await writer.wait_closed()
            return

        # Create task to track connection
        task = asyncio.current_task()
        self._connections[session.session_id] = task

        try:
            await self._client_loop(reader, writer, session)
        except asyncio.CancelledError:
            log.info(
                "SIP2 client connection cancelled",
                extra={"session_id": session.session_id},
            )
        except Exception as e:
            log.error(
                "SIP2 client error",
                extra={
                    "session_id": session.session_id,
                    "error": str(e),
                },
                exc_info=True,
            )
        finally:
            # Clean up
            sip2_service.close_session(session.session_id)
            self._connections.pop(session.session_id, None)

            writer.close()
            try:
                await writer.wait_closed()
            except Exception as e:
                log.debug("Error closing SIP2 client writer: %s", e)
                pass

            log.info(
                "SIP2 client disconnected",
                extra={
                    "client_address": f"{client_addr[0]}:{client_addr[1]}",
                    "session_id": session.session_id,
                    "transaction_count": session.transaction_count,
                },
            )

    async def _client_loop(
        self,
        reader: asyncio.StreamReader,
        writer: asyncio.StreamWriter,
        session: "SIP2Session",
    ) -> None:
        """
        Main message loop for a client connection.

        Args:
            reader: Async stream reader
            writer: Async stream writer
            session: SIP2 session object
        """
        log = _get_logger()
        buffer = ""

        while self._running:
            try:
                # Read with timeout
                data = await asyncio.wait_for(
                    reader.read(4096),
                    timeout=self.connection_timeout,
                )

                if not data:
                    # Connection closed by client
                    break

                # Decode and add to buffer
                try:
                    buffer += data.decode("utf-8")
                except UnicodeDecodeError:
                    # Try latin-1 as fallback
                    buffer += data.decode("latin-1")

                # Process complete messages (terminated by \r or \r\n)
                while "\r" in buffer:
                    message, buffer = buffer.split("\r", 1)
                    buffer = buffer.lstrip("\n")  # Handle \r\n

                    if message.strip():
                        # Process message
                        response = await self._process_message(message, session)

                        # Send response
                        writer.write(response.encode("utf-8"))
                        await writer.drain()

            except asyncio.TimeoutError:
                log.info(
                    "SIP2 client timeout",
                    extra={
                        "session_id": session.session_id,
                        "timeout": self.connection_timeout,
                    },
                )
                break

            except ConnectionResetError:
                log.info(
                    "SIP2 client connection reset",
                    extra={"session_id": session.session_id},
                )
                break

    async def _process_message(
        self,
        message: str,
        session: "SIP2Session",
    ) -> str:
        """
        Process a SIP2 message and return response.

        Args:
            message: Raw SIP2 message
            session: SIP2 session

        Returns:
            SIP2 response string
        """
        log = _get_logger()
        AsyncSessionLocal = _get_async_session_local()
        # Import sip2_service lazily to avoid circular imports
        from .service import sip2_service

        # Get database session
        async with AsyncSessionLocal() as db:
            try:
                response = await sip2_service.handle_message(message, session, db)
                return response
            except Exception as e:
                log.error(
                    "SIP2 message processing error",
                    extra={
                        "session_id": session.session_id,
                        "error": str(e),
                    },
                    exc_info=True,
                )
                # Return error response
                from .messages import SIP2ResponseBuilder

                error_response = SIP2ResponseBuilder.acs_status_response(
                    online=True,
                    checkin_ok=False,
                    checkout_ok=False,
                )
                return error_response.to_sip2()

    @property
    def is_running(self) -> bool:
        """Check if server is running."""
        return self._running

    @property
    def connection_count(self) -> int:
        """Get current connection count."""
        return len(self._connections)


# Global server instance
_sip2_server: SIP2Server | None = None
_server_task: asyncio.Task | None = None


def get_sip2_server() -> SIP2Server | None:
    """Get the global SIP2 server instance."""
    return _sip2_server


async def init_sip2_server() -> None:
    """
    Initialize and start the SIP2 server.

    Called during application startup if SIP2 is enabled.
    """
    global _sip2_server, _server_task

    log = _get_logger()
    sett = _get_settings()

    # Get configuration from settings
    enabled = getattr(sett, "sip2_enabled", False)
    if not enabled:
        log.info("SIP2 server disabled in configuration")
        return

    host = getattr(sett, "sip2_host", "0.0.0.0")
    port = getattr(sett, "sip2_port", 6001)
    use_tls = getattr(sett, "sip2_use_tls", False)
    tls_cert = getattr(sett, "sip2_tls_cert", None)
    tls_key = getattr(sett, "sip2_tls_key", None)
    timeout = getattr(sett, "sip2_connection_timeout", 300)
    max_conn = getattr(sett, "sip2_max_connections", 100)

    _sip2_server = SIP2Server(
        host=host,
        port=port,
        use_tls=use_tls,
        tls_cert_file=tls_cert,
        tls_key_file=tls_key,
        connection_timeout=timeout,
        max_connections=max_conn,
    )

    # Start server in background task
    _server_task = asyncio.create_task(_sip2_server.start())

    log.info(
        "SIP2 server initialization scheduled",
        extra={
            "host": host,
            "port": port,
            "tls": use_tls,
        },
    )


async def shutdown_sip2_server() -> None:
    """
    Shutdown the SIP2 server.

    Called during application shutdown.
    """
    global _sip2_server, _server_task

    log = _get_logger()

    if _sip2_server:
        await _sip2_server.stop()
        _sip2_server = None

    if _server_task:
        _server_task.cancel()
        try:
            await _server_task
        except asyncio.CancelledError:
            pass
        _server_task = None

    log.info("SIP2 server shutdown complete")
