-- ====================================================================
-- Supabase Database Fix: UUID to TEXT Type Conversion (Auto-Cleanup)
-- ====================================================================
-- This script automatically drops ALL policies before attempting column changes
-- ====================================================================

-- ====================================================================
-- STEP 1: Disable RLS on all tables
-- ====================================================================

ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE word_progress DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats DISABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE licenses DISABLE ROW LEVEL SECURITY;

-- ====================================================================
-- STEP 2: Drop ALL foreign key constraints
-- ====================================================================

ALTER TABLE word_progress DROP CONSTRAINT IF EXISTS word_progress_user_id_fkey;
ALTER TABLE user_stats DROP CONSTRAINT IF EXISTS user_stats_user_id_fkey;
ALTER TABLE app_settings DROP CONSTRAINT IF EXISTS app_settings_user_id_fkey;
ALTER TABLE licenses DROP CONSTRAINT IF EXISTS licenses_user_id_fkey;

-- ====================================================================
-- STEP 3: Drop ALL RLS policies (using DO block to find and drop all)
-- ====================================================================

DO $$
DECLARE
    policy_record RECORD;
BEGIN
    -- Drop all policies on users table
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'users'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON users', policy_record.policyname);
    END LOOP;

    -- Drop all policies on word_progress table
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'word_progress'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON word_progress', policy_record.policyname);
    END LOOP;

    -- Drop all policies on user_stats table
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'user_stats'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_stats', policy_record.policyname);
    END LOOP;

    -- Drop all policies on app_settings table
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'app_settings'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON app_settings', policy_record.policyname);
    END LOOP;

    -- Drop all policies on licenses table
    FOR policy_record IN
        SELECT policyname FROM pg_policies WHERE tablename = 'licenses'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON licenses', policy_record.policyname);
    END LOOP;
END $$;

-- ====================================================================
-- STEP 4: Convert column types (parent table first, then child tables)
-- ====================================================================

-- Primary table (MUST BE FIRST)
ALTER TABLE users ALTER COLUMN id TYPE TEXT USING id::TEXT;

-- Child tables
ALTER TABLE word_progress ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
ALTER TABLE user_stats ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
ALTER TABLE app_settings ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
ALTER TABLE licenses ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- ====================================================================
-- STEP 5: Rebuild foreign key constraints
-- ====================================================================

ALTER TABLE word_progress
ADD CONSTRAINT word_progress_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE user_stats
ADD CONSTRAINT user_stats_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE app_settings
ADD CONSTRAINT app_settings_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE licenses
ADD CONSTRAINT licenses_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- ====================================================================
-- STEP 6: Re-enable RLS
-- ====================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE word_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- STEP 7: Rebuild RLS policies
-- ====================================================================

-- Users table policies
CREATE POLICY "用户可以查看自己的信息" ON users FOR SELECT USING (auth.uid()::TEXT = id);
CREATE POLICY "用户可以插入自己的信息" ON users FOR INSERT WITH CHECK (auth.uid()::TEXT = id);
CREATE POLICY "用户可以更新自己的信息" ON users FOR UPDATE USING (auth.uid()::TEXT = id);
CREATE POLICY "所有人可以查看用户信息" ON users FOR SELECT USING (true);

-- Word progress policies
CREATE POLICY "用户可以查看自己的单词进度" ON word_progress FOR SELECT USING (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以插入自己的单词进度" ON word_progress FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以更新自己的单词进度" ON word_progress FOR UPDATE USING (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以删除自己的单词进度" ON word_progress FOR DELETE USING (auth.uid()::TEXT = user_id);

-- User stats policies
CREATE POLICY "用户可以查看自己的统计" ON user_stats FOR SELECT USING (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以插入自己的统计" ON user_stats FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以更新自己的统计" ON user_stats FOR UPDATE USING (auth.uid()::TEXT = user_id);

-- App settings policies
CREATE POLICY "用户可以查看自己的设置" ON app_settings FOR SELECT USING (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以插入自己的设置" ON app_settings FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以更新自己的设置" ON app_settings FOR UPDATE USING (auth.uid()::TEXT = user_id);

-- Licenses policies
CREATE POLICY "用户可以查看自己的激活记录" ON licenses FOR SELECT USING (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以插入激活记录" ON licenses FOR INSERT WITH CHECK (auth.uid()::TEXT = user_id);
CREATE POLICY "用户可以更新激活记录" ON licenses FOR UPDATE USING (auth.uid()::TEXT = user_id);

-- ====================================================================
-- VERIFICATION
-- ====================================================================

SELECT 'COLUMN TYPES AFTER FIX:' AS info;
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_name IN ('word_progress', 'user_stats', 'app_settings', 'licenses', 'users')
    AND column_name IN ('user_id', 'id')
ORDER BY table_name, column_name;

SELECT '' AS separator;
SELECT 'FOREIGN KEYS AFTER FIX:' AS info;
SELECT conname, conrelid::regclass, confrelid::regclass
FROM pg_constraint
WHERE conrelid::regclass IN ('word_progress', 'user_stats', 'app_settings', 'licenses')
    AND contype = 'f'
ORDER BY conrelid::regclass;
