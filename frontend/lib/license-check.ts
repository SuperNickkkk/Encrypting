/**
 * License Check Utility
 * 用于检查用户激活状态的工具函数
 *
 * 通过环境变量 NEXT_PUBLIC_LICENSE_ENABLED 控制开关：
 * - 'true': 启用激活系统（生产环境）
 * - 其他值或未设置: 禁用激活系统（开发环境）
 */

import { supabase } from './supabase'

const LICENSE_ENABLED = process.env.NEXT_PUBLIC_LICENSE_ENABLED === 'true'

/**
 * 检查用户是否已激活
 * @param userId 用户ID
 * @returns 是否已激活
 */
export async function checkUserLicense(userId: string): Promise<{
  hasLicense: boolean
  licenseCode?: string
  activatedAt?: string
}> {
  if (!LICENSE_ENABLED) {
    return {
      hasLicense: true,
      licenseCode: 'DISABLED',
      activatedAt: new Date().toISOString(),
    }
  }

  try {
    const { data, error } = await supabase
      .from('licenses')
      .select('code, used_at')
      .eq('user_id', userId)
      .eq('is_active', true)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return { hasLicense: false }
      }
      throw error
    }

    return {
      hasLicense: true,
      licenseCode: data.code,
      activatedAt: data.used_at || undefined,
    }
  } catch (error) {
    console.error('检查激活状态失败:', error)
    return { hasLicense: false }
  }
}

/**
 * 验证激活码格式
 * @param code 激活码
 * @returns 是否有效
 */
export function validateLicenseFormat(code: string): boolean {
  // 格式: DADLEARN-XXXXXXXX (14位)
  const pattern = /^DADLEARN-[A-Z0-9]{8}$/
  return pattern.test(code.trim().toUpperCase())
}

/**
 * 格式化激活码（转大写，去空格）
 * @param code 激活码
 * @returns 格式化后的激活码
 */
export function formatLicenseCode(code: string): string {
  return code.trim().toUpperCase()
}

/**
 * 检查激活码是否可用（未使用且有效）
 * @param code 激活码
 * @returns 是否可用
 */
export async function checkLicenseAvailability(code: string): Promise<{
  available: boolean
  error?: string
}> {
  if (!LICENSE_ENABLED) {
    return { available: true }
  }

  try {
    const formattedCode = formatLicenseCode(code)

    if (!validateLicenseFormat(formattedCode)) {
      return {
        available: false,
        error: '激活码格式不正确',
      }
    }

    const { data, error } = await supabase
      .from('licenses')
      .select('id, user_id, is_active')
      .eq('code', formattedCode)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return {
          available: false,
          error: '激活码不存在',
        }
      }
      throw error
    }

    if (data.user_id) {
      return {
        available: false,
        error: '激活码已被使用',
      }
    }

    if (!data.is_active) {
      return {
        available: false,
        error: '激活码已失效',
      }
    }

    return { available: true }
  } catch (error) {
    console.error('检查激活码可用性失败:', error)
    return {
      available: false,
      error: '检查失败，请稍后重试',
    }
  }
}

/**
 * 从localStorage获取激活状态
 * @param userId 用户ID
 * @returns 是否已激活
 */
export function getLocalLicenseStatus(userId: string): boolean {
  if (!LICENSE_ENABLED) {
    return true
  }

  if (typeof window === 'undefined') return false

  try {
    const key = `license_${userId}`
    const status = localStorage.getItem(key)
    return status === 'activated'
  } catch {
    return false
  }
}

/**
 * 保存激活状态到localStorage
 * @param userId 用户ID
 * @param activated 是否已激活
 */
export function setLocalLicenseStatus(userId: string, activated: boolean): void {
  if (typeof window === 'undefined') return

  try {
    const key = `license_${userId}`
    if (activated) {
      localStorage.setItem(key, 'activated')
    } else {
      localStorage.removeItem(key)
    }
  } catch (error) {
    console.error('保存激活状态失败:', error)
  }
}
