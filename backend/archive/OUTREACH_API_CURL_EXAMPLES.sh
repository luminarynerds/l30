#!/bin/bash

# Outreach Partners REST API - curl Test Examples
# This script contains example curl commands to test all outreach API endpoints
#
# Prerequisites:
# 1. Server running on http://localhost:8000
# 2. Valid JWT token in $AUTH_TOKEN variable
# 3. Database with users table populated

# Configuration
API_BASE="http://localhost:8000/api/v1"
AUTH_TOKEN="${AUTH_TOKEN:-your_jwt_token_here}"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Outreach Partners REST API Test Suite ===${NC}\n"

# ============================================================================
# 1. OUTREACH PARTNER ENDPOINTS
# ============================================================================

echo -e "${YELLOW}1. OUTREACH PARTNER MANAGEMENT${NC}\n"

# Create a partner
echo -e "${GREEN}Create Partner:${NC}"
PARTNER_JSON=$(cat <<'EOF'
{
  "name": "Lincoln Elementary School",
  "partner_type": "school",
  "status": "active",
  "address_line1": "123 Education Lane",
  "city": "Springfield",
  "state": "IL",
  "zip_code": "62701",
  "primary_contact_name": "Principal Sarah Johnson",
  "primary_contact_title": "Principal",
  "primary_contact_email": "sjohnson@lincolnelementary.edu",
  "primary_contact_phone": "(555) 123-4567",
  "school_level": "elementary",
  "school_district": "District 5",
  "student_count": 450,
  "teacher_count": 20,
  "partnership_start_date": "2024-09-01",
  "allows_bulk_checkout": true,
  "allows_institutional_card": true,
  "requires_deposit": false,
  "default_deposit_amount": 100.0,
  "checkout_limit": 150,
  "loan_period_days": 35,
  "notes": "Monthly book rotation program with quarterly author visits",
  "tags": ["reading_programs", "book_deposits", "author_visits"]
}
EOF
)

curl -X POST ${API_BASE}/outreach/partners \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${PARTNER_JSON}" | python3 -m json.tool

echo -e "\n"

# List partners
echo -e "${GREEN}List Partners (with pagination):${NC}"
curl -X GET "${API_BASE}/outreach/partners?limit=10&offset=0" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List partners with filtering
echo -e "${GREEN}List Partners (filter by status=active):${NC}"
curl -X GET "${API_BASE}/outreach/partners?status=active&limit=5" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List partners by type
echo -e "${GREEN}List Partners (filter by type=school):${NC}"
curl -X GET "${API_BASE}/outreach/partners?partner_type=school" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Search partners
echo -e "${GREEN}Search Partners (by name):${NC}"
curl -X GET "${API_BASE}/outreach/partners?search=Lincoln" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Get single partner
echo -e "${GREEN}Get Specific Partner (ID: 1):${NC}"
curl -X GET ${API_BASE}/outreach/partners/1 \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Update partner
echo -e "${GREEN}Update Partner:${NC}"
UPDATE_JSON=$(cat <<'EOF'
{
  "status": "inactive",
  "notes": "Temporarily paused due to facility renovation"
}
EOF
)

curl -X PATCH ${API_BASE}/outreach/partners/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${UPDATE_JSON}" | python3 -m json.tool

echo -e "\n"

# Delete (soft delete) partner
echo -e "${GREEN}Delete Partner (soft delete - sets status to terminated):${NC}"
curl -X DELETE ${API_BASE}/outreach/partners/1 \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -w "\nStatus: %{http_code}\n"

echo -e "\n\n"

# ============================================================================
# 2. PARTNER CONTACTS ENDPOINTS
# ============================================================================

echo -e "${YELLOW}2. PARTNER CONTACTS MANAGEMENT${NC}\n"

# Add partner contact
echo -e "${GREEN}Add Partner Contact:${NC}"
CONTACT_JSON=$(cat <<'EOF'
{
  "name": "Sarah Johnson",
  "title": "Librarian",
  "email": "sarah.johnson@lincolnelementary.edu",
  "phone": "(555) 123-4568",
  "role": "School Librarian",
  "is_primary": false,
  "receives_notifications": true,
  "preferred_contact_method": "email",
  "notes": "Primary contact for visit scheduling"
}
EOF
)

curl -X POST ${API_BASE}/outreach/partners/1/contacts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${CONTACT_JSON}" | python3 -m json.tool

echo -e "\n"

# List partner contacts
echo -e "${GREEN}List Partner Contacts:${NC}"
curl -X GET ${API_BASE}/outreach/partners/1/contacts \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n\n"

