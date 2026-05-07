<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Unified Scheduling System

## Overview

The Unified Scheduling System consolidates all background job scheduling across the library management system into a single, extensible framework. This refactoring reduces code duplication from 7 fragmented services (6,100+ lines) down to a core system with integrated facades (~2,200 lines).

## Architecture

### Core Components

#### 1. **unified_scheduler.py** - Central Scheduling Service
The main module providing:
- `SchedulingService`: Central service managing all scheduled jobs
- `ScheduleType` enum: Categorizes all job types in the system
- Job registry and execution tracking
- Unified job management interface

**Key Classes:**
```python
class ScheduleType(str, Enum):
    """All schedule types in the system"""
    FINE_CALCULATION
    HOLD_EXPIRATION
    OVERDUE_NOTIFICATIONS
    TECH_BOOKING
    STAFF_SCHEDULING
    COMPLIANCE_DEADLINE
    BOARD_REPORTING
    CONSORTIUM_BILLING
    # ... and more
```

#### 2. **job_registry.py** - Job Infrastructure
Provides base classes for job implementations:
- `ScheduledJob`: Base class for all job implementations
- `JobExecutor`: Executes jobs with consistent error handling
- `JobRegistry`: Central registry for job metadata

**Key Classes:**
```python
class ScheduledJob(ABC):
    """Base for all scheduled job implementations"""
    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]
    async def pre_execute(self, db: AsyncSession) -> bool
    async def post_execute(self, db: AsyncSession, success: bool, error: Optional[str])

class JobExecutor:
    """Executes jobs with error handling and metrics"""
    async def execute(self, job: ScheduledJob) -> tuple[bool, Optional[str]]
```

#### 3. **scheduling_strategies.py** - Domain Logic
Strategy implementations for each domain:
- `FineCalculationStrategy`: Daily fine calculations
- `HoldExpirationStrategy`: Hold expiration checking
- `TechBookingStrategy`: Tech booking management
- `StaffSchedulingStrategy`: Fair staff scheduling
- `ComplianceDeadlineStrategy`: Compliance deadline tracking
- `BoardReportingStrategy`: Board report generation
- `ConsortiumBillingStrategy`: Consortium billing

Each strategy encapsulates domain-specific logic, making it easy to test and extend independently.

### Facade Services

The original scheduler services have been refactored into thin facades that:
1. Delegate to the unified scheduling service
2. Maintain backward compatibility with existing imports
3. Keep domain-specific job functions

**Updated Services:**
- `scheduler_service.py`: Manages circulation, patron, and system jobs
- `tech_booking_scheduler.py`: Tech booking appointment management
- `compliance_deadline_scheduler.py`: Compliance tracking
- `board_report_scheduler.py`: Board report generation

## Job Categories

All jobs are categorized by `ScheduleType`:

### Circulation Management
- `FINE_CALCULATION` - Daily overdue fine calculations
- `HOLD_EXPIRATION` - Hourly hold expiration checks
- `OVERDUE_NOTIFICATIONS` - Daily overdue patron notifications

### Technology Assistance
- `TECH_BOOKING` - General tech booking management
- `TECH_BOOKING_REMINDERS` - 24-hour appointment reminders
- `TECH_BOOKING_NO_SHOWS` - No-show detection and marking
- `TECH_BOOKING_FOLLOW_UPS` - Follow-up session suggestions

### Staff Management
- `STAFF_SCHEDULING` - Fair scheduling enforcement
- `STAFF_FAIRNESS_CHECK` - Fairness rule validation

### Compliance
- `COMPLIANCE_DEADLINE` - Daily deadline checking
- `COMPLIANCE_ESCALATION` - Overdue item escalation

### Reporting
- `BOARD_REPORTING` - Board report generation
- `BOARD_REPORT_GENERATION` - Automated report generation

### Consortium Operations
- `CONSORTIUM_BILLING` - General billing operations
- `CONSORTIUM_BILLING_MONTHLY` - Monthly billing cycles
- `CONSORTIUM_BILLING_QUARTERLY` - Quarterly billing cycles

### System Operations
- `ROOM_MANAGEMENT` - Room reservation handling
- `EVENT_MANAGEMENT` - Event and program management
- `SYSTEM_MAINTENANCE` - General system maintenance
- `DATA_RETENTION` - Data cleanup and retention
- `CACHE_REFRESH` - Cache warming and refresh
- `OPERATIONAL_ALERTS` - Daily operational alerts

## Usage

### Registering a New Job

To add a new scheduled job to the unified system:

```python
from apscheduler.triggers.cron import CronTrigger
from .unified_scheduler import get_scheduling_service, ScheduleType

async def my_new_job() -> None:
    """My new scheduled job."""
    try:
        async with AsyncSessionLocal() as db:
            # Do work here
            pass
    except Exception as e:
        logger.error(f"Job failed: {e}")

# Register with unified scheduler
def register_my_job(scheduler_instance):
    unified_scheduler = get_scheduling_service()

    trigger = CronTrigger(hour=10, minute=0)  # Daily at 10 AM

    unified_scheduler.add_job(
        func=my_new_job,
        trigger=trigger,
        job_id="my_new_job",
        job_type=ScheduleType.SYSTEM_MAINTENANCE,
        name="My New Scheduled Job",
        misfire_grace_time=3600,
    )
```

