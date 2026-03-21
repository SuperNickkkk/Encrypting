/**
 * License Activation API
 * 用于激活许可证的API端点
 *
 * 通过环境变量 NEXT_PUBLIC_LICENSE_ENABLED 控制开关
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { formatLicenseCode, validateLicenseFormat } from '@/lib/license-check'

const LICENSE_ENABLED = process.env.NEXT_PUBLIC_LICENSE_ENABLED === 'true'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code, userId } = body

    console.log('📝 激活请求:', { code, userId, LICENSE_ENABLED })

    // 激活系统未启用时直接返回成功
    if (!LICENSE_ENABLED) {
      console.log('✅ 激活系统已禁用，返回成功')
      return NextResponse.json({
        success: true,
        message: '激活成功！（激活系统已禁用）',
        data: {
          licenseId: 'disabled',
          code: code || 'DISABLED',
          activatedAt: new Date().toISOString(),
        },
      })
    }

    // 验证参数
    if (!code || !userId) {
      console.log('❌ 缺少必要参数:', { code: !!code, userId: !!userId })
      return NextResponse.json(
        { success: false, error: '缺少必要参数' },
        { status: 400 }
      )
    }

    // 格式化激活码
    const formattedCode = formatLicenseCode(code)
    console.log('🔤 格式化后的激活码:', formattedCode)

    // 验证格式
    if (!validateLicenseFormat(formattedCode)) {
      console.log('❌ 激活码格式不正确:', formattedCode)
      return NextResponse.json(
        { success: false, error: '激活码格式不正确' },
        { status: 400 }
      )
    }

    // 检查激活码是否已被其他用户使用
    console.log('🔍 检查激活码使用状态...')
    const { data: licenseCheck, error: licenseCheckError } = await supabase
      .from('licenses')
      .select('id, code, user_id, is_active')
      .eq('code', formattedCode)
      .single()

    console.log('激活码状态:', { data: licenseCheck, error: licenseCheckError })

    if (licenseCheckError) {
      console.log('❌ 查询激活码失败:', licenseCheckError)
      // 继续尝试激活
    } else if (licenseCheck && licenseCheck.user_id && licenseCheck.is_active) {
      // 激活码已被使用，加载原用户数据
      console.log('ℹ️ 激活码已被用户使用:', licenseCheck.user_id)

      // 获取原用户的完整数据
      const { data: originalUserData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', licenseCheck.user_id)
        .single()

      if (userError) {
        console.log('❌ 获取原用户数据失败:', userError)
      } else if (originalUserData) {
        console.log('✅ 找到原用户数据:', {
          id: originalUserData.id,
          username: originalUserData.username,
          hasAvatar: !!originalUserData.avatar_url,
        })

        // 返回原用户数据，让前端同步
        return NextResponse.json({
          success: true,
          message: '激活成功！（已同步原有账户数据）',
          data: {
            licenseId: licenseCheck.id,
            code: formattedCode,
            activatedAt: originalUserData.created_at || new Date().toISOString(),
            user: originalUserData,
            isReactivation: true, // 标记为重新激活
          },
        })
      }
    }

    // 确保用户存在（解决外键约束问题）
    console.log('🔍 确保用户存在...')
    const { error: userCheckError } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .single()

    if (userCheckError && userCheckError.code === 'PGRST116') {
      // 用户不存在，创建用户
      console.log('👤 用户不存在，创建用户...')
      const { error: createUserError } = await supabase
        .from('users')
        .insert({
          id: userId,
          username: 'user',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })

      if (createUserError) {
        console.log('❌ 创建用户失败:', createUserError)
        // 不抛出错误，继续尝试激活
      } else {
        console.log('✅ 用户创建成功')
      }
    }

    // 查找激活码（如果还没有在之前检查中找到）
    let licenseRecord = licenseCheck

    if (!licenseRecord) {
      console.log('🔍 查找激活码:', formattedCode)
      const { data: license, error: findError } = await supabase
        .from('licenses')
        .select('*')
        .eq('code', formattedCode)

      console.log('查找结果:', { data: license, error: findError })

      if (findError) {
        console.log('❌ 查找激活码失败:', findError)
        if (findError.code === 'PGRST116') {
          return NextResponse.json(
            { success: false, error: '激活码不存在' },
            { status: 404 }
          )
        }
        throw findError
      }

      if (!license || license.length === 0) {
        console.log('❌ 激活码不存在')
        return NextResponse.json(
          { success: false, error: '激活码不存在' },
          { status: 404 }
        )
      }

      licenseRecord = license[0]
    }

    // 检查激活码是否有效
    if (!licenseRecord || !licenseRecord.is_active) {
      console.log('❌ 激活码已失效')
      return NextResponse.json(
        { success: false, error: '激活码已失效' },
        { status: 400 }
      )
    }

    // 如果激活码已被其他用户使用，转移使用权到当前用户
    if (licenseRecord.user_id && licenseRecord.user_id !== userId) {
      console.log('🔄 转移激活码: 从', licenseRecord.user_id, '到', userId)
    }

    // 激活许可证
    console.log('✅ 激活许可证:', licenseRecord.id)
    const { error: updateError } = await supabase
      .from('licenses')
      .update({
        user_id: userId,
        used_at: new Date().toISOString(),
      })
      .eq('id', licenseRecord.id)

    if (updateError) {
      console.log('❌ 更新失败:', updateError)
      throw updateError
    }

    console.log('✅ 激活成功!')

    // 获取用户完整数据（包括头像）
    console.log('📥 获取用户完整数据...')
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()

    console.log('👤 用户数据:', userData ? {
      id: userData.id,
      username: userData.username,
      avatar_url: userData.avatar_url?.substring(0, 50) + '...',
    } : null)

    // 返回成功
    return NextResponse.json({
      success: true,
      message: '激活成功！',
      data: {
        licenseId: licenseRecord.id,
        code: formattedCode,
        activatedAt: new Date().toISOString(),
        user: userData, // 包含完整用户数据
      },
    })
  } catch (error) {
    console.error('❌ 激活失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '激活失败，请稍后重试',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
