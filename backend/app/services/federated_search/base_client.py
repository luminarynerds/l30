# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Base client abstract class for federated search protocols.

Provides common interface and patterns for different search protocols (Z39.50, SRU, etc.)
with standardized error handling, retry logic, timeout management, and result normalization.
"""

import asyncio
import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)


class ProtocolType(str, Enum):
    """Supported search protocols."""
    Z3950 = "z3950"
    SRU = "sru"
    SRU_SOAP = "sru_soap"
    SRU_REST = "sru_rest"


class SearchResultType(str, Enum):
    """Types of search results supported."""
    BIBLIOGRAPHIC = "bibliographic"
    AUTHORITY = "authority"
    HOLDINGS = "holdings"


@dataclass
class ServerConfig:
    """Configuration for a remote search server."""
    id: str
    name: str
    host: str
    port: int
    protocol: ProtocolType
    database: str
    requires_auth: bool = False
    username: Optional[str] = None
    password: Optional[str] = None
    timeout_seconds: int = 30
    max_retries: int = 3
    encoding: str = "UTF-8"
    description: str = ""
    enabled: bool = True

    def __post_init__(self):
        """Validate configuration after initialization."""
        if not self.host:
            raise ValueError("Server host is required")
        if self.port < 0 or self.port > 65535:
            raise ValueError(f"Invalid port number: {self.port}")
        if self.timeout_seconds < 1:
            raise ValueError("Timeout must be positive")
        if self.max_retries < 0:
            raise ValueError("Max retries cannot be negative")


@dataclass
class NormalizedSearchResult:
    """Normalized search result from any protocol."""
    source_id: str
    source_name: str
    protocol: ProtocolType

    # Bibliographic data
    title: Optional[str] = None
    author: Optional[str] = None
    isbn: Optional[str] = None
    issn: Optional[str] = None
    publisher: Optional[str] = None
    publication_year: Optional[int] = None
    publication_date: Optional[str] = None
    description: Optional[str] = None
    subjects: List[str] = None

    # Classification
    lc_classification: Optional[str] = None
    dewey_decimal: Optional[str] = None

    # Physical description
    extent: Optional[str] = None  # e.g., "300 pages"
    language: Optional[str] = None
    physical_description: Optional[str] = None

    # Identifiers
    control_number: Optional[str] = None
    oclc_number: Optional[str] = None

    # Holdings info
    available_count: Optional[int] = None
    total_count: Optional[int] = None

    # Additional metadata
    work_type: Optional[str] = None
    edition: Optional[str] = None
    series: Optional[str] = None

    # Metadata quality indicators
    retrieved_at: datetime = None
    relevance_score: float = 1.0

    # Raw data (for debugging/future processing)
    raw_data: Optional[Dict[str, Any]] = None

    def __post_init__(self):
        """Initialize defaults."""
        if self.subjects is None:
            self.subjects = []
        if self.retrieved_at is None:
            self.retrieved_at = utc_now()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary representation."""
        return {
            "source_id": self.source_id,
            "source_name": self.source_name,
            "protocol": str(self.protocol),
            "title": self.title,
            "author": self.author,
            "isbn": self.isbn,
            "issn": self.issn,
            "publisher": self.publisher,
            "publication_year": self.publication_year,
            "publication_date": self.publication_date,
            "description": self.description,
            "subjects": self.subjects,
            "lc_classification": self.lc_classification,
            "dewey_decimal": self.dewey_decimal,
            "extent": self.extent,
            "language": self.language,
            "physical_description": self.physical_description,
            "control_number": self.control_number,
            "oclc_number": self.oclc_number,
            "available_count": self.available_count,
            "total_count": self.total_count,
            "work_type": self.work_type,
            "edition": self.edition,
            "series": self.series,
            "retrieved_at": self.retrieved_at.isoformat(),
            "relevance_score": self.relevance_score,
        }


class ClientError(Exception):
    """Base exception for client operations."""
    pass


class ConnectionError(ClientError):
    """Connection to server failed."""
    pass


class TimeoutError(ClientError):
    """Server request timed out."""
    pass


class QueryError(ClientError):
    """Query syntax or validation error."""
    pass


class ParsingError(ClientError):
    """Failed to parse server response."""
    pass


class AuthenticationError(ClientError):
    """Authentication failed."""
    pass


