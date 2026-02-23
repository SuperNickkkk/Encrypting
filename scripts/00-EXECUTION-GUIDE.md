# Supabase Database Fix: UUID to TEXT Type Conversion

## Overview

This fix resolves the data synchronization issue between the application and Supabase cloud database. The application uses `user_{timestamp}_{random}` format for user IDs, which is incompatible with PostgreSQL's UUID type.

## Problem Summary

- **Error**: `foreign key constraint "licenses_user_id_fkey" cannot be implemented`
- **Cause**: Database columns are UUID type, but application sends TEXT format IDs
- **Root Cause**: Previous fix attempts failed because RLS (Row Level Security) blocks column type changes

## Solution

Disable RLS → Drop policies → Drop constraints → Convert columns (UUID→TEXT) → Rebuild constraints → Re-enable RLS → Rebuild policies

## Files Created

| File | Purpose |
|------|---------|
| `scripts/01-diagnose-current-state.sql` | Check current database state before making changes |
| `scripts/02-fix-uuid-to-text-clean.sql` | Main fix script (clean version, no special chars) |
| `scripts/03-verify-fix-clean.sql` | Verification script to confirm success |
| `scripts/00-EXECUTION-GUIDE.md` | This execution guide |

## Execution Steps

### Step 1: Diagnose Current State

1. Open Supabase SQL Editor: https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql
2. Open `scripts/01-diagnose-current-state.sql`
3. Copy and paste the entire script into SQL Editor
4. Click "Run" to execute
5. Review the results to understand current state

### Step 2: Execute Fix Script

1. In Supabase SQL Editor, open a new query tab
2. Open `scripts/02-fix-uuid-to-text-clean.sql`
3. Copy and paste the **entire script** into SQL Editor
4. Click "Run" to execute
5. Wait for completion (should show "Success" or similar message)
6. Review the output for any errors

### Step 3: Verify Success

1. In Supabase SQL Editor, open a new query tab
2. Open `scripts/03-verify-fix-clean.sql`
3. Copy and paste the **entire script** into SQL Editor
4. Click "Run" to execute
5. Verify all tests show "PASS" status

### Step 4: Test Application

1. Open the application: http://43.129.207.178/english/
2. Open browser DevTools Console (F12)
3. Complete a word exercise
4. Check console logs for:
   - `☁️ 同步单词进度: userId=user_xxx, wordId=xxx, attempts=1`
   - `✅ 同步单词进度成功`
5. Refresh the page
6. Verify learning data is preserved

### Step 5: Verify Database Data

Run in Supabase SQL Editor:

```sql
SELECT * FROM word_progress WHERE user_id LIKE 'user_%' ORDER BY created_at DESC LIMIT 10;
```

Expected: Should see rows with `user_id` in `user_xxx` format.

## Expected Results

### Column Types (TEST 1)
All should show `data_type = 'text'`:

| table_name | column_name | data_type | status |
|-----------|-------------|-----------|--------|
| users | id | text | PASS |
| word_progress | user_id | text | PASS |
| user_stats | user_id | text | PASS |
| app_settings | user_id | text | PASS |
| licenses | user_id | text | PASS |

### Foreign Keys (TEST 2)
Should show 4 constraints:

| constraint_name | table_name | referenced_table | status |
|----------------|------------|------------------|--------|
| word_progress_user_id_fkey | word_progress | users | PASS |
| user_stats_user_id_fkey | user_stats | users | PASS |
| app_settings_user_id_fkey | app_settings | users | PASS |
| licenses_user_id_fkey | licenses | users | PASS |

### RLS Status (TEST 3)
All tables should have `rls_enabled = true`:

| tablename | rls_enabled | status |
|-----------|-------------|--------|
| users | true | PASS |
| word_progress | true | PASS |
| user_stats | true | PASS |
| app_settings | true | PASS |
| licenses | true | PASS |

### RLS Policies (TEST 4)
Should show multiple policies per table (4 for users, 4 for word_progress, 3 for user_stats, 3 for app_settings, 3 for licenses)

## Troubleshooting

### Error: "must be owner of table users"

**Solution**: Ensure you are logged in as the database owner (not via API connection)

### Error: "permission denied for table xxx"

**Solution**: Check your Supabase permissions. You need admin access to modify schema.

### Error: "constraint already exists"

**Solution**: This is normal. The script uses `IF EXISTS` to handle this.

### Application still not syncing

1. Check browser console for errors
2. Verify Supabase URL and Anon Key in frontend code
3. Check Network tab in DevTools for failed requests
4. Verify user is authenticated in Supabase Auth

## Rollback Procedure

If the fix causes issues, run this in Supabase SQL Editor:

```sql
-- Drop foreign keys
ALTER TABLE word_progress DROP CONSTRAINT IF EXISTS word_progress_user_id_fkey;
ALTER TABLE user_stats DROP CONSTRAINT IF EXISTS user_stats_user_id_fkey;
ALTER TABLE app_settings DROP CONSTRAINT IF EXISTS app_settings_user_id_fkey;
ALTER TABLE licenses DROP CONSTRAINT IF EXISTS licenses_user_id_fkey;

-- Convert back to UUID
ALTER TABLE users ALTER COLUMN id TYPE UUID USING id::UUID;
ALTER TABLE word_progress ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
ALTER TABLE user_stats ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
ALTER TABLE app_settings ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
ALTER TABLE licenses ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

-- Rebuild foreign keys
ALTER TABLE word_progress ADD CONSTRAINT word_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE user_stats ADD CONSTRAINT user_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE app_settings ADD CONSTRAINT app_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE licenses ADD CONSTRAINT licenses_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);
```

## Technical Notes

### Why Previous Scripts Failed

1. **v1-v3**: Attempted to drop policies but may have missed policy names
2. **v4**: Used PL/pgSQL with syntax errors
3. **v5**: Did not disable RLS before attempting column type changes

### Critical Success Factors

1. **Disable RLS first**: RLS policies block DDL operations on protected columns
2. **Correct order**: Must change parent table (`users.id`) before child tables (`*.user_id`)
3. **Type casting**: Use `::TEXT` to convert UUID to TEXT safely
4. **Policy rebuild**: Rebuild policies with `auth.uid()::TEXT` to match new column type

### Data Safety

- The `USING` clause safely converts existing UUID values to TEXT
- Foreign key constraints ensure referential integrity
- RLS policies maintain security after conversion
- No data loss occurs during the conversion

## Contact

If you encounter issues not covered in this guide, check:

1. Supabase Dashboard logs: https://supabase.com/dashboard/project/YOUR_PROJECT_ID/logs
2. Browser DevTools Console for application errors
3. Network tab in DevTools for API request failures
