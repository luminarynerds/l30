# LSC Custom Agents Framework

Complete automation framework for managing Little Schitt's Library pull requests, database migrations, and deployment workflows.

## Overview

Five specialized agents work together to automate the entire PR lifecycle:

1. **PR Triage Agent** (`lsc-pr-triage`) - Categorizes PRs by risk tier and complexity
2. **Migration Validator** (`lsc-migration-validator`) - Validates migrations and resolves dependencies
3. **Merge Orchestrator** (`lsc-merge-orchestrator`) - Executes staged merges with testing gates
4. **Conflict Detector** (`lsc-conflict-detector`) - Proactively detects and suggests conflict resolution
5. **Health Monitor** (`lsc-health-monitor`) - Monitors system health and generates reports

## Quick Start

### Initialize Agents

```bash
# Make sure you're in the LSC repo
cd /opt/lsc

# Initialize all agents
.lsc-agents/lsc-orchestrate.sh init
```

### View System Dashboard

```bash
.lsc-agents/lsc-orchestrate.sh dashboard
```

### Run Merge Workflow (Tier 1)

```bash
.lsc-agents/lsc-orchestrate.sh workflow tier-1
```

## Individual Agent Usage

### PR Triage Agent

```bash
# Analyze a specific PR
.lsc-agents/lsc-pr-triage.sh triage 145

# Triage all open branches
.lsc-agents/lsc-pr-triage.sh all

# Show agent status
.lsc-agents/lsc-pr-triage.sh status
```

**Output:** JSON with tier, risk level, migration count, and merge readiness

### Migration Validator Agent

```bash
# Validate a migration file
.lsc-agents/lsc-migration-validator.sh validate backend/alembic/versions/20240130_add_user_roles.py

# Build dependency graph
.lsc-agents/lsc-migration-validator.sh graph

# Suggest optimal merge order
.lsc-agents/lsc-migration-validator.sh suggest-order

# Test a migration
.lsc-agents/lsc-migration-validator.sh test backend/alembic/versions/20240130_add_user_roles.py
```

**Output:** Validation report, dependency graph, merge order, or test results

### Merge Orchestrator Agent

```bash
# Merge a branch with tier-appropriate workflow
.lsc-agents/lsc-merge-orchestrator.sh merge origin/claude/add-sip2-support-VsxLx

# Rollback a merge
.lsc-agents/lsc-merge-orchestrator.sh rollback checkpoint-1234567890

# List recent merges
.lsc-agents/lsc-merge-orchestrator.sh list
```

**Output:** Merge ID, status, stages, checkpoint info, or recent merge history

### Conflict Detector Agent

```bash
# Check for conflicts in a branch
.lsc-agents/lsc-conflict-detector.sh check origin/claude/add-sip2-support-VsxLx

# Analyze conflicts between two branches
.lsc-agents/lsc-conflict-detector.sh analyze origin/claude/branch-a origin/claude/branch-b

# Get resolution suggestions
.lsc-agents/lsc-conflict-detector.sh suggest origin/claude/add-sip2-support-VsxLx

# Simulate merge (dry-run)
.lsc-agents/lsc-conflict-detector.sh simulate origin/claude/add-sip2-support-VsxLx
```

**Output:** Conflict detection report with suggestions and recommendations

### Health Monitor Agent

```bash
# Show pipeline overview
.lsc-agents/lsc-health-monitor.sh dashboard

# Get current system status
.lsc-agents/lsc-health-monitor.sh status

# Generate daily report
.lsc-agents/lsc-health-monitor.sh report daily

# Generate weekly report
.lsc-agents/lsc-health-monitor.sh report weekly

# Alert on stale PRs (> 14 days)
.lsc-agents/lsc-health-monitor.sh alert-stale 14

# View monitor logs
.lsc-agents/lsc-health-monitor.sh logs
```

**Output:** Dashboard, metrics, reports, or alert notifications

## Master Orchestrator Commands

```bash
# Initialize agents
.lsc-agents/lsc-orchestrate.sh init

# View full system dashboard
.lsc-agents/lsc-orchestrate.sh dashboard

# Access individual agents
.lsc-agents/lsc-orchestrate.sh triage [options]
.lsc-agents/lsc-orchestrate.sh validate [options]
.lsc-agents/lsc-orchestrate.sh merge [options]
.lsc-agents/lsc-orchestrate.sh conflicts [options]
.lsc-agents/lsc-orchestrate.sh monitor [options]

# Run merge workflows
.lsc-agents/lsc-orchestrate.sh workflow tier-1
.lsc-agents/lsc-orchestrate.sh workflow tier-2
.lsc-agents/lsc-orchestrate.sh workflow tier-3
.lsc-agents/lsc-orchestrate.sh workflow tier-4

# View logs
.lsc-agents/lsc-orchestrate.sh logs
```

## Configuration

All agent behavior is controlled by:

```
.lsc-agents/config/agent-config.yml
```

Key configuration sections:
- **pr_triage:** Tier classification rules and detection patterns
- **migration_validator:** Validation rules and test environment
- **merge_orchestrator:** Tier-specific workflows and deployment strategy
- **conflict_detector:** Conflict detection types and severity mapping
- **health_monitor:** Metrics, reporting schedule, alerting rules

## Agent Interaction Flow

