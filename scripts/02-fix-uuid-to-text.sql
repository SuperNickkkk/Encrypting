-- ====================================================================
-- Supabase Database Fix: UUID to TEXT Type Conversion
-- ====================================================================
-- Purpose: Convert user_id and id columns from UUID to TEXT type
-- Issue: Application uses 'user_{timestamp}_{random}' format which is incompatible with UUID
--
-- IMPORTANT: Execute in sections, verify after each section
-- ====================================================================

-- ====================================================================
-- SECTION 1: DISABLE RLS AND DROP ALL POLICIES
-- ====================================================================
-- RLS policies block column type changes. We must disable RLS first.

PRINT 'Section 1: Disabling RLS on all tables...';

-- Disable RLS
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE word_progress DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats DISABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE licenses DISABLE ROW LEVEL SECURITY;

PRINT 'RLS disabled on all tables';

-- Drop existing policies (cleanup)
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Enable read access for all users" ON users;
DROP POLICY IF EXISTS "用户可以查看自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以插入自己的信息" ON users;
DROP POLICY IF EXISTS "用户可以更新自己的信息" ON users;
DROP POLICY IF EXISTS "所有人可以查看用户信息" ON users;
DROP POLICY IF EXISTS "用户可以查看自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以插入自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以更新自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "用户可以删除自己的单词进度" ON word_progress;
DROP POLICY IF EXISTS "Users can view their own word progress" ON word_progress;
DROP POLICY IF EXISTS "Users can insert their own word progress" ON word_progress;
DROP POLICY IF EXISTS "Users can update their own word progress" ON word_progress;
DROP POLICY IF EXISTS "Users can delete their own word progress" ON word_progress;
DROP POLICY IF EXISTS "Enable all for word_progress" ON word_progress;
DROP POLICY IF EXISTS "用户可以查看自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以插入自己的统计" ON user_stats;
DROP POLICY IF EXISTS "用户可以更新自己的统计" ON user_stats;
DROP POLICY IF EXISTS "Users can view their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can insert their own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can update their own stats" ON user_stats;
DROP POLICY IF EXISTS "Enable all for user_stats" ON user_stats;
DROP POLICY IF EXISTS "用户可以查看自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以插入自己的设置" ON app_settings;
DROP POLICY IF EXISTS "用户可以更新自己的设置" ON app_settings;
DROP POLICY IF EXISTS "Users can view their own settings" ON app_settings;
DROP POLICY IF EXISTS "Users can insert their own settings" ON app_settings;
DROP POLICY IF EXISTS "Users can update their own settings" ON app_settings;
DROP POLICY IF EXISTS "Enable all for app_settings" ON app_settings;
DROP POLICY IF EXISTS "用户可以查看自己的激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以插入激活码" ON licenses;
DROP POLICY IF EXISTS "用户可以更新激活码" ON licenses;
DROP POLICY IF EXISTS "Users can view their own licenses" ON licenses;
DROP POLICY IF EXISTS "Users can insert their own licenses" ON licenses;
DROP POLICY IF EXISTS "Users can update their own licenses" ON licenses;
DROP POLICY IF EXISTS "Enable all for licenses" ON licenses;

PRINT 'All existing policies dropped';

-- ====================================================================
-- SECTION 2: DROP ALL FOREIGN KEY CONSTRAINTS
-- ====================================================================
PRINT 'Section 2: Dropping foreign key constraints...';

ALTER TABLE word_progress DROP CONSTRAINT IF EXISTS word_progress_user_id_fkey;
ALTER TABLE user_stats DROP CONSTRAINT IF EXISTS user_stats_user_id_fkey;
ALTER TABLE app_settings DROP CONSTRAINT IF EXISTS app_settings_user_id_fkey;
ALTER TABLE licenses DROP CONSTRAINT IF EXISTS licenses_user_id_fkey;

PRINT 'Foreign key constraints dropped';

-- ====================================================================
-- SECTION 3: ALTER COLUMN TYPES (CORRECT ORDER: PARENT → CHILD)
-- ====================================================================
-- CRITICAL: Must modify users.id FIRST, then all user_id columns

PRINT 'Section 3: Converting column types from UUID to TEXT...';

-- Primary table (MUST BE FIRST)
ALTER TABLE users
ALTER COLUMN id TYPE TEXT USING id::TEXT;

PRINT '✓ users.id converted to TEXT';

