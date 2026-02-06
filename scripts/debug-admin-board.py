#!/usr/bin/env python3
"""
Debug script for /admin/board page loading issues
"""

import re
import json
from pathlib import Path

def debug_admin_board():
    project_root = Path("/home/user/lsc")

    print("\n" + "="*60)
    print("🔍 Debugging /admin/board Page")
    print("="*60 + "\n")

    # 1. Check route definition
    print("1️⃣  Checking route definition...")
    app_routes = project_root / "frontend/src/components/AppRoutes.tsx"
    with open(app_routes, 'r') as f:
        content = f.read()

    route_pattern = r'<Route\s+path="admin/board"[^>]*>'
    if re.search(route_pattern, content):
        print("✅ Route 'admin/board' is defined")
        match = re.search(r'admin/board"\s+element=\{([^}]+)\}', content)
        if match:
            print(f"   Element: {match.group(1).strip()}\n")
    else:
        print("❌ Route 'admin/board' NOT found\n")

    # 2. Check BoardManagementPage component
    print("2️⃣  Checking BoardManagementPage component...")
    board_page = project_root / "frontend/src/pages/BoardManagementPage.tsx"
    if board_page.exists():
        print(f"✅ Component exists: {board_page}")
        with open(board_page, 'r') as f:
            page_content = f.read()

        # Check imports
        imports = re.findall(r'import\s+(\w+)\s+from', page_content)
        print(f"   Imported components: {', '.join(imports[:5])}...\n")
    else:
        print(f"❌ Component NOT found: {board_page}\n")

    # 3. Check board sub-components
    print("3️⃣  Checking board sub-components...")
    board_components_dir = project_root / "frontend/src/components/board"
    required_components = [
        "BoardMembersSection",
        "MeetingsSection",
        "VotingSection",
        "MinutesSection",
        "DocumentsSection"
    ]

    for component in required_components:
        component_file = board_components_dir / f"{component}.tsx"
        status = "✅" if component_file.exists() else "❌"
        print(f"   {status} {component}.tsx")
    print()

    # 4. Check board API endpoints
    print("4️⃣  Checking board API endpoints in backend...")
    board_api = project_root / "backend/app/api/v1/board.py"
    if board_api.exists():
        print(f"✅ Board API file exists: {board_api}")
        with open(board_api, 'r') as f:
            api_content = f.read()

        # Find all route decorators
        routes = re.findall(r'@router\.(get|post|put|delete|patch)\("([^"]*)"', api_content)
        print(f"   Found {len(routes)} endpoints:")

        # Group by method
        endpoints_by_method = {}
        for method, path in routes:
            if method not in endpoints_by_method:
                endpoints_by_method[method] = []
            endpoints_by_method[method].append(path)

        for method in sorted(endpoints_by_method.keys()):
            print(f"   {method}:")
            for path in endpoints_by_method[method][:5]:
                print(f"      - {path}")
            if len(endpoints_by_method[method]) > 5:
                print(f"      ... and {len(endpoints_by_method[method]) - 5} more")
        print()
    else:
        print(f"❌ Board API file NOT found: {board_api}\n")

    # 5. Check board models
    print("5️⃣  Checking board models...")
    models_dir = project_root / "backend/app/models"
    board_models_file = models_dir / "board.py"
    if board_models_file.exists():
        print(f"✅ Board models file exists: {board_models_file}")
        with open(board_models_file, 'r') as f:
            models_content = f.read()

        # Find all model classes
        models = re.findall(r'class\s+(\w+)\(', models_content)
        print(f"   Found {len(models)} models:")
        for model in models[:8]:
            print(f"      - {model}")
        if len(models) > 8:
            print(f"      ... and {len(models) - 8} more")
        print()
    else:
        print(f"⚠️  Board models file not found at: {board_models_file}\n")

    # 6. Check authentication context
    print("6️⃣  Checking authentication requirements...")
    auth_context = project_root / "frontend/src/contexts/AuthContext.tsx"
    if auth_context.exists():
        with open(auth_context, 'r') as f:
            auth_content = f.read()

        has_role_check = "user.role" in auth_content
        has_super_admin = "SUPER_ADMIN" in auth_content
        print(f"✅ AuthContext exists")
        print(f"   - Has role checking: {'✅' if has_role_check else '❌'}")
        print(f"   - Has SUPER_ADMIN: {'✅' if has_super_admin else '❌'}\n")

    # 7. Check RequireAuth wrapper
    print("7️⃣  Checking RequireAuth wrapper...")
    require_auth_pattern = r'<RequireAuth\s+requiredRoles=\{.*?BOARD_MEMBER'
    if re.search(require_auth_pattern, content, re.DOTALL):
        print("✅ RequireAuth wrapper uses BOARD_MEMBER role\n")
    else:
        print("⚠️  RequireAuth might have restrictive role requirements\n")

    # 8. Check for board board.py integration
    print("8️⃣  Checking API router registration...")
    main_py = project_root / "backend/app/main.py"
    if main_py.exists():
        with open(main_py, 'r') as f:
            main_content = f.read()

        if "board.router" in main_content or "from.*board" in main_content:
            print("✅ Board router is registered in main.py")
        else:
            print("❌ Board router might NOT be registered in main.py")

        # Check if board is in APIRouter includes
        if "include_router" in main_content and "board" in main_content:
            print("✅ Board router appears to be included\n")
        else:
            print("⚠️  Board router registration unclear\n")

    # 9. Generate summary and recommendations
    print("="*60)
    print("📊 Summary & Recommendations")
    print("="*60 + "\n")

    issues = []

    if not board_page.exists():
        issues.append("BoardManagementPage component is missing")

    for component in required_components:
        component_file = board_components_dir / f"{component}.tsx"
        if not component_file.exists():
            issues.append(f"Board component missing: {component}.tsx")

    if not board_api.exists():
        issues.append("Board API module is missing")

    if issues:
        print("❌ Issues Found:")
        for i, issue in enumerate(issues, 1):
            print(f"   {i}. {issue}")
        print()
    else:
        print("✅ All required files exist!")
        print("\nPossible causes of loading issues:")
        print("   1. Authentication/Authorization: User doesn't have required role (ADMIN, SUPER_ADMIN, BOARD_MEMBER)")
        print("   2. API Connection: Backend service is not running or unreachable")
        print("   3. Database: Board data hasn't been initialized in the database")
        print("   4. CORS: Cross-origin request issues if frontend and backend are on different domains")
        print("   5. Environment Variables: Missing API endpoint configuration")
        print()
        print("Debugging Steps:")
        print("   1. Check browser console (F12) for specific error messages")
        print("   2. Check backend logs for API errors")
        print("   3. Verify user is logged in with correct role:")
        print("      - Required roles: ADMIN, SUPER_ADMIN, or BOARD_MEMBER")
        print("   4. Run: curl -H 'Authorization: Bearer <token>' http://localhost:8000/api/v1/board/members")
        print()

if __name__ == "__main__":
    debug_admin_board()
