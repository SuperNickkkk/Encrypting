/**
 * License Restore API
 * 通过卡密恢复已有账号
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { formatLicenseCode, validateLicenseFormat } from '@/lib/license-check'

const LICENSE_ENABLED = process.env.NEXT_PUBLIC_LICENSE_ENABLED === 'true'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code } = body

    console.log('🔑 [restore] LICENSE_ENABLED:', LICENSE_ENABLED, '| code:', code)

    if (!LICENSE_ENABLED) {
      return NextResponse.json(
        { success: false, error: '激活系统未启用' },
        { status: 400 }
      )
    }

    if (!code) {
      return NextResponse.json(
        { success: false, error: '缺少卡密参数' },
        { status: 400 }
      )
    }

    const formattedCode = formatLicenseCode(code)
    console.log('🔤 [restore] formattedCode:', formattedCode, '| valid:', validateLicenseFormat(formattedCode))

    if (!validateLicenseFormat(formattedCode)) {
      return NextResponse.json(
        { success: false, error: '卡密格式不正确' },
        { status: 400 }
      )
    }

    // 查询 licenses 表
    const { data: license, error: licenseError } = await supabase
      .from('licenses')
      .select('user_id, is_active')
      .eq('code', formattedCode)
      .single()

    console.log('📋 [restore] licenses query:', { license, licenseError })

    if (licenseError) {
      if (licenseError.code === 'PGRST116') {
        return NextResponse.json(
          { success: false, error: '卡密不存在' },
          { status: 404 }
        )
      }
      throw licenseError
    }

    if (!license.is_active) {
      return NextResponse.json(
        { success: false, error: '卡密已失效' },
        { status: 400 }
      )
    }

    if (!license.user_id) {
      return NextResponse.json(
        { success: false, error: '该卡密尚未激活，请先创建账号' },
        { status: 400 }
      )
    }

    console.log('👤 [restore] looking up user_id:', license.user_id)

    // 查询用户档案
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, username, age, gender, avatar_url, preferences, avatar_style, avatar_features')
      .eq('id', license.user_id)
      .single()

    console.log('👤 [restore] users query:', { user, userError })

    // 即使 users 记录不存在或 RLS 阻止查询，也返回 userId 让前端降级处理
    return NextResponse.json({
      success: true,
      data: {
        userId: license.user_id,
        username: user?.username ?? null,
        age: user?.age ?? null,
        gender: user?.gender ?? null,
        avatar: user?.avatar_url ?? null,
        preferences: user?.preferences ?? [],
        avatarStyle: user?.avatar_style ?? null,
        avatarFeatures: user?.avatar_features ?? null,
      },
    })
  } catch (error) {
    console.error('❌ 恢复账号失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '恢复失败，请稍后重试',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
