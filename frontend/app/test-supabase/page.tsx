/**
 * Supabase 集成测试页面
 * 访问 /test-supabase 来测试数据库连接和迁移功能
 */

'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { migrateToSupabase, needsMigration } from '@/lib/migrate-to-supabase'
import { getCurrentUser, createUser } from '@/lib/simple-auth'

export default function TestSupabasePage() {
  const [status, setStatus] = useState<string>('准备就绪')
  const [logs, setLogs] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const addLog = (message: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`])
  }

  // 测试 1: 数据库连接
  const testConnection = async () => {
    setLoading(true)
    setStatus('测试连接中...')
    addLog('开始测试数据库连接')

    try {
      const start = Date.now()
      const { data, error } = await supabase.from('users').select('count').limit(1)
      const latency = Date.now() - start

      if (error) {
        addLog(`❌ 连接失败: ${error.message}`)
        setStatus('连接失败')
      } else {
        addLog(`✅ 连接成功！延迟: ${latency}ms`)
        setStatus('连接成功')
      }
    } catch (err) {
      addLog(`❌ 连接异常: ${err}`)
      setStatus('连接异常')
    } finally {
      setLoading(false)
    }
  }

  // 测试 2: 创建测试用户
  const testCreateUser = async () => {
    setLoading(true)
    setStatus('创建用户中...')
    addLog('开始创建测试用户')

    try {
      const result = await createUser('测试用户', 'male', 7)

      if (result.success && result.user) {
        addLog(`✅ 用户创建成功！`)
        addLog(`   ID: ${result.user.id}`)
        addLog(`   用户名: ${result.user.username}`)
        setStatus('用户创建成功')
      } else {
        addLog(`❌ 用户创建失败: ${result.error}`)
        setStatus('用户创建失败')
      }
    } catch (err) {
      addLog(`❌ 创建用户异常: ${err}`)
      setStatus('创建用户异常')
    } finally {
      setLoading(false)
    }
  }

  // 测试 3: 检查当前用户
  const testGetCurrentUser = () => {
    addLog('检查当前用户')
    const user = getCurrentUser()

    if (user) {
      addLog(`✅ 当前用户: ${user.username} (${user.id})`)
      setStatus('已登录')
    } else {
      addLog(`📭 没有当前用户`)
      setStatus('未登录')
    }
  }

  // 测试 4: 数据迁移
  const testMigration = async () => {
    setLoading(true)
    setStatus('迁移中...')
    addLog('开始数据迁移')

    try {
      if (!needsMigration()) {
        addLog('ℹ️  不需要迁移（已迁移或无数据）')
        setStatus('无需迁移')
        setLoading(false)
        return
      }

      const result = await migrateToSupabase()

      if (result.success) {
        addLog(`✅ 迁移成功！`)
        if (result.details) {
          addLog(`   用户 ID: ${result.details.userId}`)
          addLog(`   单词同步: ${result.details.wordsSynced} 成功`)
          if (result.details.wordsFailed && result.details.wordsFailed > 0) {
            addLog(`   ⚠️  ${result.details.wordsFailed} 个单词同步失败`)
          }
        }
        setStatus('迁移成功')
      } else {
        addLog(`❌ 迁移失败: ${result.message}`)
        setStatus('迁移失败')
      }
    } catch (err) {
      addLog(`❌ 迁移异常: ${err}`)
      setStatus('迁移异常')
    } finally {
      setLoading(false)
    }
  }

  // 测试 5: 查询数据库表
  const testQueryTables = async () => {
    setLoading(true)
    setStatus('查询表中...')
    addLog('查询数据库表')

    try {
      // 查询用户表
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, username')
        .limit(5)

      if (usersError) {
        addLog(`❌ 查询用户表失败: ${usersError.message}`)
      } else {
        addLog(`✅ 用户表: ${users?.length || 0} 条记录`)
        users?.forEach((u) => addLog(`   - ${u.username} (${u.id.substring(0, 8)}...)`)
        )
      }

      // 查询单词进度表
      const { data: progress, error: progressError } = await supabase
        .from('word_progress')
        .select('word_id, attempts, correct_count')
        .limit(5)

      if (progressError) {
        addLog(`❌ 查询单词进度表失败: ${progressError.message}`)
      } else {
        addLog(`✅ 单词进度表: ${progress?.length || 0} 条记录`)
        progress?.forEach((p) =>
          addLog(`   - ${p.word_id}: ${p.correct_count}/${p.attempts}`)
        )
      }

      setStatus('查询完成')
    } catch (err) {
      addLog(`❌ 查询异常: ${err}`)
      setStatus('查询异常')
    } finally {
      setLoading(false)
    }
  }

  // 清空日志
  const clearLogs = () => {
    setLogs([])
    setStatus('准备就绪')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Supabase 集成测试</h1>
        <p className="text-gray-600 mb-8">测试数据库连接、用户创建和数据迁移功能</p>

        {/* 状态显示 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold mb-1">当前状态</h2>
              <p className="text-2xl font-bold text-blue-600">{status}</p>
            </div>
            {loading && (
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            )}
          </div>
        </div>

        {/* 测试按钮 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">测试功能</h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={testConnection}
              disabled={loading}
              className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              1. 测试连接
            </button>

            <button
              onClick={testCreateUser}
              disabled={loading}
              className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              2. 创建测试用户
            </button>

            <button
              onClick={testGetCurrentUser}
              disabled={loading}
              className="bg-purple-500 hover:bg-purple-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              3. 检查当前用户
            </button>

            <button
              onClick={testMigration}
              disabled={loading}
              className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              4. 执行数据迁移
            </button>

            <button
              onClick={testQueryTables}
              disabled={loading}
              className="bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              5. 查询数据库表
            </button>

            <button
              onClick={clearLogs}
              disabled={loading}
              className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              清空日志
            </button>
          </div>
        </div>

        {/* 日志显示 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">执行日志</h2>
          <div className="bg-gray-900 text-green-400 font-mono text-sm p-4 rounded-lg h-96 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-gray-500">等待执行测试...</p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="mb-1">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>

        {/* 说明 */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">💡 使用说明</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• 按顺序执行测试：连接 → 创建用户 → 检查用户 → 迁移数据 → 查询表</li>
            <li>• 如果已有 LocalStorage 数据，可以直接执行"数据迁移"</li>
            <li>• 迁移完成后，数据会同步到 Supabase，可以跨设备访问</li>
            <li>• 查看详细日志可以了解每个操作的执行情况</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
