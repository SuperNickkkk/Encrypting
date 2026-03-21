/**
 * LocalStorage 到 Supabase 数据迁移工具
 *
 * 使用方法：
 * 1. 在浏览器控制台运行此脚本
 * 2. 或在应用启动时自动检测并迁移
 */

import { supabase } from './supabase'
import { createUser, setCurrentUser } from './simple-auth'
import { batchSyncWordProgress, syncUserStats, syncAppSettings } from './supabase-sync'
import type { Word, UserStats, AppSettings } from '@/types/word'

interface LocalStorageData {
  words: Word[]
  userStats: UserStats
  settings: AppSettings
}

/**
 * 从 LocalStorage 读取现有数据
 */
function loadLocalStorageData(): LocalStorageData | null {
  try {
    const progressData = localStorage.getItem('eng-typing-progress')
    if (!progressData) {
      console.log('📭 LocalStorage 中没有数据')
      return null
    }

    const parsed = JSON.parse(progressData)
    return {
      words: parsed.state?.words || [],
      userStats: parsed.state?.userStats || {
        totalWords: 0,
        masteredWords: 0,
        practicedToday: 0,
        streakDays: 0,
        totalStars: 0,
        lastStudyDate: null,
      },
      settings: parsed.state?.settings || {
        soundEnabled: true,
        autoPlayAudio: true,
        dailyGoal: 10,
        language: 'zh',
      },
    }
  } catch (err) {
    console.error('❌ 读取 LocalStorage 数据失败:', err)
    return null
  }
}

/**
 * 执行数据迁移
 */
export async function migrateToSupabase(): Promise<{
  success: boolean
  message: string
  details?: {
    userId?: string
    wordsSynced?: number
    wordsFailed?: number
  }
}> {
  console.log('🚀 开始数据迁移...')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

  // 1. 检查是否已经迁移过
  const existingUser = localStorage.getItem('eng-typing-current-user')
  if (existingUser) {
    console.log('✅ 数据已迁移，跳过')
    return {
      success: true,
      message: '数据已经迁移过了',
    }
  }

  // 2. 读取 LocalStorage 数据
  console.log('📖 读取 LocalStorage 数据...')
  const localData = loadLocalStorageData()

  if (!localData) {
    console.log('📭 没有需要迁移的数据')
    return {
      success: true,
      message: '没有需要迁移的数据',
    }
  }

  // 统计有进度的单词数量
  const wordsWithProgress = localData.words.filter((w) => w.mastery.attempts > 0)
  console.log(`📊 发现 ${wordsWithProgress.length} 个有学习进度的单词`)

  if (wordsWithProgress.length === 0) {
    console.log('📭 没有学习进度，跳过迁移')
    return {
      success: true,
      message: '没有学习进度需要迁移',
    }
  }

  try {
    // 3. 创建用户
    console.log('👤 创建用户账号...')
    const userResult = await createUser('小朋友', undefined, 6)

    if (!userResult.success || !userResult.user) {
      throw new Error('创建用户失败: ' + userResult.error)
    }

    const userId = userResult.user.id
    console.log(`✅ 用户创建成功: ${userId}`)

    // 4. 迁移单词进度
    console.log(`📚 迁移 ${wordsWithProgress.length} 个单词的学习进度...`)
    const progressResult = await batchSyncWordProgress(userId, wordsWithProgress)

    console.log(`✅ 单词进度迁移完成: ${progressResult.synced} 成功, ${progressResult.failed} 失败`)

    // 5. 迁移用户统计
    console.log('📊 迁移用户统计...')
    const statsResult = await syncUserStats(userId, localData.userStats)

    if (statsResult.success) {
      console.log('✅ 用户统计迁移成功')
    } else {
      console.warn('⚠️  用户统计迁移失败:', statsResult.error)
    }

    // 6. 迁移应用设置
    console.log('⚙️  迁移应用设置...')
    const settingsResult = await syncAppSettings(userId, localData.settings)

    if (settingsResult.success) {
      console.log('✅ 应用设置迁移成功')
    } else {
      console.warn('⚠️  应用设置迁移失败:', settingsResult.error)
    }

    // 7. 标记迁移完成
    localStorage.setItem('eng-typing-migration-completed', new Date().toISOString())

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('🎉 数据迁移完成！')
    console.log(`📊 统计:`)
    console.log(`   - 用户 ID: ${userId}`)
    console.log(`   - 单词进度: ${progressResult.synced}/${wordsWithProgress.length}`)
    console.log(`   - 用户统计: ${statsResult.success ? '✅' : '❌'}`)
    console.log(`   - 应用设置: ${settingsResult.success ? '✅' : '❌'}`)
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

    return {
      success: true,
      message: '数据迁移成功！',
      details: {
        userId,
        wordsSynced: progressResult.synced,
        wordsFailed: progressResult.failed,
      },
    }
  } catch (err) {
    console.error('❌ 数据迁移失败:', err)
    return {
      success: false,
      message: '数据迁移失败: ' + String(err),
    }
  }
}

/**
 * 检查是否需要迁移
 */
export function needsMigration(): boolean {
  // 如果已经有用户，说明已迁移
  const hasUser = localStorage.getItem('eng-typing-current-user')
  if (hasUser) return false

  // 如果有旧数据，需要迁移
  const hasOldData = localStorage.getItem('eng-typing-progress')
  return !!hasOldData
}

/**
 * 自动迁移（在应用启动时调用）
 */
export async function autoMigrate(): Promise<void> {
  if (needsMigration()) {
    console.log('🔄 检测到旧数据，开始自动迁移...')
    const result = await migrateToSupabase()
    if (result.success) {
      console.log('✅ 自动迁移成功')
    } else {
      console.error('❌ 自动迁移失败:', result.message)
    }
  }
}
