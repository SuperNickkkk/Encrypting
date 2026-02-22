#!/bin/bash

# ============================================================================
# Test License Setup Script
# ============================================================================
# This script inserts a test license code for development
# ============================================================================

set -e

echo "🧪 Test License Code Setup"
echo "==========================="
echo ""
echo "This will insert a test activation code for development:"
echo "  Code: DADLEARN-E6HLL3YL"
echo ""
echo "Choose an option:"
echo "1) Open Supabase Dashboard SQL Editor"
echo "2) Show SQL to copy"
echo ""

read -p "Enter option (1 or 2): " choice

if [ "$choice" = "1" ]; then
    echo ""
    echo "✅ Opening Supabase Dashboard SQL Editor..."

    # Read the SQL file
    SQL_CONTENT=$(cat test-license.sql)

    # Try to copy to clipboard (macOS)
    if command -v pbcopy &> /dev/null; then
        echo "$SQL_CONTENT" | pbcopy
        echo "✓ SQL copied to clipboard!"
    fi

    # Open the dashboard
    open "https://supabase.com/dashboard/project/rirsxliydmstjqzgpkpk/sql/new"

    echo ""
    echo "📖 Paste the SQL in the editor and click Run!"

elif [ "$choice" = "2" ]; then
    echo ""
    echo "===== COPY THE SQL BELOW ====="
    cat test-license.sql
    echo "===== END OF SQL ====="
    echo ""
fi

echo ""
echo "==========================="
echo "After inserting the test license:"
echo "1. Restart your dev server: cd frontend && npm run dev"
echo "2. Use activation code: DADLEARN-E6HLL3YL"
echo "==========================="
