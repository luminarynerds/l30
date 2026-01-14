#!/bin/bash

echo "Testing Acquisition and Board Modules"
echo "======================================"

# Test Board endpoints
echo "\n1. Testing Board Members endpoint..."
RESULT=$(curl -s http://localhost:8081/api/v1/board/members)
if echo $RESULT | jq -e 'type == "array"' > /dev/null 2>&1; then
    echo "   ✓ Board members endpoint working"
else
    echo "   ✗ Board members endpoint failed"
    echo $RESULT
fi

echo "\n2. Testing Board Meetings endpoint..."
RESULT=$(curl -s http://localhost:8081/api/v1/board/meetings)
if echo $RESULT | jq -e 'type == "array"' > /dev/null 2>&1; then
    echo "   ✓ Board meetings endpoint working"
else
    echo "   ✗ Board meetings endpoint failed"
    echo $RESULT
fi

echo "\n3. Testing Board Documents endpoint..."
RESULT=$(curl -s http://localhost:8081/api/v1/board/documents)
if echo $RESULT | jq -e 'type == "array"' > /dev/null 2>&1; then
    echo "   ✓ Board documents endpoint working"
else
    echo "   ✗ Board documents endpoint failed"
    echo $RESULT
fi

echo "\n4. Checking database tables..."
docker compose exec -T database psql -U lsc -d lsc_library -c "SELECT COUNT(*) as board_members FROM board_members;" 2>/dev/null | grep -E '[0-9]+' | head -1
docker compose exec -T database psql -U lsc -d lsc_library -c "SELECT COUNT(*) as funds FROM funds;" 2>/dev/null | grep -E '[0-9]+' | head -1
docker compose exec -T database psql -U lsc -d lsc_library -c "SELECT COUNT(*) as vendors FROM vendors;" 2>/dev/null | grep -E '[0-9]+' | head -1
docker compose exec -T database psql -U lsc -d lsc_library -c "SELECT COUNT(*) as purchase_orders FROM purchase_orders;" 2>/dev/null | grep -E '[0-9]+' | head -1

echo "\n5. Verifying purchase_order_items notes column..."
NOTES_COL=$(docker compose exec -T database psql -U lsc -d lsc_library -c "\d purchase_order_items" 2>/dev/null | grep -c "notes")
if [ $NOTES_COL -gt 0 ]; then
    echo "   ✓ Notes column exists in purchase_order_items"
else
    echo "   ✗ Notes column missing from purchase_order_items"
fi

echo "\n6. Checking backend models..."
if grep -q "notes = Column(Text)" backend/app/models/acquisition.py; then
    echo "   ✓ Notes field exists in PurchaseOrderItem model"
else
    echo "   ✗ Notes field missing from PurchaseOrderItem model"
fi

echo "\n7. Checking acquisition schemas..."
if grep -q "notes: str | None = None" backend/app/schemas/acquisition.py; then
    echo "   ✓ Notes field exists in POItemBase schema"
else
    echo "   ✗ Notes field missing from POItemBase schema"
fi

echo "\n8. Checking board schemas file..."
if [ -f "backend/app/schemas/board.py" ]; then
    echo "   ✓ Board schemas file exists"
    SCHEMA_COUNT=$(grep -c "class Board" backend/app/schemas/board.py)
    echo "   Found $SCHEMA_COUNT board schema classes"
else
    echo "   ✗ Board schemas file missing"
fi

echo "\n9. Checking board API imports..."
if grep -q "from ...schemas.board import" backend/app/api/v1/board.py; then
    echo "   ✓ Board API uses schemas from schemas.board"
else
    echo "   ✗ Board API not using schemas.board"
fi

echo "\n======================================"
echo "Test complete!"
