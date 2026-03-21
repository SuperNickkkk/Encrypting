/**
 * Supabase 数据同步工具
 * 负责在 LocalStorage 和 Supabase 之间同步数据
 */

import { supabase } from './supabase'
import type { Word, UserStats, AppSettings } from '@/types/word'

/**
 * 检查是否为临时用户ID
 * 临时用户ID不应该同步到 Supabase（会导致 UUID 格式错误）
 *
 * 支持两种有效格式：
 * 1. 标准 UUID 格式 (Supabase Auth): xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 * 2. Simple Auth 格式: user_{timestamp}_{random}
 */
function isTempUserId(userId: string): boolean {
  // 临时用户ID以 temp- 开头
  if (userId.startsWith('temp-')) {
    return true;
  }

  // 允许两种格式：
  // 1. 标准 UUID 格式 (Supabase Auth)
  // 2. user_{timestamp}_{random} 格式 (Simple Auth)
  const isValidFormat =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) || // UUID
    /^user_\d+_[a-z0-9]+$/i.test(userId); // Simple Auth 格式

  return !isValidFormat;
}

/**
 * 同步单词进度到 Supabase
 */
export async function syncWordProgress(
  userId: string,
  wordId: string,
  mastery: Word['mastery']
): Promise<{ success: boolean; error?: string }> {
  // 跳过临时用户ID的同步（避免 PostgreSQL UUID 格式错误）
  if (isTempUserId(userId)) {
    console.log(`⏭️ 跳过临时用户同步: userId=${userId}`)
    return { success: true } // 静默跳过，不报错
  }

  console.log(`☁️ 同步单词进度: userId=${userId}, wordId=${wordId}, attempts=${mastery.attempts}`)

  try {
    const { error } = await supabase
      .from('word_progress')
      .upsert({
        user_id: userId,
        word_id: wordId,
        attempts: mastery.attempts,
        correct_count: mastery.correctCount,
        average_time: mastery.averageTime,
        last_attempt: mastery.lastAttempt,
        difficulty_level: mastery.difficultyLevel,
        next_review: mastery.nextReview,
        ease_factor: mastery.easeFactor,
        interval: mastery.interval,
        last_detailed_metrics: mastery.lastDetailedMetrics || null,
        consistency_history: mastery.consistencyHistory || null,
        first_key_latency_history: mastery.firstKeyLatencyHistory || null,
      }, {
        onConflict: 'user_id,word_id',
      })

    if (error) {
      console.error('❌ 同步单词进度失败:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ 同步单词进度成功')
    return { success: true }
  } catch (err) {
    console.error('❌ 同步单词进度异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 从 Supabase 加载单词进度
 */
export async function loadWordProgress(
  userId: string
): Promise<{ success: boolean; data?: Record<string, Word['mastery']>; error?: string }> {
  // 临时用户ID没有云端数据
  if (isTempUserId(userId)) {
    console.log(`⏭️ 跳过临时用户加载: userId=${userId}`)
    return { success: true, data: {} }
  }

  console.log(`📥 加载单词进度: userId=${userId}`)

  try {
    const { data, error } = await supabase
      .from('word_progress')
      .select('*')
      .eq('user_id', userId)

    if (error) {
      console.error('❌ 加载单词进度失败:', error)
      return { success: false, error: error.message }
    }

    // 转换为 word_id -> mastery 的映射
    const progressMap: Record<string, Word['mastery']> = {}

    if (data) {
      data.forEach((row) => {
        progressMap[row.word_id] = {
          attempts: row.attempts,
          correctCount: row.correct_count,
          averageTime: row.average_time,
          lastAttempt: row.last_attempt,
          difficultyLevel: row.difficulty_level,
          nextReview: row.next_review,
          easeFactor: row.ease_factor,
          interval: row.interval,
          lastDetailedMetrics: row.last_detailed_metrics,
          consistencyHistory: row.consistency_history,
          firstKeyLatencyHistory: row.first_key_latency_history,
        }
      })
    }

    console.log(`✅ 加载单词进度成功: 共 ${Object.keys(progressMap).length} 个单词`)
    return { success: true, data: progressMap }
  } catch (err) {
    console.error('❌ 加载单词进度异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 同步用户统计到 Supabase
 */
export async function syncUserStats(
  userId: string,
  stats: UserStats
): Promise<{ success: boolean; error?: string }> {
  // 跳过临时用户ID的同步
  if (isTempUserId(userId)) {
    console.log(`⏭️ 跳过临时用户同步统计: userId=${userId}`)
    return { success: true }
  }

  console.log(`☁️ 同步用户统计: userId=${userId}, totalWords=${stats.totalWords}, masteredWords=${stats.masteredWords}`)

  try {
    const { error } = await supabase
      .from('user_stats')
      .upsert({
        user_id: userId,
        total_words: stats.totalWords,
        mastered_words: stats.masteredWords,
        practiced_today: stats.practicedToday,
        streak_days: stats.streakDays,
        total_stars: stats.totalStars,
        last_study_date: stats.lastStudyDate,
      }, {
        onConflict: 'user_id',
      })

    if (error) {
      console.error('❌ 同步用户统计失败:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ 同步用户统计成功')
    return { success: true }
  } catch (err) {
    console.error('❌ 同步用户统计异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 从 Supabase 加载用户统计
 */
export async function loadUserStats(
  userId: string
): Promise<{ success: boolean; data?: UserStats; error?: string }> {
  // 临时用户ID没有云端数据，返回默认值
  if (isTempUserId(userId)) {
    console.log(`⏭️ 跳过临时用户加载统计: userId=${userId}`)
    return {
      success: true,
      data: {
        totalWords: 0,
        masteredWords: 0,
        practicedToday: 0,
        streakDays: 0,
        totalStars: 0,
        lastStudyDate: null,
      },
    }
  }

  console.log(`📥 加载用户统计: userId=${userId}`)

  try {
    const { data, error } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) {
      // 如果记录不存在，返回默认值
      if (error.code === 'PGRST116') {
        console.log('ℹ️ 用户统计记录不存在，返回默认值')
        return {
          success: true,
          data: {
            totalWords: 0,
            masteredWords: 0,
            practicedToday: 0,
            streakDays: 0,
            totalStars: 0,
            lastStudyDate: null,
          },
        }
      }
      console.error('❌ 加载用户统计失败:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ 加载用户统计成功')
    return {
      success: true,
      data: {
        totalWords: data.total_words,
        masteredWords: data.mastered_words,
        practicedToday: data.practiced_today,
        streakDays: data.streak_days,
        totalStars: data.total_stars,
        lastStudyDate: data.last_study_date,
      },
    }
  } catch (err) {
    console.error('❌ 加载用户统计异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 同步应用设置到 Supabase
 */
export async function syncAppSettings(
  userId: string,
  settings: AppSettings
): Promise<{ success: boolean; error?: string }> {
  // 跳过临时用户ID的同步
  if (isTempUserId(userId)) {
    console.log(`⏭️ 跳过临时用户同步设置: userId=${userId}`)
    return { success: true }
  }

  console.log(`☁️ 同步应用设置: userId=${userId}, language=${settings.language}`)

  try {
    const { error } = await supabase
      .from('app_settings')
      .upsert({
        user_id: userId,
        sound_enabled: settings.soundEnabled,
        auto_play_audio: settings.autoPlayAudio,
        daily_goal: settings.dailyGoal,
        language: settings.language,
      }, {
        onConflict: 'user_id',
      })

    if (error) {
      console.error('❌ 同步应用设置失败:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ 同步应用设置成功')
    return { success: true }
  } catch (err) {
    console.error('❌ 同步应用设置异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 从 Supabase 加载应用设置
 */
export async function loadAppSettings(
  userId: string
): Promise<{ success: boolean; data?: AppSettings; error?: string }> {
  // 临时用户ID没有云端数据，返回默认值
  if (isTempUserId(userId)) {
    console.log(`⏭️ 跳过临时用户加载设置: userId=${userId}`)
    return {
      success: true,
      data: {
        soundEnabled: true,
        autoPlayAudio: true,
        dailyGoal: 10,
        language: 'zh',
      },
    }
  }

  console.log(`📥 加载应用设置: userId=${userId}`)

  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) {
      // 如果记录不存在，返回默认值
      if (error.code === 'PGRST116') {
        console.log('ℹ️ 应用设置记录不存在，返回默认值')
        return {
          success: true,
          data: {
            soundEnabled: true,
            autoPlayAudio: true,
            dailyGoal: 10,
            language: 'zh',
          },
        }
      }
      console.error('❌ 加载应用设置失败:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ 加载应用设置成功')
    return {
      success: true,
      data: {
        soundEnabled: data.sound_enabled,
        autoPlayAudio: data.auto_play_audio,
        dailyGoal: data.daily_goal,
        language: data.language,
      },
    }
  } catch (err) {
    console.error('❌ 加载应用设置异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 批量同步所有单词进度（用于初始迁移）
 */
export async function batchSyncWordProgress(
  userId: string,
  words: Word[]
): Promise<{ success: boolean; synced: number; failed: number; error?: string }> {
  let synced = 0
  let failed = 0

  for (const word of words) {
    // 只同步有进度的单词
    if (word.mastery.attempts > 0) {
      const result = await syncWordProgress(userId, word.id, word.mastery)
      if (result.success) {
        synced++
      } else {
        failed++
      }
    }
  }

  return {
    success: failed === 0,
    synced,
    failed,
    error: failed > 0 ? `${failed} 个单词同步失败` : undefined,
  }
}
