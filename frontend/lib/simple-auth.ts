/**
 * 简化的用户管理工具
 * 用于在没有完整认证系统的情况下管理用户
 *
 * 注意：这是临时方案，生产环境应使用 Supabase Auth
 */

import { supabase } from './supabase'

export interface SimpleUser {
  id: string
  username: string
  gender?: 'male' | 'female' | 'other'
  age?: number
  createdAt: string
}

const CURRENT_USER_KEY = 'eng-typing-current-user'

/**
 * 创建新用户（存储到 Supabase）
 */
export async function createUser(
  username: string,
  gender?: 'male' | 'female' | 'other',
  age?: number
): Promise<{ success: boolean; user?: SimpleUser; error?: string }> {
  try {
    // 在 Supabase 中创建用户记录
    const { data, error } = await supabase
      .from('users')
      .insert({
        username,
        gender: gender || null,
        age: age || null,
      })
      .select()
      .single()

    if (error) {
      console.error('创建用户失败:', error)
      return { success: false, error: error.message }
    }

    const user: SimpleUser = {
      id: data.id,
      username: data.username,
      gender: data.gender || undefined,
      age: data.age || undefined,
      createdAt: data.created_at,
    }

    // 同时创建用户统计和设置记录
    await supabase.from('user_stats').insert({ user_id: user.id })
    await supabase.from('app_settings').insert({ user_id: user.id })

    // 保存到 LocalStorage
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))

    return { success: true, user }
  } catch (err) {
    console.error('创建用户异常:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * 获取当前用户
 */
export function getCurrentUser(): SimpleUser | null {
  try {
    const userJson = localStorage.getItem(CURRENT_USER_KEY)
    if (!userJson) return null
    return JSON.parse(userJson)
  } catch (err) {
    console.error('获取当前用户失败:', err)
    return null
  }
}

/**
 * 设置当前用户
 */
export function setCurrentUser(user: SimpleUser): void {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
}

/**
 * 退出登录
 */
export function logout(): void {
  localStorage.removeItem(CURRENT_USER_KEY)
}

/**
 * 检查用户是否已登录
 */
export function isLoggedIn(): boolean {
  return getCurrentUser() !== null
}

/**
 * 获取或创建默认用户
 * 如果没有用户，自动创建一个默认用户
 */
export async function getOrCreateDefaultUser(): Promise<SimpleUser> {
  // 先检查 LocalStorage
  let user = getCurrentUser()
  if (user) return user

  // 创建默认用户
  console.log('🆕 首次使用，创建默认用户...')
  const result = await createUser('小朋友', undefined, 6)

  if (result.success && result.user) {
    console.log('✅ 默认用户创建成功:', result.user.id)
    return result.user
  }

  // 如果创建失败，返回一个临时用户（仅本地）
  console.warn('⚠️  创建用户失败，使用临时本地用户')
  const tempUser: SimpleUser = {
    id: 'temp-' + Date.now(),
    username: '临时用户',
    createdAt: new Date().toISOString(),
  }
  setCurrentUser(tempUser)
  return tempUser
}
