/**
 * Supabase 初始化组件
 * 负责在应用启动时：
 * 1. 检查是否需要数据迁移
 * 2. 自动执行迁移
 * 3. 初始化用户会话
 */

'use client'

import { useEffect, useState } from 'react'
import { autoMigrate } from '@/lib/migrate-to-supabase'
import { getOrCreateDefaultUser } from '@/lib/simple-auth'

export function SupabaseInitializer() {
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function initialize() {
      try {
        console.log('🚀 初始化 Supabase...')

        // 1. 自动迁移旧数据（如果需要）
        await autoMigrate()

        // 2. 确保有用户（如果没有则创建默认用户）
        await getOrCreateDefaultUser()

        console.log('✅ Supabase 初始化完成')
        setInitialized(true)
      } catch (err) {
        console.error('❌ Supabase 初始化失败:', err)
        setError(String(err))
        // 即使失败也标记为已初始化，允许应用继续运行（降级到纯本地模式）
        setInitialized(true)
      }
    }

    initialize()
  }, [])

  // 不显示任何 UI，静默初始化
  if (error) {
    console.warn('⚠️  Supabase 初始化失败，应用将以本地模式运行:', error)
  }

  return null
}
