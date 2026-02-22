#!/bin/bash

# ============================================================================
# License Table Verification Script
# ============================================================================

echo "🔍 Verifying licenses table..."
echo ""

# Try to query the table via curl
SUPABASE_URL="https://rirsxliydmstjqzgpkpk.supabase.co"
SUPABASE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpcnN4bGl5ZG1zdGpxemdwa3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMjA4NTcsImV4cCI6MjA4Njg5Njg1N30.nmVzIY3G-kHh_jeWGpeTDXM32RTW2RTUsHkBPCBzbCg"

echo "Checking if licenses table exists..."
response=$(curl -s -o /dev/null -w "%{http_code}" \
  "${SUPABASE_URL}/rest/v1/licenses?select=code&limit=1" \
  -H "apikey: ${SUPABASE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_KEY}")

if [ "$response" = "200" ]; then
    echo "✅ SUCCESS! licenses table exists"
    echo ""
    echo "📊 Checking for test license code..."

    # Check for test license
    license_response=$(curl -s "${SUPABASE_URL}/rest/v1/licenses?select=code,is_active,user_id&code=eq.DADLEARN-E6HLL3YL" \
      -H "apikey: ${SUPABASE_KEY}" \
      -H "Authorization: Bearer ${SUPABASE_KEY}")

    if echo "$license_response" | grep -q "DADLEARN-E6HLL3YL"; then
        echo "✅ Test license found: DADLEARN-E6HLL3YL"
        echo ""
        echo "🎉 Setup complete! You can now activate your app."
        echo "   Activation code: DADLEARN-E6HLL3YL"
    else
        echo "⚠️  Test license not found. You may need to insert it."
        echo "   Run: ./test-license.sh"
    fi
elif [ "$response" = "404" ]; then
    echo "❌ FAIL: licenses table does not exist"
    echo ""
    echo "Please run the migration:"
    echo "   1. SQL is already in your clipboard"
    echo "   2. Go to: https://supabase.com/dashboard/project/rirsxliydmstjqzgpkpk/sql/new"
    echo "   3. Paste and run the SQL"
else
    echo "⚠️  Unexpected response: $response"
fi

echo ""
echo "================================"
