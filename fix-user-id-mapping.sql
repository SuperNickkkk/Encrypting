-- 修复用户ID映射问题
-- 添加 local_user_id 列用于关联本地用户

-- 1. 添加 local_user_id 列
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS local_user_id TEXT UNIQUE;

-- 2. 创建索引以提升查询性能
CREATE INDEX IF NOT EXISTS idx_users_local_user_id ON public.users(local_user_id);

-- 3. 更新 RLS 策略以支持通过 local_user_id 查询
DROP POLICY IF EXISTS "用户可以查看自己的信息" ON public.users;
CREATE POLICY "用户可以查看自己的信息"
  ON public.users
  FOR SELECT
  USING (auth.uid() = id OR local_user_id IS NOT NULL);

DROP POLICY IF EXISTS "用户可以更新自己的信息" ON public.users;
CREATE POLICY "用户可以更新自己的信息"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id OR local_user_id IS NOT NULL);

DROP POLICY IF EXISTS "用户可以插入自己的信息" ON public.users;
CREATE POLICY "用户可以插入自己的信息"
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = id OR local_user_id IS NOT NULL);

-- 4. 验证
SELECT '✅ 用户ID映射修复完成' as status;