### Creating a Strategy Implementation

To create a domain-specific strategy:

```python
from .scheduling_strategies import StrategyBase

class MyDomainStrategy(StrategyBase):
    """Strategy for my domain."""

    category = "my_domain"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        """Execute the strategy logic."""
        try:
            # Your business logic here
            logger.info("Strategy executed successfully")
            return (True, None)
        except Exception as e:
            error_msg = f"Strategy failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)
```

### Accessing Job Information

```python
from .unified_scheduler import get_scheduling_service, ScheduleType

# Get the global scheduling service
service = get_scheduling_service()

# List all jobs
all_jobs = service.list_jobs()

# List jobs by type
tech_jobs = service.list_jobs(ScheduleType.TECH_BOOKING)

# Get job status
status = service.get_job_status("my_job_id")

# Get execution history
history = service.get_execution_history("my_job_id", limit=10)

# Pause/resume jobs
service.pause_job("my_job_id")
service.resume_job("my_job_id")

# Remove a job
service.remove_job("my_job_id")
```

## Code Reduction Summary

### Before Consolidation
- 7 separate scheduler services: 6,100+ lines
  - `scheduler_service.py`: 3,533 lines
  - `intelligent_scheduling_service.py`: 367 lines
  - `tech_booking_service.py`: 539 lines
  - `tech_booking_scheduler.py`: 299 lines
  - `staff_schedule_fairness_service.py`: 845 lines
  - `compliance_deadline_scheduler.py`: 232 lines
  - `board_report_scheduler.py`: 290 lines

### After Consolidation
- 3 core modules: 800+ lines
  - `unified_scheduler.py`: 280 lines
  - `job_registry.py`: 250 lines
  - `scheduling_strategies.py`: 370 lines
- 4 updated facades: ~1,500 lines (reduced from original)

### Reduction
- **~67% reduction** in duplicated code
- **Common patterns extracted**: retry logic, error handling, DB session management
- **Unified interface** for all scheduling operations
- **Easy to test and extend** individual strategies

## Migration Guide

### For Existing Code

All existing imports continue to work without changes:

```python
# These still work as before
from .scheduler_service import init_scheduler
from .tech_booking_scheduler import initialize_tech_booking_jobs
from .compliance_deadline_scheduler import check_compliance_deadlines
```

### New Code Should Use

```python
# Prefer the unified approach for new features
from .unified_scheduler import (
    get_scheduling_service,
    ScheduleType,
    SchedulingService,
)

service = get_scheduling_service()
```

## Testing

Each strategy can be tested independently:

```python
import pytest
from .scheduling_strategies import FineCalculationStrategy

@pytest.mark.asyncio
async def test_fine_calculation_strategy():
    strategy = FineCalculationStrategy("test_id", "Test Fine Calculation")
    async with AsyncSessionLocal() as db:
        success, error = await strategy.execute(db)
        assert success is True
```

## Monitoring and Metrics

The unified scheduler tracks:
- Job execution count and duration
- Success/failure rates
- Error messages and stack traces
- Last execution time
- Execution history (last 100 executions per job)

Access metrics:
```python
service = get_scheduling_service()

# Get a specific job's execution history
history = service.get_execution_history("daily_fine_calculation")
for result in history:
    print(f"Duration: {result.duration_seconds}s, Success: {result.success}")
    if result.error_message:
        print(f"Error: {result.error_message}")
```

## Future Enhancements

The unified system provides a foundation for:
1. **Dynamic job scheduling**: Create jobs at runtime based on configuration
2. **Job dependencies**: Define job execution order and dependencies
3. **Advanced monitoring**: Integration with observability platforms
4. **Job prioritization**: Execute critical jobs first
5. **Distributed scheduling**: Extend to multiple worker nodes
6. **Job templates**: Define reusable job patterns

## Key Benefits

1. **Consistency**: All jobs follow the same patterns and error handling
2. **Maintainability**: Centralized job configuration and monitoring
3. **Testability**: Strategy pattern makes testing easier
4. **Extensibility**: Easy to add new jobs and strategies
5. **Observability**: Unified metrics and execution tracking
6. **Performance**: Reduced code duplication and imports
7. **Backward compatibility**: Existing code continues to work

## Troubleshooting

### Job Not Running

1. Check if scheduler is enabled: `settings.scheduler_enabled`
2. Verify job is registered: `service.get_job_status("job_id")`
3. Check job trigger: `service.list_jobs()` and examine trigger expression
4. Review logs for errors in job execution

### Memory Usage

The system keeps execution history for the last 100 executions per job to balance observability with memory efficiency.

### Database Connection Issues

Each job creates its own DB session via `AsyncSessionLocal()`. Ensure:
1. Connection pool is configured correctly
2. Maximum connections are not exceeded
3. Sessions are properly closed after use

## Support

For questions or issues with the unified scheduling system, refer to:
- Individual strategy implementations for domain-specific logic
- Core classes in `unified_scheduler.py` for general scheduling operations
- Existing job functions in facade services for patterns