class BaseSearchClient(ABC):
    """
    Abstract base class for search protocol implementations.

    Provides:
    - Common configuration management
    - Standard error handling patterns
    - Retry logic with exponential backoff
    - Timeout management
    - Request/response logging
    - Result normalization interface
    """

    def __init__(self, config: ServerConfig):
        """
        Initialize search client.

        Args:
            config: ServerConfig instance with connection details

        Raises:
            ValueError: If configuration is invalid
        """
        if not config.enabled:
            raise ValueError(f"Server {config.id} is not enabled")

        self.config = config
        self.logger = logging.getLogger(f"{__name__}.{config.id}")
        self._connection = None
        self._last_query_time: Optional[datetime] = None

    # =========================================================================
    # Abstract Methods - Implementation Required
    # =========================================================================

    @abstractmethod
    async def connect(self) -> None:
        """
        Establish connection to search server.

        Raises:
            ConnectionError: If connection fails
        """
        pass

    @abstractmethod
    async def disconnect(self) -> None:
        """Close connection to search server."""
        pass

    @abstractmethod
    async def search(
        self,
        query: str,
        max_results: int = 10,
        result_type: SearchResultType = SearchResultType.BIBLIOGRAPHIC,
    ) -> List[NormalizedSearchResult]:
        """
        Execute search query against remote server.

        Args:
            query: Search query string (format depends on protocol)
            max_results: Maximum number of results to return
            result_type: Type of results requested

        Returns:
            List of normalized search results

        Raises:
            ConnectionError: If not connected
            QueryError: If query is invalid
            TimeoutError: If request times out
        """
        pass

    @abstractmethod
    async def _execute_request(self, query: str, max_results: int) -> Any:
        """
        Execute actual request against server (protocol-specific).

        Args:
            query: Prepared query for protocol
            max_results: Maximum results

        Returns:
            Raw response from server
        """
        pass

    @abstractmethod
    async def _parse_response(self, response: Any) -> List[NormalizedSearchResult]:
        """
        Parse protocol-specific response into normalized results.

        Args:
            response: Raw response from server

        Returns:
            List of normalized results
        """
        pass

    # =========================================================================
    # Common Retry Logic
    # =========================================================================

    async def _execute_with_retry(
        self,
        func,
        *args,
        max_retries: Optional[int] = None,
        **kwargs
    ) -> Any:
        """
        Execute function with exponential backoff retry logic.

        Args:
            func: Async function to execute
            max_retries: Max retry attempts (uses config default if None)

        Returns:
            Function result

        Raises:
            Last exception encountered after retries exhausted
        """
        max_retries = max_retries or self.config.max_retries
        last_exception = None

        for attempt in range(max_retries + 1):
            try:
                return await func(*args, **kwargs)
            except (ConnectionError, TimeoutError, asyncio.TimeoutError) as e:
                last_exception = e
                if attempt < max_retries:
                    # Exponential backoff: 1s, 2s, 4s, 8s...
                    wait_time = 2 ** attempt
                    self.logger.warning(
                        f"Attempt {attempt + 1}/{max_retries + 1} failed, "
                        f"retrying in {wait_time}s: {e}"
                    )
                    await asyncio.sleep(wait_time)
                else:
                    self.logger.error(
                        f"All {max_retries + 1} attempts failed for {self.config.id}"
                    )
            except QueryError:
                # Don't retry on query errors (syntax issues)
                raise
            except Exception as e:
                last_exception = e
                self.logger.error(f"Unexpected error: {e}", exc_info=True)
                raise

        if last_exception:
            raise last_exception

    # =========================================================================
    # Connection Management
    # =========================================================================

    async def ensure_connected(self) -> None:
        """
        Ensure client is connected, reconnecting if necessary.

        Raises:
            ConnectionError: If connection cannot be established
        """
        if self._connection is None:
            await self._execute_with_retry(self.connect)

        if not await self._check_connection():
            self.logger.info(f"Reconnecting to {self.config.id}")
            await self.disconnect()
            await self._execute_with_retry(self.connect)

    async def _check_connection(self) -> bool:
        """
        Check if connection is still alive (protocol-specific).

        Override in subclasses for protocol-specific health checks.

        Returns:
            True if connection is valid
        """
        return self._connection is not None

    async def __aenter__(self):
        """Async context manager entry."""
        await self.connect()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit."""
        await self.disconnect()
        return False

    # =========================================================================
    # Logging and Metrics
    # =========================================================================

    def _log_request(self, query: str, max_results: int) -> None:
        """Log search request."""
        self.logger.debug(
            f"Query on {self.config.id}: {query[:100]} (max_results={max_results})"
        )

    def _log_response(self, result_count: int, elapsed_seconds: float) -> None:
        """Log search response."""
        self.logger.debug(
            f"Retrieved {result_count} results in {elapsed_seconds:.2f}s "
            f"from {self.config.id}"
        )

    # =========================================================================
    # Validation Helpers
    # =========================================================================

    def _validate_query(self, query: str) -> None:
        """
        Validate query string.

        Args:
            query: Query to validate

        Raises:
            QueryError: If query is invalid
        """
        if not query or not query.strip():
            raise QueryError("Query cannot be empty")

        if len(query) > 1000:
            raise QueryError("Query exceeds maximum length of 1000 characters")

    def _validate_results(self, results: int, max_results: int) -> None:
        """
        Validate result count.

        Args:
            results: Number of results to validate
            max_results: Maximum allowed

        Raises:
            ValueError: If invalid
        """
        if results < 0:
            raise ValueError("Result count cannot be negative")

        if max_results < 1 or max_results > 10000:
            raise ValueError("max_results must be between 1 and 10000")

    # =========================================================================
    # Cleanup
    # =========================================================================

    async def __del__(self):
        """Cleanup when client is garbage collected."""
        try:
            if self._connection is not None:
                await self.disconnect()
        except Exception as e:
            self.logger.error(f"Error during cleanup: {e}")
