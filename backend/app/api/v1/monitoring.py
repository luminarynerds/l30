"""
Monitoring and metrics API endpoints.

Provides access to performance metrics, slow query detection, and health status.
"""

import json
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.performance_monitoring import get_monitor
from ...core.security import require_admin

router = APIRouter(prefix="/monitoring", tags=["monitoring"])


@router.get("/metrics/performance")
async def get_performance_metrics(
    _=Depends(require_admin),
) -> dict:
    """
    Get comprehensive performance metrics report.

    Returns overall query and endpoint performance statistics.
    Requires admin role.

    Query Parameters:
    - None

    Returns:
    - Comprehensive performance report with queries and endpoint metrics
    """
    monitor = get_monitor()
    return monitor.get_performance_report()


@router.get("/metrics/slow-queries")
async def get_slow_queries(
    limit: int = Query(20, ge=1, le=100, description="Max queries to return"),
    hours: Optional[int] = Query(None, ge=1, le=720, description="Last N hours"),
    _=Depends(require_admin),
) -> dict:
    """
    Get list of slow database queries.

    Slow queries are those exceeding the configured threshold (default 500ms).

    Query Parameters:
    - limit: Maximum queries to return (default 20, max 100)
    - hours: Only include queries from last N hours (optional)

    Returns:
    - List of slow queries with execution time, table names, and timestamp
    """
    monitor = get_monitor()
    slow_queries = monitor.get_slow_queries(limit=limit, hours=hours)

    return {
        'timestamp': datetime.utcnow().isoformat(),
        'slow_query_threshold_ms': monitor.slow_query_threshold_ms,
        'count': len(slow_queries),
        'queries': slow_queries,
    }


@router.get("/metrics/query-frequency")
async def get_query_frequency(
    top_n: int = Query(10, ge=1, le=50, description="Top N queries"),
    _=Depends(require_admin),
) -> dict:
    """
    Get most frequently executed queries.

    Returns normalized query patterns and their execution frequency,
    useful for identifying performance optimization opportunities.

    Query Parameters:
    - top_n: Return top N queries (default 10, max 50)

    Returns:
    - Dictionary mapping query patterns to execution counts
    """
    monitor = get_monitor()
    frequency = monitor.get_query_frequency(top_n=top_n)

    return {
        'timestamp': datetime.utcnow().isoformat(),
        'count': len(frequency),
        'frequency': frequency,
    }


@router.get("/metrics/endpoints")
async def get_endpoint_metrics(
    _=Depends(require_admin),
) -> dict:
    """
    Get performance metrics for all API endpoints.

    Includes latency percentiles, error rates, and request counts.

    Returns:
    - Detailed metrics for each endpoint including P95/P99 latency
    """
    monitor = get_monitor()
    endpoints = monitor.get_endpoint_metrics()

    # Sort by request count descending
    sorted_endpoints = sorted(
        endpoints.items(),
        key=lambda x: x[1]['count'],
        reverse=True,
    )

    return {
        'timestamp': datetime.utcnow().isoformat(),
        'total_endpoints': len(endpoints),
        'endpoints': dict(sorted_endpoints),
    }


@router.get("/metrics/endpoints/summary")
async def get_endpoint_summary(
    error_rate_threshold: float = Query(
        5.0,
        ge=0,
        le=100,
        description="Alert threshold for error rate percentage"
    ),
    _=Depends(require_admin),
) -> dict:
    """
    Get summary of endpoint performance with alerts.

    Identifies problematic endpoints with high error rates.

    Query Parameters:
    - error_rate_threshold: Alert if error rate exceeds this percentage (default 5%)

    Returns:
    - Summary with total endpoints, uptime, and problematic endpoints list
    """
    monitor = get_monitor()
    summary = monitor.get_endpoint_summary(threshold_error_rate=error_rate_threshold)

    return {
        'timestamp': datetime.utcnow().isoformat(),
        'summary': summary,
    }


@router.get("/metrics/prometheus")
async def get_prometheus_metrics(
    _=Depends(require_admin),
) -> str:
    """
    Export metrics in Prometheus text format.

    Returns metrics that can be scraped by Prometheus for monitoring and alerting.

    Returns:
    - Prometheus format metrics (text/plain)
    """
    monitor = get_monitor()
    metrics_text = monitor.export_prometheus_metrics()

    # Return as plain text with appropriate content type
    from fastapi.responses import PlainTextResponse
    return PlainTextResponse(metrics_text)


@router.get("/health/detailed")
async def detailed_health_check(db: AsyncSession = Depends(get_db)) -> dict:
    """
    Detailed health check with performance metrics.

    Includes database connectivity, performance stats, and endpoint health.

    Returns:
    - Comprehensive health status with performance indicators
    """
    from sqlalchemy import text
    import time

    health_status = {
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'database': {
            'connected': False,
            'query_latency_ms': None,
        },
        'performance': {
            'total_requests': 0,
            'slow_query_rate': 0.0,
            'uptime_hours': 0.0,
            'problematic_endpoints': [],
        },
    }

    try:
        # Test database connection
        start_time = time.perf_counter()
        result = await db.execute(text("SELECT 1"))
        await result.scalar()
        duration_ms = (time.perf_counter() - start_time) * 1000

        health_status['database']['connected'] = True
        health_status['database']['query_latency_ms'] = round(duration_ms, 2)

        # Get performance metrics
        monitor = get_monitor()
        summary = monitor.get_endpoint_summary()

        health_status['performance']['total_requests'] = summary['total_requests']
        health_status['performance']['uptime_hours'] = round(summary['uptime_hours'], 2)
        health_status['performance']['problematic_endpoints'] = summary['problematic_endpoints']

        # Calculate slow query rate
        report = monitor.get_performance_report()
        health_status['performance']['slow_query_rate'] = report['queries']['slow_rate']

    except Exception as e:
        health_status['status'] = 'unhealthy'
        health_status['database']['connected'] = False
        health_status['error'] = str(e)

    return health_status


@router.post("/clear-metrics")
async def clear_metrics(_=Depends(require_admin)) -> dict:
    """
    Clear all collected performance metrics.

    WARNING: This will reset all performance monitoring data.
    Useful for testing or to start fresh metric collection.

    Returns:
    - Confirmation of metrics cleared
    """
    monitor = get_monitor()
    monitor.clear_metrics()

    return {
        'timestamp': datetime.utcnow().isoformat(),
        'message': 'All performance metrics cleared',
        'status': 'success',
    }


@router.get("/metrics/export")
async def export_metrics_json(
    _=Depends(require_admin),
) -> dict:
    """
    Export all metrics as JSON.

    Provides complete performance data export for external analysis.

    Returns:
    - Complete metrics in JSON format
    """
    monitor = get_monitor()

    return {
        'timestamp': datetime.utcnow().isoformat(),
        'performance_report': monitor.get_performance_report(),
        'endpoint_metrics': monitor.get_endpoint_metrics(),
        'slow_queries': monitor.get_slow_queries(limit=100),
    }
