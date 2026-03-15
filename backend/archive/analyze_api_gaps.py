#!/usr/bin/env python3
"""
Comprehensive Backend-Frontend API Gap Analysis Tool
Analyzes backend endpoints vs frontend API usage to identify disconnected APIs
"""

import os
import re
from pathlib import Path
from collections import defaultdict
import json

# Backend and Frontend paths
BACKEND_API_PATH = Path("/opt/lsc/backend/app/api/v1")
FRONTEND_SERVICES_PATH = Path("/opt/lsc/frontend/src/services")
FRONTEND_PAGES_PATH = Path("/opt/lsc/frontend/src/pages")

def extract_backend_endpoints(file_path):
    """Extract all FastAPI endpoints from a backend router file"""
    endpoints = []
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # Match FastAPI route decorators
        patterns = [
            r'@router\.(get|post|put|patch|delete)\(["\']([^"\']+)["\']',
            r'@router\.(get|post|put|patch|delete)\(\s*["\']([^"\']+)["\']',
        ]

        for pattern in patterns:
            matches = re.findall(pattern, content, re.IGNORECASE)
            for method, path in matches:
                endpoints.append({
                    'method': method.upper(),
                    'path': path,
                    'file': str(file_path.relative_to('/opt/lsc/backend'))
                })
    except Exception as e:
        print(f"Error reading {file_path}: {e}")

    return endpoints

def extract_frontend_api_calls(file_path):
    """Extract all API calls from frontend service/page files"""
    api_calls = []
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # Match axios/fetch API calls with template literals and strings
        patterns = [
            r'(get|post|put|patch|delete)\s*\(\s*[`\'\"]([^`\'"]+)[`\'\"]',
            r'(get|post|put|patch|delete)\s*<[^>]+>\s*\(\s*[`\'\"]([^`\'"]+)[`\'\"]',
            r'axios\.(get|post|put|patch|delete)\s*\(\s*[`\'\"]([^`\'"]+)[`\'\"]',
            r'fetch\s*\(\s*[`\'\"]([^`\'"]+)[`\'\"]\s*,\s*\{\s*method:\s*["\'](\w+)["\']',
        ]

        for pattern in patterns:
            matches = re.findall(pattern, content, re.IGNORECASE)
            for match in matches:
                if len(match) == 2:
                    if match[0] in ['get', 'post', 'put', 'patch', 'delete']:
                        method, path = match
                    else:
                        path, method = match

                    # Clean up template variable syntax
                    path_clean = re.sub(r'\$\{[^}]+\}', ':id', path)

                    api_calls.append({
                        'method': method.upper(),
                        'path': path_clean,
                        'file': str(file_path.relative_to('/opt/lsc/frontend'))
                    })
    except Exception as e:
        print(f"Error reading {file_path}: {e}")

    return api_calls

def normalize_path(path):
    """Normalize API paths for comparison"""
    # Replace dynamic segments
    normalized = re.sub(r'\{[^}]+\}', ':id', path)
    normalized = re.sub(r':\w+', ':id', normalized)
    normalized = re.sub(r'/+', '/', normalized)
    if not normalized.startswith('/'):
        normalized = '/' + normalized
    return normalized