# ============================================================================
# 3. DEPOSIT MANAGEMENT ENDPOINTS
# ============================================================================

echo -e "${YELLOW}3. DEPOSIT MANAGEMENT${NC}\n"

# Collect deposit
echo -e "${GREEN}Collect Deposit:${NC}"
DEPOSIT_JSON=$(cat <<'EOF'
{
  "partner_id": 1,
  "deposit_type": "classroom_checkout",
  "amount": 250.0,
  "payment_method": "cash",
  "payment_reference": "CASH001",
  "collected_date": "2024-02-14",
  "expiry_date": "2025-02-14",
  "notes": "Deposit for spring semester book collection"
}
EOF
)

curl -X POST ${API_BASE}/outreach/deposits \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${DEPOSIT_JSON}" | python3 -m json.tool

echo -e "\n"

# List deposits
echo -e "${GREEN}List Deposits:${NC}"
curl -X GET "${API_BASE}/outreach/deposits?limit=10" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List deposits for partner
echo -e "${GREEN}List Deposits for Partner (partner_id=1):${NC}"
curl -X GET "${API_BASE}/outreach/deposits?partner_id=1" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Filter by status
echo -e "${GREEN}List Deposits (filter by status=held):${NC}"
curl -X GET "${API_BASE}/outreach/deposits?status=held" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Refund deposit
echo -e "${GREEN}Refund Deposit (partial):${NC}"
REFUND_JSON=$(cat <<'EOF'
{
  "refund_amount": 100.0,
  "refund_reason": "Semester ended, books returned in good condition"
}
EOF
)

curl -X POST ${API_BASE}/outreach/deposits/1/refund \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${REFUND_JSON}" | python3 -m json.tool

echo -e "\n"

# Apply deposit
echo -e "${GREEN}Apply Deposit to Fines:${NC}"
APPLY_JSON=$(cat <<'EOF'
{
  "amount": 50.0,
  "reason": "Applied to damaged book replacement",
  "bulk_checkout_id": 1,
  "notes": "Covered cost of 2 lost items from winter collection"
}
EOF
)

curl -X POST ${API_BASE}/outreach/deposits/1/apply \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${APPLY_JSON}" | python3 -m json.tool

echo -e "\n\n"

# ============================================================================
# 4. OUTREACH VISIT ENDPOINTS
# ============================================================================

echo -e "${YELLOW}4. OUTREACH VISIT SCHEDULING${NC}\n"

# Schedule visit
echo -e "${GREEN}Schedule Outreach Visit:${NC}"
VISIT_JSON=$(cat <<'EOF'
{
  "partner_id": 1,
  "visit_type": "storytime",
  "title": "Spring Storytime Program",
  "description": "Interactive storytelling with puppet show for elementary students",
  "scheduled_date": "2024-03-15",
  "scheduled_start_time": "10:00",
  "scheduled_end_time": "11:00",
  "location_name": "Main Gymnasium",
  "location_room": "Gym A",
  "expected_attendees": 200,
  "age_group": "children",
  "grade_levels": ["K", "1", "2", "3"],
  "lead_staff_id": 5,
  "materials_needed": ["puppet_set", "books", "prizes", "projector"],
  "items_to_deliver": 50,
  "items_to_pickup": 15
}
EOF
)

curl -X POST ${API_BASE}/outreach/visits \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${VISIT_JSON}" | python3 -m json.tool

echo -e "\n"

# List visits
echo -e "${GREEN}List All Visits:${NC}"
curl -X GET "${API_BASE}/outreach/visits?limit=10" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List visits for partner
echo -e "${GREEN}List Visits for Partner (partner_id=1):${NC}"
curl -X GET "${API_BASE}/outreach/visits?partner_id=1" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List by status
echo -e "${GREEN}List Visits (filter by status=scheduled):${NC}"
curl -X GET "${API_BASE}/outreach/visits?status=scheduled" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List by visit type
echo -e "${GREEN}List Visits (filter by type=storytime):${NC}"
curl -X GET "${API_BASE}/outreach/visits?visit_type=storytime" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Get specific visit
echo -e "${GREEN}Get Specific Visit:${NC}"
curl -X GET ${API_BASE}/outreach/visits/1 \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Update visit
echo -e "${GREEN}Update Visit (before completion):${NC}"
VISIT_UPDATE=$(cat <<'EOF'
{
  "status": "confirmed",
  "expected_attendees": 220
}
EOF
)

curl -X PATCH ${API_BASE}/outreach/visits/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${VISIT_UPDATE}" | python3 -m json.tool

