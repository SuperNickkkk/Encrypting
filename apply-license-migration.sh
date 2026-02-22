#!/bin/bash

# ============================================================================
# License Table Migration Script
# ============================================================================
# This script helps you apply the licenses table schema to your Supabase database
# ============================================================================

set -e

echo "📋 License Table Migration Setup"
echo "================================"
echo ""
echo "Your Supabase project: https://rirsxliydmstjqzgpkpk.supabase.co"
echo ""
echo "This will create the 'licenses' table needed for license activation."
echo ""
echo "Choose an option:"
echo "1) Open Supabase Dashboard (Recommended - Easy)"
echo "2) Use Supabase CLI (Requires database password)"
echo ""
read -p "Enter option (1 or 2): " choice

if [ "$choice" = "1" ]; then
    echo ""
    echo "✅ Opening Supabase Dashboard SQL Editor..."
    echo ""
    echo "Steps to follow:"
    echo "1. Copy the SQL below (it's already in your clipboard)"
    echo "2. In the SQL Editor that opens, paste the SQL"
    echo "3. Click 'Run' to execute"
    echo ""

    # Read the SQL file
    SQL_CONTENT=$(cat supabase-license-schema.sql)

    # Try to copy to clipboard (macOS)
    if command -v pbcopy &> /dev/null; then
        echo "$SQL_CONTENT" | pbcopy
        echo "✓ SQL copied to clipboard!"
    fi

    # Open the dashboard
    open "https://supabase.com/dashboard/project/rirsxliydmstjqzgpkpk/sql/new"

    echo ""
    echo "📖 SQL has been copied to your clipboard."
    echo "Just paste it in the SQL Editor and click Run!"
    echo ""
    echo "Press Enter to see the SQL content..."
    read

    echo "===== COPY EVERYTHING BELOW ====="
    cat supabase-license-schema.sql
    echo "===== END OF SQL ====="
    echo ""

elif [ "$choice" = "2" ]; then
    echo ""
    echo "🔐 Using Supabase CLI..."
    echo ""
    echo "You'll need your database password."
    echo "Find it here: https://supabase.com/dashboard/project/rirsxliydmstjqzgpkpk/settings/database"
    echo ""

    # Try to link and apply migration
    read -p "Enter your database password: " db_password

    echo ""
    echo "Linking to Supabase project..."
    ./supabase link --project-ref rirsxliydmstjqzgpkpk --password "$db_password"

    echo ""
    echo "Applying migration..."
    ./supabase db push --schema public

    echo ""
    echo "✅ Migration applied!"
else
    echo "❌ Invalid option. Please run the script again."
    exit 1
fi

echo ""
echo "================================"
echo "Next steps:"
echo "1. Run the test license script: ./test-license.sh"
echo "2. Use activation code: DADLEARN-E6HLL3YL"
echo "================================"
