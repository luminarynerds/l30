#!/usr/bin/env python3
"""Fix broken metadata sections in all model files."""

import re
from pathlib import Path

model_dir = Path("app/models")
fixed_count = 0

for model_file in sorted(model_dir.glob("*.py")):
    if model_file.name == "mixins.py":
        continue
    
    with open(model_file, 'r') as f:
        content = f.read()
    
    original_content = content
    
    # Fix all broken metadata lines with orphaned closing parens
    content = re.sub(r'\n\s*\), onupdate=func\.now\(\)\)', '', content)
    content = re.sub(r'\n\s*# Metadata[^\n]*\n\s*\)', '', content)
    
    if content != original_content:
        with open(model_file, 'w') as f:
            f.write(content)
        fixed_count += 1
        print(f"Fixed: {model_file.name}")

print(f"\nTotal files modified: {fixed_count}")