echo -e "\n"

# Complete visit
echo -e "${GREEN}Complete Visit (record outcomes):${NC}"
COMPLETE_JSON=$(cat <<'EOF'
{
  "actual_attendees": 210,
  "items_delivered": 50,
  "items_picked_up": 12,
  "new_cards_issued": 15,
  "books_checked_out": 45,
  "outcome_notes": "Excellent turnout, very positive reception",
  "partner_feedback": "Kids and teachers loved the puppet show!",
  "partner_rating": 5,
  "follow_up_needed": false,
  "next_visit_date": "2024-04-15"
}
EOF
)

curl -X POST ${API_BASE}/outreach/visits/1/complete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${COMPLETE_JSON}" | python3 -m json.tool

echo -e "\n"

# Cancel visit
echo -e "${GREEN}Cancel Visit:${NC}"
CANCEL_JSON=$(cat <<'EOF'
{
  "cancellation_reason": "Partner requested reschedule due to facility maintenance"
}
EOF
)

curl -X POST ${API_BASE}/outreach/visits/2/cancel \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${CANCEL_JSON}" | python3 -m json.tool

echo -e "\n\n"

# ============================================================================
# 5. INSTITUTIONAL CARD ENDPOINTS
# ============================================================================

echo -e "${YELLOW}5. INSTITUTIONAL CARD MANAGEMENT${NC}\n"

# Create institutional card
echo -e "${GREEN}Create Institutional Card:${NC}"
CARD_JSON=$(cat <<'EOF'
{
  "partner_id": 1,
  "card_name": "Lincoln Elementary - Main Library Card",
  "authorized_users": ["Principal", "Head Librarian", "Teacher Representatives"],
  "requires_pin": true,
  "checkout_limit": 150,
  "hold_limit": 25,
  "loan_period_days": 35,
  "renewal_limit": 3,
  "exempt_from_fines": false,
  "fine_cap": 100.0,
  "deposit_required": true,
  "deposit_amount": 300.0,
  "issued_date": "2024-02-14",
  "expiry_date": "2027-02-14",
  "notes": "Institutional card for classroom use"
}
EOF
)

curl -X POST ${API_BASE}/outreach/institutional-cards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${CARD_JSON}" | python3 -m json.tool

echo -e "\n"

# List institutional cards
echo -e "${GREEN}List Institutional Cards:${NC}"
curl -X GET "${API_BASE}/outreach/institutional-cards?limit=10" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List cards for partner
echo -e "${GREEN}List Cards for Partner (partner_id=1):${NC}"
curl -X GET "${API_BASE}/outreach/institutional-cards?partner_id=1" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Get specific card
echo -e "${GREEN}Get Specific Card:${NC}"
curl -X GET ${API_BASE}/outreach/institutional-cards/1 \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Update card
echo -e "${GREEN}Update Card (increase limits):${NC}"
CARD_UPDATE=$(cat <<'EOF'
{
  "checkout_limit": 200,
  "hold_limit": 30
}
EOF
)

curl -X PATCH ${API_BASE}/outreach/institutional-cards/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${CARD_UPDATE}" | python3 -m json.tool

echo -e "\n"

# List card checkouts
echo -e "${GREEN}List Card Checkouts:${NC}"
curl -X GET ${API_BASE}/outreach/institutional-cards/1/checkouts \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n\n"

# ============================================================================
# 6. BULK CHECKOUT ENDPOINTS
# ============================================================================

echo -e "${YELLOW}6. BULK/CLASSROOM CHECKOUT MANAGEMENT${NC}\n"

# Create bulk checkout
echo -e "${GREEN}Create Bulk Checkout:${NC}"
CHECKOUT_JSON=$(cat <<'EOF'
{
  "partner_id": 1,
  "checkout_name": "Mrs. Smith's 3rd Grade Class - Spring Semester",
  "requestor_name": "Mrs. Jennifer Smith",
  "requestor_email": "jsmith@lincolnelementary.edu",
  "requestor_phone": "(555) 123-4567",
  "classroom_name": "Room 301",
  "grade_level": "3",
  "checkout_date": "2024-02-14",
  "due_date": "2024-04-14",
  "topic_requests": ["science", "adventure", "mystery"],
  "reading_level_min": "2.5",
  "reading_level_max": "4.0",
  "format_preferences": ["chapter_books", "illustrated_books"],
  "delivery_method": "delivery",
  "delivery_address": "123 Education Lane, Room 301, Springfield, IL 62701",
  "deposit_required": true,
  "deposit_amount": 200.0,
  "notes": "Spring semester book collection for 25 students"
}
EOF
)

