#!/bin/bash

# Documentation Link Validation Script
# Validates all internal links in documentation files

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
total_files=0
total_links=0
broken_links=0
valid_links=0

echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}    LSC Library Documentation Link Validator${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

# Project root directory
PROJECT_ROOT="/opt/l30"
DOCS_DIR="$PROJECT_ROOT/docs"

# Change to project root
cd "$PROJECT_ROOT"

echo -e "${YELLOW}Searching for markdown files...${NC}"
echo ""

# Find all markdown files
mapfile -t MD_FILES < <(find "$PROJECT_ROOT" -name "*.md" -type f | sort)

echo -e "${GREEN}Found ${#MD_FILES[@]} markdown files${NC}"
echo ""

# Function to check if a file exists
check_file_exists() {
    local link="$1"
    local current_file="$2"
    local current_dir=$(dirname "$current_file")

    # Handle different link types
    if [[ "$link" == http* ]]; then
        # External link - skip validation (would require network)
        return 0
    elif [[ "$link" == "#"* ]]; then
        # Anchor link within same file - skip validation
        return 0
    elif [[ "$link" == /* ]]; then
        # Absolute path from project root
        local target_file="$PROJECT_ROOT$link"
    else
        # Relative path from current file
        local target_file="$current_dir/$link"
    fi

    # Remove anchor tags
    target_file="${target_file%%#*}"

    # Normalize path
    target_file=$(realpath -m "$target_file" 2>/dev/null || echo "$target_file")

    # Check if file exists
    if [ -f "$target_file" ]; then
        return 0
    else
        return 1
    fi
}

# Function to extract and validate links from a file
validate_file_links() {
    local file="$1"
    local file_broken_links=0
    local file_valid_links=0
    local file_total_links=0

    # Extract markdown links: [text](link)
    # Also extract: [text]: link (reference-style links)
    local links=$(grep -oP '\[([^\]]+)\]\(([^)]+)\)|\[[^\]]+\]:\s*\S+' "$file" || true)

    if [ -z "$links" ]; then
        return
    fi

    # Parse each link
    while IFS= read -r link_match; do
        # Extract the URL part
        if [[ "$link_match" =~ \[([^\]]+)\]\(([^)]+)\) ]]; then
            # Standard markdown link
            link="${BASH_REMATCH[2]}"
            link_text="${BASH_REMATCH[1]}"
        elif [[ "$link_match" =~ \[[^\]]+\]:\s*(\S+) ]]; then
            # Reference-style link
            link="${BASH_REMATCH[1]}"
            link_text="(reference)"
        else
            continue
        fi

        file_total_links=$((file_total_links + 1))

        # Skip empty links
        if [ -z "$link" ]; then
            continue
        fi

        # Check if link is valid
        if check_file_exists "$link" "$file"; then
            file_valid_links=$((file_valid_links + 1))
        else
            # Only report broken internal links (not external or anchors)
            if [[ ! "$link" == http* ]] && [[ ! "$link" == "#"* ]]; then
                if [ "$file_broken_links" -eq 0 ]; then
                    echo -e "${RED}✗ Broken links in: ${file#$PROJECT_ROOT/}${NC}"
                fi
                echo -e "  ${RED}→ [$link_text]($link)${NC}"
                file_broken_links=$((file_broken_links + 1))
            else
                file_valid_links=$((file_valid_links + 1))
            fi
        fi
    done <<< "$links"

    # Update global counters
    total_links=$((total_links + file_total_links))
    broken_links=$((broken_links + file_broken_links))
    valid_links=$((valid_links + file_valid_links))

    # Print success message if no broken links
    if [ "$file_broken_links" -eq 0 ] && [ "$file_total_links" -gt 0 ]; then
        echo -e "${GREEN}✓ ${file#$PROJECT_ROOT/} (${file_total_links} links)${NC}"
    fi
}

# Validate each markdown file
echo -e "${YELLOW}Validating internal links...${NC}"
echo ""

for file in "${MD_FILES[@]}"; do
    total_files=$((total_files + 1))
    validate_file_links "$file"
done

# Print summary
echo ""
echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}                   SUMMARY${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""
echo -e "Total files scanned:    ${BLUE}${total_files}${NC}"
echo -e "Total links checked:    ${BLUE}${total_links}${NC}"
echo -e "Valid links:            ${GREEN}${valid_links}${NC}"
echo -e "Broken links:           ${RED}${broken_links}${NC}"
echo ""

if [ "$broken_links" -eq 0 ]; then
    echo -e "${GREEN}✓ All documentation links are valid!${NC}"
    echo ""
    exit 0
else
    echo -e "${RED}✗ Found ${broken_links} broken link(s)${NC}"
    echo -e "${YELLOW}Please fix the broken links above.${NC}"
    echo ""
    exit 1
fi
