/**
 * 扩展的 Supabase 数据同步工具
 * 支持会话记录、错误详情和完整历史数据的同步
 */

import { supabase } from './supabase'
import type {
  PracticeSession,
  TypingError,
  DailyLearningStats,
  WordFullHistory,
  PracticeRecord,
  SessionSyncRequest,
  SessionSyncResponse,
} from '@/types/extended-data'

// ============================================================================
// 练习会话同步
// ============================================================================

/**
 * 同步完整的练习会话到 Supabase
 */
export async function syncPracticeSession(
  session: PracticeSession
): Promise<SessionSyncResponse> {
  try {
    const { data, error } = await supabase
      .from('practice_sessions')
      .insert({
        user_id: session.userId,
        start_time: session.startTime,
        end_time: session.endTime,
        duration_seconds: session.durationSeconds,
        words_practiced: session.wordsPracticed,
        words_correct: session.wordsCorrect,
        words_incorrect: session.wordsIncorrect,
        total_attempts: session.totalAttempts,
        average_time: session.averageTime,
        accuracy_rate: session.accuracyRate,
        consistency_score: session.consistencyScore,
        practice_mode: session.practiceMode,
        category_id: session.categoryId,
        session_summary: session.sessionSummary,
      })
      .select()
      .single()

    if (error) {
      console.error('同步练习会话失败:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ 练习会话同步成功:', data.id)
    return { success: true, sessionId: data.id }
  } catch (err) {
    console.error('同步练习会话异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 加载用户的练习会话历史
 */
export async function loadPracticeSessions(
  userId: string,
  limit: number = 50,
  offset: number = 0
): Promise<{ success: boolean; data?: PracticeSession[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('practice_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('start_time', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      console.error('加载练习会话失败:', error)
      return { success: false, error: error.message }
    }

    const sessions: PracticeSession[] = data.map((row) => ({
      id: row.id,
      userId: row.user_id,
      startTime: row.start_time,
      endTime: row.end_time,
      durationSeconds: row.duration_seconds,
      wordsPracticed: row.words_practiced,
      wordsCorrect: row.words_correct,
      wordsIncorrect: row.words_incorrect,
      totalAttempts: row.total_attempts,
      averageTime: row.average_time,
      accuracyRate: row.accuracy_rate,
      consistencyScore: row.consistency_score,
      practiceMode: row.practice_mode,
      categoryId: row.category_id,
      sessionSummary: row.session_summary,
      createdAt: row.created_at,
    }))

    return { success: true, data: sessions }
  } catch (err) {
    console.error('加载练习会话异常:', err)
    return { success: false, error: String(err) }
  }
}

// ============================================================================
// 错误详情同步
// ============================================================================

/**
 * 批量同步打字错误到 Supabase
 */
export async function syncTypingErrors(
  errors: TypingError[]
): Promise<{ success: boolean; count?: number; error?: string }> {
  if (errors.length === 0) {
    return { success: true, count: 0 }
  }

  try {
    const { data, error } = await supabase
      .from('typing_errors')
      .insert(
        errors.map((err) => ({
          user_id: err.userId,
          word_id: err.wordId,
          session_id: err.sessionId,
          error_position: err.errorPosition,
          expected_char: err.expectedChar,
          actual_char: err.actualChar,
          word_text: err.wordText,
          user_input: err.userInput,
          error_type: err.errorType,
          error_timestamp: err.errorTimestamp,
          time_since_start: err.timeSinceStart,
        }))
      )

    if (error) {
      console.error('同步打字错误失败:', error)
      return { success: false, error: error.message }
    }

    console.log(`✅ 同步了 ${errors.length} 个错误记录`)
    return { success: true, count: errors.length }
  } catch (err) {
    console.error('同步打字错误异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 加载单词的错误历史
 */
export async function loadWordErrors(
  userId: string,
  wordId: string,
  limit: number = 100
): Promise<{ success: boolean; data?: TypingError[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('typing_errors')
      .select('*')
      .eq('user_id', userId)
      .eq('word_id', wordId)
      .order('error_timestamp', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('加载错误历史失败:', error)
      return { success: false, error: error.message }
    }

    const typingErrors: TypingError[] = data.map((row) => ({
      id: row.id,
      userId: row.user_id,
      wordId: row.word_id,
      sessionId: row.session_id,
      errorPosition: row.error_position,
      expectedChar: row.expected_char,
      actualChar: row.actual_char,
      wordText: row.word_text,
      userInput: row.user_input,
      errorType: row.error_type,
      errorTimestamp: row.error_timestamp,
      timeSinceStart: row.time_since_start,
      createdAt: row.created_at,
    }))

    return { success: true, data: typingErrors }
  } catch (err) {
    console.error('加载错误历史异常:', err)
    return { success: false, error: String(err) }
  }
}

// ============================================================================
// 完整历史记录同步
// ============================================================================

/**
 * 更新单词的完整历史记录
 */
export async function updateWordFullHistory(
  userId: string,
  wordId: string,
  newRecord: PracticeRecord
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. 获取现有历史
    const { data: existing, error: fetchError } = await supabase
      .from('word_progress')
      .select('full_history')
      .eq('user_id', userId)
      .eq('word_id', wordId)
      .single()

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('获取历史记录失败:', fetchError)
      return { success: false, error: fetchError.message }
    }

    // 2. 添加新记录
    const fullHistory = existing?.full_history || []
    fullHistory.push(newRecord)

    // 3. 更新数据库
    const { error: updateError } = await supabase
      .from('word_progress')
      .update({ full_history: fullHistory })
      .eq('user_id', userId)
      .eq('word_id', wordId)

    if (updateError) {
      console.error('更新历史记录失败:', updateError)
      return { success: false, error: updateError.message }
    }

    return { success: true }
  } catch (err) {
    console.error('更新历史记录异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 加载单词的完整历史记录
 */
export async function loadWordFullHistory(
  userId: string,
  wordId: string
): Promise<{ success: boolean; data?: WordFullHistory; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('word_progress')
      .select('full_history')
      .eq('user_id', userId)
      .eq('word_id', wordId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // 记录不存在，返回空历史
        return {
          success: true,
          data: {
            wordId,
            records: [],
            totalPractices: 0,
            totalCorrect: 0,
            totalIncorrect: 0,
            averageAccuracy: 0,
            accuracyTrend: [],
            speedTrend: [],
            consistencyTrend: [],
            firstPractice: new Date().toISOString(),
            lastPractice: new Date().toISOString(),
          },
        }
      }
      console.error('加载完整历史失败:', error)
      return { success: false, error: error.message }
    }

    const records: PracticeRecord[] = data.full_history || []

    // 计算聚合统计
    const totalPractices = records.length
    const totalCorrect = records.filter((r) => r.isCorrect).length
    const totalIncorrect = totalPractices - totalCorrect
    const averageAccuracy = totalPractices > 0 ? totalCorrect / totalPractices : 0

    // 计算趋势（最近20次）
    const recentRecords = records.slice(-20)
    const accuracyTrend = recentRecords.map((r) => (r.isCorrect ? 1 : 0))
    const speedTrend = recentRecords.map((r) => r.responseTime)
    const consistencyTrend = recentRecords.map((r) => r.detailedMetrics.consistency)

    const history: WordFullHistory = {
      wordId,
      records,
      totalPractices,
      totalCorrect,
      totalIncorrect,
      averageAccuracy,
      accuracyTrend,
      speedTrend,
      consistencyTrend,
      firstPractice: records[0]?.timestamp || new Date().toISOString(),
      lastPractice: records[records.length - 1]?.timestamp || new Date().toISOString(),
    }

    return { success: true, data: history }
  } catch (err) {
    console.error('加载完整历史异常:', err)
    return { success: false, error: String(err) }
  }
}

// ============================================================================
// 每日统计同步
// ============================================================================

/**
 * 更新每日学习统计
 */
export async function updateDailyStats(
  userId: string,
  date: string,
  stats: Partial<DailyLearningStats>
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('update_daily_stats', {
      p_user_id: userId,
      p_date: date,
      p_words_practiced: stats.wordsPracticed || 0,
      p_words_correct: stats.wordsCorrect || 0,
      p_practice_time: stats.totalPracticeTime || 0,
      p_avg_accuracy: stats.avgAccuracy || 0,
      p_avg_consistency: stats.avgConsistency || 0,
    })

    if (error) {
      console.error('更新每日统计失败:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err) {
    console.error('更新每日统计异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 加载每日统计（指定日期范围）
 */
export async function loadDailyStats(
  userId: string,
  startDate: string,
  endDate: string
): Promise<{ success: boolean; data?: DailyLearningStats[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('learning_stats_daily')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (error) {
      console.error('加载每日统计失败:', error)
      return { success: false, error: error.message }
    }

    const stats: DailyLearningStats[] = data.map((row) => ({
      id: row.id,
      userId: row.user_id,
      date: row.date,
      sessionsCount: row.sessions_count,
      wordsPracticed: row.words_practiced,
      wordsCorrect: row.words_correct,
      totalPracticeTime: row.total_practice_time,
      avgAccuracy: row.avg_accuracy,
      avgConsistency: row.avg_consistency,
      avgResponseTime: row.avg_response_time,
      newWordsLearned: row.new_words_learned,
      wordsMastered: row.words_mastered,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return { success: true, data: stats }
  } catch (err) {
    console.error('加载每日统计异常:', err)
    return { success: false, error: String(err) }
  }
}

// ============================================================================
// 综合同步函数
// ============================================================================

/**
 * 同步完整的练习会话（包括会话、错误和历史记录）
 */
export async function syncCompleteSession(
  request: SessionSyncRequest
): Promise<SessionSyncResponse> {
  try {
    // 1. 同步会话
    const sessionResult = await syncPracticeSession(request.session)
    if (!sessionResult.success) {
      return sessionResult
    }

    const sessionId = sessionResult.sessionId!

    // 2. 同步错误（如果有）
    if (request.errors.length > 0) {
      // 将 sessionId 添加到每个错误记录
      const errorsWithSession = request.errors.map((err) => ({
        ...err,
        sessionId,
      }))

      const errorsResult = await syncTypingErrors(errorsWithSession)
      if (!errorsResult.success) {
        console.warn('错误记录同步失败，但会话已保存')
      }
    }

    // 3. 更新每日统计
    const today = new Date().toISOString().split('T')[0]
    await updateDailyStats(request.session.userId, today, {
      wordsPracticed: request.session.wordsPracticed,
      wordsCorrect: request.session.wordsCorrect,
      totalPracticeTime: request.session.durationSeconds,
      avgAccuracy: request.session.accuracyRate,
      avgConsistency: request.session.consistencyScore,
    })

    console.log('✅ 完整会话同步成功')
    return {
      success: true,
      sessionId,
      errorCount: request.errors.length,
    }
  } catch (err) {
    console.error('同步完整会话异常:', err)
    return { success: false, error: String(err) }
  }
}
