/**
 * 用户状态指示器
 * 显示当前用户和同步状态
 */

'use client'

import { useEffect, useState } from 'react'
import { getCurrentUser, type SimpleUser } from '@/lib/simple-auth'

export function UserStatusIndicator() {
  const [user, setUser] = useState<SimpleUser | null>(null)
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline'>('synced')

  useEffect(() => {
    // 检查是否在浏览器环境
    if (typeof window === 'undefined') {
      return
    }

    // 获取当前用户
    const currentUser = getCurrentUser()
    setUser(currentUser)

    // 监听存储变化
    const handleStorageChange = () => {
      const updatedUser = getCurrentUser()
      setUser(updatedUser)
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  if (!user) return null

  return (
    <div className="fixed top-4 right-4 bg-white rounded-lg shadow-lg px-4 py-2 flex items-center gap-3 z-50">
      {/* 用户头像 */}
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
        {user.username.charAt(0)}
      </div>

      {/* 用户信息 */}
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-gray-800">{user.username}</span>
        <span className="text-xs text-gray-500 flex items-center gap-1">
          {syncStatus === 'synced' && (
            <>
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              已同步
            </>
          )}
          {syncStatus === 'syncing' && (
            <>
              <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
              同步中
            </>
          )}
          {syncStatus === 'offline' && (
            <>
              <span className="w-2 h-2 rounded-full bg-gray-400"></span>
              离线模式
            </>
          )}
        </span>
      </div>
    </div>
  )
}