```
1. New PR Opened
   ↓
2. lsc-pr-triage (categorizes by tier, detects migrations)
   ↓
3. lsc-migration-validator (validates and builds dependency graph)
   ↓
4. lsc-conflict-detector (checks for conflicts)
   ↓
5. lsc-merge-orchestrator (executes tier-appropriate workflow)
   ↓
6. lsc-health-monitor (tracks metrics, generates reports, alerts)
```

## Tier-Based Merge Workflows

### Tier 1 (Critical Changes)
- Large DB migrations
- Security changes
- Authentication updates
- Requires: Manual approval, full test suite, staging soak time (1 hour)

### Tier 2 (High-Risk Changes)
- Model changes
- API updates
- Multiple migrations
- Requires: Integration tests, staging soak time (30 min)

### Tier 3 (Medium-Risk Changes)
- API endpoints
- Frontend changes
- Many files modified
- Requires: Unit tests, staging soak time (15 min)

### Tier 4 (Low-Risk Changes)
- Documentation
- Configuration
- UI tweaks
- Requires: Basic health check only

## Output Formats

All agents output structured JSON for integration with other tools:

```json
{
  "agent": "agent-name",
  "timestamp": "2024-01-30T15:30:00Z",
  "status": "success|failure|warning",
  "result": { /* agent-specific data */ }
}
```

## Logging

All agent activity is logged to:

```
.lsc-agents/logs/
├── triage.log              # PR triage events
├── migration-validator.log # Migration validation events
├── merge-orchestrator.log  # Merge execution events
├── conflict-detector.log   # Conflict detection events
├── health-monitor.log      # Health monitoring events
└── orchestrator.log        # Master orchestrator events
```

View logs:
```bash
.lsc-agents/lsc-orchestrate.sh logs
```

## State Management

Agent state is persisted to:

```
.lsc-agents/.state.json
```

This includes:
- Recent merges and their status
- Rollback checkpoints
- Agent statistics
- Last execution times

## Integrations

Agents can integrate with:
- **GitHub:** PR comments, issue creation, status checks
- **Slack:** Notifications, reports, alerts
- **Email:** Daily/weekly digests, critical alerts
- **CI/CD:** GitHub Actions, GitLab CI, Jenkins

Configure integrations in `agent-config.yml`.

## Common Workflows

### Merge Tier 1 PR Safely

```bash
# 1. Check for conflicts
.lsc-agents/lsc-conflict-detector.sh check origin/claude/add-sip2-support-VsxLx

# 2. Validate any migrations
.lsc-agents/lsc-migration-validator.sh graph

# 3. Simulate the merge
.lsc-agents/lsc-conflict-detector.sh simulate origin/claude/add-sip2-support-VsxLx

# 4. Execute merge with orchestrator
.lsc-agents/lsc-merge-orchestrator.sh merge origin/claude/add-sip2-support-VsxLx

# 5. Monitor health
.lsc-agents/lsc-health-monitor.sh dashboard
```

### Analyze Conflict Between Two PRs

```bash
.lsc-agents/lsc-conflict-detector.sh analyze \
  origin/claude/add-sip2-support-VsxLx \
  origin/claude/add-equipment-lending-9U4Pv
```

### Get Merge Suggestions

```bash
.lsc-agents/lsc-migration-validator.sh suggest-order
```

### Generate Weekly Report

```bash
.lsc-agents/lsc-health-monitor.sh report weekly
```

## Troubleshooting

### Agent won't initialize
```bash
# Check permissions
ls -la .lsc-agents/
chmod +x .lsc-agents/*.sh

# Check logs
tail -50 .lsc-agents/logs/*.log
```

### Migration validation fails
```bash
# Validate individual migration
.lsc-agents/lsc-migration-validator.sh validate <migration-file>

# Check Python syntax
python3 -m py_compile <migration-file>
```

### Merge conflicts detected
```bash
# Get resolution suggestions
.lsc-agents/lsc-conflict-detector.sh suggest <branch>

# Review specific conflict
.lsc-agents/lsc-conflict-detector.sh analyze <branch-a> <branch-b>
```

### Health monitor showing issues
```bash
# Check full system status
.lsc-agents/lsc-health-monitor.sh status

# Review recent logs
.lsc-agents/lsc-health-monitor.sh logs
```

## Performance Considerations

- **PR Triage:** O(n) - scales with number of branches
- **Migration Validator:** O(m) - scales with migration files
- **Merge Orchestrator:** Depends on workflow tier (5 min to 1 hour)
- **Conflict Detector:** O(n²) - checks all branch pairs
- **Health Monitor:** O(1) - constant time metrics collection

For 100+ branches, consider running agents on a schedule rather than on every change.

## Future Enhancements

- [ ] Machine learning for tier prediction
- [ ] Automated conflict resolution suggestions
- [ ] Dependency injection for custom validators
- [ ] GraphQL API for agent queries
- [ ] Web dashboard for real-time monitoring
- [ ] Slack bot integration with interactive controls
- [ ] Performance profiling and optimization
- [ ] Migration rollback automation

## Support

For issues or questions about the agents:

1. Check logs: `.lsc-agents/lsc-orchestrate.sh logs`
2. Run diagnostic: `.lsc-agents/lsc-pr-triage.sh status`
3. Review config: `.lsc-agents/config/agent-config.yml`

## License

Part of the LSC (Little Schitt's Library) project automation framework.
