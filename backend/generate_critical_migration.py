#!/usr/bin/env python3
"""
Generate migration SQL for critical missing tables
"""

critical_tables = {
    # Multi-branch system
    "library_systems": {
        "file": "app/models/multi_branch.py",
        "model": "LibrarySystem"
    },
    "system_settings": {
        "file": "app/models/multi_branch.py",
        "model": "SystemSettings"
    },
    "regions": {
        "file": "app/models/multi_branch.py",
        "model": "Region"
    },
    "branches": {
        "file": "app/models/multi_branch.py",
        "model": "Branch"
    },
    # Item management - missing copy tracking
    "item_copies": {
        "file": "app/models/inventory.py",
        "model": "ItemCopy"
    },
    # Event store for notifications
    "events": {
        "file": "app/models/event.py",
        "model": "Event"
    },
    # Indie ebooks and features
    "indie_ebooks": {
        "file": "app/models/indie_features.py",
        "model": "IndieEbook"
    },
    "indie_authors": {
        "file": "app/models/indie_author.py",
        "model": "IndieAuthor"
    },
    # Admin/System
    "admin_settings": {
        "file": "app/models/system_status.py",
        "model": "AdminSettings"
    }
}

# Read all model files to get actual schema
import subprocess
import re
from pathlib import Path

models_dir = Path("/opt/lsc/backend/app/models")

print("CRITICAL TABLES THAT NEED VERIFICATION:")
print("=" * 80)

for table_name, info in critical_tables.items():
    model_path = models_dir / info["file"]
    if model_path.exists():
        with open(model_path, "r") as f:
            content = f.read()
            if info["model"] in content:
                print(f"✓ {table_name:30} - {info['model']:30} - EXISTS in {info['file']}")
            else:
                print(f"✗ {table_name:30} - {info['model']:30} - NOT FOUND")
    else:
        print(f"✗ {table_name:30} - FILE NOT FOUND: {info['file']}")

