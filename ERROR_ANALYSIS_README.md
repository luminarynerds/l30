# Little Schitt Library - Error Analysis Tool

## Overview
This document describes the error analysis tool created to find and track 404 and 500-level HTTP errors in the Little Schitt Library system.

## Quick Start

### Run Error Analysis
```bash
# From /opt/lsc-library directory
python3 backend/scripts/analyze_errors.py

# Analyze more log lines
python3 backend/scripts/analyze_errors.py --tail 20000

# Save report to JSON file
python3 backend/scripts/analyze_errors.py --output error_report.json
```

## Latest Findings (2026-01-12)

### Summary
- **Total 404 Errors:** 4 occurrences
- **Total 5xx Errors:** 6 occurrences
- **Total Errors Found:** 10

### 404 Not Found Errors (2 unique endpoints)

#### Missing Staff Dashboard Endpoints
Both of these endpoints are being called but don't exist in the API:

1. **`GET /api/v1/staff/dashboard/activity?limit=10`** (2 occurrences)
   - Frontend is trying to fetch staff activity
   - Endpoint needs to be implemented

2. **`GET /api/v1/staff/dashboard/stats`** (2 occurrences)
   - Frontend is trying to fetch dashboard statistics
   - Endpoint needs to be implemented

### 500 Internal Server Errors (6 unique endpoints)

All of these are **AttributeErrors** in the backend code:

1. **`POST /api/v1/acquisition/selection-list/convert-to-po`**
   - Error: Unknown (needs investigation)

2. **`GET /api/v1/reports/circulation/holds`**
   - Error: `AttributeError: type object 'CheckoutStatus' has no attribute 'ACTIVE'`

3. **`GET /api/v1/reports/circulation/overdue?per_page=10`**
   - Error: Related to CheckoutStatus enum

4. **`GET /api/v1/reports/circulation/daily`**
   - Error: Related to CheckoutStatus enum

5. **`GET /api/v1/reports/circulation/fines`**
   - Error: `AttributeError: type object 'FineStatus' has no attribute 'OUTSTANDING'`

6. **`GET /api/v1/reports/circulation/popular?days=30&limit=10`**
   - Error: `AttributeError: type object 'Checkout' has no attribute 'catalog_item_id'`

## Root Causes Identified

### Enum Issues
The circulation reports are failing because of enum attribute errors:
- `CheckoutStatus.ACTIVE` doesn't exist (should be lowercase or different value)
- `FineStatus.OUTSTANDING` doesn't exist
- These suggest enum definitions were changed but code wasn't updated

### Database Schema Issues
- `Checkout.catalog_item_id` attribute missing
- Suggests database model changes that broke existing code

## Action Items

### High Priority - Fix 500 Errors
1. Review and fix `CheckoutStatus` enum in `/opt/lsc-library/backend/app/models/`
2. Review and fix `FineStatus` enum
3. Fix `Checkout` model attribute references
4. Fix acquisition selection list conversion endpoint

### Medium Priority - Fix 404 Errors
1. Implement `GET /api/v1/staff/dashboard/activity` endpoint
2. Implement `GET /api/v1/staff/dashboard/stats` endpoint
3. Or remove frontend calls to these endpoints if not needed

## Script Usage

### Command Line Options
```bash
python3 backend/scripts/analyze_errors.py [OPTIONS]

Options:
  --tail N        Number of log lines to analyze (default: 5000)
  --json          Output results as JSON to stdout
  --output FILE   Save JSON report to file
  -h, --help      Show help message
```

### Output Formats

#### Console Output
The default output provides:
- Summary statistics
- Detailed 404 analysis with endpoint frequencies
- Detailed 5xx analysis grouped by error type
- Easy-to-read formatted tables

#### JSON Output
The JSON report includes:
- `summary`: Overall statistics
- `errors_404`: Array of 404 endpoints with counts and methods
- `errors_5xx`: Array of 5xx endpoints with counts, methods, and status codes
- `all_errors`: Detailed log of every error with timestamps

## How It Works

The script:
1. Uses `docker-compose logs` to extract logs from all containers
2. Parses nginx access log format: `IP - - [timestamp] "METHOD /path HTTP/1.1" STATUS`
3. Parses FastAPI/Uvicorn log format: `INFO: IP:PORT - "METHOD /path HTTP/1.1" STATUS`
4. Extracts errors with status codes 404, 500, 501, 502, 503, 504, 505
5. Aggregates and analyzes by endpoint, method, and frequency
6. Generates both human-readable and JSON reports

## Log Sources

The script analyzes logs from:
- **nginx** container: Frontend routing and proxy logs
- **backend** container: FastAPI application logs
- All other containers in the docker-compose stack

## Scheduling Automated Analysis

To run this regularly, you can:

### Option 1: Cron Job
```bash
# Add to crontab to run daily at 2 AM
0 2 * * * cd /opt/lsc-library && python3 backend/scripts/analyze_errors.py --output logs/error_report_$(date +\%Y\%m\%d).json
```

### Option 2: Docker Compose Service
Add a monitoring service to `docker-compose.yml` that runs the script periodically.

## Future Enhancements

Potential improvements:
- Email notifications when errors exceed threshold
- Grafana/Prometheus integration
- Real-time error monitoring
- Error trending over time
- Integration with error tracking services (Sentry, Rollbar, etc.)
- Automated issue creation in GitHub when new errors detected

## File Locations

- Script: `/opt/lsc-library/backend/scripts/analyze_errors.py`
- Latest report: `/opt/lsc-library/backend/scripts/error_report_YYYYMMDD_HHMMSS.json`
- This README: `/opt/lsc-library/ERROR_ANALYSIS_README.md`

## Support

For questions or issues with the error analysis tool, contact the development team or check the script's inline documentation.