-- Child tables
ALTER TABLE word_progress
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

PRINT '✓ word_progress.user_id converted to TEXT';

ALTER TABLE user_stats
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

PRINT '✓ user_stats.user_id converted to TEXT';

ALTER TABLE app_settings
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

PRINT '✓ app_settings.user_id converted to TEXT';

ALTER TABLE licenses
ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

PRINT '✓ licenses.user_id converted to TEXT';

PRINT 'All columns converted to TEXT type';

-- ====================================================================
-- SECTION 4: REBUILD FOREIGN KEY CONSTRAINTS
-- ====================================================================
PRINT 'Section 4: Rebuilding foreign key constraints...';

ALTER TABLE word_progress
ADD CONSTRAINT word_progress_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

PRINT '✓ word_progress foreign key created';

ALTER TABLE user_stats
ADD CONSTRAINT user_stats_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

PRINT '✓ user_stats foreign key created';

ALTER TABLE app_settings
ADD CONSTRAINT app_settings_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

PRINT '✓ app_settings foreign key created';

ALTER TABLE licenses
ADD CONSTRAINT licenses_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

PRINT '✓ licenses foreign key created';

PRINT 'All foreign key constraints rebuilt';

-- ====================================================================
-- SECTION 5: RE-ENABLE RLS
-- ====================================================================
PRINT 'Section 5: Re-enabling RLS...';

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE word_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses ENABLE ROW LEVEL SECURITY;

PRINT 'RLS re-enabled on all tables';

-- ====================================================================
-- SECTION 6: REBUILD RLS POLICIES (with TEXT type casting)
-- ====================================================================
PRINT 'Section 6: Creating RLS policies...';

-- Users table policies
CREATE POLICY "用户可以查看自己的信息" ON users
FOR SELECT USING (auth.uid()::TEXT = id);

CREATE POLICY "用户可以插入自己的信息" ON users
FOR INSERT WITH CHECK (auth.uid()::TEXT = id);

CREATE POLICY "用户可以更新自己的信息" ON users
FOR UPDATE USING (auth.uid()::TEXT = id);

CREATE POLICY "所有人可以查看用户信息" ON users
FOR SELECT USING (true);

-- Word progress policies
CREATE POLICY "用户可以查看自己的单词进度" ON word_progress
FOR SELECT USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的单词进度" ON word_progress
FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的单词进度" ON word_progress
FOR UPDATE USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以删除自己的单词进度" ON word_progress
FOR DELETE USING (auth.uid()::TEXT = user_id);

-- User stats policies
CREATE POLICY "用户可以查看自己的统计" ON user_stats
FOR SELECT USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的统计" ON user_stats
FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的统计" ON user_stats
FOR UPDATE USING (auth.uid()::TEXT = user_id);

-- App settings policies
CREATE POLICY "用户可以查看自己的设置" ON app_settings
FOR SELECT USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入自己的设置" ON app_settings
FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新自己的设置" ON app_settings
FOR UPDATE USING (auth.uid()::TEXT = user_id);

-- Licenses policies
CREATE POLICY "用户可以查看自己的激活码" ON licenses
FOR SELECT USING (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以插入激活码" ON licenses
FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);

CREATE POLICY "用户可以更新激活码" ON licenses
FOR UPDATE USING (auth.uid()::TEXT = user_id);

PRINT 'All RLS policies created';

-- ====================================================================
-- SECTION 7: VERIFICATION
-- ====================================================================
PRINT 'Section 7: Verification...';

-- Verify column types
SELECT
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

-- Verify foreign keys
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
    AND contype = 'f'
ORDER BY conrelid::regclass;

-- Verify RLS policies
SELECT
    schemaname,
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE tablename IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
ORDER BY tablename, policyname;

PRINT '====================================================================';
PRINT 'FIX COMPLETE!';
PRINT '====================================================================';
PRINT 'Expected results:';
PRINT '  - All id/user_id columns should have data_type = "text"';
PRINT '  - All 4 foreign key constraints should exist';
PRINT '  - All tables should have RLS policies';
PRINT '';
PRINT 'Next steps:';
PRINT '  1. Test the application at: http://43.129.207.178/english/';
PRINT '  2. Complete a word exercise';
PRINT '  3. Check browser console for sync logs';
PRINT '  4. Verify data in Supabase: SELECT * FROM word_progress LIMIT 5;';
PRINT '====================================================================';