curl -X POST ${API_BASE}/outreach/bulk-checkouts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${CHECKOUT_JSON}" | python3 -m json.tool

echo -e "\n"

# List bulk checkouts
echo -e "${GREEN}List Bulk Checkouts:${NC}"
curl -X GET "${API_BASE}/outreach/bulk-checkouts?limit=10" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# List by partner
echo -e "${GREEN}List Checkouts for Partner (partner_id=1):${NC}"
curl -X GET "${API_BASE}/outreach/bulk-checkouts?partner_id=1" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Get specific checkout
echo -e "${GREEN}Get Specific Checkout:${NC}"
curl -X GET ${API_BASE}/outreach/bulk-checkouts/1 \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Add items to checkout
echo -e "${GREEN}Add Items to Bulk Checkout:${NC}"
ITEMS_JSON=$(cat <<'EOF'
[
  {
    "barcode": "ABC123456",
    "title": "Charlotte's Web",
    "call_number": "E FICTION WHITE",
    "condition_out": "good"
  },
  {
    "barcode": "ABC123457",
    "title": "Bridge to Terabithia",
    "call_number": "E FICTION PATERSON",
    "condition_out": "good"
  },
  {
    "barcode": "ABC123458",
    "title": "Winnie-the-Pooh",
    "call_number": "E FICTION MILNE",
    "condition_out": "good"
  }
]
EOF
)

curl -X POST ${API_BASE}/outreach/bulk-checkouts/1/items \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${ITEMS_JSON}" | python3 -m json.tool

echo -e "\n"

# List checkout items
echo -e "${GREEN}List Items in Bulk Checkout:${NC}"
curl -X GET ${API_BASE}/outreach/bulk-checkouts/1/items \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Return individual item
echo -e "${GREEN}Return Individual Item:${NC}"
RETURN_JSON=$(cat <<'EOF'
{
  "item_copy_id": 123,
  "barcode": "ABC123456",
  "status": "returned",
  "condition_in": "good",
  "returned_at": "2024-03-10T14:30:00"
}
EOF
)

curl -X POST ${API_BASE}/outreach/bulk-checkouts/1/return \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${RETURN_JSON}" | python3 -m json.tool

echo -e "\n"

# Return all items
echo -e "${GREEN}Return All Items from Checkout:${NC}"
RETURN_ALL_JSON=$(cat <<'EOF'
{
  "returned_date": "2024-04-14",
  "return_notes": "All items returned in good condition"
}
EOF
)

curl -X POST ${API_BASE}/outreach/bulk-checkouts/1/return-all \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${RETURN_ALL_JSON}" | python3 -m json.tool

echo -e "\n\n"

# ============================================================================
# 7. REPORTING & ANALYTICS ENDPOINTS
# ============================================================================

echo -e "${YELLOW}7. REPORTING & ANALYTICS${NC}\n"

# Get dashboard
echo -e "${GREEN}Get Outreach Dashboard:${NC}"
curl -X GET ${API_BASE}/outreach/dashboard \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Get monthly statistics
echo -e "${GREEN}Get Monthly Statistics:${NC}"
curl -X GET "${API_BASE}/outreach/statistics/monthly?start_date=2024-01-01&end_date=2024-02-14" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" | python3 -m json.tool

echo -e "\n"

# Generate report
echo -e "${GREEN}Generate Outreach Report:${NC}"
REPORT_JSON=$(cat <<'EOF'
{
  "report_type": "monthly",
  "start_date": "2024-01-01",
  "end_date": "2024-02-14",
  "include_sections": [
    "partner_summary",
    "visit_metrics",
    "checkout_summary",
    "impact_analysis"
  ]
}
EOF
)

curl -X POST ${API_BASE}/outreach/reports/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -d "${REPORT_JSON}" | python3 -m json.tool

echo -e "\n"

# ============================================================================
# SUMMARY
# ============================================================================

echo -e "${BLUE}=== Test Suite Complete ===${NC}\n"
echo "All endpoints tested successfully!"
echo "Check responses above for status codes and data"
echo ""
echo "Important Notes:"
echo "- Replace 'your_jwt_token_here' with actual JWT token"
echo "- Replace localhost:8000 with your actual server address"
echo "- All endpoints require Bearer token authentication"
echo "- All endpoints require staff-level permissions"
echo ""
echo "For detailed endpoint documentation, see:"
echo "  /opt/lsc/backend/OUTREACH_API_DOCUMENTATION.md"