def main():
    print("=" * 80)
    print("BACKEND-FRONTEND API GAP ANALYSIS")
    print("=" * 80)
    print()

    # Collect backend endpoints
    print("📊 Scanning backend API routers...")
    backend_endpoints = []
    backend_files = list(BACKEND_API_PATH.rglob("*.py"))

    for file_path in backend_files:
        if file_path.name != "__init__.py":
            endpoints = extract_backend_endpoints(file_path)
            backend_endpoints.extend(endpoints)

    print(f"   Found {len(backend_endpoints)} backend endpoints across {len(backend_files)} files")
    print()

    # Collect frontend API calls
    print("📊 Scanning frontend API services and pages...")
    frontend_calls = []

    # Services
    service_files = list(FRONTEND_SERVICES_PATH.glob("*.ts"))
    for file_path in service_files:
        calls = extract_frontend_api_calls(file_path)
        frontend_calls.extend(calls)

    # Pages
    page_files = list(FRONTEND_PAGES_PATH.glob("*.tsx"))
    for file_path in page_files:
        calls = extract_frontend_api_calls(file_path)
        frontend_calls.extend(calls)

    print(f"   Found {len(frontend_calls)} frontend API calls across {len(service_files)} services and {len(page_files)} pages")
    print()

    # Build lookup maps
    backend_map = defaultdict(list)
    for endpoint in backend_endpoints:
        key = f"{endpoint['method']} {normalize_path(endpoint['path'])}"
        backend_map[key].append(endpoint)

    frontend_map = defaultdict(list)
    for call in frontend_calls:
        key = f"{call['method']} {normalize_path(call['path'])}"
        frontend_map[key].append(call)

    # Find gaps
    print("🔍 Analyzing gaps...")
    print()

    # Backend endpoints NOT used by frontend
    unused_backend = []
    for key, endpoints in backend_map.items():
        if key not in frontend_map:
            unused_backend.append((key, endpoints))

    # Frontend calls NOT matching backend
    broken_frontend = []
    for key, calls in frontend_map.items():
        if key not in backend_map:
            broken_frontend.append((key, calls))

    # Connected endpoints
    connected = []
    for key in backend_map:
        if key in frontend_map:
            connected.append(key)

    # Print report
    print("=" * 80)
    print("SUMMARY")
    print("=" * 80)
    print(f"Total Backend Endpoints: {len(backend_map)}")
    print(f"Total Frontend API Calls: {len(frontend_map)}")
    print(f"Connected Endpoints: {len(connected)}")
    print(f"Unused Backend Endpoints: {len(unused_backend)}")
    print(f"Broken Frontend Calls: {len(broken_frontend)}")
    print()

    # Detailed reports
    if unused_backend:
        print("=" * 80)
        print("⚠️  UNUSED BACKEND ENDPOINTS (Not called by frontend)")
        print("=" * 80)
        for i, (key, endpoints) in enumerate(sorted(unused_backend), 1):
            print(f"\n{i}. {key}")
            for ep in endpoints:
                print(f"   📄 {ep['file']}")
        print()

    if broken_frontend:
        print("=" * 80)
        print("❌ BROKEN FRONTEND API CALLS (No matching backend endpoint)")
        print("=" * 80)
        for i, (key, calls) in enumerate(sorted(broken_frontend), 1):
            print(f"\n{i}. {key}")
            for call in calls:
                print(f"   📄 {call['file']}")
        print()

    # Feature domain analysis
    print("=" * 80)
    print("FEATURE DOMAIN COVERAGE")
    print("=" * 80)

    # Group backend by feature
    backend_features = defaultdict(list)
    for key, endpoints in backend_map.items():
        # Extract feature from first path segment
        match = re.match(r'[A-Z]+\s+/([^/]+)', key)
        if match:
            feature = match.group(1)
            backend_features[feature].append(key)

    # Group frontend by feature
    frontend_features = defaultdict(list)
    for key, calls in frontend_map.items():
        match = re.match(r'[A-Z]+\s+/([^/]+)', key)
        if match:
            feature = match.group(1)
            frontend_features[feature].append(key)

    all_features = sorted(set(list(backend_features.keys()) + list(frontend_features.keys())))

    for feature in all_features:
        backend_count = len(backend_features.get(feature, []))
        frontend_count = len(frontend_features.get(feature, []))
        coverage = (min(backend_count, frontend_count) / max(backend_count, 1)) * 100 if backend_count > 0 else 0

        status = "✅" if coverage > 80 else "⚠️" if coverage > 50 else "❌"
        print(f"{status} {feature.ljust(30)} Backend: {str(backend_count).rjust(3)} | Frontend: {str(frontend_count).rjust(3)} | Coverage: {coverage:.0f}%")

    print()
    print("=" * 80)
    print("ANALYSIS COMPLETE")
    print("=" * 80)

if __name__ == "__main__":
    main()
